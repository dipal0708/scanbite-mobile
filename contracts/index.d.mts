export type Diet = 'none' | 'vegetarian' | 'vegan';
export type Goal = 'addedSugar' | 'sodium' | 'fiber' | 'protein';
export type Nutrition = {
  key: string;
  value: number;
  unit: string;
  basis: string;
  source?: string;
};
export type Catalog = {
  name: string;
  brand?: string;
  imageUrl?: string;
  category?: string;
  barcode?: string;
  ingredients?: string | null;
  nutrition: Nutrition[];
  source: string;
  retrievedAt: string | Date;
  market?: string;
};
export type Scan = { barcode: string; diet: Diet; label: string };
export type Analysis = {
  healthScore?: number;
  assessment?: { method: string; positives: string[]; concerns: string[]; limitations: string[] };
  ingredients?: {
    additives: string[];
    sweeteners: string[];
    preservatives: string[];
    allergens: string[];
    vegetarian: string;
    vegan: string;
  };
  market: string;
  rulesVersion: string;
  diet: { fit: string; evidence: { packageIngredients?: string; catalogIngredients?: string } };
  findings: (Omit<Nutrition, 'value'> & {
    value: number | null;
    status: string;
    evidence: Nutrition[];
  })[];
  nutrition: Nutrition[];
};
export type Swap = {
  nutrition?: Nutrition[];
  imageUrl?: string;
  name: string;
  barcode?: string;
  from: Nutrition;
  to: Nutrition;
  source?: string;
  retrievedAt?: string | Date;
  explanation?: string;
  improvement: number;
};
export type BodyAmount = {
  value: number | null;
  status: 'known' | 'partial' | 'unknown' | 'no_confirmed_intake';
  reason?: string;
  source?: string[];
  sources?: string[];
  missingEntries?: number;
};
export type BodyPreviewNutrient = {
  key: string;
  unit: string;
  role: 'limit' | 'target' | 'informational';
  item: BodyAmount;
  today: BodyAmount;
  ifEaten: BodyAmount;
  comparison: { referencePercent: number | null; status: 'known' | 'unknown'; reason?: string };
  reference: {
    value: number | null;
    unit: string;
    period: 'day';
    role: 'limit' | 'target' | 'informational';
    status: 'known' | 'unknown';
    reason?: string;
    ageGroup: string | null;
    market: string;
    source: { name: string; url: string } | null;
  };
};
export type BodyPreview = {
  date: string;
  replacedDiaryId?: string | null;
  item: { name: string; amount: number; unit: string; estimated: boolean };
  nutrients: BodyPreviewNutrient[];
  bodyAreas: {
    nutrient: string;
    area: 'heart' | 'teeth' | 'gut' | 'muscles' | 'bones';
    label: string;
    sentence: string;
    nuance?: string;
    source: { name: string; url: string };
  }[];
  bodyContentNeedsExpertReview: true;
};
export const sample: Scan;
export const goals: Record<Goal, string>;
export function validBarcode(code: string): boolean;
