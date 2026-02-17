import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getStateCallbacks } from "colyseus.js";
import { useGame } from "../contexts/GameContext";
import { MessageType } from "@cybercade/shared";

interface PlayerInfo {
  sessionId: string;
  displayName: string;
  connected: boolean;
}

export function Lobby() {
  const { room, isConnected, createRoom, joinRoom, roomCode, disconnect } = useGame();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [players, setPlayers] = useState<PlayerInfo[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [hostSessionId, setHostSessionId] = useState("");

  useEffect(() => {
    if (!room) return;

    const $ = getStateCallbacks(room);

    $(room.state).listen("hostSessionId", (value: string) => {
      setHostSessionId(value);
    });

    $(room.state).listen("status", (value: string) => {
      if (value === "briefing" || value === "playing") {
        navigate("/game");
      }
    });

    $(room.state).players.onAdd((player: any, sessionId: string) => {
      setPlayers(prev => {
        const filtered = prev.filter(p => p.sessionId !== sessionId);
        return [...filtered, { sessionId, displayName: player.displayName, connected: player.connected }];
      });

      $(player).listen("connected", (val: boolean) => {
        setPlayers(prev => prev.map(p => p.sessionId === sessionId ? { ...p, connected: val } : p));
      });

      $(player).listen("displayName", (val: string) => {
        setPlayers(prev => prev.map(p => p.sessionId === sessionId ? { ...p, displayName: val } : p));
      });
    });

    $(room.state).players.onRemove((_player: any, sessionId: string) => {
      setPlayers(prev => prev.filter(p => p.sessionId !== sessionId));
    });

    return () => {
      // Cleanup handled by disconnect
    };
  }, [room, navigate]);

  const handleCreate = async () => {
    if (!displayName.trim()) {
      setError("Enter a display name");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await createRoom(displayName.trim());
    } catch (e: any) {
      setError(e.message || "Failed to create room");
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!displayName.trim()) {
      setError("Enter a display name");
      return;
    }
    if (!joinCode.trim()) {
      setError("Enter a room code");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await joinRoom(joinCode.trim(), displayName.trim());
    } catch (e: any) {
      setError(e.message || "Failed to join room");
    } finally {
      setLoading(false);
    }
  };

  const handleStart = () => {
    if (room) {
      room.send(MessageType.START_GAME, {});
    }
  };

  const handleDisconnect = () => {
    disconnect();
    setPlayers([]);
    setHostSessionId("");
  };

  const isHost = room?.sessionId === hostSessionId;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>
          <span style={styles.titleAccent}>CYBER</span>CADE
        </h1>
        <p style={styles.subtitle}>Multiplayer Escape Room for Cybersecurity Training</p>
      </div>

      {!isConnected ? (
        <div style={styles.card}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Display Name</label>
            <input
              style={styles.input}
              type="text"
              placeholder="Agent codename..."
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              maxLength={20}
            />
          </div>

          <div style={styles.actions}>
            <button
              className="primary"
              style={styles.actionBtn}
              onClick={handleCreate}
              disabled={loading}
            >
              {loading ? "Creating..." : "Create Room"}
            </button>

            <div style={styles.divider}>
              <span style={styles.dividerLine} />
              <span style={styles.dividerText}>or</span>
              <span style={styles.dividerLine} />
            </div>

            <div style={styles.joinRow}>
              <input
                style={{ ...styles.input, flex: 1 }}
                type="text"
                placeholder="Room code..."
                value={joinCode}
                onChange={e => setJoinCode(e.target.value.toUpperCase())}
                maxLength={10}
              />
              <button
                style={styles.joinBtn}
                onClick={handleJoin}
                disabled={loading}
              >
                {loading ? "Joining..." : "Join"}
              </button>
            </div>
          </div>

          {error && <p style={styles.error}>{error}</p>}
        </div>
      ) : (
        <div style={styles.card}>
          <div style={styles.roomHeader}>
            <div>
              <span style={styles.label}>Room Code</span>
              <div style={styles.roomCode}>{roomCode}</div>
            </div>
            <button className="danger" onClick={handleDisconnect} style={styles.leaveBtn}>
              Leave
            </button>
          </div>

          <div style={styles.playerList}>
            <h3 style={styles.sectionTitle}>
              Players ({players.length})
            </h3>
            {players.map(p => (
              <div key={p.sessionId} style={styles.playerRow}>
                <span style={{
                  ...styles.statusDot,
                  background: p.connected ? "var(--accent-green)" : "var(--accent-red)",
                }} />
                <span style={styles.playerName}>{p.displayName}</span>
                {p.sessionId === hostSessionId && (
                  <span style={styles.hostBadge}>HOST</span>
                )}
                {p.sessionId === room?.sessionId && (
                  <span style={styles.youBadge}>YOU</span>
                )}
              </div>
            ))}
            {players.length < 2 && (
              <p style={styles.waitingText}>Waiting for more players...</p>
            )}
          </div>

          {isHost && (
            <button
              className="primary"
              style={styles.startBtn}
              onClick={handleStart}
              disabled={players.length < 2}
            >
              Start Mission
            </button>
          )}

          {!isHost && (
            <p style={styles.waitingText}>Waiting for host to start...</p>
          )}

          {error && <p style={styles.error}>{error}</p>}
        </div>
      )}

      <div style={styles.footer}>
        <p style={styles.footerText}>Learn to identify threats. Work as a team. Escape the breach.</p>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "100vh",
    padding: "40px 20px",
    gap: "32px",
  },
  header: {
    textAlign: "center",
  },
  title: {
    fontSize: "48px",
    fontWeight: 700,
    letterSpacing: "4px",
    marginBottom: "8px",
  },
  titleAccent: {
    color: "var(--accent-cyan)",
  },
  subtitle: {
    color: "var(--text-secondary)",
    fontSize: "14px",
    letterSpacing: "2px",
    textTransform: "uppercase" as const,
  },
  card: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "8px",
    padding: "32px",
    width: "100%",
    maxWidth: "440px",
    display: "flex",
    flexDirection: "column",
    gap: "20px",
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  label: {
    color: "var(--text-secondary)",
    fontSize: "12px",
    textTransform: "uppercase" as const,
    letterSpacing: "1px",
  },
  input: {
    width: "100%",
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  actionBtn: {
    width: "100%",
    padding: "12px",
    fontSize: "15px",
  },
  divider: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  dividerLine: {
    flex: 1,
    height: "1px",
    background: "var(--border-color)",
  },
  dividerText: {
    color: "var(--text-muted)",
    fontSize: "12px",
    textTransform: "uppercase" as const,
  },
  joinRow: {
    display: "flex",
    gap: "8px",
  },
  joinBtn: {
    padding: "8px 20px",
    whiteSpace: "nowrap",
  },
  error: {
    color: "var(--accent-red)",
    fontSize: "13px",
    textAlign: "center",
  },
  roomHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  roomCode: {
    fontSize: "28px",
    fontWeight: 700,
    color: "var(--accent-cyan)",
    letterSpacing: "6px",
    marginTop: "4px",
  },
  leaveBtn: {
    padding: "6px 14px",
    fontSize: "12px",
  },
  playerList: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  sectionTitle: {
    fontSize: "13px",
    color: "var(--text-secondary)",
    textTransform: "uppercase" as const,
    letterSpacing: "1px",
    marginBottom: "4px",
  },
  playerRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "8px 12px",
    background: "var(--bg-surface)",
    borderRadius: "4px",
  },
  statusDot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    flexShrink: 0,
  },
  playerName: {
    flex: 1,
  },
  hostBadge: {
    fontSize: "10px",
    padding: "2px 6px",
    borderRadius: "3px",
    background: "rgba(0, 255, 204, 0.15)",
    color: "var(--accent-cyan)",
    fontWeight: 600,
    letterSpacing: "1px",
  },
  youBadge: {
    fontSize: "10px",
    padding: "2px 6px",
    borderRadius: "3px",
    background: "rgba(0, 255, 136, 0.15)",
    color: "var(--accent-green)",
    fontWeight: 600,
    letterSpacing: "1px",
  },
  startBtn: {
    width: "100%",
    padding: "14px",
    fontSize: "16px",
    letterSpacing: "2px",
  },
  waitingText: {
    color: "var(--text-muted)",
    fontSize: "13px",
    textAlign: "center",
    fontStyle: "italic",
  },
  footer: {
    textAlign: "center",
  },
  footerText: {
    color: "var(--text-muted)",
    fontSize: "12px",
    letterSpacing: "1px",
  },
};
