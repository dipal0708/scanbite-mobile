export function bodyMeterScale(today: number | null, next: number | null, showNext: boolean) {
  if (today === null || next === null) return null;
  const max = Math.max(today, next, 1);
  return { initial: today / max, target: (showNext ? next : today) / max };
}

export const bodyAnimationDuration = (reducedMotion: boolean) => (reducedMotion ? 0 : 650);

export function bodyOverviewValues(
  today: number | null,
  withItem: number | null,
  reference: number | null,
) {
  if (today === null || withItem === null) {
    return {
      known: false as const,
      todayPercent: null,
      withItemPercent: null,
      referencePercent: null,
    };
  }
  const max = Math.max(today, withItem, 1);
  return {
    known: true as const,
    todayPercent: (today / max) * 100,
    withItemPercent: (withItem / max) * 100,
    referencePercent:
      reference !== null && reference > 0 ? Math.round((withItem / reference) * 100) : null,
  };
}
