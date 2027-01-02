import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { common } from './common-styles';

// Affiché tant que l'utilisateur n'a pas autorisé la caméra.
export function PermissionScreen({ onRequest }: { onRequest: () => void }) {
  return (
    <SafeAreaView style={styles.center}>
      <Text style={common.text}>L'accès à la caméra est nécessaire.</Text>
      <Pressable style={common.btn} onPress={onRequest}>
        <Text style={common.btnText}>Autoriser la caméra</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: '#fff',
  },
});
