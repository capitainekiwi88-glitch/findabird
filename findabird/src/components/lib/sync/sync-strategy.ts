import type { CatalogTable, UserTable } from '@/lib/data/types';

// Une modification faite sur le téléphone et pas encore envoyée.
export type Change = {
  table: UserTable;
  id: string; // identifiant de la ligne dans sa table
  row: object; // la ligne complète
  date: string; // moment de la modification
};

// Le contrat que doit respecter toute façon de synchroniser (pattern Strategy).
// Le reste de l'appli ne connaît que cette interface, jamais les classes qui l'appliquent.
export interface SyncStrategy {
  /** Envoie une modification. Répond true si elle est bien arrivée : on peut alors l'oublier. */
  push(change: Change): Promise<boolean>;

  /** Télécharge une table du catalogue. Répond null si ce n'est pas possible. */
  pull(table: CatalogTable): Promise<object[] | null>;

  /** Efface de la base toutes les données de l'utilisateur. Répond true si c'est fait. */
  wipe(): Promise<boolean>;
}
