import type { SyncStrategy } from './sync-strategy';

// Stratégie « hors ligne » : rien ne part, rien n'arrive.
// Les modifications restent dans la file d'attente.
export class OfflineSyncStrategy implements SyncStrategy {
  async push(): Promise<boolean> {
    return false;
  }

  async pull(): Promise<object[] | null> {
    return null;
  }

  async wipe(): Promise<boolean> {
    return false;
  }
}
