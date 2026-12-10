import type { Badge, BadgeType, Bird, Observation } from '@/lib/data/types';

import { familyBirds } from './family';
import { computeStats } from './stats';

type BirdsById = Map<string, Bird>;

// Une règle calcule où en est l'utilisateur.
// Le badge est gagné quand ce nombre atteint son seuil.
type BadgeRule = (badge: Badge, observations: Observation[], birdsById: BirdsById) => number;

// Une règle par type de badge.
// Pour inventer un nouveau type, on ajoute une ligne ici : rien d'autre ne change.
const RULES: Record<BadgeType, BadgeRule> = {
  // nombre total d'observations
  observations: (badge, observations) => observations.length,

  // nombre d'espèces différentes
  especes: (badge, observations) => computeStats(observations).species,

  // nombre de sorties
  sorties: (badge, observations) => computeStats(observations).outings,

  // nombre d'observations faites avant l'heure donnée dans param_badge
  matinal: (badge, observations) => {
    const limit = Number(badge.param_badge);
    const early = observations.filter((o) => new Date(o.date_observation).getHours() < limit);
    return early.length;
  },

  // nombre d'espèces différentes de la famille donnée dans param_badge
  famille: (badge, observations, birdsById) => {
    return familyBirds(observations, birdsById, badge.param_badge ?? '').length;
  },
};

export function isBadgeUnlocked(
  badge: Badge,
  observations: Observation[],
  birdsById: BirdsById,
): boolean {
  const rule = RULES[badge.type_badge];
  // Type inconnu (venu d'une base plus récente que l'appli) : le badge reste verrouillé.
  if (!rule) return false;
  return rule(badge, observations, birdsById) >= badge.seuil_badge;
}
