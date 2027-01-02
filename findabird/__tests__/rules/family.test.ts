import { familyBirds, isInFamily } from '@/lib/rules/family';
import { birdsMap, makeBird, makeObservation } from '../../test-utils/factories';

describe('isInFamily', () => {
  it('reconnaît un mot de la famille dans le nom', () => {
    expect(isInFamily('Mésange bleue', 'Mésange')).toBe(true);
  });

  it('ne tient pas compte des majuscules', () => {
    expect(isInFamily('MÉSANGE noire', 'mésange')).toBe(true);
    expect(isInFamily('mésange noire', 'MÉSANGE')).toBe(true);
  });

  it('accepte une liste de mots séparés par des virgules', () => {
    expect(isInFamily('Grand Cormoran', 'Canard,Cygne,Cormoran')).toBe(true);
    expect(isInFamily('Cygne tuberculé', 'Canard, Cygne, Héron')).toBe(true);
  });

  it('refuse un oiseau qui n\'est pas dans la famille', () => {
    expect(isInFamily('Merle noir', 'Mésange')).toBe(false);
  });

  it('ne reconnaît que des mots entiers (« Pie-grièche » n\'est pas une « Pie »)', () => {
    expect(isInFamily('Pie-grièche écorcheur', 'Pie')).toBe(false);
    expect(isInFamily('Pie bavarde', 'Pie')).toBe(true);
  });

  it('refuse tout quand la famille est vide', () => {
    expect(isInFamily('Mésange bleue', '')).toBe(false);
  });
});

describe('familyBirds', () => {
  const bleue = makeBird('Cyanistes caeruleus', 'Mésange bleue');
  const charbonniere = makeBird('Parus major', 'Mésange charbonnière');
  const merle = makeBird('Turdus merula', 'Merle noir');
  const birds = birdsMap(bleue, charbonniere, merle);

  it('rend les espèces de la famille, sans doublon', () => {
    const observations = [
      makeObservation({ id_oiseau: 'Cyanistes caeruleus' }),
      makeObservation({ id_oiseau: 'Cyanistes caeruleus' }),
      makeObservation({ id_oiseau: 'Parus major' }),
      makeObservation({ id_oiseau: 'Turdus merula' }),
    ];
    expect(familyBirds(observations, birds, 'Mésange')).toEqual([bleue, charbonniere]);
  });

  it('ignore les observations d\'une espèce absente du catalogue', () => {
    const observations = [makeObservation({ id_oiseau: 'Espece inconnue' })];
    expect(familyBirds(observations, birds, 'Mésange')).toEqual([]);
  });

  it('rend une liste vide sans observation', () => {
    expect(familyBirds([], birds, 'Mésange')).toEqual([]);
  });
});
