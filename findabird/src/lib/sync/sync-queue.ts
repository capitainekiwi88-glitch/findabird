import { readLocal, removeLocal, writeLocal } from '@/lib/data/local-store';
import type { UserTable } from '@/lib/data/types';

import type { Change } from './sync-strategy';

// File d'attente : la liste des modifications faites sur le téléphone et pas encore envoyées.
// Elle est enregistrée en local : rien n'est perdu si l'appli est fermée avant le retour
// du réseau.

const KEY = 'file_synchro';

export function getQueue(): Change[] {
  return readLocal<Change[]>(KEY, []);
}

export function enqueue(table: UserTable, id: string, row: object): void {
  // Une seule entrée par ligne : la dernière version remplace celle qui attendait encore.
  const others = getQueue().filter((change) => !(change.table === table && change.id === id));
  writeLocal(KEY, [...others, { table, id, row, date: new Date().toISOString() }]);
}

export function removeFromQueue(sent: Change): void {
  // On ne retire que la version envoyée : si la ligne a été remodifiée entre-temps,
  // la nouvelle version est différente et reste dans la file.
  const sentText = JSON.stringify(sent);
  writeLocal(KEY, getQueue().filter((change) => JSON.stringify(change) !== sentText));
}

export function clearQueue(): void {
  removeLocal(KEY);
}
