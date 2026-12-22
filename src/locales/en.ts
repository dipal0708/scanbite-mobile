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
  factsTitle: 'Pros and things to consider',
  pros: 'Nutrients this portion provides',
  considerations: 'Amounts to keep in mind',
  provides: (amount: string, nutrient: string) => `Provides ${amount} ${nutrient.toLowerCase()}.`,
  contains: (amount: string, nutrient: string) => `Contains ${amount} ${nutrient.toLowerCase()}.`,
  noPositiveFacts: 'No positive nutrient amounts are available on this label.',
  noConsiderationFacts: 'No listed amounts are available for these nutrients.',
  estimateNote: 'Photo estimate. Check the package label for exact amounts.',
  liverContextTitle: 'Fatty liver: general information',
  liverContext:
    'NIDDK says researchers are studying whether diets high in fructose may increase fatty-liver risk. Sugar amounts on a label do not identify fructose. This scan cannot say that this food will cause fatty liver or predict your personal risk.',
  healthSource: 'NIDDK: Symptoms and causes of NAFLD/NASH',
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
      addedSugar: 'Added sugar',
      saturatedFat: 'Saturated fat',
      fiber: 'Fibre',
      protein: 'Protein',
      calcium: 'Calcium',
      iron: 'Iron',
      potassium: 'Potassium',
      vitaminC: 'Vitamin C',
      vitaminD: 'Vitamin D',
    })[
      key as
        | 'sodium'
        | 'sugar'
        | 'addedSugar'
        | 'saturatedFat'
        | 'fiber'
        | 'protein'
        | 'calcium'
        | 'iron'
        | 'potassium'
        | 'vitaminC'
        | 'vitaminD'
    ] ?? key,
};
