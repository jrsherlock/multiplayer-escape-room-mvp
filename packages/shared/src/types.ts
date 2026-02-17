export enum RoomStatus {
  WAITING = "waiting",
  BRIEFING = "briefing",
  PLAYING = "playing",
  ESCAPED = "escaped",
  TIMEOUT = "timeout",
}

export enum PuzzleStatus {
  LOCKED = "locked",
  ACTIVE = "active",
  SOLVED = "solved",
}

export enum PuzzleId {
  SUSPICIOUS_INBOX = "suspicious-inbox",
  PASSWORD_WALL = "password-wall",
  OFFICE_SEARCH = "office-search",
  INCIDENT_TIMELINE = "incident-timeline",
  RESPONSE_ROOM = "response-room",
}

export enum InboxView {
  INBOX = "inbox",
  SCANNER = "scanner",
}

export enum HintTier {
  NUDGE = 0,
  DIRECTION = 1,
  NEAR_SOLUTION = 2,
}

export interface JoinOptions {
  token?: string; // JWT from Supabase (optional for anonymous)
  roomCode: string;
  displayName: string;
}

export interface PlayerData {
  sessionId: string;
  displayName: string;
  role: string;
  connected: boolean;
  score: number;
  hintsUsed: number;
  inventory: string[];
}

export interface ChatMessageData {
  sender: string;
  text: string;
  timestamp: number;
}

export interface PuzzleData {
  id: string;
  status: PuzzleStatus;
  startedAt: number;
  solvedAt: number;
  attempts: number;
  hintsRevealed: number;
}
