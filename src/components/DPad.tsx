import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import type { Key } from '../types';
import { KeyButton } from './KeyButton';

const EDGE = 8;

type Props = { size: number; press: (key: Key) => void; disabled: (key: Key) => boolean };

/** Round arrow pad with OK in the middle. Everything scales with `size` so the remote fits the screen. */
export function DPad({ size, press, disabled }: Props) {
  const arrowSize = Math.round(size / 4);
  const mid = size / 2 - arrowSize / 2 - 2; // -2: the ring's border
  const arrow = (key: Key, icon: 'chevron-up' | 'chevron-down' | 'chevron-left' | 'chevron-right', a11y: string, pos: object) => (
    <KeyButton
      icon={icon}
      a11y={a11y}
      onPress={() => press(key)}
      disabled={disabled(key)}
      size={arrowSize}
      color="transparent"
      style={[styles.arrow, pos]}
    />
  );
  return (
    <View style={[styles.ring, { width: size, height: size, borderRadius: size / 2 }]}>
      {arrow('up', 'chevron-up', 'Up', { top: EDGE, left: mid })}
      {arrow('down', 'chevron-down', 'Down', { bottom: EDGE, left: mid })}
      {arrow('left', 'chevron-left', 'Left', { left: EDGE, top: mid })}
      {arrow('right', 'chevron-right', 'Right', { right: EDGE, top: mid })}
      <KeyButton text="OK" a11y="OK" onPress={() => press('ok')} disabled={disabled('ok')} size={Math.round(size * 0.37)} color={colors.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.card, borderWidth: 2, borderColor: colors.accent,
  },
  arrow: { position: 'absolute' },
});
