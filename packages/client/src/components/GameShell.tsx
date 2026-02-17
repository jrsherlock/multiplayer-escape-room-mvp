import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getStateCallbacks } from "colyseus.js";
import { useGame } from "../contexts/GameContext";
import { ServerEvent, PuzzleId } from "@cybercade/shared";
import { TimerDisplay } from "./TimerDisplay";
import { ChatPanel } from "./ChatPanel";
import { HintPanel } from "./HintPanel";
import { InboxPuzzle } from "./puzzles/InboxPuzzle";
import { PasswordWallPuzzle } from "./puzzles/PasswordWallPuzzle";

interface PuzzleInfo {
  id: string;
  status: string;
}

export function GameShell() {
  const { room, isConnected, roomCode } = useGame();
  const navigate = useNavigate();

  const [gameStatus, setGameStatus] = useState("briefing");
  const [currentPuzzleIndex, setCurrentPuzzleIndex] = useState(0);
  const [puzzles, setPuzzles] = useState<PuzzleInfo[]>([]);
  const [teamScore, setTeamScore] = useState(0);
  const [showBriefing, setShowBriefing] = useState(true);
  const [solvedNotice, setSolvedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isConnected) {
      navigate("/");
      return;
    }
  }, [isConnected, navigate]);

  useEffect(() => {
    if (!room) return;

    const $ = getStateCallbacks(room);

    $(room.state).listen("status", (value: string) => {
      setGameStatus(value);
      if (value === "escaped" || value === "timeout") {
        navigate("/debrief");
      }
    });

    $(room.state).listen("currentPuzzleIndex", (value: number) => {
      setCurrentPuzzleIndex(value);
      setSolvedNotice(null);
    });

    $(room.state).listen("teamScore", (value: number) => {
      setTeamScore(value);
    });

    $(room.state).puzzles.onAdd((puzzle: any, index: number) => {
      setPuzzles(prev => {
        const next = [...prev];
        next[index] = { id: puzzle.id, status: puzzle.status };
        return next;
      });

      $(puzzle).listen("status", (val: string) => {
        setPuzzles(prev => prev.map((p, i) => i === index ? { ...p, status: val } : p));
      });
    });

    room.onMessage(ServerEvent.PUZZLE_SOLVED, (data: { puzzleId: string }) => {
      setSolvedNotice(`Puzzle solved: ${getPuzzleLabel(data.puzzleId)}`);
      setTimeout(() => setSolvedNotice(null), 3000);
    });

    room.onMessage(ServerEvent.GAME_OVER, () => {
      navigate("/debrief");
    });
  }, [room, navigate]);

  const currentPuzzle = puzzles[currentPuzzleIndex];
  const currentPuzzleId = currentPuzzle?.id || "";

  const renderPuzzle = () => {
    if (showBriefing && gameStatus === "briefing") {
      return <BriefingScreen onContinue={() => setShowBriefing(false)} />;
    }

    switch (currentPuzzleId) {
      case PuzzleId.SUSPICIOUS_INBOX:
        return <InboxPuzzle />;
      case PuzzleId.PASSWORD_WALL:
        return <PasswordWallPuzzle />;
      default:
        return (
          <div style={styles.placeholder}>
            <h2 style={styles.placeholderTitle}>
              {currentPuzzleId ? getPuzzleLabel(currentPuzzleId) : "Waiting..."}
            </h2>
            <p style={styles.placeholderText}>
              This puzzle is coming soon.
            </p>
          </div>
        );
    }
  };

  return (
    <div style={styles.shell}>
      <div style={styles.topBar}>
        <TimerDisplay />
        <div style={styles.scoreSection}>
          <span style={styles.scoreLabel}>SCORE</span>
          <span style={styles.scoreValue}>{teamScore}</span>
        </div>
        <div style={styles.roomInfo}>
          <span style={styles.roomLabel}>ROOM</span>
          <span style={styles.roomValue}>{roomCode}</span>
        </div>
        <div style={styles.puzzleProgress}>
          {puzzles.map((p, i) => (
            <span
              key={i}
              style={{
                ...styles.progressDot,
                background: p.status === "solved"
                  ? "var(--accent-green)"
                  : i === currentPuzzleIndex
                    ? "var(--accent-cyan)"
                    : "var(--border-color)",
              }}
              title={getPuzzleLabel(p.id)}
            />
          ))}
        </div>
      </div>

      {solvedNotice && (
        <div style={styles.solvedBanner} className="animate-fade-in">
          {solvedNotice}
        </div>
      )}

      <div style={styles.mainArea}>
        <div style={styles.gameArea}>
          {renderPuzzle()}
          <div style={styles.bottomBar}>
            <HintPanel currentPuzzleId={currentPuzzleId} />
          </div>
        </div>
        <div style={styles.chatArea}>
          <ChatPanel />
        </div>
      </div>
    </div>
  );
}

