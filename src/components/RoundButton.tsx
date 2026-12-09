import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../theme';

type Props = {
  label: string; // what's drawn on the button
  a11y: string; // what a screen reader says
  onPress: () => void;
  size?: number;
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function RoundButton({ label, a11y, onPress, size = 64, color = colors.raised, disabled, style }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [
        styles.btn,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
        pressed && styles.pressed,
        disabled && styles.off,
        style,
      ]}
    >
      <Text style={[styles.label, { fontSize: size * 0.32 }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  pressed: { transform: [{ scale: 0.92 }], opacity: 0.8 },
  off: { opacity: 0.35 },
  label: { color: colors.text, fontWeight: '600' },
});
