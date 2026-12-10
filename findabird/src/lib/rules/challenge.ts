import type { Bird, Challenge, Observation } from '@/lib/data/types';

import { startOfWeek, weekNumber } from './dates';
import { familyBirds } from './family';

// Le défi de la semaine : les défis tournent, un par semaine, dans l'ordre de la liste.
export function getCurrentChallenge(challenges: Challenge[], now: Date): Challenge | null {
  if (challenges.length === 0) return null;
  return challenges[weekNumber(now) % challenges.length];
}

// Les espèces du défi déjà vues depuis lundi.
export function getChallengeBirds(
  challenge: Challenge,
  observations: Observation[],
  birdsById: Map<string, Bird>,
  now: Date,
): Bird[] {
  const monday = startOfWeek(now).getTime();
  const thisWeek = observations.filter((o) => new Date(o.date_observation).getTime() >= monday);
  return familyBirds(thisWeek, birdsById, challenge.famille_defi).slice(0, challenge.objectif_defi);
}
