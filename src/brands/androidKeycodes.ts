import type { KeyMap } from '../types';

// Android KeyEvent codes, shared by Google TV (remote protocol) and Fire TV (adb input keyevent).
export const ANDROID_KEYCODES: KeyMap<number> = {
  power: 26, volUp: 24, volDown: 25, mute: 164, chUp: 166, chDown: 167,
  up: 19, down: 20, left: 21, right: 22, ok: 23,
  back: 4, home: 3, menu: 82, input: 178,
  rewind: 89, play: 126, pause: 127, forward: 90,
  guide: 172, info: 165, subtitles: 175,
  num0: 7, num1: 8, num2: 9, num3: 10, num4: 11, num5: 12, num6: 13, num7: 14, num8: 15, num9: 16,
};

// Characters an Android TV accepts as plain key presses (no Shift). Letters go lowercase: TV search ignores case.
const CHAR_CODES: Record<string, number> = {
  ' ': 62, '.': 56, ',': 55, '@': 77, '-': 69, '/': 76, "'": 75, '=': 70, ';': 74, '[': 71, ']': 72,
  ...Object.fromEntries(Array.from('abcdefghijklmnopqrstuvwxyz', (c, i) => [c, 29 + i])),
  ...Object.fromEntries(Array.from('0123456789', (c, i) => [c, 7 + i])),
};

/** Text → Android key codes, skipping characters that would need Shift or a special keyboard. */
export const textToKeycodes = (text: string) =>
  Array.from(text.toLowerCase()).reduce<number[]>(
    (codes, c) => (CHAR_CODES[c] === undefined ? codes : [...codes, CHAR_CODES[c]]),
    [],
  );
