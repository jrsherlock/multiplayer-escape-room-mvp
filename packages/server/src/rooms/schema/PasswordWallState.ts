import { Schema, type, MapSchema } from "@colyseus/schema";

export class PasswordWallState extends Schema {
  @type({ map: "boolean" }) discoveredFragments = new MapSchema<boolean>();
  @type("number") totalFragments: number = 4;
  @type("number") discoveredCount: number = 0;
  @type("boolean") vaultOpen: boolean = false;
  @type("string") submitBufferPlayer: string = "";
  @type("number") submitBufferTimestamp: number = 0;
  @type("number") resetCount: number = 0;
  @type("string") lastResetReason: string = "";
}
