import { Schema, defineTypes, ArraySchema, MapSchema } from "@colyseus/schema";

export class EmailState extends Schema {
  id!: string;
  subject!: string;
  senderName!: string;
  senderEmail!: string;
  preview!: string;
  hasAttachment!: boolean;
  // Scanner-only fields — filtered using StateView in v0.16+
  actualUrl!: string;
  attachmentAnalysis!: string;

  constructor() {
    super();
    this.id = "";
    this.subject = "";
    this.senderName = "";
    this.senderEmail = "";
    this.preview = "";
    this.hasAttachment = false;
    this.actualUrl = "";
    this.attachmentAnalysis = "";
  }
}
defineTypes(EmailState, {
  id: "string",
  subject: "string",
  senderName: "string",
  senderEmail: "string",
  preview: "string",
  hasAttachment: "boolean",
  actualUrl: "string",
  attachmentAnalysis: "string",
});

export class InboxPuzzleState extends Schema {
  emails!: ArraySchema<EmailState>;
  flagged!: MapSchema<boolean>;
  viewAssignment!: MapSchema<string>;
  submitted!: boolean;

  constructor() {
    super();
    this.emails = new ArraySchema<EmailState>();
    this.flagged = new MapSchema<boolean>();
    this.viewAssignment = new MapSchema<string>();
    this.submitted = false;
  }
}
defineTypes(InboxPuzzleState, {
  emails: [EmailState],
  flagged: { map: "boolean" },
  viewAssignment: { map: "string" },
  submitted: "boolean",
});
