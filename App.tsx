import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { RemotePad } from './src/components/RemotePad';
import { TvList } from './src/components/TvList';
import { colors } from './src/theme';
import type { Tv } from './src/types';

export default function App() {
  const [tv, setTv] = useState<Tv | null>(null);

  return (
    <View style={styles.container}>
      {tv ? <RemotePad tv={tv} onExit={() => setTv(null)} /> : <TvList onPick={setTv} />}
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16, paddingTop: 48, paddingBottom: 28 /* clear of the gesture bar */ },
});
