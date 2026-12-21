export function bodyMeterScale(today: number | null, next: number | null, showNext: boolean) {
  if (today === null || next === null) return null;
  const max = Math.max(today, next, 1);
  return { initial: today / max, target: (showNext ? next : today) / max };
}

export const bodyAnimationDuration = (reducedMotion: boolean) => (reducedMotion ? 0 : 650);
