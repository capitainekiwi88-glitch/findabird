import { computeStats } from '@/lib/rules/stats';
import { isoLocal, makeObservation } from '../../test-utils/factories';

describe('computeStats', () => {
  it('rend des zéros sans observation', () => {
    expect(computeStats([])).toEqual({ species: 0, observations: 0, outings: 0 });
  });

  it('compte une observation', () => {
    expect(computeStats([makeObservation()])).toEqual({ species: 1, observations: 1, outings: 1 });
  });

  it('compte les espèces différentes, pas les observations', () => {
    const stats = computeStats([
      makeObservation({ id_oiseau: 'A' }),
      makeObservation({ id_oiseau: 'A' }),
      makeObservation({ id_oiseau: 'B' }),
    ]);
    expect(stats.species).toBe(2);
    expect(stats.observations).toBe(3);
  });

  it('une sortie = un jour, même avec plusieurs observations', () => {
    const stats = computeStats([
      makeObservation({ date_observation: isoLocal(2026, 3, 14, 7) }),
      makeObservation({ date_observation: isoLocal(2026, 3, 14, 18) }),
      makeObservation({ date_observation: isoLocal(2026, 3, 15, 9) }),
    ]);
    expect(stats.outings).toBe(2);
  });
});
