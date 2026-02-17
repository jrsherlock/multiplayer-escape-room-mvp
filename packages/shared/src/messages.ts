// Message type constants (used as room.send(MessageType.CHAT, payload))
export const MessageType = {
  // General
  CHAT: "chat",
  START_GAME: "startGame",
  REQUEST_HINT: "requestHint",

  // Puzzle 1: Suspicious Inbox
  FLAG_EMAIL: "flagEmail",
  SUBMIT_FLAGS: "submitFlags",

  // Puzzle 2: Password Wall
  INTERACT_OBJECT: "interactObject",
  SUBMIT_PASSWORD: "submitPassword",

  // Puzzle 3: Office Search
  ENTER_ZONE: "enterZone",
  LEAVE_ZONE: "leaveZone",
  PICK_UP_ITEM: "pickUpItem",
  SHARE_ITEM: "shareItem",
  SUBMIT_DOOR_CODE: "submitDoorCode",

  // Puzzle 4: Incident Timeline
  PLACE_CARD: "placeCard",
  SUBMIT_TIMELINE: "submitTimeline",

  // Puzzle 5: Response Room
  SUBMIT_FINDINGS: "submitFindings",
  SUBMIT_RESPONSE_SEQUENCE: "submitResponseSequence",
} as const;

// Payload interfaces
export interface ChatPayload {
  text: string;
}

export interface FlagEmailPayload {
  emailId: string;
  flagged: boolean;
}

export interface InteractObjectPayload {
  objectId: string;
}

export interface SubmitPasswordPayload {
  password: string;
}

export interface RequestHintPayload {
  puzzleId: string;
}

// Server->Client broadcast events (sent via room.broadcast or state changes)
export const ServerEvent = {
  HINT_AVAILABLE: "hintAvailable",
  HINT_REVEALED: "hintRevealed",
  PUZZLE_SOLVED: "puzzleSolved",
  TIMER_WARNING: "timerWarning",
  GAME_OVER: "gameOver",
  FRAGMENT_DISCOVERED: "fragmentDiscovered",
  VAULT_RESET: "vaultReset",
} as const;

export interface HintAvailableEvent {
  puzzleId: string;
  tier: number;
  message: string;
}

export interface HintRevealedEvent {
  puzzleId: string;
  tier: number;
  hint: string;
  pointCost: number;
}

export interface FragmentDiscoveredEvent {
  fragmentId: string;
  content: string;
  discoveredBy: string;
}

export interface VaultResetEvent {
  reason: "timeout" | "wrong_password";
  message: string;
}
