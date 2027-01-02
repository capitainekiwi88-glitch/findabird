import type { CameraView } from 'expo-camera';
import { useEffect, useRef, useState, type RefObject } from 'react';

import { AUTO_SAVE_SCORE, LIVE_PAUSE_MS, SAME_BIRD_COOLDOWN } from '@/constants/identify';
import { recordObservation } from '@/lib/data/record-observation';
import { displayName, findBird } from '@/lib/utils/bird-lookup';
import { getModel, type Result } from '@/lib/utils/identify-model';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Mode direct : tant qu'il est actif, on prend une photo, on l'identifie, et on enregistre
// l'oiseau s'il est sûr (score), stable (2 images de suite) et pas déjà enregistré récemment.
export function useLiveMode(cameraRef: RefObject<CameraView | null>) {
  const [live, setLive] = useState(false);
  const [liveText, setLiveText] = useState('');
  const lastSeen = useRef<string | null>(null); // espèce vue sur l'image précédente
  const savedAt = useRef<Record<string, number>>({}); // dernière sauvegarde de chaque espèce

  async function liveStep() {
    try {
      const photo = await cameraRef.current?.takePictureAsync({ quality: 0.5 });
      if (!photo) return;
      const m = await getModel();
      const found: Result[] = await m.identify(photo.uri);
      const top = found[0];
      const bird = top ? findBird(top.species) : undefined;

      if (!top || !bird) {
        lastSeen.current = null;
        setLiveText('Aucun oiseau reconnu');
        return;
      }
      const percent = (top.score * 100).toFixed(0) + ' %';
      setLiveText(displayName(top.species) + ' : ' + percent);

      if (top.score < AUTO_SAVE_SCORE) {
        lastSeen.current = null;
        return;
      }
      // Même espèce sur deux images de suite, et pas déjà enregistrée récemment.
      const id = bird.id_oiseau;
      const recentlySaved = Date.now() - (savedAt.current[id] ?? 0) < SAME_BIRD_COOLDOWN;
      if (lastSeen.current === id && !recentlySaved) {
        savedAt.current[id] = Date.now();
        await recordObservation(id, top.score, photo.uri);
        setLiveText('✓ ' + displayName(top.species) + ' ajouté au carnet');
      }
      lastSeen.current = id;
    } catch (e) {
      console.warn('Mode direct :', e);
    }
  }

  // Tant que le mode direct est actif, on répète liveStep.
  useEffect(() => {
    if (!live) return;
    let stop = false;
    (async () => {
      while (!stop) {
        await liveStep();
        await pause(LIVE_PAUSE_MS);
      }
    })();
    return () => {
      stop = true;
      lastSeen.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  function toggle() {
    setLiveText(live ? '' : "Recherche d'un oiseau…");
    setLive(!live);
  }

  return { live, liveText, toggle, stop: () => setLive(false) };
}
