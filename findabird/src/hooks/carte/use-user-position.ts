import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

// La position de l'utilisateur (null tant qu'on ne l'a pas, ou s'il refuse).
export function useUserPosition() {
  const [user, setUser] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;
        const pos = await Location.getCurrentPositionAsync({});
        setUser({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      } catch {}
    })();
  }, []);

  return user;
}
