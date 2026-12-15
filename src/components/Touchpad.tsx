import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { tick } from '../haptics';
import { colors } from '../theme';
import type { Key } from '../types';

const STEP = 50; // dp of finger travel per arrow press: a long swipe moves several items
const TAP = 10; // less movement than this counts as a tap → OK

type Props = { size: number; press: (key: Key) => void; disabled: boolean };

/** Swipe area: swipe to move (one arrow per STEP of travel), tap for OK. */
export function Touchpad({ size, press, disabled }: Props) {
  const pressRef = useRef(press);
  pressRef.current = press;

  const responder = useMemo(() => {
    let sentX = 0;
    let sentY = 0;
    const fire = (key: Key) => {
      tick();
      pressRef.current(key);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        sentX = 0;
        sentY = 0;
      },
      onPanResponderMove: (_, { dx, dy }) => {
        // Only the main direction counts, so a slightly diagonal swipe doesn't zig-zag.
        if (Math.abs(dx) >= Math.abs(dy)) {
          while (dx - sentX >= STEP) (sentX += STEP), fire('right');
          while (sentX - dx >= STEP) (sentX -= STEP), fire('left');
        } else {
          while (dy - sentY >= STEP) (sentY += STEP), fire('down');
          while (sentY - dy >= STEP) (sentY -= STEP), fire('up');
        }
      },
      onPanResponderRelease: (_, { dx, dy }) => {
        if (Math.abs(dx) < TAP && Math.abs(dy) < TAP) fire('ok');
      },
    });
  }, []);

  return (
    <View
      {...(disabled ? {} : responder.panHandlers)}
      style={[styles.pad, { width: size + 40, height: size }, disabled && styles.off]}
      accessible
      accessibilityLabel="Touchpad: swipe to move, tap for OK. Screen-reader users: use the Arrows tab."
    >
      <MaterialCommunityIcons name="gesture-swipe" size={40} color={colors.muted} />
      <Text style={styles.hint}>Swipe to move · Tap for OK</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    borderRadius: 28, backgroundColor: colors.card, borderWidth: 2, borderColor: colors.accent,
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  off: { opacity: 0.4 },
  hint: { color: colors.muted, fontSize: 14 },
});
