import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { tick } from '../haptics';
import { colors } from '../theme';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type Props = {
  a11y: string; // what a screen reader says
  onPress: () => void;
  icon?: IconName;
  text?: string;
  size?: number; // round button diameter
  width?: number; // set width + height for a pill instead of a circle
  height?: number;
  color?: string;
  iconColor?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function KeyButton({
  a11y, onPress, icon, text, size = 60, width, height, color = colors.raised, iconColor = colors.text, disabled, style,
}: Props) {
  const w = width ?? size;
  const h = height ?? size;
  return (
    <Pressable
      onPressIn={tick} // on touch, not release, so it feels instant
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.btn,
        { width: w, height: h, borderRadius: Math.min(w, h) / 2, backgroundColor: color },
        pressed && styles.pressed,
        disabled && styles.off,
        style,
      ]}
    >
      {icon && <MaterialCommunityIcons name={icon} size={Math.min(w, h) * 0.45} color={iconColor} />}
      {text && <Text style={[styles.text, { color: iconColor, fontSize: Math.min(w, h) * 0.32 }]}>{text}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  pressed: { transform: [{ scale: 0.93 }], opacity: 0.75 },
  off: { opacity: 0.3 },
  text: { fontWeight: '700' },
});
