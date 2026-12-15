import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ReactElement } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { BRAND_INFO } from '../brandInfo';
import { tick } from '../haptics';
import { colors } from '../theme';
import type { Key, Tv } from '../types';
import { useRemote } from '../useRemote';
import { useVolumeKeys } from '../useVolumeKeys';
import { TextPrompt } from './TextPrompt';
import { AppsSheet } from './AppsSheet';
import { DPad } from './DPad';
import { KeyButton, type IconName } from './KeyButton';
import { NumPad } from './NumPad';
import { Rocker } from './Rocker';
import { Touchpad } from './Touchpad';

// [key, icon, screen-reader label]
type Btn = [Key, IconName, string];
const GRID: Btn[] = [
  ['back', 'arrow-u-left-top', 'Back'], ['home', 'home-outline', 'Home'], ['menu', 'menu', 'Menu'],
  ['mute', 'volume-off', 'Mute'], ['input', 'video-input-hdmi', 'Input'], ['exit', 'exit-to-app', 'Exit'],
];
const MEDIA: Btn[] = [
  ['rewind', 'rewind', 'Rewind'], ['play', 'play', 'Play'], ['pause', 'pause', 'Pause'], ['forward', 'fast-forward', 'Fast forward'],
];
const EXTRAS: Btn[] = [
  ['guide', 'television-guide', 'Guide'], ['info', 'information-outline', 'Info'], ['subtitles', 'subtitles-outline', 'Subtitles'],
];
// Heights (dp) of the fixed rows, used to size the round pad so the whole remote fits without scrolling.
const ROW = { top: 60, banner: 52, apps: 56, toggle: 50, controls: 160, media: 50, extras: 50 };
const GAP = 8;

type Mode = 'arrows' | 'swipe' | 'numbers';
const MODES: [Mode, IconName, string][] = [
  ['arrows', 'gamepad', 'Arrows'], ['swipe', 'gesture-swipe', 'Swipe'], ['numbers', 'dialpad', '123'],
];

const APPS: [Key, IconName, string, string][] = [
  ['netflix', 'netflix', 'Netflix', '#e50914'],
  ['youtube', 'youtube', 'YouTube', '#ff0033'],
];

