import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { tick } from '../haptics';
import { colors } from '../theme';
import type { TvApp } from '../types';

type Props = {
  load: () => Promise<TvApp[]>;
  onLaunch: (app: TvApp) => void;
  onClose: () => void;
};

/** Full-screen list of the TV's installed apps; tap one to open it on the TV. */
export function AppsSheet({ load, onLaunch, onClose }: Props) {
  const [apps, setApps] = useState<TvApp[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    load()
      .then((list) => setApps([...list].sort((a, b) => a.name.localeCompare(b.name))))
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <View style={styles.wrap}>
        <View style={styles.header}>
          <Text style={styles.title}>Apps on the TV</Text>
          <Pressable onPress={onClose} accessibilityRole="button" hitSlop={12}>
            <Text style={styles.close}>Close</Text>
          </Pressable>
        </View>
        {!apps && !error && <ActivityIndicator color={colors.text} style={styles.spinner} />}
        {!!error && <Text style={styles.error}>{error}</Text>}
        {apps && (
          <FlatList
            data={apps}
            keyExtractor={(a) => a.id}
            numColumns={2}
            columnWrapperStyle={styles.gridRow}
            contentContainerStyle={styles.grid}
            ListEmptyComponent={<Text style={styles.error}>No apps found.</Text>}
            renderItem={({ item }) => (
              <Pressable
                onPressIn={tick}
                onPress={() => onLaunch(item)}
                accessibilityRole="button"
                accessibilityLabel={`Open ${item.name}`}
                style={({ pressed }) => [styles.app, pressed && styles.pressed]}
              >
                <Text style={styles.appName} numberOfLines={2}>{item.name}</Text>
              </Pressable>
            )}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 48 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  title: { color: colors.text, fontSize: 24, fontWeight: '800' },
  close: { color: colors.accent, fontSize: 17 },
  spinner: { marginTop: 40 },
  error: { color: colors.muted, textAlign: 'center', marginTop: 24 },
  grid: { gap: 10, paddingBottom: 40 },
  gridRow: { gap: 10 },
  app: {
    flex: 1, minHeight: 72, padding: 14, borderRadius: 16, justifyContent: 'center',
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  appName: { color: colors.text, fontSize: 16, fontWeight: '600' },
});
