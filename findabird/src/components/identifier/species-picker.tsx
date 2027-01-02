import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MAX_CHOICES } from '@/constants/identify';
import { normalizeText } from '@/hooks/use-carnet-data';
import { getBirds } from '@/lib/data/catalog';

import { common } from './common-styles';

type Bird = { id_oiseau: string; nom_oiseau: string };

// Fenêtre « Quelle est la bonne espèce ? » : recherche dans le catalogue, puis confirmation.
export function SpeciesPicker(props: { visible: boolean; onClose: () => void; onChoose: (bird: Bird) => void }) {
  const [query, setQuery] = useState('');

  const q = normalizeText(query.trim());
  const choices = props.visible
    ? getBirds()
        .filter((b) => q === '' || normalizeText(b.nom_oiseau).includes(q) || normalizeText(b.id_oiseau).includes(q))
        .slice(0, MAX_CHOICES)
    : [];

  function confirm(bird: Bird) {
    Alert.alert(
      bird.nom_oiseau,
      "C'est bien cette espèce ? La photo et votre choix seront envoyés pour améliorer la reconnaissance.",
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: () => {
            setQuery('');
            props.onChoose(bird);
          },
        },
      ],
    );
  }

  return (
    <Modal visible={props.visible} animationType="slide" onRequestClose={props.onClose}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <Text style={styles.title}>Quelle est la bonne espèce ?</Text>
          <Pressable onPress={props.onClose} hitSlop={12}>
            <Ionicons name="close" size={28} color="#000" />
          </Pressable>
        </View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Rechercher un oiseau"
          placeholderTextColor="#888"
          autoCorrect={false}
          autoCapitalize="none"
          style={styles.search}
        />
        <FlatList
          data={choices}
          keyExtractor={(b) => b.id_oiseau}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Text style={common.text}>Aucun oiseau ne correspond.</Text>}
          renderItem={({ item }) => (
            <Pressable style={styles.row} onPress={() => confirm(item)}>
              <Text style={styles.name}>{item.nom_oiseau}</Text>
              <Text style={styles.latin}>{item.id_oiseau}</Text>
            </Pressable>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 20, gap: 12, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '800', color: '#000' },
  search: {
    backgroundColor: 'rgba(128,128,128,0.15)',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 16,
    color: '#000',
  },
  row: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(128,128,128,0.2)' },
  name: { fontSize: 16, fontWeight: '700', color: '#000' },
  latin: { fontSize: 13, fontStyle: 'italic', color: '#666' },
});
