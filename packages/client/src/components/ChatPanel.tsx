import React, { useState, useEffect, useRef } from "react";
import { getStateCallbacks } from "colyseus.js";
import { useGame } from "../contexts/GameContext";
import { MessageType, MAX_CHAT_LENGTH } from "@cybercade/shared";

interface ChatMsg {
  sender: string;
  text: string;
  timestamp: number;
}

export function ChatPanel() {
  const { room } = useGame();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!room) return;

    const $ = getStateCallbacks(room);

    $(room.state).chat.onAdd((msg: any) => {
      setMessages(prev => [...prev, {
        sender: msg.sender,
        text: msg.text,
        timestamp: msg.timestamp,
      }]);
    });
  }, [room]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!room || !input.trim()) return;
    room.send(MessageType.CHAT, { text: input.trim() });
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>Team Chat</h3>
      <div ref={scrollRef} style={styles.messages}>
        {messages.length === 0 && (
          <p style={styles.empty}>No messages yet. Coordinate with your team!</p>
        )}
        {messages.map((msg, i) => (
          <div key={i} style={styles.message}>
            <div style={styles.msgHeader}>
              <span style={styles.sender}>{msg.sender}</span>
              <span style={styles.time}>{formatTime(msg.timestamp)}</span>
            </div>
            <p style={styles.msgText}>{msg.text}</p>
          </div>
        ))}
      </div>
      <div style={styles.inputRow}>
        <input
          style={styles.input}
          type="text"
          placeholder="Type a message..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={MAX_CHAT_LENGTH}
        />
        <button className="primary" onClick={handleSend} disabled={!input.trim()}>
          Send
        </button>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    background: "var(--bg-secondary)",
    borderLeft: "1px solid var(--border-color)",
  },
  title: {
    padding: "12px 16px",
    fontSize: "13px",
    color: "var(--text-secondary)",
    textTransform: "uppercase",
    letterSpacing: "1px",
    borderBottom: "1px solid var(--border-color)",
    flexShrink: 0,
  },
  messages: {
    flex: 1,
    overflowY: "auto",
    padding: "12px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  empty: {
    color: "var(--text-muted)",
    fontSize: "12px",
    textAlign: "center",
    marginTop: "20px",
    fontStyle: "italic",
  },
  message: {
    padding: "6px 0",
  },
  msgHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: "2px",
  },
  sender: {
    color: "var(--accent-cyan)",
    fontSize: "12px",
    fontWeight: 600,
  },
  time: {
    color: "var(--text-muted)",
    fontSize: "10px",
  },
  msgText: {
    fontSize: "13px",
    lineHeight: "1.4",
    wordBreak: "break-word",
  },
  inputRow: {
    display: "flex",
    gap: "8px",
    padding: "12px",
    borderTop: "1px solid var(--border-color)",
    flexShrink: 0,
  },
  input: {
    flex: 1,
    padding: "8px 10px",
    fontSize: "13px",
  },
};
