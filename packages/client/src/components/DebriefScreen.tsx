import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useGame } from "../contexts/GameContext";
import { PuzzleId } from "@cybercade/shared";

interface PuzzleResult {
  id: string;
  status: string;
  startedAt: number;
  solvedAt: number;
  attempts: number;
  hintsRevealed: number;
}

const SECURITY_LESSONS: Record<string, { title: string; lesson: string }> = {
  [PuzzleId.SUSPICIOUS_INBOX]: {
    title: "Phishing Awareness",
    lesson: "Always verify sender addresses, hover over links before clicking, and be suspicious of urgent requests. Phishing emails often impersonate trusted contacts and create false urgency. Check for subtle misspellings in domain names.",
  },
  [PuzzleId.PASSWORD_WALL]: {
    title: "Password Security",
    lesson: "Strong passwords combine length, complexity, and uniqueness. Never reuse passwords across services. Use a password manager, enable MFA where possible, and never write passwords on sticky notes in the office.",
  },
  [PuzzleId.OFFICE_SEARCH]: {
    title: "Physical Security",
    lesson: "Sensitive information can be found in physical spaces -- on whiteboards, in unlocked drawers, or in trash bins. Practice clean desk policies and securely dispose of documents containing sensitive data.",
  },
  [PuzzleId.INCIDENT_TIMELINE]: {
    title: "Incident Response",
    lesson: "Understanding the timeline of a security incident is crucial for effective response. Document everything, establish clear communication channels, and follow your incident response plan systematically.",
  },
  [PuzzleId.RESPONSE_ROOM]: {
    title: "Security Operations",
    lesson: "A coordinated response is essential when handling security incidents. Ensure your team knows their roles, follows established procedures, and communicates clearly throughout the process.",
  },
};

