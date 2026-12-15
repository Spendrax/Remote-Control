import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { RemotePad } from './src/components/RemotePad';
import { TvList } from './src/components/TvList';
import { loadLastTv, saveLastTv } from './src/savedTvs';
import { colors } from './src/theme';
import type { Tv } from './src/types';

export default function App() {
  const [tv, setTv] = useState<Tv | null>(null);
  const [ready, setReady] = useState(false);

  // Start straight on the TV used last time (the back arrow still leads to the list).
  useEffect(() => {
    loadLastTv()
      .then(setTv, () => {})
      .finally(() => setReady(true));
  }, []);

  const pick = (next: Tv) => {
    setTv(next);
    saveLastTv(next);
  };

  return (
    <View style={styles.container}>
      {ready && (tv ? <RemotePad tv={tv} onExit={() => setTv(null)} onTvChange={pick} /> : <TvList onPick={pick} />)}
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 48, paddingBottom: 28 /* clear of the gesture bar */ },
});
