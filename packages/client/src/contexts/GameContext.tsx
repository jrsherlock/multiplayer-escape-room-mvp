import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { Room, getStateCallbacks } from "colyseus.js";
import { colyseusManager } from "../game/network/ColyseusClient";

interface GameState {
  room: Room | null;
  roomCode: string;
  isConnected: boolean;
  playerName: string;
}

interface GameContextType extends GameState {
  createRoom: (displayName: string) => Promise<void>;
  joinRoom: (roomId: string, displayName: string) => Promise<void>;
  disconnect: () => void;
  setPlayerName: (name: string) => void;
}

const GameContext = createContext<GameContextType | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>({
    room: null,
    roomCode: "",
    isConnected: false,
    playerName: "",
  });

  const createRoom = useCallback(async (displayName: string) => {
    const room = await colyseusManager.createRoom(displayName);
    // Listen for roomCode from server state (may arrive after create resolves)
    const $ = getStateCallbacks(room);
    $(room.state).listen("roomCode", (code: string) => {
      if (code) setState(prev => ({ ...prev, roomCode: code }));
    });
    setState(prev => ({
      ...prev,
      room,
      roomCode: (room.state as any).roomCode || room.id,
      isConnected: true,
      playerName: displayName,
    }));
  }, []);

  const joinRoom = useCallback(async (roomId: string, displayName: string) => {
    const room = await colyseusManager.joinRoom(roomId, displayName);
    setState(prev => ({
      ...prev,
      room,
      roomCode: roomId,
      isConnected: true,
      playerName: displayName,
    }));
  }, []);

  const disconnect = useCallback(() => {
    colyseusManager.disconnect();
    setState({ room: null, roomCode: "", isConnected: false, playerName: "" });
  }, []);

  const setPlayerName = useCallback((name: string) => {
    setState(prev => ({ ...prev, playerName: name }));
  }, []);

  return (
    <GameContext.Provider value={{ ...state, createRoom, joinRoom, disconnect, setPlayerName }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) throw new Error("useGame must be used within GameProvider");
  return context;
}
