import {
  PUZZLE_BASE_SCORE,
  PUZZLE_SPEED_BONUS_MAX,
  PUZZLE_ACCURACY_BONUS_MAX,
  HINT_DIRECTION_PENALTY,
  HINT_NEAR_SOLUTION_PENALTY,
} from "@cybercade/shared";

export interface PuzzleScoreInput {
  solved: boolean;
  timeToSolveMs: number;
  maxTimeMs: number;
  attempts: number;
  hintsUsed: number;
}

export function calculatePuzzleScore(input: PuzzleScoreInput): number {
  if (!input.solved) return 0;

  let score = PUZZLE_BASE_SCORE;

  // Speed bonus: linear scale, full bonus if solved in <25% of max time
  const timeRatio = input.timeToSolveMs / input.maxTimeMs;
  const speedBonus = Math.round(PUZZLE_SPEED_BONUS_MAX * Math.max(0, 1 - timeRatio * 2));
  score += speedBonus;

  // Accuracy bonus: full bonus for first try, decreasing
  const accuracyBonus = Math.round(
    PUZZLE_ACCURACY_BONUS_MAX * Math.max(0, 1 - (input.attempts - 1) * 0.25)
  );
  score += accuracyBonus;

  // Hint penalties
  if (input.hintsUsed >= 2) score -= HINT_DIRECTION_PENALTY;
  if (input.hintsUsed >= 3) score -= HINT_NEAR_SOLUTION_PENALTY;

  return Math.max(0, score);
}
