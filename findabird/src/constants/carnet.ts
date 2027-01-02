// Réglages de la page Carnet.

export type Filter = 'all' | 'seen' | 'todo';

export const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Toutes' },
  { key: 'seen', label: 'Observées' },
  { key: 'todo', label: 'À découvrir' },
];

export const COLS = 3; // cartes par ligne
export const GAP = 10;
export const PAGE = 24; // nombre de cartes affichées, puis 24 de plus quand on arrive en bas
