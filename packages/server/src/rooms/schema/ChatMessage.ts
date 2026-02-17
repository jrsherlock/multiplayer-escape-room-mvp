import { Schema, defineTypes } from "@colyseus/schema";

export class ChatMessage extends Schema {
  sender!: string;
  text!: string;
  timestamp!: number;

  constructor() {
    super();
    this.sender = "";
    this.text = "";
    this.timestamp = 0;
  }
}
defineTypes(ChatMessage, {
  sender: "string",
  text: "string",
  timestamp: "number",
});
