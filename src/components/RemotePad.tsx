import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { BRAND_INFO } from '../brandInfo';
import { connect } from '../brands';
import { colors } from '../theme';
import type { Key, Remote, Tv } from '../types';
import { CodePrompt } from './CodePrompt';
import { RoundButton } from './RoundButton';

type Question = { text: string; resolve: (answer: string) => void; reject: (e: Error) => void };

const DPAD = 240;

export function RemotePad({ tv, onExit }: { tv: Tv; onExit: () => void }) {
  const info = BRAND_INFO[tv.brand];
  const [remote, setRemote] = useState<Remote | null>(null);
  const [connecting, setConnecting] = useState(true);
  const [error, setError] = useState('');
  const [question, setQuestion] = useState<Question | null>(null);

  useEffect(() => {
    let r: Remote | null = null;
    let cancelled = false;
    const ask = (text: string) => new Promise<string>((resolve, reject) => setQuestion({ text, resolve, reject }));
    connect(tv, ask)
      .then((res) => {
        r = res;
        if (cancelled) return res.close();
        setRemote(res);
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => !cancelled && setConnecting(false));
    return () => {
      cancelled = true;
      r?.close();
    };
  }, [tv]);

  const press = (key: Key) => remote?.send(key).catch((e) => setError(e instanceof Error ? e.message : String(e)));
  const btn = (key: Key, label: string, a11y: string, extra?: object) => (
    <RoundButton label={label} a11y={a11y} onPress={() => press(key)} disabled={!remote} {...extra} />
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <Pressable onPress={onExit} accessibilityRole="button" accessibilityLabel="Back to TV list" hitSlop={12}>
          <Text style={styles.backLink}>‹ TVs</Text>
        </Pressable>
        <View style={styles.titleBox}>
          <Text style={styles.title}>{info.label}</Text>
          <View style={styles.statusRow}>
            <View style={[styles.dot, { backgroundColor: remote ? '#22c55e' : error ? colors.danger : colors.muted }]} />
            <Text style={styles.ip}>{tv.ip}</Text>
          </View>
        </View>
        {btn('power', '⏻', 'Power', { color: colors.danger, size: 56 })}
      </View>

      {connecting && (
        <View style={styles.banner}>
          <ActivityIndicator color={colors.text} />
          <Text style={styles.bannerText}>Connecting… {info.setup}. The first time can take up to a minute.</Text>
        </View>
      )}
      {!!error && (
        <View style={[styles.banner, styles.errorBanner]}>
          <Text style={styles.bannerText}>{error}</Text>
        </View>
      )}

      <View style={[styles.dpad, !remote && styles.off]}>
        {btn('up', '▲', 'Up', { style: [styles.arrow, { top: 8, left: DPAD / 2 - 32 }], color: 'transparent' })}
        {btn('down', '▼', 'Down', { style: [styles.arrow, { bottom: 8, left: DPAD / 2 - 32 }], color: 'transparent' })}
        {btn('left', '◀', 'Left', { style: [styles.arrow, { left: 8, top: DPAD / 2 - 32 }], color: 'transparent' })}
        {btn('right', '▶', 'Right', { style: [styles.arrow, { right: 8, top: DPAD / 2 - 32 }], color: 'transparent' })}
        {btn('ok', 'OK', 'OK', { size: 88, color: colors.accent })}
      </View>

      <View style={styles.row}>
        {btn('back', '↩', 'Back')}
        {btn('home', '⌂', 'Home')}
        {btn('mute', '🔇', 'Mute')}
      </View>

      <View style={styles.volume}>
        {btn('volDown', '−', 'Volume down', { color: 'transparent' })}
        <Text style={styles.volLabel}>VOL</Text>
        {btn('volUp', '+', 'Volume up', { color: 'transparent' })}
      </View>

      {question && (
        <CodePrompt
          question={question.text}
          onAnswer={(a) => {
            question.resolve(a);
            setQuestion(null);
          }}
          onCancel={() => {
            question.reject(new Error('Pairing cancelled'));
            setQuestion(null);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', gap: 24 },
  top: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 12 },
  backLink: { color: colors.accent, fontSize: 17 },
  titleBox: { flex: 1, alignItems: 'center' },
  title: { color: colors.text, fontSize: 20, fontWeight: '700' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  ip: { color: colors.muted, fontSize: 13 },
  banner: {
    flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'stretch',
    padding: 12, borderRadius: 14, backgroundColor: colors.card,
  },
  errorBanner: { backgroundColor: '#7f1d1d' },
  bannerText: { color: colors.text, flex: 1, fontSize: 14 },
  dpad: {
    width: DPAD, height: DPAD, borderRadius: DPAD / 2, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
  },
  arrow: { position: 'absolute', borderWidth: 0 },
  off: { opacity: 0.5 },
  row: { flexDirection: 'row', gap: 28 },
  volume: {
    flexDirection: 'row', alignItems: 'center', gap: 24, paddingHorizontal: 8, borderRadius: 40,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
  },
  volLabel: { color: colors.muted, fontWeight: '700', letterSpacing: 2 },
});
