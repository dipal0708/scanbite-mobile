import type { BodyPreview, BodyPreviewNutrient } from '@scanbite/contracts';

export type BodyGraphView = 'today' | 'ifEaten';

export function bodyGraphAmount(nutrient: BodyPreviewNutrient, view: BodyGraphView) {
  return view === 'today' ? nutrient.today : nutrient.ifEaten;
}

export function replacementPreviewReady(
  data: Pick<BodyPreview, 'replacedDiaryId'> | undefined,
  diaryId: string,
) {
  return data?.replacedDiaryId === diaryId;
}

export function bodyMeterScale(today: number | null, next: number | null, showNext: boolean) {
  if (today === null || next === null) return null;
  const max = Math.max(today, next, 1);
  return { initial: today / max, target: (showNext ? next : today) / max };
}

export function bodyFoodFacts(data: BodyPreview) {
  const known = data.nutrients.filter(
    (item) => item.item.status === 'known' && item.item.value !== null && item.item.value > 0,
  );
  return {
    positives: known.filter((item) => item.role === 'target'),
    considerations: known.filter((item) => item.role === 'limit'),
    hasSugar: known.some((item) => item.key === 'sugar' || item.key === 'addedSugar'),
  };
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
