export type OrganPartId =
  | 'brain'
  | 'teeth'
  | 'trachea'
  | 'bronchi'
  | 'lungs'
  | 'heart'
  | 'biceps'
  | 'liver'
  | 'stomach'
  | 'gallbladder'
  | 'smallIntestine'
  | 'largeIntestine'
  | 'femur'
  | 'kneecap';

export type OrganPart = {
  id: OrganPartId;
  source: 'brain' | 'teeth' | 'respiratory' | 'digestive' | 'heart' | 'muscles' | 'bones';
  anchor: { x: number; y: number };
  side: 'left' | 'right';
  labelY: number;
  bodyArea?: 'heart' | 'teeth' | 'gut' | 'muscles' | 'bones';
};

// OrganMap.html was not present in this workspace. These fallback coordinates
// are for the local vector figure, not anchors extracted from that reference.
export const organParts: readonly OrganPart[] = [
  { id: 'brain', source: 'brain', anchor: { x: 200, y: 45 }, side: 'left', labelY: 28 },
  {
    id: 'teeth',
    source: 'teeth',
    anchor: { x: 200, y: 76 },
    side: 'right',
    labelY: 28,
    bodyArea: 'teeth',
  },
  { id: 'trachea', source: 'respiratory', anchor: { x: 200, y: 105 }, side: 'right', labelY: 82 },
  { id: 'bronchi', source: 'respiratory', anchor: { x: 188, y: 121 }, side: 'left', labelY: 82 },
  { id: 'lungs', source: 'respiratory', anchor: { x: 229, y: 136 }, side: 'right', labelY: 136 },
  {
    id: 'heart',
    source: 'heart',
    anchor: { x: 200, y: 137 },
    side: 'left',
    labelY: 136,
    bodyArea: 'heart',
  },
  {
    id: 'biceps',
    source: 'muscles',
    anchor: { x: 150, y: 136 },
    side: 'left',
    labelY: 190,
    bodyArea: 'muscles',
  },
  { id: 'liver', source: 'digestive', anchor: { x: 216, y: 162 }, side: 'right', labelY: 190 },
  {
    id: 'stomach',
    source: 'digestive',
    anchor: { x: 190, y: 169 },
    side: 'left',
    labelY: 244,
    bodyArea: 'gut',
  },
  {
    id: 'gallbladder',
    source: 'digestive',
    anchor: { x: 219, y: 177 },
    side: 'right',
    labelY: 244,
  },
  {
    id: 'smallIntestine',
    source: 'digestive',
    anchor: { x: 196, y: 190 },
    side: 'left',
    labelY: 298,
    bodyArea: 'gut',
  },
  {
    id: 'largeIntestine',
    source: 'digestive',
    anchor: { x: 204, y: 199 },
    side: 'right',
    labelY: 298,
    bodyArea: 'gut',
  },
  {
    id: 'femur',
    source: 'bones',
    anchor: { x: 193, y: 266 },
    side: 'left',
    labelY: 352,
    bodyArea: 'bones',
  },
  {
    id: 'kneecap',
    source: 'bones',
    anchor: { x: 207, y: 294 },
    side: 'right',
    labelY: 352,
    bodyArea: 'bones',
  },
];

export const organPartForBodyArea: Record<NonNullable<OrganPart['bodyArea']>, OrganPartId> = {
  heart: 'heart',
  teeth: 'teeth',
  gut: 'smallIntestine',
  muscles: 'biceps',
  bones: 'femur',
};
