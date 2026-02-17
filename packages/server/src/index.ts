import { Server, matchMaker } from "colyseus";
import { createServer } from "http";
import express from "express";
import { monitor } from "@colyseus/monitor";
import { EscapeRoom } from "./rooms/EscapeRoom.js";
import "dotenv/config";

const app = express();
const port = Number(process.env.PORT) || 2567;

// Colyseus monitor (admin dashboard)
app.use("/colyseus", monitor());

// Room code lookup endpoint
app.get("/api/rooms/:code", async (req, res) => {
  try {
    const rooms = await matchMaker.query({ name: "escape_room" });
    const match = rooms.find((r: any) => r.metadata?.roomCode === req.params.code);
    if (match) {
      res.json({ roomId: match.roomId });
    } else {
      res.status(404).json({ error: "Room not found" });
    }
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

const server = new Server({
  server: createServer(app),
});

server.define("escape_room", EscapeRoom);

server.listen(port).then(() => {
  console.log(`Cybercade server listening on port ${port}`);
  console.log(`Monitor: http://localhost:${port}/colyseus`);
});
