import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { KeyButton, type IconName } from './KeyButton';

type Side = { icon: IconName; a11y: string; onPress: () => void; disabled: boolean };
type Props = { up: Side; down: Side; centerIcon?: IconName; centerText?: string };

/** Tall pill with + on top and − below, like the volume / channel rockers on a real remote. */
export function Rocker({ up, down, centerIcon, centerText }: Props) {
  return (
    <View style={styles.pill}>
      <KeyButton {...up} size={50} color={colors.raised} />
      {centerIcon && <MaterialCommunityIcons name={centerIcon} size={22} color={colors.muted} />}
      {centerText && <Text style={styles.label}>{centerText}</Text>}
      <KeyButton {...down} size={50} color={colors.raised} />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    width: 64, paddingVertical: 7, borderRadius: 32, alignItems: 'center', gap: 10,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
  },
  label: { color: colors.muted, fontWeight: '700', fontSize: 15 },
});
