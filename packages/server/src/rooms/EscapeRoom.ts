import { Room, Client } from "colyseus";
import { EscapeRoomState } from "./schema/EscapeRoomState.js";
import { PlayerState } from "./schema/PlayerState.js";
import { PuzzleState } from "./schema/PuzzleState.js";
import { ChatMessage } from "./schema/ChatMessage.js";
import { EmailState } from "./schema/InboxPuzzleState.js";
import { generateRoomCode } from "../utils/roomCode.js";
import { validateToken } from "../auth/supabaseAuth.js";
import { calculatePuzzleScore } from "../systems/ScoringEngine.js";
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  MAX_CHAT_LENGTH,
  TIMER_DURATION_MS,
  TIMER_WARNING_MS,
  TIMER_URGENT_MS,
  TIMER_CRITICAL_MS,
  RECONNECT_TIMEOUT_S,
} from "@cybercade/shared";
import {
  MessageType,
  ServerEvent,
} from "@cybercade/shared";
import {
  RoomStatus,
  PuzzleStatus,
  PuzzleId,
} from "@cybercade/shared";

export class EscapeRoom extends Room<EscapeRoomState> {
  maxClients = MAX_PLAYERS;

  // Timer warning flags (so we only broadcast once per threshold)
  private warningFired = false;
  private urgentFired = false;
  private criticalFired = false;

  onCreate(options: any) {
    this.setState(new EscapeRoomState());
    this.state.roomCode = generateRoomCode();
    this.setMetadata({ roomCode: this.state.roomCode });

    // Initialize puzzle states for the vertical slice (2 puzzles)
    const puzzleIds = [PuzzleId.SUSPICIOUS_INBOX, PuzzleId.PASSWORD_WALL];
    puzzleIds.forEach((id, index) => {
      const puzzle = new PuzzleState();
      puzzle.id = id;
      puzzle.status = index === 0 ? PuzzleStatus.ACTIVE : PuzzleStatus.LOCKED;
      this.state.puzzles.push(puzzle);
    });

    this.registerMessageHandlers();

    // Timer tick every second
    this.clock.setInterval(() => this.checkTimer(), 1000);

    console.log(`Room created: ${this.state.roomCode}`);
  }

  async onAuth(client: Client, options: any) {
    // Anonymous mode — allowed for MVP/demos
    if (!options?.token) {
      return {
        userId: `anon-${client.sessionId}`,
        email: "",
        displayName: options?.displayName || "Anonymous",
      };
    }

    const auth = await validateToken(options.token);
    if (!auth) throw new Error("Invalid authentication token");
    return auth;
  }

  onJoin(client: Client, options: any, auth: any) {
    const player = new PlayerState();
    player.sessionId = client.sessionId;
    player.displayName = auth?.displayName || options?.displayName || `Player ${this.state.players.size + 1}`;
    this.state.players.set(client.sessionId, player);

    // First player is the host
    if (this.state.players.size === 1) {
      this.state.hostSessionId = client.sessionId;
    }

    console.log(`${player.displayName} joined room ${this.state.roomCode}`);
  }

  async onLeave(client: Client, consented: boolean) {
    const player = this.state.players.get(client.sessionId);
    if (player) {
      player.connected = false;
    }

    try {
      if (!consented) {
        await this.allowReconnection(client, RECONNECT_TIMEOUT_S);
        if (player) player.connected = true;
        console.log(`${player?.displayName} reconnected`);
      }
    } catch {
      this.state.players.delete(client.sessionId);
      console.log(`${player?.displayName} left permanently`);
    }
  }

  onDispose() {
    console.log(`Room ${this.state.roomCode} disposed`);
  }

  // ==================================================
  // MESSAGE HANDLERS
  // ==================================================

