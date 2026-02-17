import { Schema, type } from "@colyseus/schema";

export class PuzzleState extends Schema {
  @type("string") id: string = "";
  @type("string") status: string = "locked";
  @type("number") startedAt: number = 0;
  @type("number") solvedAt: number = 0;
  @type("number") attempts: number = 0;
  @type("number") hintsRevealed: number = 0;
}
