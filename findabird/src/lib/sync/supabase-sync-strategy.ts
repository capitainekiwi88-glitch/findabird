import type { SupabaseClient } from '@supabase/supabase-js';

import { CatalogTable, USER_TABLES } from '@/lib/data/types';

import type { Change, SyncStrategy } from './sync-strategy';

// Stratégie « en ligne » : chaque modification est envoyée à la base Supabase.
export class SupabaseSyncStrategy implements SyncStrategy {
  private readonly client: SupabaseClient;
  private readonly userId: string;

  constructor(client: SupabaseClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  async push(change: Change): Promise<boolean> {
    // upsert = « ajoute la ligne, ou remplace-la si elle existe déjà ».
    // Renvoyer deux fois la même ligne est donc sans danger.
    const row = { ...change.row, id_user: this.userId };
    const { error } = await this.client.from(change.table).upsert(row);
    if (error) console.warn('Envoi refusé pour la table ' + change.table + ' : ' + error.message);
    return !error;
  }

  async pull(table: CatalogTable): Promise<object[] | null> {
    const { data, error } = await this.client.from(table).select('*');
    return error ? null : data;
  }

  async wipe(): Promise<boolean> {
    // On efface les lignes de l'utilisateur dans chacune de ses trois tables.
    for (const table of USER_TABLES) {
      const { error } = await this.client.from(table).delete().eq('id_user', this.userId);
      if (error) return false;
    }
    return true;
  }
}
