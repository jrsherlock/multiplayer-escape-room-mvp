import React, { useState, useEffect } from "react";
import { useGame } from "../contexts/GameContext";
import { MessageType, ServerEvent, HINT_DIRECTION_PENALTY, HINT_NEAR_SOLUTION_PENALTY } from "@cybercade/shared";
import type { HintRevealedEvent, HintAvailableEvent } from "@cybercade/shared";

interface RevealedHint {
  puzzleId: string;
  tier: number;
  hint: string;
  pointCost: number;
}

export function HintPanel({ currentPuzzleId }: { currentPuzzleId: string }) {
  const { room } = useGame();
  const [hints, setHints] = useState<RevealedHint[]>([]);
  const [hintAvailable, setHintAvailable] = useState<HintAvailableEvent | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!room) return;

    room.onMessage(ServerEvent.HINT_AVAILABLE, (data: HintAvailableEvent) => {
      if (data.puzzleId === currentPuzzleId) {
        setHintAvailable(data);
      }
    });

    room.onMessage(ServerEvent.HINT_REVEALED, (data: HintRevealedEvent) => {
      setHints(prev => [...prev, data]);
      setHintAvailable(null);
    });
  }, [room, currentPuzzleId]);

  const requestHint = () => {
    if (!room) return;
    room.send(MessageType.REQUEST_HINT, { puzzleId: currentPuzzleId });
  };

  const getNextCost = () => {
    const revealed = hints.filter(h => h.puzzleId === currentPuzzleId).length;
    if (revealed === 0) return 0; // nudge is free
    if (revealed === 1) return HINT_DIRECTION_PENALTY;
    return HINT_NEAR_SOLUTION_PENALTY;
  };

  const puzzleHints = hints.filter(h => h.puzzleId === currentPuzzleId);

  return (
    <div style={styles.container}>
      <button
        style={styles.toggleBtn}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? "Hide Hints" : "Need a Hint?"}
        {puzzleHints.length > 0 && (
          <span style={styles.badge}>{puzzleHints.length}</span>
        )}
      </button>

      {expanded && (
        <div style={styles.panel}>
          {puzzleHints.length > 0 && (
            <div style={styles.hintList}>
              {puzzleHints.map((h, i) => (
                <div key={i} style={styles.hint}>
                  <span style={styles.hintTier}>
                    {h.tier === 0 ? "Nudge" : h.tier === 1 ? "Direction" : "Near Solution"}
                  </span>
                  <p style={styles.hintText}>{h.hint}</p>
                  {h.pointCost > 0 && (
                    <span style={styles.hintCost}>-{h.pointCost} pts</span>
                  )}
                </div>
              ))}
            </div>
          )}

          {puzzleHints.length < 3 && (
            <div style={styles.requestSection}>
              {getNextCost() > 0 ? (
                <p style={styles.costWarning}>
                  Next hint costs {getNextCost()} points
                </p>
              ) : (
                <p style={styles.freeHint}>First hint is free!</p>
              )}
              <button className="primary" onClick={requestHint} style={styles.requestBtn}>
                Request Hint
              </button>
            </div>
          )}

          {hintAvailable && (
            <div style={styles.availableNotice}>
              A hint is available! Click "Request Hint" to reveal it.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: "relative",
  },
  toggleBtn: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "8px 16px",
    fontSize: "12px",
    textTransform: "uppercase",
    letterSpacing: "1px",
  },
  badge: {
    background: "var(--accent-cyan)",
    color: "var(--bg-primary)",
    fontSize: "10px",
    fontWeight: 700,
    padding: "1px 6px",
    borderRadius: "10px",
  },
  panel: {
    position: "absolute",
    bottom: "100%",
    right: 0,
    width: "320px",
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "8px",
    padding: "16px",
    marginBottom: "8px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    zIndex: 100,
  },
  hintList: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  hint: {
    padding: "10px",
    background: "var(--bg-surface)",
    borderRadius: "4px",
    borderLeft: "3px solid var(--accent-cyan)",
  },
  hintTier: {
    fontSize: "10px",
    color: "var(--accent-cyan)",
    textTransform: "uppercase",
    letterSpacing: "1px",
    fontWeight: 600,
  },
  hintText: {
    fontSize: "13px",
    marginTop: "4px",
    lineHeight: "1.4",
  },
  hintCost: {
    fontSize: "11px",
    color: "var(--accent-red)",
    marginTop: "4px",
    display: "block",
  },
  requestSection: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    alignItems: "center",
  },
  costWarning: {
    fontSize: "12px",
    color: "var(--accent-orange)",
    textAlign: "center",
  },
  freeHint: {
    fontSize: "12px",
    color: "var(--accent-green)",
    textAlign: "center",
  },
  requestBtn: {
    width: "100%",
    padding: "10px",
  },
  availableNotice: {
    fontSize: "12px",
    color: "var(--accent-green)",
    textAlign: "center",
    padding: "8px",
    background: "rgba(0, 255, 136, 0.08)",
    borderRadius: "4px",
  },
};
