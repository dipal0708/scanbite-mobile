import type { OrganPartId } from './organMap';

export const anatomyModelAliases: Record<OrganPartId, readonly string[]> = {
  brain: ['brain'],
  teeth: ['teeth', 'tooth'],
  trachea: ['trachea'],
  bronchi: ['bronchi'],
  lungs: ['lungs', 'lung'],
  heart: ['heart'],
  biceps: ['biceps', 'biceps-brachii'],
  liver: ['liver'],
  stomach: ['stomach'],
  gallbladder: ['gallbladder'],
  smallIntestine: ['small-intestine', 'small intestine'],
  largeIntestine: ['colon', 'large-intestine', 'large intestine'],
  femur: ['femur'],
  kneecap: ['patella', 'kneecap'],
};

export function anatomyNameMatches(part: OrganPartId, nodeName: string) {
  const normalized = nodeName.toLowerCase();
  return anatomyModelAliases[part].some((alias) => normalized.includes(alias));
}
