import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BRAND_INFO } from '../brandInfo';
import { discover } from '../discovery';
import { loadTvs, mergeTvs, sameTv, saveTvs } from '../savedTvs';
import { colors } from '../theme';
import type { Tv } from '../types';
import { AddTvForm } from './AddTvForm';
import { TextPrompt } from './TextPrompt';

export function TvList({ onPick }: { onPick: (tv: Tv) => void }) {
  const [tvs, setTvs] = useState<Tv[]>([]);
  const [scanning, setScanning] = useState(false);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState('');
  const [renaming, setRenaming] = useState<Tv | null>(null);

  useEffect(() => {
    loadTvs().then(setTvs);
  }, []);

  // Functional update so a scan finishing late doesn't overwrite a TV added meanwhile.
  const update = (change: (list: Tv[]) => Tv[]) =>
    setTvs((list) => {
      const next = change(list);
      saveTvs(next);
      return next;
    });

  const scan = async () => {
    setScanning(true);
    setMessage('');
    try {
      const found = await discover();
      update((list) => mergeTvs(list, found));
      setMessage(found.length ? `Found ${found.length} TV${found.length > 1 ? 's' : ''}` : 'No TV answered. Is it on, on the same Wi-Fi? You can add it by IP.');
    } catch (e) {
      setMessage(String(e));
    } finally {
      setScanning(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.title}>TV Remote</Text>
      <Text style={styles.subtitle}>Your TVs</Text>

      {tvs.length === 0 && !adding && (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📺</Text>
          <Text style={styles.emptyText}>No TVs yet. Scan your Wi-Fi, or add one by its IP address.</Text>
        </View>
      )}

      {tvs.map((tv) => {
        const info = BRAND_INFO[tv.brand];
        return (
          <Pressable
            key={`${tv.brand}@${tv.ip}`}
            onPress={() => onPick(tv)}
            accessibilityRole="button"
            accessibilityLabel={`${tv.name ?? info.label} TV at ${tv.ip}`}
            style={({ pressed }) => [styles.tv, pressed && styles.pressed]}
          >
            <View style={[styles.badge, { backgroundColor: info.color }]}>
              <Text style={styles.badgeText}>{info.label[0]}</Text>
            </View>
            <View style={styles.tvText}>
              <Text style={styles.tvName} numberOfLines={1}>{tv.name ?? info.label}</Text>
              <Text style={styles.tvIp}>{tv.name ? `${info.label} · ${tv.ip}` : tv.ip}</Text>
            </View>
            <Pressable
              onPress={() => setRenaming(tv)}
              accessibilityRole="button"
              accessibilityLabel={`Rename ${tv.name ?? info.label} TV`}
              hitSlop={12}
            >
              <MaterialCommunityIcons name="pencil-outline" size={20} color={colors.muted} />
            </Pressable>
            <Pressable
              onPress={() => update((list) => list.filter((t) => !sameTv(t, tv)))}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${tv.name ?? info.label} TV`}
              hitSlop={12}
            >
              <Text style={styles.remove}>✕</Text>
            </Pressable>
          </Pressable>
        );
      })}

      {!!message && <Text style={styles.message}>{message}</Text>}

      {adding ? (
        <AddTvForm
          onClose={() => setAdding(false)}
          onAdd={(tv) => {
            update((list) => mergeTvs(list, [tv]));
            setAdding(false);
          }}
        />
      ) : (
        <View style={styles.actions}>
          <Pressable onPress={scan} disabled={scanning} accessibilityRole="button" style={[styles.btn, styles.primary]}>
            {scanning ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Scan for TVs</Text>}
          </Pressable>
          <Pressable onPress={() => setAdding(true)} accessibilityRole="button" style={[styles.btn, styles.secondary]}>
            <Text style={styles.btnText}>Add by IP</Text>
          </Pressable>
        </View>
      )}
      {renaming && (
        <TextPrompt
          question={`Name this ${BRAND_INFO[renaming.brand].label} TV`}
          initial={renaming.name ?? ''}
          placeholder="Living room, Bedroom…"
          okLabel="Save"
          isCode={false}
          allowEmpty // empty = back to the brand name
          onCancel={() => setRenaming(null)}
          onAnswer={(name) => {
            update((list) => list.map((t) => (sameTv(t, renaming) ? { ...t, name: name || undefined } : t)));
            setRenaming(null);
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12, paddingBottom: 40 },
  title: { color: colors.text, fontSize: 32, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 15, marginBottom: 8 },
  empty: { alignItems: 'center', padding: 32, gap: 8, backgroundColor: colors.card, borderRadius: 20 },
  emptyIcon: { fontSize: 48 },
  emptyText: { color: colors.muted, textAlign: 'center', fontSize: 15 },
  tv: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  badge: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  tvText: { flex: 1 },
  tvName: { color: colors.text, fontSize: 17, fontWeight: '600' },
  tvIp: { color: colors.muted, fontSize: 13 },
  remove: { color: colors.muted, fontSize: 18, padding: 4 },
  message: { color: colors.muted, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  btn: { flex: 1, padding: 16, borderRadius: 16, alignItems: 'center' },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.border },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
