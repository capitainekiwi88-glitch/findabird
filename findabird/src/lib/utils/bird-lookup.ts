import { findBirdByLabel } from '@/lib/data/catalog';

// L'oiseau du catalogue qui correspond à ce que dit le modèle (ou rien s'il est inconnu).
export function findBird(species: string) {
  try {
    return findBirdByLabel(species);
  } catch {
    return undefined;
  }
}

// Nom français si on le connaît, sinon le nom du modèle.
export function displayName(species: string): string {
  return findBird(species)?.nom_oiseau ?? species;
}