function BriefingScreen({ onContinue }: { onContinue: () => void }) {
  return (
    <div style={briefingStyles.container}>
      <div style={briefingStyles.card}>
        <h1 style={briefingStyles.title}>MISSION BRIEFING</h1>
        <div style={briefingStyles.content}>
          <p>
            A critical security breach has been detected in our network.
            Your team has been assembled to investigate and contain the threat.
          </p>
          <p style={{ marginTop: "12px" }}>
            You have <strong style={{ color: "var(--accent-orange)" }}>30 minutes</strong> to
            work through a series of cybersecurity challenges. Communication is key --
            each team member has access to different information.
          </p>
          <p style={{ marginTop: "12px" }}>
            Work together, share findings, and stop the breach before time runs out.
          </p>
        </div>
        <button className="primary" onClick={onContinue} style={briefingStyles.btn}>
          Begin Investigation
        </button>
      </div>
    </div>
  );
}

function getPuzzleLabel(id: string): string {
  switch (id) {
    case PuzzleId.SUSPICIOUS_INBOX: return "Suspicious Inbox";
    case PuzzleId.PASSWORD_WALL: return "Password Wall";
    case PuzzleId.OFFICE_SEARCH: return "Office Search";
    case PuzzleId.INCIDENT_TIMELINE: return "Incident Timeline";
    case PuzzleId.RESPONSE_ROOM: return "Response Room";
    default: return id;
  }
}

const styles: Record<string, React.CSSProperties> = {
  shell: {
    display: "flex",
    flexDirection: "column",
    height: "100vh",
    overflow: "hidden",
  },
  topBar: {
    display: "flex",
    alignItems: "center",
    gap: "24px",
    padding: "0 16px",
    background: "var(--bg-secondary)",
    borderBottom: "1px solid var(--border-color)",
    flexShrink: 0,
    height: "48px",
  },
  scoreSection: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  scoreLabel: {
    fontSize: "10px",
    color: "var(--text-muted)",
    letterSpacing: "2px",
  },
  scoreValue: {
    fontSize: "18px",
    fontWeight: 700,
    color: "var(--accent-green)",
    fontVariantNumeric: "tabular-nums",
  },
  roomInfo: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginLeft: "auto",
  },
  roomLabel: {
    fontSize: "10px",
    color: "var(--text-muted)",
    letterSpacing: "2px",
  },
  roomValue: {
    fontSize: "13px",
    color: "var(--accent-cyan)",
    letterSpacing: "2px",
    fontWeight: 600,
  },
  puzzleProgress: {
    display: "flex",
    gap: "6px",
    alignItems: "center",
  },
  progressDot: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    transition: "background 0.3s ease",
  },
  solvedBanner: {
    background: "rgba(0, 255, 136, 0.1)",
    border: "1px solid var(--accent-green)",
    color: "var(--accent-green)",
    padding: "10px 20px",
    textAlign: "center",
    fontSize: "14px",
    fontWeight: 600,
    letterSpacing: "1px",
  },
  mainArea: {
    display: "flex",
    flex: 1,
    overflow: "hidden",
  },
  gameArea: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
  chatArea: {
    width: "300px",
    flexShrink: 0,
  },
  bottomBar: {
    display: "flex",
    justifyContent: "flex-end",
    padding: "8px 16px",
    borderTop: "1px solid var(--border-color)",
    background: "var(--bg-secondary)",
    flexShrink: 0,
  },
  placeholder: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    gap: "12px",
    padding: "40px",
  },
  placeholderTitle: {
    fontSize: "24px",
    color: "var(--accent-cyan)",
  },
  placeholderText: {
    color: "var(--text-muted)",
    fontSize: "14px",
  },
};

const briefingStyles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    padding: "40px",
  },
  card: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--accent-cyan)",
    borderRadius: "8px",
    padding: "40px",
    maxWidth: "560px",
    width: "100%",
    textAlign: "center",
  },
  title: {
    fontSize: "28px",
    color: "var(--accent-cyan)",
    letterSpacing: "4px",
    marginBottom: "24px",
  },
  content: {
    fontSize: "14px",
    lineHeight: "1.7",
    color: "var(--text-secondary)",
    textAlign: "left",
    marginBottom: "28px",
  },
  btn: {
    padding: "14px 32px",
    fontSize: "15px",
    letterSpacing: "2px",
  },
};
