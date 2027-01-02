import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { AUTO_SAVE_SCORE } from '@/constants/identify';
import { saveCorrection } from '@/lib/data/corrections';
import { recordObservation } from '@/lib/data/record-observation';
import { changeObservationBird } from '@/lib/data/user-data';
import { findBird } from '@/lib/utils/bird-lookup';
import { getModel, type Result } from '@/lib/utils/identify-model';

type PickedBird = { id_oiseau: string; nom_oiseau: string };

// Tout ce qui concerne UNE photo : l'identifier, l'enregistrer, la corriger.
// `onStart` est appelé au début de chaque analyse (pour arrêter le mode direct).
export function useIdentify(onStart: () => void) {
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [correctedTo, setCorrectedTo] = useState<string | null>(null);
  const saving = useRef<Promise<string | undefined> | null>(null); // l'enregistrement en cours de la photo

  // On charge le modèle dès l'ouverture de l'écran.
  useEffect(() => {
    getModel()
      .then((m) => m.loadModel())
      .catch((e) => console.warn('Modèle indisponible :', e));
  }, []);

  async function analyse(uri: string) {
    onStart();
    setPhotoUri(uri);
    setLoading(true);
    try {
      const m = await getModel();
      const found: Result[] = await m.identify(uri);
      setResults(found);

      // Score suffisant et espèce connue du catalogue : on enregistre directement.
      const top = found[0];
      const topBird = top ? findBird(top.species) : undefined;
      if (top && topBird && top.score >= AUTO_SAVE_SCORE) {
        setSaved(true);
        saving.current = recordObservation(topBird.id_oiseau, top.score, uri);
      }
    } catch (e) {
      console.warn(e);
      setResults([
        { species: 'TEST (IA indisponible dans Expo Go le temps du dev interface)', score: 0.99 },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function save(birdId: string, score: number) {
    if (photoUri) saving.current = recordObservation(birdId, score, photoUri);
    setSaved(true);
    Alert.alert('Ajouté', "L'observation est dans votre carnet.");
  }

  // L'utilisateur indique la bonne espèce : on corrige l'observation (ou on la crée) et on envoie la photo pour l'IA.
  async function correct(bird: PickedBird) {
    if (!photoUri) return;
    const best = results[0];
    const predicted = best ? findBird(best.species) : undefined;

    const existing = await saving.current; // l'enregistrement automatique est peut-être encore en cours
    if (existing) changeObservationBird(existing, bird.id_oiseau);
    else saving.current = recordObservation(bird.id_oiseau, null, photoUri);

    saveCorrection(photoUri, bird.id_oiseau, predicted?.id_oiseau ?? null, best?.score ?? null).catch((e) =>
      console.warn('Correction :', e),
    );
    setSaved(true);
    setCorrectedTo(bird.nom_oiseau);
  }

  function reset() {
    setPhotoUri(null);
    setResults([]);
    setSaved(false);
    setCorrectedTo(null);
    saving.current = null;
  }

  return { photoUri, results, loading, saved, correctedTo, analyse, save, correct, reset };
}
