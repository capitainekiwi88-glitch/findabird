import defaultBadges from '@/assets/data/badges.json';
import defaultChallenges from '@/assets/data/defis.json';
import defaultBirds from '@/assets/data/oiseaux.json';
import { readLocal, writeLocal } from './local-store';
import type { Badge, Bird, CatalogTable, Challenge } from './types';

// Le catalogue (oiseaux, badges, défis) est le même pour tout le monde.
// Il est livré avec l'appli dans assets/data/, puis remplacé par la copie téléchargée
// depuis Supabase dès qu'il y en a une.

function readCatalog<T>(table: CatalogTable, bundled: T[]): T[] {
  const downloaded = readLocal<T[]>(table, []);
  return downloaded.length > 0 ? downloaded : bundled;
}

export function saveCatalog(table: CatalogTable, rows: object[]): void {
  writeLocal(table, rows);
}

export function getBirds(): Bird[] {
  return readCatalog<Bird>('oiseau', defaultBirds as Bird[]);
}

export function getBadges(): Badge[] {
  const badges = readCatalog<Badge>('badge', defaultBadges as Badge[]);
  return [...badges].sort((a, b) => a.ordre_badge - b.ordre_badge);
}

export function getChallenges(): Challenge[] {
  const challenges = readCatalog<Challenge>('defi', defaultChallenges as Challenge[]);
  return [...challenges].sort((a, b) => a.ordre_defi - b.ordre_defi);
}

// Pour retrouver vite un oiseau à partir de son identifiant.
export function getBirdsById(): Map<string, Bird> {
  return new Map(getBirds().map((bird) => [bird.id_oiseau, bird]));
}

// Pour traduire le résultat du modèle (« Eurasian blue tit »)
// en fiche d'oiseau (« Mésange bleue »).
export function findBirdByLabel(label: string): Bird | undefined {
  return getBirds().find((bird) => bird.label_oiseau === label);
}
