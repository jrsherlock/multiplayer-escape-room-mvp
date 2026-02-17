import { Schema, type, MapSchema, ArraySchema } from "@colyseus/schema";
import { PlayerState } from "./PlayerState.js";
import { PuzzleState } from "./PuzzleState.js";
import { ChatMessage } from "./ChatMessage.js";
import { InboxPuzzleState } from "./InboxPuzzleState.js";
import { PasswordWallState } from "./PasswordWallState.js";

export class EscapeRoomState extends Schema {
  @type("string") status: string = "waiting";
  @type("string") roomCode: string = "";
  @type("number") timerEnd: number = 0;
  @type("number") teamScore: number = 0;
  @type("number") currentPuzzleIndex: number = 0;
  @type("string") hostSessionId: string = "";

  @type({ map: PlayerState }) players = new MapSchema<PlayerState>();
  @type([PuzzleState]) puzzles = new ArraySchema<PuzzleState>();
  @type([ChatMessage]) chat = new ArraySchema<ChatMessage>();

  // Puzzle-specific states
  @type(InboxPuzzleState) inboxPuzzle: InboxPuzzleState = new InboxPuzzleState();
  @type(PasswordWallState) passwordWall: PasswordWallState = new PasswordWallState();
}