export function RemotePad({ tv, onExit, onTvChange }: { tv: Tv; onExit: () => void; onTvChange: (tv: Tv) => void }) {
  const info = BRAND_INFO[tv.brand];
  const { remote, connecting, status, error, question, setQuestion, press, disabled, typeText, launchApp, wakeUp } = useRemote(tv, onTvChange);
  const [mode, setMode] = useState<Mode>('arrows');
  const [typing, setTyping] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  useVolumeKeys(!disabled('volUp'), () => press('volUp'), () => press('volDown'));
  const [height, setHeight] = useState(0);

  const key = ([k, icon, a11y]: Btn, size: number, width?: number, height?: number) => (
    <KeyButton key={k} icon={icon} a11y={a11y} onPress={() => press(k)} disabled={disabled(k)} size={size} width={width} height={height} />
  );
  // Only the app shortcuts this TV has.
  const apps = APPS.reduce<ReactElement[]>(
    (out, [k, icon, label, tint]) =>
      disabled(k)
        ? out
        : [
            ...out,
            <Pressable key={k} onPressIn={tick} onPress={() => press(k)} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.app, pressed && styles.pressed]}>
              <MaterialCommunityIcons name={icon} size={24} color={tint} />
              <Text style={styles.appText} numberOfLines={1}>{label}</Text>
            </Pressable>,
          ],
    remote?.listApps
      ? [
          <Pressable key="all" onPressIn={tick} onPress={() => setBrowsing(true)} accessibilityRole="button" accessibilityLabel="All apps" style={({ pressed }) => [styles.app, pressed && styles.pressed]}>
            <MaterialCommunityIcons name="apps" size={24} color={colors.text} />
            <Text style={styles.appText}>Apps</Text>
          </Pressable>,
        ]
      : [],
  );

  const rows = [
    ROW.top, ROW.toggle, ROW.controls, ROW.media, ROW.extras,
    ...(apps.length ? [ROW.apps] : []),
    ...(connecting || status ? [ROW.banner] : []),
    ...(error ? [ROW.banner] : []),
  ];
  const fixed = rows.reduce((sum, h) => sum + h + GAP, GAP); // one gap per row, plus the pad's
  const padSize = height ? Math.max(150, Math.min(260, height - fixed)) : 260;

  return (
    <View style={styles.wrap} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      <View style={styles.top}>
        <KeyButton icon="chevron-left" a11y="Back to TV list" onPress={onExit} size={48} color="transparent" />
        <View style={styles.titleBox}>
          <View style={[styles.dot, { backgroundColor: remote ? '#22c55e' : error ? colors.danger : colors.muted }]} />
          <View style={styles.titleText}>
            <Text style={styles.title} numberOfLines={1}>{tv.name ?? info.label}</Text>
            <Text style={styles.ip}>{tv.name ? `${info.label} · ${tv.ip}` : tv.ip}</Text>
          </View>
        </View>
        <KeyButton
          icon="power"
          a11y={remote ? 'Power' : 'Turn the TV on'}
          onPress={() => (remote ? press('power') : wakeUp())}
          disabled={remote ? disabled('power') : !tv.mac || connecting}
          size={60}
          iconColor={colors.danger}
        />
      </View>

      {(connecting || !!status) && (
        <View style={styles.banner}>
          <ActivityIndicator color={colors.text} />
          <Text style={styles.bannerText}>{status || `Connecting… ${info.setup}. The first time can take up to a minute.`}</Text>
        </View>
      )}
      {!!error && (
        <View style={[styles.banner, styles.errorBanner]}>
          <Text style={styles.bannerText}>{error}</Text>
        </View>
      )}

      {apps.length > 0 && <View style={[styles.row, styles.appsRow]}>{apps}</View>}

      <View style={styles.modeRow}>
        <View style={styles.toggle} accessibilityRole="tablist">
          {MODES.map(([m, icon, label]) => (
            <Pressable
              key={m}
              onPress={() => setMode(m)}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === m }}
              style={[styles.tab, mode === m && styles.tabOn]}
            >
              <MaterialCommunityIcons name={icon} size={18} color={colors.text} />
              <Text style={styles.tabText}>{label}</Text>
            </Pressable>
          ))}
        </View>
        <KeyButton icon="keyboard-outline" a11y="Type on the TV" onPress={() => setTyping(true)} disabled={!remote?.typeText} size={48} />
      </View>

      {mode === 'arrows' && <DPad size={padSize} press={press} disabled={disabled} />}
      {mode === 'swipe' && <Touchpad size={padSize} press={press} disabled={!remote} />}
      {mode === 'numbers' && <NumPad size={padSize} press={press} disabled={disabled} />}

      <View style={styles.controls}>
        <Rocker
          up={{ icon: 'plus', a11y: 'Volume up', onPress: () => press('volUp'), disabled: disabled('volUp') }}
          down={{ icon: 'minus', a11y: 'Volume down', onPress: () => press('volDown'), disabled: disabled('volDown') }}
          centerIcon="volume-high"
        />
        <View style={styles.grid}>{GRID.map((b) => key(b, 52))}</View>
        <Rocker
          up={{ icon: 'chevron-up', a11y: 'Channel up', onPress: () => press('chUp'), disabled: disabled('chUp') }}
          down={{ icon: 'chevron-down', a11y: 'Channel down', onPress: () => press('chDown'), disabled: disabled('chDown') }}
          centerText="CH"
        />
      </View>

      <View style={styles.row}>{MEDIA.map((b) => key(b, 0, 74, 50))}</View>
      <View style={styles.row}>{EXTRAS.map((b) => key(b, 0, 96, 50))}</View>

      {browsing && remote?.listApps && (
        <AppsSheet
          load={remote.listApps}
          onClose={() => setBrowsing(false)}
          onLaunch={(app) => {
            launchApp(app.id);
            setBrowsing(false);
          }}
        />
      )}
      {typing && (
        <TextPrompt
          question="Type on the TV (open its search box first)"
          placeholder="Search…"
          okLabel="Send"
          isCode={false}
          onCancel={() => setTyping(false)}
          onAnswer={(text) => {
            typeText(text);
            setTyping(false);
          }}
        />
      )}
      {question && (
        <TextPrompt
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
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'space-between', gap: GAP },
  top: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 8 },
  titleBox: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  titleText: { flexShrink: 1 }, // lets a long TV name end in … instead of pushing the power button off
  title: { color: colors.text, fontSize: 20, fontWeight: '700' },
  ip: { color: colors.muted, fontSize: 13 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'stretch', padding: 12, borderRadius: 14, backgroundColor: colors.card },
  errorBanner: { backgroundColor: '#7f1d1d' },
  bannerText: { color: colors.text, flex: 1, fontSize: 14 },
  row: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  appsRow: { alignSelf: 'stretch' },
  app: {
    flex: 1, maxWidth: 160, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 14, paddingHorizontal: 8, borderRadius: 18, backgroundColor: colors.raised,
  },
  pressed: { opacity: 0.7 },
  appText: { color: colors.text, fontSize: 16, fontWeight: '700' },
  toggle: { flexDirection: 'row', padding: 4, borderRadius: 999, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  modeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 10, borderRadius: 999 },
  tabOn: { backgroundColor: colors.accent },
  tabText: { color: colors.text, fontWeight: '600' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 10 }, // 64 + 10 + 176 + 10 + 64 = 324: fits a 360dp phone minus padding
  grid: { width: 52 * 3 + 2 * 10, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