  private registerMessageHandlers() {
    // Chat
    this.onMessage(MessageType.CHAT, (client: Client, data: any) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || !data?.text) return;

      const msg = new ChatMessage();
      msg.sender = player.displayName;
      msg.text = String(data.text).substring(0, MAX_CHAT_LENGTH);
      msg.timestamp = Date.now();
      this.state.chat.push(msg);
    });

    // Start game (host only)
    this.onMessage(MessageType.START_GAME, (client: Client) => {
      if (client.sessionId !== this.state.hostSessionId) return;
      if (this.state.status !== RoomStatus.WAITING) return;
      if (this.state.players.size < MIN_PLAYERS) return;
      this.startGame();
    });

    // Request hint
    this.onMessage(MessageType.REQUEST_HINT, (client: Client, data: any) => {
      this.handleHintRequest(client, data);
    });

    // Puzzle 1: Suspicious Inbox
    this.onMessage(MessageType.FLAG_EMAIL, (client: Client, data: any) => {
      this.handleFlagEmail(client, data);
    });

    this.onMessage(MessageType.SUBMIT_FLAGS, (client: Client) => {
      this.handleSubmitFlags(client);
    });

    // Puzzle 2: Password Wall
    this.onMessage(MessageType.INTERACT_OBJECT, (client: Client, data: any) => {
      this.handleInteractObject(client, data);
    });

    this.onMessage(MessageType.SUBMIT_PASSWORD, (client: Client, data: any) => {
      this.handleSubmitPassword(client, data);
    });
  }

  // ==================================================
  // GAME LIFECYCLE
  // ==================================================

  private startGame() {
    this.state.status = RoomStatus.BRIEFING;

    // After 5 seconds (shortened for MVP), transition to playing
    this.clock.setTimeout(() => {
      this.state.status = RoomStatus.PLAYING;
      this.state.timerEnd = Date.now() + TIMER_DURATION_MS;
      this.state.puzzles[0].startedAt = Date.now();
      this.initializePuzzle1();
    }, 5000);
  }

  private checkTimer() {
    if (this.state.status !== RoomStatus.PLAYING) return;
    if (this.state.timerEnd === 0) return;

    const remaining = this.state.timerEnd - Date.now();

    if (remaining <= 0) {
      this.state.status = RoomStatus.TIMEOUT;
      this.broadcast(ServerEvent.GAME_OVER, { reason: "timeout" });
      return;
    }

    if (!this.criticalFired && remaining <= TIMER_CRITICAL_MS) {
      this.criticalFired = true;
      this.broadcast(ServerEvent.TIMER_WARNING, { level: "critical", remaining });
    } else if (!this.urgentFired && remaining <= TIMER_URGENT_MS) {
      this.urgentFired = true;
      this.broadcast(ServerEvent.TIMER_WARNING, { level: "urgent", remaining });
    } else if (!this.warningFired && remaining <= TIMER_WARNING_MS) {
      this.warningFired = true;
      this.broadcast(ServerEvent.TIMER_WARNING, { level: "warning", remaining });
    }
  }

  // ==================================================
  // PUZZLE 1: THE SUSPICIOUS INBOX
  // ==================================================

  private initializePuzzle1() {
    const inboxState = this.state.inboxPuzzle;

    // Assign views to players (first half = inbox, second half = scanner)
    const playerIds = Array.from(this.state.players.keys());
    playerIds.forEach((sessionId, index) => {
      inboxState.viewAssignment.set(
        sessionId,
        index < Math.ceil(playerIds.length / 2) ? "inbox" : "scanner"
      );
    });

    // Load email dataset
    const emails = getEmailDataset();
    emails.forEach((email) => {
      inboxState.emails.push(email);
      inboxState.flagged.set(email.id, false);
    });
  }

  private handleFlagEmail(_client: Client, data: any) {
    if (this.state.status !== RoomStatus.PLAYING) return;
    if (this.state.currentPuzzleIndex !== 0) return;
    if (!data?.emailId) return;

    const currentFlag = this.state.inboxPuzzle.flagged.get(data.emailId);
    if (currentFlag === undefined) return;

    this.state.inboxPuzzle.flagged.set(data.emailId, !currentFlag);
  }

  private handleSubmitFlags(_client: Client) {
    if (this.state.status !== RoomStatus.PLAYING) return;
    if (this.state.currentPuzzleIndex !== 0) return;

    const puzzle = this.state.puzzles[0];
    puzzle.attempts++;

    const correct = checkInboxSolution(this.state.inboxPuzzle);

    if (correct) {
      puzzle.status = PuzzleStatus.SOLVED;
      puzzle.solvedAt = Date.now();

      // Calculate score
      const score = calculatePuzzleScore({
        solved: true,
        timeToSolveMs: puzzle.solvedAt - puzzle.startedAt,
        maxTimeMs: TIMER_DURATION_MS,
        attempts: puzzle.attempts,
        hintsUsed: puzzle.hintsRevealed,
      });
      this.state.teamScore += score;

      this.broadcast(ServerEvent.PUZZLE_SOLVED, {
        puzzleId: PuzzleId.SUSPICIOUS_INBOX,
        puzzleIndex: 0,
        score,
      });

      // Advance to puzzle 2
      this.state.currentPuzzleIndex = 1;
      this.state.puzzles[1].status = PuzzleStatus.ACTIVE;
      this.state.puzzles[1].startedAt = Date.now();
      this.initializePuzzle2();
    } else {
      this.broadcast("submitResult", {
        success: false,
        message:
          "Not all phishing emails were correctly identified. Review your flags and try again.",
      });
    }
  }

  // ==================================================
  // PUZZLE 2: THE PASSWORD WALL
  // ==================================================

  private initializePuzzle2() {
    const pwState = this.state.passwordWall;
    const objects = getPasswordWallObjects();
    objects
      .filter((o) => o.isFragment)
      .forEach((o) => {
        pwState.discoveredFragments.set(o.id, false);
      });
  }

  private handleInteractObject(client: Client, data: any) {
    if (this.state.status !== RoomStatus.PLAYING) return;
    if (this.state.currentPuzzleIndex !== 1) return;
    if (!data?.objectId) return;

    const objects = getPasswordWallObjects();
    const obj = objects.find((o) => o.id === data.objectId);
    if (!obj) return;

    if (obj.isFragment && !this.state.passwordWall.discoveredFragments.get(obj.id)) {
      this.state.passwordWall.discoveredFragments.set(obj.id, true);
      this.state.passwordWall.discoveredCount++;

      const player = this.state.players.get(client.sessionId);
      this.broadcast(ServerEvent.FRAGMENT_DISCOVERED, {
        fragmentId: obj.id,
        content: obj.fragmentValue,
        discoveredBy: player?.displayName || "Unknown",
      });
    }

    // Send object details to the interacting client
    client.send("objectDetails", {
      objectId: obj.id,
      name: obj.name,
      description: obj.description,
      content: obj.content,
      isFragment: obj.isFragment,
    });
  }

  private handleSubmitPassword(client: Client, data: any) {
    if (this.state.status !== RoomStatus.PLAYING) return;
    if (this.state.currentPuzzleIndex !== 1) return;
    if (!data?.password) return;

    const pwState = this.state.passwordWall;
    const now = Date.now();

    // Check if there's a pending submit in the buffer
    if (pwState.submitBufferPlayer && pwState.submitBufferTimestamp > 0) {
      const elapsed = now - pwState.submitBufferTimestamp;

      if (elapsed <= 3000 && pwState.submitBufferPlayer !== client.sessionId) {
        // Second player submitted within window — check password
        const correctPassword = getCorrectPassword();

        if (data.password === correctPassword) {
          // SOLVED!
          pwState.vaultOpen = true;
          const puzzle = this.state.puzzles[1];
          puzzle.status = PuzzleStatus.SOLVED;
          puzzle.solvedAt = Date.now();

          const score = calculatePuzzleScore({
            solved: true,
            timeToSolveMs: puzzle.solvedAt - puzzle.startedAt,
            maxTimeMs: TIMER_DURATION_MS,
            attempts: puzzle.attempts + 1,
            hintsUsed: puzzle.hintsRevealed,
          });
          this.state.teamScore += score;

          this.state.status = RoomStatus.ESCAPED;
          this.broadcast(ServerEvent.PUZZLE_SOLVED, {
            puzzleId: PuzzleId.PASSWORD_WALL,
            puzzleIndex: 1,
            score,
          });
          this.broadcast(ServerEvent.GAME_OVER, { reason: "escaped", teamScore: this.state.teamScore });
        } else {
          // Wrong password
          pwState.submitBufferPlayer = "";
          pwState.submitBufferTimestamp = 0;
          pwState.resetCount++;
          pwState.lastResetReason = "wrong_password";
          this.state.puzzles[1].attempts++;
          this.broadcast(ServerEvent.VAULT_RESET, {
            reason: "wrong_password",
            message: "Access denied — check the password and try again.",
          });
        }
      } else {
        // Window expired or same player — start new buffer
        if (elapsed > 3000) {
          pwState.resetCount++;
          pwState.lastResetReason = "timeout";
          this.broadcast(ServerEvent.VAULT_RESET, {
            reason: "timeout",
            message: "The vault reset — both players must submit together within 3 seconds!",
          });
        }
        pwState.submitBufferPlayer = client.sessionId;
        pwState.submitBufferTimestamp = now;
      }
    } else {
      // First submit — buffer it
      pwState.submitBufferPlayer = client.sessionId;
      pwState.submitBufferTimestamp = now;

      // Auto-clear buffer after 3 seconds
      this.clock.setTimeout(() => {
        if (pwState.submitBufferTimestamp === now) {
          pwState.submitBufferPlayer = "";
          pwState.submitBufferTimestamp = 0;
          pwState.resetCount++;
          pwState.lastResetReason = "timeout";
          this.broadcast(ServerEvent.VAULT_RESET, {
            reason: "timeout",
            message: "The vault reset — both players must submit together within 3 seconds!",
          });
        }
      }, 3100);
    }
  }

  // ==================================================
  // HINT SYSTEM
  // ==================================================

  private handleHintRequest(_client: Client, data: any) {
    if (!data?.puzzleId) return;
    const puzzleIndex = this.state.currentPuzzleIndex;
    const puzzle = this.state.puzzles[puzzleIndex];
    if (!puzzle || puzzle.status !== PuzzleStatus.ACTIVE) return;

    const tier = puzzle.hintsRevealed;
    if (tier >= 3) return;

    const hint = getHintForPuzzle(data.puzzleId, tier);
    if (hint) {
      puzzle.hintsRevealed++;
      const player = this.state.players.get(_client.sessionId);
      if (player) player.hintsUsed++;

      this.broadcast(ServerEvent.HINT_REVEALED, {
        puzzleId: data.puzzleId,
        tier,
        hint,
        pointCost: tier === 0 ? 0 : tier === 1 ? 50 : 150,
      });
    }
  }
}

