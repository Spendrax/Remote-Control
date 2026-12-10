import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import type { Key } from '../types';
import { KeyButton } from './KeyButton';

const SIZE = 260;
const ARROW = 64;
const EDGE = 10;
const MID = SIZE / 2 - ARROW / 2 - 1; // -1: the ring's border

type Props = { press: (key: Key) => void; disabled: (key: Key) => boolean };

/** Round arrow pad with OK in the middle. */
export function DPad({ press, disabled }: Props) {
  const arrow = (key: Key, icon: 'chevron-up' | 'chevron-down' | 'chevron-left' | 'chevron-right', a11y: string, pos: object) => (
    <KeyButton
      icon={icon}
      a11y={a11y}
      onPress={() => press(key)}
      disabled={disabled(key)}
      size={ARROW}
      color="transparent"
      style={[styles.arrow, pos]}
    />
  );
  return (
    <View style={styles.ring}>
      {arrow('up', 'chevron-up', 'Up', { top: EDGE, left: MID })}
      {arrow('down', 'chevron-down', 'Down', { bottom: EDGE, left: MID })}
      {arrow('left', 'chevron-left', 'Left', { left: EDGE, top: MID })}
      {arrow('right', 'chevron-right', 'Right', { right: EDGE, top: MID })}
      <KeyButton text="OK" a11y="OK" onPress={() => press('ok')} disabled={disabled('ok')} size={96} color={colors.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.card, borderWidth: 2, borderColor: colors.accent,
  },
  arrow: { position: 'absolute' },
});
