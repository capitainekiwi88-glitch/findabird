import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useColors } from '@/hooks/use-color-scheme';
import { getProfile, saveProfile } from '@/lib/data/user-data';

const DEFAULT_NAME = 'Utilisateur';
const MAX_NAME_LENGTH = 30;
const TITLES = ['Observateur', 'Observatrice'];

type Props = { visible: boolean; name: string; onClose: () => void; onSaved: () => void };

// Fenêtre « Mon profil » : modifier le nom d'utilisateur et le titre.
export function EditProfileDialog({ visible, name, onClose, onSaved }: Props) {
  const colors = useColors();
  const [draft, setDraft] = useState('');
  const [draftTitle, setDraftTitle] = useState(TITLES[0]);

  // À chaque ouverture, on repart du profil actuel.
  useEffect(() => {
    if (visible) {
      setDraft(name);
      setDraftTitle(getProfile().titre_user);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  function save() {
    // Un nom vide revient au nom par défaut.
    const clean = draft.trim().slice(0, MAX_NAME_LENGTH) || DEFAULT_NAME;
    saveProfile({ ...getProfile(), nom_user: clean, titre_user: draftTitle });
    onSaved();
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.dialog, { backgroundColor: colors.surface }]}>
          <Text style={[styles.dialogTitle, { color: colors.text }]}>Mon profil</Text>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Nom d'utilisateur</Text>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={DEFAULT_NAME}
            placeholderTextColor={colors.textSecondary}
            maxLength={MAX_NAME_LENGTH}
            autoFocus
            selectTextOnFocus
            returnKeyType="done"
            onSubmitEditing={save}
            style={[styles.input, { color: colors.text, backgroundColor: colors.background }]}
          />
          <Text style={[styles.label, { color: colors.textSecondary }]}>Je suis</Text>
          <View style={styles.titles}>
            {TITLES.map((title) => {
              const active = title === draftTitle;
              return (
                <Pressable
                  key={title}
                  onPress={() => setDraftTitle(title)}
                  style={[styles.titleChip, { backgroundColor: active ? colors.primary : colors.background }]}>
                  <Text style={[styles.titleChipText, { color: active ? colors.onPrimary : colors.text }]}>{title}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.actions}>
            <Pressable onPress={onClose} hitSlop={8} style={styles.action}>
              <Text style={[styles.actionText, { color: colors.textSecondary }]}>Annuler</Text>
            </Pressable>
            <Pressable onPress={save} hitSlop={8} style={[styles.action, { backgroundColor: colors.primary }]}>
              <Text style={[styles.actionText, { color: colors.onPrimary }]}>Enregistrer</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(10,15,40,0.45)', justifyContent: 'center', padding: 24 },
  dialog: { borderRadius: 20, padding: 20, gap: 14 },
  dialogTitle: { fontSize: 18, fontWeight: '800' },
  input: { borderRadius: 12, paddingHorizontal: 14, height: 48, fontSize: 16 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: -6 },
  titles: { flexDirection: 'row', gap: 10 },
  titleChip: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  titleChipText: { fontSize: 15, fontWeight: '700' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  action: { paddingHorizontal: 16, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: 15, fontWeight: '700' },
});
