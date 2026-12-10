import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { installDemoData } from '@/lib/data/demo';
import { startSync } from '@/lib/sync/sync-service';

SplashScreen.preventAutoHideAsync();

// Données de tests (bientot sur Supabase)
// Ligne à retirer quand l'appli enregistre de vraies observations.
installDemoData();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  // Lance la synchronisation au démarrage, puis à chaque retour du réseau.
  useEffect(() => startSync(), []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}
