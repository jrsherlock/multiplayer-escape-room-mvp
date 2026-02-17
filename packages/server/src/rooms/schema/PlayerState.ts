import { Schema, type, ArraySchema } from "@colyseus/schema";

export class PlayerState extends Schema {
  @type("string") sessionId: string = "";
  @type("string") displayName: string = "";
  @type("string") role: string = "";
  @type("boolean") connected: boolean = true;
  @type("number") score: number = 0;
  @type("number") hintsUsed: number = 0;
  @type(["string"]) inventory = new ArraySchema<string>();
}
