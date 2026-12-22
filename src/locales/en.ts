export const bodyGraphCopy = {
  title: 'Your day and this food',
  intro: 'Explore what is in your confirmed diary and what this portion would add.',
  editIntro:
    'This preview leaves out the saved entry being edited, then adds the changed portion once.',
  overviewTitle: 'What changes if you eat this?',
  overviewHint:
    'Each line shows your confirmed amount today, then the amount with this item added.',
  editOverviewHint:
    'Today excludes the saved entry being edited. The second amount adds the changed portion once.',
  todayExcludingEntry: 'Today · excluding this entry',
  noOtherConfirmedIntake: 'No other confirmed intake for this day.',
  editPreviewNeedsApi:
    'The diary edit preview needs the latest API update. The saved diary entry has not changed.',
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
  showPart: (name: string) => `Show ${name} information`,
  parts: {
    brain: {
      name: 'Brain',
      system: 'Nervous system',
      description:
        'The brain processes information and helps coordinate thought, movement and body functions.',
    },
    teeth: {
      name: 'Teeth',
      system: 'Digestive system',
      description: 'Teeth bite and grind food into smaller pieces before it is swallowed.',
    },
    trachea: {
      name: 'Trachea',
      system: 'Respiratory system',
      description: 'The trachea carries air between the throat and the bronchi.',
    },
    bronchi: {
      name: 'Bronchi',
      system: 'Respiratory system',
      description: 'The bronchi carry air from the trachea into the lungs.',
    },
    lungs: {
      name: 'Lungs',
      system: 'Respiratory system',
      description: 'The lungs exchange oxygen and carbon dioxide as you breathe.',
    },
    heart: {
      name: 'Heart',
      system: 'Circulatory system',
      description: 'The heart pumps blood around the body.',
    },
    biceps: {
      name: 'Biceps',
      system: 'Muscular system',
      description: 'The biceps helps bend the elbow and move the forearm.',
    },
    liver: {
      name: 'Liver',
      system: 'Digestive system',
      description: 'The liver processes nutrients and makes bile, which helps digest fats.',
    },
    stomach: {
      name: 'Stomach',
      system: 'Digestive system',
      description:
        'The stomach mixes food with digestive juices and gradually passes it to the small intestine.',
    },
    gallbladder: {
      name: 'Gallbladder',
      system: 'Digestive system',
      description:
        'The gallbladder stores bile made by the liver and releases it during digestion.',
    },
    smallIntestine: {
      name: 'Small intestine',
      system: 'Digestive system',
      description: 'Most nutrients from food are absorbed through the small intestine.',
    },
    largeIntestine: {
      name: 'Large intestine',
      system: 'Digestive system',
      description: 'The large intestine absorbs water and forms stool from remaining material.',
    },
    femur: {
      name: 'Femur',
      system: 'Skeletal system',
      description: 'The femur is the thigh bone. It supports the leg during standing and movement.',
    },
    kneecap: {
      name: 'Kneecap',
      system: 'Skeletal system',
      description: 'The kneecap protects the front of the knee and helps the leg straighten.',
    },
  },
  partSources: {
    brain: {
      name: 'NINDS: Brain Basics',
      url: 'https://www.ninds.nih.gov/health-information/public-education/brain-basics/brain-basics-know-your-brain',
    },
    teeth: {
      name: 'NIDCR: Open Wide and Trek Inside',
      url: 'https://www.nidcr.nih.gov/sites/default/files/2021-04/Open-Wide-and-Trek-Inside.pdf',
    },
    respiratory: {
      name: 'NHLBI: The Respiratory System',
      url: 'https://www.nhlbi.nih.gov/health/lungs/respiratory-system',
    },
    heart: {
      name: 'NHLBI: How the Heart Works',
      url: 'https://www.nhlbi.nih.gov/health/heart',
    },
    digestive: {
      name: 'NIDDK: Your Digestive System and How It Works',
      url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works',
    },
    muscles: {
      name: 'MedlinePlus: Bones, Muscles, and Joints',
      url: 'https://medlineplus.gov/ency/article/004015.htm',
    },
    bones: {
      name: 'MedlinePlus: Anterior Skeletal Anatomy',
      url: 'https://medlineplus.gov/ency/imagepages/9065.htm',
    },
  },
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
