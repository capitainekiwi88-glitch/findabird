export type Result = { species: string; score: number };

// import dynamique (async) pour éviter un crash quand le module natif est absent (Expo Go, tests…)
export async function getModel() {
  return await import('@/lib/utils/birdModel');
}
