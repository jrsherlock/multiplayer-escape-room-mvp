import React, { useState, useEffect } from "react";
import { getStateCallbacks } from "colyseus.js";
import { useGame } from "../../contexts/GameContext";
import { MessageType, ServerEvent } from "@cybercade/shared";
import type { FragmentDiscoveredEvent, VaultResetEvent } from "@cybercade/shared";

interface Fragment {
  id: string;
  content: string;
  discoveredBy: string;
}

// Objects match server-side PASSWORD_WALL_OBJECTS — content comes via INTERACT_OBJECT
const GRID_OBJECTS = [
  { id: "sticky-note-red", label: "Red Sticky Note", icon: "[]" },
  { id: "whiteboard-corner", label: "Whiteboard Corner", icon: "[]" },
  { id: "keyboard-underside", label: "Under the Keyboard", icon: "[]" },
  { id: "coffee-mug", label: "Coffee Mug", icon: "[]" },
  { id: "sticky-note-yellow", label: "Yellow Sticky Note", icon: "[]" },
  { id: "desk-drawer", label: "Desk Drawer", icon: "[]" },
  { id: "monitor-sticky", label: "Monitor Sticky", icon: "[]" },
  { id: "poster-wall", label: "Security Poster", icon: "[]" },
  { id: "phone-case", label: "Phone Case", icon: "[]" },
  { id: "filing-cabinet", label: "Filing Cabinet", icon: "[]" },
  { id: "calendar", label: "Desk Calendar", icon: "[]" },
  { id: "coaster", label: "Mouse Pad", icon: "[]" },
];

