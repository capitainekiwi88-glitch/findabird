import { OfflineSyncStrategy } from '@/lib/sync/offline-sync-strategy';

describe('OfflineSyncStrategy', () => {
  const strategy = new OfflineSyncStrategy();

  it('refuse d\'envoyer : la modification reste dans la file', async () => {
    await expect(strategy.push()).resolves.toBe(false);
  });

  it('ne télécharge rien', async () => {
    await expect(strategy.pull()).resolves.toBeNull();
  });

  it('n\'efface rien dans la base', async () => {
    await expect(strategy.wipe()).resolves.toBe(false);
  });
});