// ==================================================
// PUZZLE DATA
// ==================================================

const PHISHING_EMAIL_IDS = new Set(["email-1", "email-3", "email-5"]);

function checkInboxSolution(inboxState: { flagged: Map<string, boolean> }): boolean {
  let allCorrect = true;
  inboxState.flagged.forEach((flagged: boolean, emailId: string) => {
    const shouldBeFlagged = PHISHING_EMAIL_IDS.has(emailId);
    if (flagged !== shouldBeFlagged) allCorrect = false;
  });
  return allCorrect;
}

function getEmailDataset(): EmailState[] {
  const emailData = [
    {
      id: "email-1",
      subject: "URGENT: Your Account Has Been Compromised",
      senderName: "IT Security Team",
      senderEmail: "security@company-helpdesk.net",
      preview: "We've detected unauthorized access to your account. Click here immediately to verify your identity.",
      hasAttachment: false,
      actualUrl: "http://c0mpany-helpdesk.phishing-site.ru/verify",
      attachmentAnalysis: "",
    },
    {
      id: "email-2",
      subject: "Team Standup Notes — February 14",
      senderName: "David Chen",
      senderEmail: "d.chen@company.com",
      preview: "Here are the notes from today's standup. Action items below.",
      hasAttachment: false,
      actualUrl: "https://company.sharepoint.com/sites/team/notes/feb14",
      attachmentAnalysis: "",
    },
    {
      id: "email-3",
      subject: "Invoice #4829 — Payment Overdue",
      senderName: "Accounts Payable",
      senderEmail: "ap@vendor-billing.com",
      preview: "Please find attached the overdue invoice. Payment is required within 24 hours.",
      hasAttachment: true,
      actualUrl: "",
      attachmentAnalysis: "WARNING: Attachment is a .exe file disguised as .pdf (Invoice_4829.pdf.exe). Known malware signature detected.",
    },
    {
      id: "email-4",
      subject: "Your PTO Request Has Been Approved",
      senderName: "HR System",
      senderEmail: "noreply@hr.company.com",
      preview: "Your time off request for March 3-7 has been approved by your manager.",
      hasAttachment: false,
      actualUrl: "https://hr.company.com/pto/status/12345",
      attachmentAnalysis: "",
    },
    {
      id: "email-5",
      subject: "Shared Document: Q4 Strategy Deck",
      senderName: "Sarah Mitchell",
      senderEmail: "s.mitchell.external@gmail.com",
      preview: "Hey! I've shared the strategy deck with you. Please review before tomorrow's meeting.",
      hasAttachment: false,
      actualUrl: "http://docs.google-drive.fake-domain.com/shared/q4-strategy",
      attachmentAnalysis: "",
    },
    {
      id: "email-6",
      subject: "Conference Room Booking Confirmation",
      senderName: "Facilities",
      senderEmail: "facilities@company.com",
      preview: "Your booking for Conference Room B on Feb 20, 2-3pm has been confirmed.",
      hasAttachment: false,
      actualUrl: "https://facilities.company.com/bookings/confirm/789",
      attachmentAnalysis: "",
    },
    {
      id: "email-7",
      subject: "Monthly Security Newsletter",
      senderName: "Information Security",
      senderEmail: "infosec@company.com",
      preview: "This month: Top 5 phishing trends, new password policy, and tips for safe remote work.",
      hasAttachment: true,
      actualUrl: "",
      attachmentAnalysis: "Attachment: Newsletter_Feb2026.pdf — Clean scan, no threats detected. 2.1 MB.",
    },
    {
      id: "email-8",
      subject: "Lunch & Learn: Cloud Security Basics — RSVP",
      senderName: "Learning & Development",
      senderEmail: "ld@company.com",
      preview: "Join us Thursday at noon for a casual session on cloud security. Pizza provided!",
      hasAttachment: false,
      actualUrl: "https://company.com/events/lunch-learn-cloud-security/rsvp",
      attachmentAnalysis: "",
    },
  ];

  return emailData.map((data) => {
    const email = new EmailState();
    email.id = data.id;
    email.subject = data.subject;
    email.senderName = data.senderName;
    email.senderEmail = data.senderEmail;
    email.preview = data.preview;
    email.hasAttachment = data.hasAttachment;
    email.actualUrl = data.actualUrl;
    email.attachmentAnalysis = data.attachmentAnalysis;
    return email;
  });
}

