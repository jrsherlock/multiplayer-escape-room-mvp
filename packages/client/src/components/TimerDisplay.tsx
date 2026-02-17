import React, { useState, useEffect } from "react";
import { getStateCallbacks } from "colyseus.js";
import { useGame } from "../contexts/GameContext";
import { TIMER_WARNING_MS, TIMER_URGENT_MS, TIMER_CRITICAL_MS } from "@cybercade/shared";

export function TimerDisplay() {
  const { room } = useGame();
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [timerEnd, setTimerEnd] = useState(0);

  useEffect(() => {
    if (!room) return;

    const $ = getStateCallbacks(room);

    $(room.state).listen("timerEnd", (value: number) => {
      setTimerEnd(value);
    });
  }, [room]);

  useEffect(() => {
    if (!timerEnd) {
      setTimeLeft(null);
      return;
    }

    const tick = () => {
      const remaining = Math.max(0, timerEnd - Date.now());
      setTimeLeft(remaining);
    };

    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [timerEnd]);

  if (timeLeft === null) return null;

  const minutes = Math.floor(timeLeft / 60000);
  const seconds = Math.floor((timeLeft % 60000) / 1000);
  const display = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  let color = "var(--text-primary)";
  let shouldPulse = false;

  if (timeLeft <= TIMER_CRITICAL_MS) {
    color = "var(--accent-red)";
    shouldPulse = true;
  } else if (timeLeft <= TIMER_URGENT_MS) {
    color = "var(--accent-orange)";
  } else if (timeLeft <= TIMER_WARNING_MS) {
    color = "var(--accent-orange)";
  }

  return (
    <div style={styles.container}>
      <span style={styles.label}>TIME REMAINING</span>
      <span
        style={{ ...styles.timer, color }}
        className={shouldPulse ? "pulse" : undefined}
      >
        {display}
      </span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "8px 16px",
    background: "var(--bg-secondary)",
    borderBottom: "1px solid var(--border-color)",
  },
  label: {
    fontSize: "10px",
    color: "var(--text-muted)",
    letterSpacing: "2px",
    textTransform: "uppercase",
  },
  timer: {
    fontSize: "24px",
    fontWeight: 700,
    letterSpacing: "3px",
    fontVariantNumeric: "tabular-nums",
  },
};
