import * as Location from 'expo-location';

// Position du téléphone (la dernière connue si elle a moins de 2 minutes, sinon une nouvelle).
// Sans autorisation ou sans signal : pas de position, l'observation est enregistrée quand même.
export async function currentPosition() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return undefined;
    const last = await Location.getLastKnownPositionAsync({ maxAge: 120000 });
    const pos =
      last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
  } catch {
    return undefined;
  }
}
