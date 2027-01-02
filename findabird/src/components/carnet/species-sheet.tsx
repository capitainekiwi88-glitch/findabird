import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { SpeciesPhotos } from '@/components/carnet/species-photos';
import { BirdAvatar } from '@/components/ui/bird-avatar';
import { useColors } from '@/hooks/use-color-scheme';
import { formatDayFR, type CarnetSpecies } from '@/hooks/use-carnet-data';

function InfoRow({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

// La fiche d'une espèce : petite page qui monte du bas quand on touche une carte.
export function SpeciesSheet({ selected, onClose }: { selected: CarnetSpecies | null; onClose: () => void }) {
  const colors = useColors();
  return (
    <Modal visible={!!selected} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: colors.surface }]} onPress={() => {}}>
          {selected && (
            <>
              <Pressable onPress={onClose} hitSlop={12} style={styles.close}>
                <Ionicons name="close" size={26} color={colors.text} />
              </Pressable>

              <View style={[styles.bigTile, { backgroundColor: colors.background }]}>
                <BirdAvatar colors={selected.discovered ? selected.colors : null} size={104} />
              </View>

              <Text style={[styles.title, { color: colors.text }]}>{selected.name}</Text>
              <Text style={[styles.latin, { color: colors.textSecondary }]}>{selected.id}</Text>

              <View style={styles.infos}>
                {selected.discovered ? (
                  <>
                    <InfoRow label="Première observation" value={formatDayFR(selected.firstSeen)} />
                    <InfoRow label="Observations" value={String(selected.count)} />
                  </>
                ) : (
                  <InfoRow label="Statut" value="Pas encore observée" />
                )}
              </View>

              {selected.discovered && <SpeciesPhotos speciesId={selected.id} textColor={colors.text} />}
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10,15,40,0.45)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: 32,
    alignItems: 'center',
    gap: 10,
  },
  close: { alignSelf: 'flex-end' },
  bigTile: { width: 130, height: 130, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800', marginTop: 4, textAlign: 'center' },
  latin: { fontSize: 14, fontStyle: 'italic', marginTop: -6 },
  infos: { alignSelf: 'stretch', gap: 8, marginTop: 6 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  infoLabel: { fontSize: 14 },
  infoValue: { fontSize: 14, fontWeight: '700' },
});
