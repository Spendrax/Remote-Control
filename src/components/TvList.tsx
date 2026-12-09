import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { discover } from '../discovery';
import type { Tv } from '../types';

const LABEL = { roku: 'Roku', samsung: 'Samsung', lg: 'LG' };

export function TvList({ onPick }: { onPick: (tv: Tv) => void }) {
  const [tvs, setTvs] = useState<Tv[]>([]);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');

  const scan = async () => {
    setScanning(true);
    setError('');
    try {
      const found = await discover();
      setTvs(found);
      if (!found.length) setError('No TV found. Same Wi-Fi? TV on?');
    } catch (e) {
      setError(String(e));
    } finally {
      setScanning(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <Pressable style={styles.scan} onPress={scan} disabled={scanning} accessibilityRole="button">
        {scanning ? <ActivityIndicator color="#fff" /> : <Text style={styles.scanText}>Find TVs</Text>}
      </Pressable>
      {!!error && <Text style={styles.error}>{error}</Text>}
      {tvs.map((tv) => (
        <Pressable key={tv.ip} style={styles.row} onPress={() => onPick(tv)} accessibilityRole="button">
          <Text style={styles.rowText}>{LABEL[tv.brand]} — {tv.ip}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  scan: { backgroundColor: '#2563eb', padding: 16, borderRadius: 12, alignItems: 'center' },
  scanText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  error: { color: '#b91c1c' },
  row: { padding: 16, borderRadius: 12, backgroundColor: '#f1f5f9' },
  rowText: { fontSize: 16 },
});
