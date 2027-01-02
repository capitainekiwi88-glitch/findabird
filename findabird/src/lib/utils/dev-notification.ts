import { Alert, Linking } from 'react-native';

const GITHUB_URL = 'https://github.com/capitainekiwi88-glitch/findabird';

// Message de la cloche : lien vers le dépôt GitHub du projet.
export function showDevNotification() {
  Alert.alert(
    'Find AI Bird est en développement',
    "Suivez l'avancement du projet et le code source sur GitHub.",
    [
      { text: 'Plus tard', style: 'cancel' },
      {
        text: 'Ouvrir GitHub',
        onPress: () =>
          Linking.openURL(GITHUB_URL).catch(() => Alert.alert("Impossible d'ouvrir le lien", GITHUB_URL)),
      },
    ],
  );
}
