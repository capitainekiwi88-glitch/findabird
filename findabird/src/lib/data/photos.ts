import { Directory, File, Paths } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';

import { getUserId, supabase } from '@/lib/data/supabase';

// Les photos des observations :
//  1. on réduit l'image (1024 px, JPEG léger) pour rester sous la limite gratuite de Supabase ;
//  2. on la garde sur le téléphone (marche sans réseau) ;
//  3. on l'envoie à Supabase dès que possible (sauvegarde + changement de téléphone).

const BUCKET = 'observations';

function photoDir(): Directory {
  const dir = new Directory(Paths.document, 'photos');
  if (!dir.exists) dir.create();
  return dir;
}

const photoFile = (observationId: string) => new File(photoDir(), observationId + '.jpg');
const doneFile = (observationId: string) => new File(photoDir(), observationId + '.up');

// Réduit et range la photo d'une observation, puis tente de l'envoyer.
export async function savePhoto(observationId: string, sourceUri: string): Promise<void> {
  const small = await ImageManipulator.manipulateAsync(
    sourceUri,
    [{ resize: { width: 1024 } }],
    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG },
  );
  const dest = photoFile(observationId);
  if (dest.exists) dest.delete();
  new File(small.uri).copy(dest);
  void uploadPhoto(observationId); // sans attendre : si ça échoue, uploadPendingPhotos réessaiera
}

// Envoie une photo dans le stockage Supabase (dossier = identifiant de l'utilisateur).
export async function uploadPhoto(observationId: string): Promise<boolean> {
  try {
    if (!supabase) return false;
    const file = photoFile(observationId);
    if (!file.exists) return false;
    const userId = await getUserId();
    if (!userId) return false;

    // On relit le fichier par son adresse : marche sur toutes les versions d'Expo.
    const bytes = await (await fetch(file.uri)).arrayBuffer();
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(userId + '/' + observationId + '.jpg', bytes, {
        contentType: 'image/jpeg',
        upsert: true,
      });
    if (error) {
      console.warn('Envoi photo :', error.message); // visible dans le terminal de Metro
      return false;
    }

    const done = doneFile(observationId);
    if (!done.exists) done.create();
    return true;
  } catch (e) {
    console.warn('Envoi photo :', e);
    return false;
  }
}

// À appeler au lancement de l'appli : envoie les photos restées en attente (hors ligne, erreur…).
export async function uploadPendingPhotos(): Promise<void> {
  try {
    for (const item of photoDir().list()) {
      if (!(item instanceof File) || !item.name.endsWith('.jpg')) continue;
      const id = item.name.replace('.jpg', '');
      if (!doneFile(id).exists) await uploadPhoto(id);
    }
  } catch {
    // pas de réseau : on réessaiera au prochain lancement
  }
}

// Photo présente sur le téléphone : réponse immédiate, sans attente.
export function getLocalPhotoUri(observationId: string): string | null {
  try {
    const file = photoFile(observationId);
    return file.exists ? file.uri : null;
  } catch {
    return null;
  }
}

// Adresse de la photo : celle du téléphone si elle y est, sinon celle de Supabase
// (cas d'un nouveau téléphone après reconnexion au compte).
export async function getPhotoUri(observationId: string): Promise<string | null> {
  if (!supabase) return null;
  const local = photoFile(observationId);
  if (local.exists) return local.uri;
  try {
    const userId = await getUserId();
    if (!userId) return null;
    const { data } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(userId + '/' + observationId + '.jpg', 3600);
    if (!data?.signedUrl) return null;
    // Supabase donne une adresse même si la photo n'existe pas : on vérifie, sinon l'image s'affiche toute blanche.
    const check = await fetch(data.signedUrl, { method: 'HEAD' });
    return check.ok ? data.signedUrl : null;
  } catch {
    return null;
  }
}

// « Supprimer mes données » : efface aussi les photos, sur le téléphone puis sur Supabase.
// (Les corrections envoyées pour améliorer l'IA restent dans leur dossier, elles ne sont pas liées au carnet.)
export async function deleteAllPhotos(): Promise<void> {
  try {
    if (!supabase) return;
    for (const item of photoDir().list()) item.delete();
    const userId = await getUserId();
    if (!userId) return;
    const { data } = await supabase.storage.from(BUCKET).list(userId);
    const paths = (data ?? []).filter((f: { id: string | null }) => f.id).map((f: { name: string }) => userId + '/' + f.name);
    if (paths.length > 0) await supabase.storage.from(BUCKET).remove(paths);
  } catch {
    // hors ligne : les photos du téléphone sont supprimées quand même
  }
}