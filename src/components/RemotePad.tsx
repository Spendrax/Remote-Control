import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { connect } from '../brands';
import type { Key, Remote, Tv } from '../types';

// [key, visible label, screen-reader label]; null = empty grid cell.
type Btn = [Key, string, string] | null;
const ROWS: Btn[][] = [
  [['power', '⏻', 'Power'], null, ['mute', '🔇', 'Mute']],
  [null, ['up', '▲', 'Up'], null],
  [['left', '◀', 'Left'], ['ok', 'OK', 'OK'], ['right', '▶', 'Right']],
  [null, ['down', '▼', 'Down'], null],
  [['back', '↩', 'Back'], ['home', '⌂', 'Home'], null],
  [['volDown', 'Vol −', 'Volume down'], null, ['volUp', 'Vol +', 'Volume up']],
];

const CONNECTING = 'Connecting… accept the prompt on the TV if it shows one.';

export function RemotePad({ tv, onExit }: { tv: Tv; onExit: () => void }) {
  const [remote, setRemote] = useState<Remote | null>(null);
  const [status, setStatus] = useState(CONNECTING);

  useEffect(() => {
    let r: Remote | null = null;
    let cancelled = false;
    connect(tv)
      .then((res) => {
        r = res;
        if (cancelled) return res.close();
        setRemote(res);
        setStatus('');
      })
      .catch((e) => !cancelled && setStatus(String(e)));
    return () => {
      cancelled = true;
      r?.close();
    };
  }, [tv]);

  const press = (key: Key) => remote?.send(key).catch((e) => setStatus(String(e)));

  return (
    <View style={styles.wrap}>
      <Pressable onPress={onExit} accessibilityRole="button">
        <Text style={styles.link}>‹ TVs</Text>
      </Pressable>
      <Text style={styles.title}>{tv.brand.toUpperCase()} — {tv.ip}</Text>
      {!!status && <Text style={styles.status}>{status}</Text>}
      {status === CONNECTING && <ActivityIndicator />}
      {ROWS.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((b, j) =>
            b ? (
              <Pressable
                key={j}
                style={[styles.btn, !remote && styles.off]}
                disabled={!remote}
                onPress={() => press(b[0])}
                accessibilityRole="button"
                accessibilityLabel={b[2]}
              >
                <Text style={styles.btnText}>{b[1]}</Text>
              </Pressable>
            ) : (
              <View key={j} style={styles.btnSpace} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12, alignItems: 'center' },
  link: { color: '#2563eb', fontSize: 16 },
  title: { fontSize: 18, fontWeight: '600' },
  status: { color: '#475569', textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12 },
  btn: { width: 88, height: 64, borderRadius: 16, backgroundColor: '#1e293b', alignItems: 'center', justifyContent: 'center' },
  btnSpace: { width: 88, height: 64 },
  off: { opacity: 0.4 },
  btnText: { color: '#fff', fontSize: 20 },
});
