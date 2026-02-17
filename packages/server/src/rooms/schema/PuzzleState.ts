import { Schema, defineTypes } from "@colyseus/schema";

export class PuzzleState extends Schema {
  id!: string;
  status!: string;
  startedAt!: number;
  solvedAt!: number;
  attempts!: number;
  hintsRevealed!: number;

  constructor() {
    super();
    this.id = "";
    this.status = "locked";
    this.startedAt = 0;
    this.solvedAt = 0;
    this.attempts = 0;
    this.hintsRevealed = 0;
  }
}
defineTypes(PuzzleState, {
  id: "string",
  status: "string",
  startedAt: "number",
  solvedAt: "number",
  attempts: "number",
  hintsRevealed: "number",
});
