import Ionicons from '@expo/vector-icons/Ionicons';
import { Animated, Pressable, StyleSheet } from 'react-native';

import { useColors } from '@/hooks/use-color-scheme';

import type { BottomSheetState } from '@/hooks/carte/use-bottom-sheet';

// Bouton « ma position » : il suit le panneau du bas quand on le déplace.
export function LocateButton({ sheet, screenHeight, onPress }: { sheet: BottomSheetState; screenHeight: number; onPress: () => void }) {
  const colors = useColors();
  return (
    <Animated.View style={[styles.wrap, { top: screenHeight - sheet.FULL - 60, transform: [{ translateY: sheet.y }] }]}>
      <Pressable onPress={onPress} style={[styles.button, { backgroundColor: colors.surface }]}>
        <Ionicons name="locate" size={22} color={colors.text} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', right: 16 },
  button: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', elevation: 5 },
});
