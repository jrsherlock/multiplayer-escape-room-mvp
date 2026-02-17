import { Schema, type, ArraySchema, MapSchema } from "@colyseus/schema";

export class EmailState extends Schema {
  @type("string") id: string = "";
  @type("string") subject: string = "";
  @type("string") senderName: string = "";
  @type("string") senderEmail: string = "";
  @type("string") preview: string = "";
  @type("boolean") hasAttachment: boolean = false;

  // Scanner-only fields — these will be filtered using StateView in v0.16+
  // The server will only include these for clients assigned the "scanner" view
  @type("string") actualUrl: string = "";
  @type("string") attachmentAnalysis: string = "";

  // Server-only — NEVER synced to any client (not in schema)
  // isPhishing is stored separately in the puzzle logic, not in the Schema
}

export class InboxPuzzleState extends Schema {
  @type([EmailState]) emails = new ArraySchema<EmailState>();
  @type({ map: "boolean" }) flagged = new MapSchema<boolean>();
  @type({ map: "string" }) viewAssignment = new MapSchema<string>(); // sessionId -> "inbox" | "scanner"
  @type("boolean") submitted: boolean = false;
}
