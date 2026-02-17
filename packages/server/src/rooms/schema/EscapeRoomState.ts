import { Schema, defineTypes, MapSchema, ArraySchema } from "@colyseus/schema";
import { PlayerState } from "./PlayerState.js";
import { PuzzleState } from "./PuzzleState.js";
import { ChatMessage } from "./ChatMessage.js";
import { InboxPuzzleState } from "./InboxPuzzleState.js";
import { PasswordWallState } from "./PasswordWallState.js";

export class EscapeRoomState extends Schema {
  status!: string;
  roomCode!: string;
  timerEnd!: number;
  teamScore!: number;
  currentPuzzleIndex!: number;
  hostSessionId!: string;

  players!: MapSchema<PlayerState>;
  puzzles!: ArraySchema<PuzzleState>;
  chat!: ArraySchema<ChatMessage>;

  inboxPuzzle!: InboxPuzzleState;
  passwordWall!: PasswordWallState;

  constructor() {
    super();
    this.status = "waiting";
    this.roomCode = "";
    this.timerEnd = 0;
    this.teamScore = 0;
    this.currentPuzzleIndex = 0;
    this.hostSessionId = "";
    this.players = new MapSchema<PlayerState>();
    this.puzzles = new ArraySchema<PuzzleState>();
    this.chat = new ArraySchema<ChatMessage>();
    this.inboxPuzzle = new InboxPuzzleState();
    this.passwordWall = new PasswordWallState();
  }
}
defineTypes(EscapeRoomState, {
  status: "string",
  roomCode: "string",
  timerEnd: "number",
  teamScore: "number",
  currentPuzzleIndex: "number",
  hostSessionId: "string",
  players: { map: PlayerState },
  puzzles: [PuzzleState],
  chat: [ChatMessage],
  inboxPuzzle: InboxPuzzleState,
  passwordWall: PasswordWallState,
});
