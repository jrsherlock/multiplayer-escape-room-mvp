export const MAX_PLAYERS = 6;
export const MIN_PLAYERS = 2;
export const TIMER_DURATION_MS = 30 * 60 * 1000; // 30 minutes
export const MAX_CHAT_LENGTH = 280;
export const ROOM_CODE_LENGTH = 6;
export const RECONNECT_TIMEOUT_S = 60;
export const HINT_AUTO_NUDGE_DELAY_MS = 90 * 1000; // 90 seconds
export const SIMULTANEOUS_SUBMIT_WINDOW_MS = 3000; // 3 seconds for Password Wall

// Scoring
export const PUZZLE_BASE_SCORE = 200;
export const PUZZLE_SPEED_BONUS_MAX = 100;
export const PUZZLE_ACCURACY_BONUS_MAX = 100;
export const HINT_DIRECTION_PENALTY = 50;
export const HINT_NEAR_SOLUTION_PENALTY = 150;

// Timer thresholds
export const TIMER_WARNING_MS = 10 * 60 * 1000; // 10 min
export const TIMER_URGENT_MS = 5 * 60 * 1000;   // 5 min
export const TIMER_CRITICAL_MS = 1 * 60 * 1000;  // 1 min