export function DebriefScreen() {
  const { room, disconnect } = useGame();
  const navigate = useNavigate();

  const [gameStatus, setGameStatus] = useState("");
  const [teamScore, setTeamScore] = useState(0);
  const [puzzleResults, setPuzzleResults] = useState<PuzzleResult[]>([]);

  useEffect(() => {
    if (!room) {
      navigate("/");
      return;
    }

    setGameStatus(room.state.status);
    setTeamScore(room.state.teamScore);

    const results: PuzzleResult[] = [];
    room.state.puzzles.forEach((puzzle: any) => {
      results.push({
        id: puzzle.id,
        status: puzzle.status,
        startedAt: puzzle.startedAt,
        solvedAt: puzzle.solvedAt,
        attempts: puzzle.attempts,
        hintsRevealed: puzzle.hintsRevealed,
      });
    });
    setPuzzleResults(results);
  }, [room, navigate]);

  const handlePlayAgain = () => {
    disconnect();
    navigate("/");
  };

  const escaped = gameStatus === "escaped";

  const formatDuration = (start: number, end: number) => {
    if (!start || !end) return "--";
    const seconds = Math.floor((end - start) / 1000);
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={{
          ...styles.title,
          color: escaped ? "var(--accent-green)" : "var(--accent-red)",
        }}>
          {escaped ? "MISSION COMPLETE" : "MISSION FAILED"}
        </h1>
        <p style={styles.subtitle}>
          {escaped
            ? "Your team successfully contained the breach."
            : "Time ran out. The breach was not contained."
          }
        </p>
        <div style={styles.scoreDisplay}>
          <span style={styles.scoreLabel}>TEAM SCORE</span>
          <span style={styles.scoreValue}>{teamScore}</span>
        </div>
      </div>

      <div style={styles.results}>
        <h2 style={styles.sectionTitle}>Puzzle Results</h2>
        <div style={styles.puzzleGrid}>
          {puzzleResults.map(puzzle => {
            const lesson = SECURITY_LESSONS[puzzle.id];
            const solved = puzzle.status === "solved";
            return (
              <div key={puzzle.id} style={styles.puzzleCard}>
                <div style={styles.puzzleHeader}>
                  <span style={{
                    ...styles.statusIndicator,
                    background: solved ? "var(--accent-green)" : "var(--text-muted)",
                  }} />
                  <h3 style={styles.puzzleName}>{getPuzzleLabel(puzzle.id)}</h3>
                  <span style={{
                    ...styles.statusBadge,
                    color: solved ? "var(--accent-green)" : "var(--text-muted)",
                  }}>
                    {solved ? "SOLVED" : puzzle.status === "active" ? "INCOMPLETE" : "LOCKED"}
                  </span>
                </div>

                {solved && (
                  <div style={styles.stats}>
                    <div style={styles.stat}>
                      <span style={styles.statLabel}>Time</span>
                      <span style={styles.statValue}>
                        {formatDuration(puzzle.startedAt, puzzle.solvedAt)}
                      </span>
                    </div>
                    <div style={styles.stat}>
                      <span style={styles.statLabel}>Attempts</span>
                      <span style={styles.statValue}>{puzzle.attempts}</span>
                    </div>
                    <div style={styles.stat}>
                      <span style={styles.statLabel}>Hints</span>
                      <span style={styles.statValue}>{puzzle.hintsRevealed}</span>
                    </div>
                  </div>
                )}

                {lesson && (
                  <div style={styles.lessonBox}>
                    <h4 style={styles.lessonTitle}>{lesson.title}</h4>
                    <p style={styles.lessonText}>{lesson.lesson}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div style={styles.footer}>
        <button className="primary" onClick={handlePlayAgain} style={styles.playAgainBtn}>
          Play Again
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
  container: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "40px 20px",
  },
  header: {
    textAlign: "center",
    marginBottom: "40px",
  },
  title: {
    fontSize: "36px",
    fontWeight: 700,
    letterSpacing: "6px",
    marginBottom: "12px",
  },
  subtitle: {
    fontSize: "14px",
    color: "var(--text-secondary)",
    marginBottom: "24px",
  },
  scoreDisplay: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
  },
  scoreLabel: {
    fontSize: "10px",
    color: "var(--text-muted)",
    letterSpacing: "2px",
  },
  scoreValue: {
    fontSize: "48px",
    fontWeight: 700,
    color: "var(--accent-cyan)",
    fontVariantNumeric: "tabular-nums",
  },
  results: {
    width: "100%",
    maxWidth: "800px",
    marginBottom: "40px",
  },
  sectionTitle: {
    fontSize: "14px",
    color: "var(--text-secondary)",
    textTransform: "uppercase",
    letterSpacing: "2px",
    marginBottom: "16px",
  },
  puzzleGrid: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  puzzleCard: {
    background: "var(--bg-secondary)",
    border: "1px solid var(--border-color)",
    borderRadius: "8px",
    padding: "20px",
  },
  puzzleHeader: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "12px",
  },
  statusIndicator: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    flexShrink: 0,
  },
  puzzleName: {
    fontSize: "16px",
    flex: 1,
  },
  statusBadge: {
    fontSize: "10px",
    fontWeight: 600,
    letterSpacing: "1px",
  },
  stats: {
    display: "flex",
    gap: "24px",
    padding: "10px 16px",
    background: "var(--bg-surface)",
    borderRadius: "4px",
    marginBottom: "12px",
  },
  stat: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  statLabel: {
    fontSize: "10px",
    color: "var(--text-muted)",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
  },
  statValue: {
    fontSize: "14px",
    fontWeight: 600,
    color: "var(--text-primary)",
    fontVariantNumeric: "tabular-nums",
  },
  lessonBox: {
    padding: "12px 16px",
    background: "rgba(0, 255, 204, 0.05)",
    border: "1px solid rgba(0, 255, 204, 0.15)",
    borderRadius: "4px",
  },
  lessonTitle: {
    fontSize: "12px",
    color: "var(--accent-cyan)",
    textTransform: "uppercase",
    letterSpacing: "1px",
    marginBottom: "6px",
  },
  lessonText: {
    fontSize: "13px",
    color: "var(--text-secondary)",
    lineHeight: "1.6",
  },
  footer: {
    textAlign: "center",
  },
  playAgainBtn: {
    padding: "14px 40px",
    fontSize: "16px",
    letterSpacing: "2px",
  },
};
