import type { Change } from '@/lib/sync/sync-strategy';

// Les modules avec un état (« une synchronisation est déjà en cours ») sont rechargés à neuf
// avant chaque test : setup() renvoie les faux modules et le vrai service.

const ONE_DAY = 24 * 60 * 60 * 1000;

const change = (id: string): Change => ({ table: 'observation', id, row: {}, date: '2026-03-14' });

type Strategy = { push: jest.Mock; pull: jest.Mock; wipe: jest.Mock };

function setup(options: { supabase?: unknown; connected?: boolean; userId?: string | null } = {}) {
  const { supabase = {}, connected = true, userId = 'user-1' } = options;
  jest.resetModules();

  const strategy: Strategy = {
    push: jest.fn().mockResolvedValue(true),
    pull: jest.fn().mockResolvedValue([]),
    wipe: jest.fn().mockResolvedValue(true),
  };
  const store = new Map<string, unknown>();
  const queue: Change[] = [];

  jest.doMock('expo-network', () => ({
    getNetworkStateAsync: jest.fn().mockResolvedValue({ isConnected: connected }),
    addNetworkStateListener: jest.fn().mockReturnValue({ remove: jest.fn() }),
  }));
  jest.doMock('react-native', () => ({
    AppState: { addEventListener: jest.fn().mockReturnValue({ remove: jest.fn() }) },
  }));
  jest.doMock('@/lib/supabase', () => ({
    supabase,
    getUserId: jest.fn().mockResolvedValue(userId),
  }));
  jest.doMock('@/lib/sync/supabase-sync-strategy', () => ({
    SupabaseSyncStrategy: jest.fn().mockImplementation(() => strategy),
  }));
  jest.doMock('@/lib/sync/sync-queue', () => ({
    getQueue: jest.fn(() => [...queue]),
    removeFromQueue: jest.fn((c: Change) => {
      const i = queue.indexOf(c);
      if (i >= 0) queue.splice(i, 1);
    }),
  }));
  jest.doMock('@/lib/data/catalog', () => ({ saveCatalog: jest.fn() }));
  jest.doMock('@/lib/data/local-store', () => ({
    readLocal: jest.fn((key: string, fallback: unknown) => (store.has(key) ? store.get(key) : fallback)),
    writeLocal: jest.fn((key: string, value: unknown) => void store.set(key, value)),
    removeLocal: jest.fn((key: string) => void store.delete(key)),
  }));

  return {
    strategy,
    store,
    queue,
    service: require('@/lib/sync/sync-service') as typeof import('@/lib/sync/sync-service'),
    network: require('expo-network'),
    rn: require('react-native'),
    catalog: require('@/lib/data/catalog'),
    queueModule: require('@/lib/sync/sync-queue'),
    SupabaseSyncStrategy: require('@/lib/sync/supabase-sync-strategy').SupabaseSyncStrategy as jest.Mock,
  };
}

describe('syncNow : choix de la stratégie', () => {
  it('ne fait rien partir quand Supabase n\'est pas configuré', async () => {
    const t = setup({ supabase: null });
    t.queue.push(change('1'));
    await t.service.syncNow();
    expect(t.SupabaseSyncStrategy).not.toHaveBeenCalled();
    expect(t.queue).toHaveLength(1); // la modification attend
  });

  it('reste hors ligne quand il n\'y a pas de réseau', async () => {
    const t = setup({ connected: false });
    t.queue.push(change('1'));
    await t.service.syncNow();
    expect(t.SupabaseSyncStrategy).not.toHaveBeenCalled();
    expect(t.queue).toHaveLength(1);
  });

  it('reste hors ligne quand la connexion au compte est impossible', async () => {
    const t = setup({ userId: null });
    t.queue.push(change('1'));
    await t.service.syncNow();
    expect(t.SupabaseSyncStrategy).not.toHaveBeenCalled();
    expect(t.queue).toHaveLength(1);
  });

  it('utilise Supabase avec l\'identifiant de l\'utilisateur quand tout va bien', async () => {
    const supabase = { name: 'client' };
    const t = setup({ supabase });
    await t.service.syncNow();
    expect(t.SupabaseSyncStrategy).toHaveBeenCalledWith(supabase, 'user-1');
  });
});

describe('syncNow : envoi de la file', () => {
  it('envoie chaque modification et retire de la file ce qui est arrivé', async () => {
    const t = setup();
    const [a, b] = [change('a'), change('b')];
    t.queue.push(a, b);
    await t.service.syncNow();
    expect(t.strategy.push).toHaveBeenCalledTimes(2);
    expect(t.queue).toHaveLength(0);
  });

  it('garde dans la file ce qui n\'a pas pu partir', async () => {
    const t = setup();
    const [a, b] = [change('a'), change('b')];
    t.queue.push(a, b);
    t.strategy.push.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await t.service.syncNow();
    expect(t.queue).toEqual([b]);
  });
});