interface PasswordWallObject {
  id: string;
  name: string;
  description: string;
  content: string;
  isFragment: boolean;
  fragmentValue: string;
}

function getPasswordWallObjects(): PasswordWallObject[] {
  return [
    // FRAGMENTS (4) — combine to form "CYBER-SAFE-2026"
    { id: "sticky-note-red", name: "Red Sticky Note", description: "A bright red sticky note stuck under the monitor.", content: "CYB", isFragment: true, fragmentValue: "CYB" },
    { id: "whiteboard-corner", name: "Whiteboard Corner", description: "Something written in small text in the bottom corner of the whiteboard.", content: "ER-", isFragment: true, fragmentValue: "ER-" },
    { id: "keyboard-underside", name: "Under the Keyboard", description: "You flip the keyboard over. There's a label on the bottom.", content: "SAFE", isFragment: true, fragmentValue: "SAFE" },
    { id: "coffee-mug", name: "Coffee Mug", description: "A company mug with something written on the bottom.", content: "-2026", isFragment: true, fragmentValue: "-2026" },
    // DECOYS (8)
    { id: "sticky-note-yellow", name: "Yellow Sticky Note", description: "A yellow sticky note on the monitor bezel.", content: "Password: MyDogFluffy123", isFragment: false, fragmentValue: "" },
    { id: "desk-drawer", name: "Desk Drawer", description: "The top drawer of the desk.", content: "A notepad with 'WiFi: CompanyGuest / password123' written on it.", isFragment: false, fragmentValue: "" },
    { id: "monitor-sticky", name: "Monitor Sticky", description: "A sticky note stuck to the side of the monitor.", content: "Password reset every 90 days — reminder set for March 1", isFragment: false, fragmentValue: "" },
    { id: "poster-wall", name: "Security Poster", description: "A company poster on the wall.", content: "Strong passwords: 12+ characters with letters, numbers, and symbols!", isFragment: false, fragmentValue: "" },
    { id: "phone-case", name: "Phone Case", description: "A phone case sitting on the desk.", content: "QWERTY is NOT a password", isFragment: false, fragmentValue: "" },
    { id: "filing-cabinet", name: "Filing Cabinet", description: "A small filing cabinet next to the desk.", content: "Folder labeled 'Passwords' — contains printed list of old passwords, all crossed out.", isFragment: false, fragmentValue: "" },
    { id: "calendar", name: "Desk Calendar", description: "A desk calendar with today's date circled.", content: "NOTE: Change VPN password before Friday!", isFragment: false, fragmentValue: "" },
    { id: "coaster", name: "Mouse Pad", description: "A promotional mouse pad from a security conference.", content: "'The best password is one you can't remember.' — Use a password manager!", isFragment: false, fragmentValue: "" },
  ];
}

function getCorrectPassword(): string {
  return "CYBER-SAFE-2026";
}

function getHintForPuzzle(puzzleId: string, tier: number): string | null {
  const hints: Record<string, string[]> = {
    "suspicious-inbox": [
      "Look carefully at the sender email addresses. Do they match the organization they claim to be from?",
      "Compare the display names with the actual email domains. Three emails have mismatched or suspicious senders.",
      "Emails #1, #3, and #5 are phishing. Check: external domain pretending to be IT, fake Google Drive link, and a disguised .exe attachment.",
    ],
    "password-wall": [
      "Search every object in the room carefully. Some clues are hidden in unexpected places.",
      "Look under things, behind things, and at the bottom of objects. Four fragments combine into one password.",
      "The fragments are: CYB + ER- + SAFE + -2026. The full password is CYBER-SAFE-2026. Both players must submit simultaneously!",
    ],
  };

  return hints[puzzleId]?.[tier] ?? null;
}
