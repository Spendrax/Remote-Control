export type Brand = 'roku' | 'samsung' | 'lg' | 'androidtv' | 'firetv' | 'vizio' | 'sony' | 'panasonic' | 'philips';

/**
 * `name` is the user's own label for the TV ("Living room"); brand + ip identify it.
 * `mac` is learned while connected, to wake the TV with Wake-on-LAN once it's off.
 */
export type Tv = { brand: Brand; ip: string; name?: string; mac?: string };

export type Digit = 'num0' | 'num1' | 'num2' | 'num3' | 'num4' | 'num5' | 'num6' | 'num7' | 'num8' | 'num9';

export type Key =
  | 'power' | 'volUp' | 'volDown' | 'mute' | 'chUp' | 'chDown'
  | 'up' | 'down' | 'left' | 'right' | 'ok'
  | 'back' | 'home' | 'menu' | 'input' | 'exit'
  | 'rewind' | 'play' | 'pause' | 'forward'
  | 'guide' | 'info' | 'subtitles'
  | 'netflix' | 'youtube'
  | Digit;

export const DIGITS: Digit[] = ['num1', 'num2', 'num3', 'num4', 'num5', 'num6', 'num7', 'num8', 'num9', 'num0'];

export type Remote = {
  /** Keys this TV understands; the pad greys out the rest. */
  keys: Key[];
  send(key: Key): Promise<void>;
  /** Types text into the TV's focused search box. Missing on TVs that can't receive text. */
  typeText?(text: string): Promise<void>;
  /** Installed apps, and opening one. Missing on TVs that can't list them. */
  listApps?(): Promise<TvApp[]>;
  launchApp?(id: string): Promise<void>;
  /** The TV's network (MAC) address, when the TV tells it. */
  mac?: string;
  close(): void;
};

export type TvApp = { id: string; name: string };

/** Shows a question to the user (a PIN on the TV, a pre-shared key…) and resolves with their answer. */
export type Ask = (question: string) => Promise<string>;

/** Key → brand-specific code. Partial: not every TV has every button. */
export type KeyMap<T> = Partial<Record<Key, T>>;

/** The keys a map covers, for Remote.keys. */
export const keysOf = (map: KeyMap<unknown>) => Object.keys(map) as Key[];

/** The code for a key, or an error if this TV has no such button. */
export function codeFor<T>(map: KeyMap<T>, key: Key): T {
  const code = map[key];
  if (code === undefined) throw new Error('This TV has no such button');
  return code;
}
