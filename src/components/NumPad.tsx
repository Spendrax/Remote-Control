import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { DIGITS, type Key } from '../types';
import { KeyButton } from './KeyButton';

type Props = { size: number; press: (key: Key) => void; disabled: (key: Key) => boolean };

/** 1–9 then 0, for typing channel numbers. Same height as the D-pad so the layout doesn't jump. */
export function NumPad({ size, press, disabled }: Props) {
  const btn = Math.min(58, Math.floor((size - 3 * 6) / 4)); // 4 rows must fit in the pad's height
  return (
    <View style={[styles.grid, { height: size }]}>
      {DIGITS.map((d) => (
        <KeyButton
          key={d}
          text={d.slice(3)}
          a11y={d.slice(3)}
          onPress={() => press(d)}
          disabled={disabled(d)}
          size={btn}
          color={colors.card}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { width: 230, flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', alignContent: 'center' },
});