describe('syncNow : suppression des données', () => {
  it('efface la base d\'abord, puis oublie la demande', async () => {
    const t = setup();
    t.service.requestWipe();
    await t.service.syncNow();
    expect(t.strategy.wipe).toHaveBeenCalledTimes(1);
    expect(t.store.has('suppression_demandee')).toBe(false);
  });

  it('s\'arrête et garde la demande quand l\'effacement échoue', async () => {
    const t = setup();
    t.queue.push(change('a'));
    t.strategy.wipe.mockResolvedValue(false);
    t.service.requestWipe();
    await t.service.syncNow();
    expect(t.store.get('suppression_demandee')).toBe(true);
    expect(t.strategy.push).not.toHaveBeenCalled(); // rien n'est envoyé avant le nettoyage
  });

  it('requestWipe note la demande sur le téléphone', () => {
    const t = setup();
    t.service.requestWipe();
    expect(t.store.get('suppression_demandee')).toBe(true);
  });
});

describe('syncNow : téléchargement du catalogue', () => {
  it('télécharge les trois tables et note l\'heure', async () => {
    const t = setup();
    t.strategy.pull.mockResolvedValue([{ id: 1 }]);
    await t.service.syncNow();
    expect(t.strategy.pull).toHaveBeenCalledTimes(3);
    expect(t.catalog.saveCatalog).toHaveBeenCalledTimes(3);
    expect(typeof t.store.get('dernier_telechargement')).toBe('number');
  });

  it('ne retélécharge pas si le dernier téléchargement a moins d\'un jour', async () => {
    const t = setup();
    t.store.set('dernier_telechargement', Date.now() - ONE_DAY / 2);
    await t.service.syncNow();
    expect(t.strategy.pull).not.toHaveBeenCalled();
  });

  it('retélécharge si le dernier téléchargement a plus d\'un jour', async () => {
    const t = setup();
    t.store.set('dernier_telechargement', Date.now() - ONE_DAY * 2);
    await t.service.syncNow();
    expect(t.strategy.pull).toHaveBeenCalledTimes(3);
  });

  it('ne note pas l\'heure quand une table manque, et enregistre le reste', async () => {
    const t = setup();
    t.strategy.pull.mockResolvedValueOnce([{ id: 1 }]).mockResolvedValueOnce(null).mockResolvedValueOnce([]);
    await t.service.syncNow();
    expect(t.catalog.saveCatalog).toHaveBeenCalledTimes(2);
    expect(t.store.has('dernier_telechargement')).toBe(false);
  });
});

describe('syncNow : robustesse', () => {
  it('ne plante pas quand une erreur survient, et peut être relancée', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const t = setup();
    t.strategy.wipe.mockRejectedValueOnce(new Error('réseau coupé'));
    t.service.requestWipe();
    await expect(t.service.syncNow()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();

    await t.service.syncNow(); // le verrou a bien été libéré
    expect(t.strategy.wipe).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('refait une synchronisation quand on en demande une pendant qu\'une autre tourne', async () => {
    const t = setup();
    const first = t.service.syncNow();
    const second = t.service.syncNow(); // demandée pendant la première
    await Promise.all([first, second]);
    await new Promise((resolve) => setTimeout(resolve, 0)); // laisse partir la répétition
    expect(t.network.getNetworkStateAsync).toHaveBeenCalledTimes(2);
  });
});

describe('startSync', () => {
  it('lance une synchronisation et branche les deux écoutes', async () => {
    const t = setup();
    t.service.startSync();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(t.network.getNetworkStateAsync).toHaveBeenCalled();
    expect(t.network.addNetworkStateListener).toHaveBeenCalledTimes(1);
    expect(t.rn.AppState.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));
  });

  it('resynchronise quand le réseau revient, pas quand il part', async () => {
    const t = setup();
    t.service.startSync();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const listener = t.network.addNetworkStateListener.mock.calls[0][0];
    const before = t.network.getNetworkStateAsync.mock.calls.length;

    listener({ isConnected: false });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(t.network.getNetworkStateAsync.mock.calls.length).toBe(before);

    listener({ isConnected: true });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(t.network.getNetworkStateAsync.mock.calls.length).toBe(before + 1);
  });

  it('resynchronise quand l\'appli revient à l\'écran, pas en arrière-plan', async () => {
    const t = setup();
    t.service.startSync();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const listener = t.rn.AppState.addEventListener.mock.calls[0][1];
    const before = t.network.getNetworkStateAsync.mock.calls.length;

    listener('background');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(t.network.getNetworkStateAsync.mock.calls.length).toBe(before);

    listener('active');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(t.network.getNetworkStateAsync.mock.calls.length).toBe(before + 1);
  });

  it('la fonction rendue retire les deux écoutes', () => {
    const t = setup();
    const stop = t.service.startSync();
    const networkRemove = t.network.addNetworkStateListener.mock.results[0].value.remove;
    const appStateRemove = t.rn.AppState.addEventListener.mock.results[0].value.remove;
    stop();
    expect(networkRemove).toHaveBeenCalled();
    expect(appStateRemove).toHaveBeenCalled();
  });
});
