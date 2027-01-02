import type { Bird, Observation } from '@/lib/data/types';

// Une « famille » est une liste de mots séparés par des virgules,
// et on considère qu'un oiseau appartient à cette famille si son nom contient l'un de ces mots

export function isInFamily(birdName: string, family: string): boolean {
  const nameWords = birdName.toLowerCase().split(' ');
  const familyWords = family.toLowerCase().split(',');
  return familyWords.some((word) => nameWords.includes(word.trim()));
}

// Les espèces différentes d'une famille présentes dans une liste d'observations
export function familyBirds(
  observations: Observation[],
  birdsById: Map<string, Bird>,
  family: string,
): Bird[] {
  const found: Bird[] = [];
  for (const observation of observations) {
    const bird = birdsById.get(observation.id_oiseau);
    if (bird && isInFamily(bird.nom_oiseau, family) && !found.includes(bird)) {
      found.push(bird);
    }
  }
  return found;
}
