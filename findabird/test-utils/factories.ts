import type { Badge, Bird, Challenge, Observation } from '@/lib/data/types';

// Petites fabriques pour écrire les tests sans répéter tous les champs.

let counter = 0;

// Date locale (mois de 1 à 12) en texte ISO : les tests ne dépendent pas du fuseau horaire.
export function isoLocal(year: number, month: number, day: number, hour = 12, minute = 0): string {
  return new Date(year, month - 1, day, hour, minute).toISOString();
}

export function makeObservation(overrides: Partial<Observation> = {}): Observation {
  counter += 1;
  return {
    id_observation: 'obs-' + counter,
    id_oiseau: 'Cyanistes caeruleus',
    date_observation: isoLocal(2026, 3, 14),
    latitude_observation: null,
    longitude_observation: null,
    score_observation: 0.9,
    ...overrides,
  };
}

export function makeBird(id: string, name: string, colors: Bird['couleurs_oiseau'] = null): Bird {
  return { id_oiseau: id, label_oiseau: name + ' (en)', nom_oiseau: name, couleurs_oiseau: colors };
}

export function makeBadge(overrides: Partial<Badge> = {}): Badge {
  return {
    id_badge: 'badge-test',
    nom_badge: 'Badge de test',
    icone_badge: 'star',
    type_badge: 'observations',
    seuil_badge: 1,
    param_badge: null,
    ordre_badge: 1,
    ...overrides,
  };
}

export function makeChallenge(overrides: Partial<Challenge> = {}): Challenge {
  return {
    id_defi: 'defi-test',
    texte_defi: 'Voir des mésanges',
    famille_defi: 'Mésange',
    objectif_defi: 3,
    ordre_defi: 1,
    ...overrides,
  };
}

export function birdsMap(...birds: Bird[]): Map<string, Bird> {
  return new Map(birds.map((b) => [b.id_oiseau, b]));
}
