import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { DIGITS, type Key } from '../types';
import { KeyButton } from './KeyButton';

type Props = { press: (key: Key) => void; disabled: (key: Key) => boolean };

/** 1–9 then 0, for typing channel numbers. Same height as the D-pad so the layout doesn't jump. */
export function NumPad({ press, disabled }: Props) {
  return (
    <View style={styles.grid}>
      {DIGITS.map((d) => (
        <KeyButton
          key={d}
          text={d.slice(3)}
          a11y={d.slice(3)}
          onPress={() => press(d)}
          disabled={disabled(d)}
          size={58}
          color={colors.card}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { width: 230, height: 260, flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', alignContent: 'center' },
});
