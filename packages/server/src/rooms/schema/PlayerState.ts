import { Schema, defineTypes, ArraySchema } from "@colyseus/schema";

export class PlayerState extends Schema {
  sessionId!: string;
  displayName!: string;
  role!: string;
  connected!: boolean;
  score!: number;
  hintsUsed!: number;
  inventory!: ArraySchema<string>;

  constructor() {
    super();
    this.sessionId = "";
    this.displayName = "";
    this.role = "";
    this.connected = true;
    this.score = 0;
    this.hintsUsed = 0;
    this.inventory = new ArraySchema<string>();
  }
}
defineTypes(PlayerState, {
  sessionId: "string",
  displayName: "string",
  role: "string",
  connected: "boolean",
  score: "number",
  hintsUsed: "number",
  inventory: ["string"],
});
