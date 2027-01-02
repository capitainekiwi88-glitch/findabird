import { addObservation, getObservations } from '@/lib/data/user-data';
import { savePhoto } from '@/lib/data/photos';
import { currentPosition } from '@/lib/utils/position';

// Enregistre l'observation (avec sa position) puis range sa photo (réduite) pour la revoir dans le Carnet.
// Renvoie l'identifiant de l'observation créée.
export async function recordObservation(birdId: string, score: number | null, photoUri: string) {
  const position = await currentPosition();
  const before = new Set(getObservations().map((o) => o.id_observation));
  addObservation(birdId, score, position);
  const created = getObservations().find((o) => !before.has(o.id_observation));
  if (created) await savePhoto(created.id_observation, photoUri).catch((e) => console.warn('Photo :', e));
  return created?.id_observation;
}
