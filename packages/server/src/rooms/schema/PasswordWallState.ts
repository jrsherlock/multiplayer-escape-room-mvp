import { Schema, defineTypes, MapSchema } from "@colyseus/schema";

export class PasswordWallState extends Schema {
  discoveredFragments!: MapSchema<boolean>;
  totalFragments!: number;
  discoveredCount!: number;
  vaultOpen!: boolean;
  submitBufferPlayer!: string;
  submitBufferTimestamp!: number;
  resetCount!: number;
  lastResetReason!: string;

  constructor() {
    super();
    this.discoveredFragments = new MapSchema<boolean>();
    this.totalFragments = 4;
    this.discoveredCount = 0;
    this.vaultOpen = false;
    this.submitBufferPlayer = "";
    this.submitBufferTimestamp = 0;
    this.resetCount = 0;
    this.lastResetReason = "";
  }
}
defineTypes(PasswordWallState, {
  discoveredFragments: { map: "boolean" },
  totalFragments: "number",
  discoveredCount: "number",
  vaultOpen: "boolean",
  submitBufferPlayer: "string",
  submitBufferTimestamp: "number",
  resetCount: "number",
  lastResetReason: "string",
});
