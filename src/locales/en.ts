export const bodyGraphCopy = {
  title: 'Your day and this food',
  intro: 'Explore what is in your confirmed diary and what this portion would add.',
  overviewTitle: 'What changes if you eat this?',
  overviewHint:
    'Each line shows your confirmed amount today, then the amount with this item added.',
  adds: (amount: string) => `This item adds ${amount}.`,
  afterItem: 'With this item',
  todayAmount: 'Today',
  detailSelect: 'Select a body area below for more detail.',
  svgTitle: 'Body areas with nutrition information',
  today: 'Today',
  todayPlus: 'Today + this item',
  itemAmount: (amount: string, nutrient: string) =>
    `This portion adds ${amount} of ${nutrient.toLowerCase()}.`,
  unknownItem: (nutrient: string) =>
    `The amount of ${nutrient.toLowerCase()} is not available on this label.`,
  showArea: (label: string) => `Show ${label} information`,
  unknown: 'Unknown',
  comparisonUnavailable: 'Comparison unavailable because a nutrient amount is unknown.',
  comparisonLabel: (today: string, next: string) =>
    `Bar compares Today ${today} and If you eat this ${next}. It is not a daily limit.`,
  comparisonHint: 'Bar compares these two amounts only; it is not a daily limit.',
  noConfirmedIntake: 'No confirmed intake today.',
  partialIntake: 'Some diary entries do not include this nutrient.',
  ifEatenAmount: (amount: string) => `If you eat this: ${amount} from this item.`,
  noReference: 'Daily reference not available for this age and market.',
  source: 'Source',
  dailyReference: 'Daily reference',
  dailyShare: (percent: number, reference: string) => `${percent}% of the ${reference}.`,
  shareIsNotOrganEffect:
    'This is a nutrient share of a daily reference, not a percentage of the organ affected.',
  readAloud: 'Read aloud',
  readAloudHint: 'Uses your phone’s screen reader voice.',
  replay: 'Replay animation',
  education: 'Education only. This graph does not diagnose or predict health effects.',
  calculate: 'Calculate nutrition and body preview',
  marker: { heart: 'Heart', teeth: 'Teeth', gut: 'Gut', muscles: 'Muscles', bones: 'Bones' },
  nutrientName: (key: string) =>
    ({
      sodium: 'Sodium',
      sugar: 'Sugar',
      fiber: 'Fibre',
      protein: 'Protein',
      calcium: 'Calcium',
    })[key as 'sodium' | 'sugar' | 'fiber' | 'protein' | 'calcium'] ?? key,
};
