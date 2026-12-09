import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { RemotePad } from './src/components/RemotePad';
import { TvList } from './src/components/TvList';
import type { Tv } from './src/types';

export default function App() {
  const [tv, setTv] = useState<Tv | null>(null);

  return (
    <View style={styles.container}>
      {tv ? <RemotePad tv={tv} onExit={() => setTv(null)} /> : <TvList onPick={setTv} />}
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 24, paddingTop: 56 },
});
