import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../theme';

type Props = {
  question: string;
  onAnswer: (answer: string) => void;
  onCancel: () => void;
  okLabel?: string;
  initial?: string;
  placeholder?: string;
  isCode?: boolean; // big spaced capitals, for pairing codes
  allowEmpty?: boolean;
};

/** Popup with one text box: a pairing code, Sony's pre-shared key, or a TV's name. */
export function TextPrompt({
  question, onAnswer, onCancel, okLabel = 'Pair', initial = '', placeholder = 'Code', isCode = true, allowEmpty,
}: Props) {
  const [value, setValue] = useState(initial);
  const submit = () => (allowEmpty || value.trim()) && onAnswer(value.trim());

  return (
    <Modal transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.box}>
          <Text style={styles.question}>{question}</Text>
          <TextInput
            style={[styles.input, !isCode && styles.plain]}
            value={value}
            onChangeText={setValue}
            onSubmitEditing={submit}
            autoFocus
            autoCapitalize={isCode ? 'characters' : 'sentences'}
            autoCorrect={false}
            placeholderTextColor={colors.muted}
            placeholder={placeholder}
            accessibilityLabel={question}
          />
          <View style={styles.actions}>
            <Pressable onPress={onCancel} accessibilityRole="button" style={styles.action}>
              <Text style={styles.cancel}>Cancel</Text>
            </Pressable>
            <Pressable onPress={submit} accessibilityRole="button" style={[styles.action, styles.okBtn]}>
              <Text style={styles.ok}>{okLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000a', justifyContent: 'center', padding: 24 },
  box: { backgroundColor: colors.card, borderRadius: 20, padding: 20, gap: 16, borderWidth: 1, borderColor: colors.border },
  question: { color: colors.text, fontSize: 17, fontWeight: '600' },
  input: {
    backgroundColor: colors.bg, color: colors.text, fontSize: 24, letterSpacing: 4, textAlign: 'center',
    borderRadius: 12, padding: 14, borderWidth: 1, borderColor: colors.border,
  },
  plain: { fontSize: 18, letterSpacing: 0, textAlign: 'left' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  action: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10 },
  okBtn: { backgroundColor: colors.accent },
  cancel: { color: colors.muted, fontSize: 16 },
  ok: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
