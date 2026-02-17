import { Server } from "colyseus";
import { createServer } from "http";
import express from "express";
import { monitor } from "@colyseus/monitor";
import { EscapeRoom } from "./rooms/EscapeRoom.js";
import "dotenv/config";

const app = express();
const port = Number(process.env.PORT) || 2567;

// Colyseus monitor (admin dashboard)
app.use("/colyseus", monitor());

const server = new Server({
  server: createServer(app),
});

server.define("escape_room", EscapeRoom);

server.listen(port).then(() => {
  console.log(`Cybercade server listening on port ${port}`);
  console.log(`Monitor: http://localhost:${port}/colyseus`);
});
