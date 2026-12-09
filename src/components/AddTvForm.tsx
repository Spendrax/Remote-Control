import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { BRAND_INFO } from '../brandInfo';
import { colors } from '../theme';
import type { Brand, Tv } from '../types';

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

/** For TVs the scan doesn't find: pick the brand, type the IP (shown in the TV's network settings). */
export function AddTvForm({ onAdd, onClose }: { onAdd: (tv: Tv) => void; onClose: () => void }) {
  const [brand, setBrand] = useState<Brand | null>(null);
  const [ip, setIp] = useState('');
  const valid = brand && IPV4.test(ip.trim());

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Add a TV by IP</Text>
      <View style={styles.chips}>
        {(Object.keys(BRAND_INFO) as Brand[]).map((b) => (
          <Pressable
            key={b}
            onPress={() => setBrand(b)}
            accessibilityRole="radio"
            accessibilityState={{ selected: brand === b }}
            style={[styles.chip, brand === b && { backgroundColor: BRAND_INFO[b].color, borderColor: BRAND_INFO[b].color }]}
          >
            <Text style={styles.chipText}>{BRAND_INFO[b].label}</Text>
          </Pressable>
        ))}
      </View>
      {brand && <Text style={styles.hint}>{BRAND_INFO[brand].setup}</Text>}
      <TextInput
        style={styles.input}
        value={ip}
        onChangeText={setIp}
        placeholder="192.168.1.42"
        placeholderTextColor={colors.muted}
        keyboardType="decimal-pad"
        accessibilityLabel="TV IP address"
      />
      <View style={styles.actions}>
        <Pressable onPress={onClose} accessibilityRole="button" style={styles.action}>
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={() => valid && onAdd({ brand, ip: ip.trim() })}
          disabled={!valid}
          accessibilityRole="button"
          style={[styles.action, styles.add, !valid && styles.off]}
        >
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 20, padding: 16, gap: 12, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.text, fontSize: 17, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.border },
  chipText: { color: colors.text },
  hint: { color: colors.muted, fontSize: 13 },
  input: {
    backgroundColor: colors.bg, color: colors.text, fontSize: 18, borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: colors.border,
  },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  action: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10 },
  add: { backgroundColor: colors.accent },
  off: { opacity: 0.4 },
  cancel: { color: colors.muted, fontSize: 16 },
  addText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
