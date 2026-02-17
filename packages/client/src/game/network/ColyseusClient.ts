import { Client, Room } from "colyseus.js";

const COLYSEUS_URL = import.meta.env.VITE_COLYSEUS_URL || "ws://localhost:2567";

class ColyseusManager {
  private client: Client;
  private room: Room | null = null;

  constructor() {
    this.client = new Client(COLYSEUS_URL);
  }

  async createRoom(displayName: string): Promise<Room> {
    this.room = await this.client.create("escape_room", { displayName });
    return this.room;
  }

  async joinRoom(roomCode: string, displayName: string): Promise<Room> {
    // Look up internal room ID from custom room code
    const res = await fetch(`/api/rooms/${encodeURIComponent(roomCode)}`);
    if (!res.ok) throw new Error(`room "${roomCode}" not found`);
    const { roomId } = await res.json();
    this.room = await this.client.joinById(roomId, { displayName });
    return this.room;
  }

  getRoom(): Room | null {
    return this.room;
  }

  disconnect() {
    this.room?.leave();
    this.room = null;
  }
}

export const colyseusManager = new ColyseusManager();