export function PasswordWallPuzzle() {
  const { room } = useGame();
  const [fragments, setFragments] = useState<Fragment[]>([]);
  const [discoveredIds, setDiscoveredIds] = useState<Set<string>>(new Set());
  const [totalFragments, setTotalFragments] = useState(4);
  const [discoveredCount, setDiscoveredCount] = useState(0);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [selectedObject, setSelectedObject] = useState<string | null>(null);
  const [submitBuffer, setSubmitBuffer] = useState("");
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [waitingForPartner, setWaitingForPartner] = useState(false);

  useEffect(() => {
    if (!room) return;

    const $ = getStateCallbacks(room);
    const pw = room.state.passwordWall;

    $(pw).listen("totalFragments", (v: number) => setTotalFragments(v));
    $(pw).listen("discoveredCount", (v: number) => setDiscoveredCount(v));
    $(pw).listen("vaultOpen", (v: boolean) => setVaultOpen(v));
    $(pw).listen("submitBufferPlayer", (v: string) => {
      setSubmitBuffer(v);
      if (v && v !== room.sessionId) {
        setWaitingForPartner(false);
      }
    });
    $(pw).listen("lastResetReason", (v: string) => {
      if (v) {
        setResetMessage(v === "wrong_password"
          ? "Wrong password! Vault has been reset."
          : "Submission timed out. Try again."
        );
        setWaitingForPartner(false);
        setPassword("");
        setTimeout(() => setResetMessage(null), 4000);
      }
    });

    $(pw).discoveredFragments.onAdd((_value: boolean, key: string) => {
      setDiscoveredIds(prev => new Set([...prev, key]));
    });

    room.onMessage(ServerEvent.FRAGMENT_DISCOVERED, (data: FragmentDiscoveredEvent) => {
      setFragments(prev => {
        if (prev.some(f => f.id === data.fragmentId)) return prev;
        return [...prev, { id: data.fragmentId, content: data.content, discoveredBy: data.discoveredBy }];
      });
    });

    room.onMessage(ServerEvent.VAULT_RESET, (data: VaultResetEvent) => {
      setResetMessage(data.message);
      setWaitingForPartner(false);
      setPassword("");
      setTimeout(() => setResetMessage(null), 4000);
    });
  }, [room]);

  const handleInteract = (objectId: string) => {
    if (!room) return;
    setSelectedObject(objectId);
    room.send(MessageType.INTERACT_OBJECT, { objectId });
  };

  const handleSubmitPassword = () => {
    if (!room || !password.trim()) return;
    room.send(MessageType.SUBMIT_PASSWORD, { password: password.trim() });
    setWaitingForPartner(true);
  };

  const allFound = discoveredCount >= totalFragments;

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>Password Wall</h2>
        <p style={styles.subtitle}>
          Search the office for password fragments hidden in objects.
          Both players must submit the same password simultaneously.
        </p>
        <div style={styles.fragmentCounter}>
          <span style={styles.fragmentLabel}>FRAGMENTS</span>
          <span style={styles.fragmentValue}>
            {discoveredCount} / {totalFragments}
          </span>
        </div>
      </div>

      <div style={styles.content}>
        {!allFound ? (
          <>
            <div style={styles.grid}>
              {GRID_OBJECTS.map(obj => {
                const hasFragment = discoveredIds.has(obj.id);
                return (
                  <button
                    key={obj.id}
                    style={{
                      ...styles.gridItem,
                      ...(selectedObject === obj.id ? styles.gridItemSelected : {}),
                      ...(hasFragment ? styles.gridItemFound : {}),
                    }}
                    onClick={() => handleInteract(obj.id)}
                  >
                    <span style={styles.objIcon}>{hasFragment ? "[*]" : obj.icon}</span>
                    <span style={styles.objLabel}>{obj.label}</span>
                    {hasFragment && <span style={styles.foundTag}>FOUND</span>}
                  </button>
                );
              })}
            </div>

            {fragments.length > 0 && (
              <div style={styles.fragmentList}>
                <h3 style={styles.sectionTitle}>Discovered Fragments</h3>
                {fragments.map(f => (
                  <div key={f.id} style={styles.fragmentCard}>
                    <code style={styles.fragmentContent}>{f.content}</code>
                    <span style={styles.fragmentBy}>Found by {f.discoveredBy}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div style={styles.vaultSection}>
            <div style={styles.vaultCard}>
              <h3 style={styles.vaultTitle}>VAULT ACCESS</h3>
              <p style={styles.vaultDesc}>
                All fragments found! Combine them to form the password.
                Both team members must submit at the same time.
              </p>

              <div style={styles.fragmentList}>
                <h4 style={styles.sectionTitle}>Your Fragments</h4>
                {fragments.map(f => (
                  <div key={f.id} style={styles.fragmentCard}>
                    <code style={styles.fragmentContent}>{f.content}</code>
                  </div>
                ))}
              </div>

              <div style={styles.passwordInput}>
                <input
                  type="text"
                  placeholder="Enter combined password..."
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={styles.input}
                  disabled={waitingForPartner}
                />
                <button
                  className="primary"
                  onClick={handleSubmitPassword}
                  disabled={!password.trim() || waitingForPartner}
                  style={styles.submitBtn}
                >
                  {waitingForPartner ? "Waiting..." : "Submit Password"}
                </button>
              </div>

              {waitingForPartner && (
                <p style={styles.waitingMsg}>
                  Waiting for second player to submit...
                </p>
              )}

              {submitBuffer && submitBuffer !== room?.sessionId && (
                <p style={styles.partnerSubmitted}>
                  Your partner has submitted! Enter the password and submit quickly.
                </p>
              )}
            </div>
          </div>
        )}

        {resetMessage && (
          <div style={styles.resetBanner} className="animate-fade-in">
            {resetMessage}
          </div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    overflow: "hidden",
  },
  header: {
    padding: "16px 20px",
    borderBottom: "1px solid var(--border-color)",
    background: "var(--bg-secondary)",
    position: "relative",
  },
  title: {
    fontSize: "18px",
    color: "var(--accent-cyan)",
    marginBottom: "4px",
  },
  subtitle: {
    fontSize: "12px",
    color: "var(--text-muted)",
    maxWidth: "500px",
  },
  fragmentCounter: {
    position: "absolute",
    top: "16px",
    right: "20px",
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    gap: "2px",
  },
  fragmentLabel: {
    fontSize: "10px",
    color: "var(--text-muted)",
    letterSpacing: "1px",
  },
  fragmentValue: {
    fontSize: "20px",
    fontWeight: 700,
    color: "var(--accent-green)",
    fontVariantNumeric: "tabular-nums",
  },
  content: {
    flex: 1,
    overflow: "auto",
    padding: "20px",
    position: "relative",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "12px",
    maxWidth: "600px",
    margin: "0 auto",
  },
  gridItem: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
    padding: "20px 12px",
    background: "var(--bg-surface)",
    border: "1px solid var(--border-color)",
    borderRadius: "6px",
    cursor: "pointer",
    transition: "all 0.2s ease",
    position: "relative",
  },
  gridItemSelected: {
    borderColor: "var(--accent-cyan)",
    boxShadow: "var(--glow-cyan)",
  },
  gridItemFound: {
    borderColor: "var(--accent-green)",
    background: "rgba(0, 255, 136, 0.05)",
  },
  objIcon: {
    fontSize: "24px",
    color: "var(--text-secondary)",
  },
  objLabel: {
    fontSize: "11px",
    color: "var(--text-secondary)",
    textAlign: "center",
  },
  foundTag: {
    position: "absolute",
    top: "6px",
    right: "6px",
    fontSize: "8px",
    padding: "2px 4px",
    borderRadius: "2px",
    background: "rgba(0, 255, 136, 0.2)",
    color: "var(--accent-green)",
    fontWeight: 700,
    letterSpacing: "0.5px",
  },
  fragmentList: {
    marginTop: "24px",
  },
  sectionTitle: {
    fontSize: "12px",
    color: "var(--text-muted)",
    textTransform: "uppercase",
    letterSpacing: "1px",
    marginBottom: "10px",
  },
  fragmentCard: {
    padding: "10px 14px",
    background: "var(--bg-surface)",
    border: "1px solid var(--accent-green)",
    borderRadius: "4px",
    marginBottom: "8px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  fragmentContent: {
    fontSize: "16px",
    color: "var(--accent-green)",
    fontWeight: 600,
    letterSpacing: "2px",
  },
  fragmentBy: {
    fontSize: "11px",
    color: "var(--text-muted)",
  },
  vaultSection: {
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    paddingTop: "20px",
  },
  vaultCard: {
    maxWidth: "480px",
    width: "100%",
    background: "var(--bg-secondary)",
    border: "1px solid var(--accent-cyan)",
    borderRadius: "8px",
    padding: "28px",
  },
  vaultTitle: {
    fontSize: "22px",
    color: "var(--accent-cyan)",
    textAlign: "center",
    letterSpacing: "4px",
    marginBottom: "12px",
  },
  vaultDesc: {
    fontSize: "13px",
    color: "var(--text-secondary)",
    textAlign: "center",
    marginBottom: "20px",
    lineHeight: "1.5",
  },
  passwordInput: {
    display: "flex",
    gap: "8px",
    marginTop: "20px",
  },
  input: {
    flex: 1,
    fontSize: "16px",
    padding: "12px",
    letterSpacing: "2px",
    textTransform: "uppercase",
  },
  submitBtn: {
    padding: "12px 20px",
    whiteSpace: "nowrap",
  },
  waitingMsg: {
    textAlign: "center",
    color: "var(--accent-orange)",
    fontSize: "13px",
    marginTop: "12px",
    fontStyle: "italic",
  },
  partnerSubmitted: {
    textAlign: "center",
    color: "var(--accent-green)",
    fontSize: "13px",
    marginTop: "12px",
    fontWeight: 600,
  },
  resetBanner: {
    position: "absolute",
    bottom: "20px",
    left: "50%",
    transform: "translateX(-50%)",
    background: "rgba(255, 51, 68, 0.15)",
    border: "1px solid var(--accent-red)",
    color: "var(--accent-red)",
    padding: "12px 24px",
    borderRadius: "6px",
    fontSize: "14px",
    fontWeight: 600,
  },
};
