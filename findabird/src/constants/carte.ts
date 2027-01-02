// Réglages de la page Carte.

export type Filter = 'mine' | 'community' | 'week' | 'near';

export const FILTERS: { key: Filter; label: string }[] = [
  { key: 'mine', label: 'Mes observations' },
  { key: 'community', label: 'Communauté' },
  { key: 'week', label: 'Cette semaine' },
  { key: 'near', label: 'À proximité' },
];

export const NEAR_M = 5000; // « à proximité » = rayon en mètres
