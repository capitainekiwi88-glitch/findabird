import { Directory, File, Paths } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Crypto from 'expo-crypto';

import { getUserId, supabase } from '@/lib/data/supabase';

// Quand l'IA se trompe, l'utilisateur choisit la bonne espèce. On envoie à Supabase :
//  - la photo (bucket "observations", dossier <user>/corrections/),
//  - une ligne dans la table "correction" (espèce choisie, espèce prédite, score).
// Hors ligne : la photo et ses infos restent sur le téléphone et partent au prochain lancement.

const BUCKET = 'observations';

type Pending = { id: string; chosen: string; predicted: string | null; score: number | null };

function dir(): Directory {
  const d = new Directory(Paths.document, 'corrections');
  if (!d.exists) d.create();
  return d;
}

// Envoie une correction rangée sur le téléphone. Renvoie true si tout est parti.
async function send(id: string): Promise<boolean> {
  try {
    if (!supabase) return false;
    const photo = new File(dir(), id + '.jpg');
    const info = new File(dir(), id + '.json');
    if (!photo.exists || !info.exists) return false;
    const data: Pending = JSON.parse(await info.text());
    const userId = await getUserId();
    if (!userId) return false;

    const path = userId + '/corrections/' + id + '.jpg';
    const up = await supabase.storage
      .from(BUCKET)
      .upload(path, await photo.arrayBuffer(), { contentType: 'image/jpeg', upsert: true });
    if (up.error) return false;

    const ins = await supabase.from('correction').upsert({
      id_correction: id,
      id_user: userId,
      id_oiseau_choisi: data.chosen,
      id_oiseau_predit: data.predicted,
      score_predit: data.score,
      chemin_photo: path,
    });
    if (ins.error) return false;

    photo.delete();
    info.delete();
    return true;
  } catch {
    return false;
  }
}

// Range la correction sur le téléphone puis tente de l'envoyer (sans bloquer l'écran).
export async function saveCorrection(
  photoUri: string,
  chosen: string,
  predicted: string | null,
  score: number | null,
): Promise<void> {
  const id = Crypto.randomUUID();
  const small = await ImageManipulator.manipulateAsync(photoUri, [{ resize: { width: 1024 } }], {
    compress: 0.7,
    format: ImageManipulator.SaveFormat.JPEG,
  });
  new File(small.uri).copy(new File(dir(), id + '.jpg'));
  const info = new File(dir(), id + '.json');
  info.create();
  info.write(JSON.stringify({ id, chosen, predicted, score } satisfies Pending));
  void send(id);
}

// À appeler au lancement de l'appli (à côté de uploadPendingPhotos) : renvoie celles restées en attente.
export async function sendPendingCorrections(): Promise<void> {
  try {
    for (const item of dir().list()) {
      if (item instanceof File && item.name.endsWith('.json')) await send(item.name.replace('.json', ''));
    }
  } catch {
    // pas de réseau : au prochain lancement
  }
}
