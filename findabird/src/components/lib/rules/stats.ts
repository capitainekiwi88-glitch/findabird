import type { Observation } from '@/lib/data/types';

import { dayKey } from './dates';

export type Stats = { species: number; observations: number; outings: number };

// Les trois chiffres du profil.
// Une « sortie » est un jour où l'on a noté au moins une observation.
export function computeStats(observations: Observation[]): Stats {
  const species = new Set(observations.map((o) => o.id_oiseau));
  const days = new Set(observations.map((o) => dayKey(o.date_observation)));
  return { species: species.size, observations: observations.length, outings: days.size };
}
