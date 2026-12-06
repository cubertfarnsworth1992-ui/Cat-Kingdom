export function goldForStreak(streak: number): number {
  if (streak < 1) return 0;
  return Math.min(10, 3 + Math.floor((streak - 1) / 2));
}

export function levelForCorrectAnswers(totalCorrect: number): number {
  return Math.max(1, Math.floor(totalCorrect / 10) + 1);
}
