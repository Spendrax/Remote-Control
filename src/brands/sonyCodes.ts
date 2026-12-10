import type { Key, KeyMap } from '../types';

// Sony names for each key, as the TV lists them in getRemoteControllerInfo. Several names = model variants.
const SONY_NAMES: Record<Key, string[]> = {
  power: ['Power', 'TvPower', 'PowerOff'], volUp: ['VolumeUp'], volDown: ['VolumeDown'], mute: ['Mute'],
  chUp: ['ChannelUp'], chDown: ['ChannelDown'],
  up: ['Up'], down: ['Down'], left: ['Left'], right: ['Right'], ok: ['Confirm'],
  back: ['Return'], home: ['Home'], menu: ['Options', 'ActionMenu'], input: ['Input'], exit: ['Exit'],
  rewind: ['Rewind'], play: ['Play'], pause: ['Pause'], forward: ['Forward'],
  guide: ['GGuide', 'EPG', 'Guide'], info: ['Display', 'Info'], subtitles: ['SubTitle', 'Subtitle', 'ClosedCaption'],
  netflix: ['Netflix'], youtube: ['YouTube'],
  num0: ['Num0'], num1: ['Num1'], num2: ['Num2'], num3: ['Num3'], num4: ['Num4'],
  num5: ['Num5'], num6: ['Num6'], num7: ['Num7'], num8: ['Num8'], num9: ['Num9'],
};

// Codes common to Bravia models: used when the TV won't share its list, and for keys its list names differently.
export const FALLBACK_IRCC: KeyMap<string> = {
  power: 'AAAAAQAAAAEAAAAVAw==', volUp: 'AAAAAQAAAAEAAAASAw==', volDown: 'AAAAAQAAAAEAAAATAw==',
  mute: 'AAAAAQAAAAEAAAAUAw==', up: 'AAAAAQAAAAEAAAB0Aw==', down: 'AAAAAQAAAAEAAAB1Aw==',
  left: 'AAAAAQAAAAEAAAA0Aw==', right: 'AAAAAQAAAAEAAAAzAw==', ok: 'AAAAAQAAAAEAAABlAw==',
  back: 'AAAAAgAAAJcAAAAjAw==', home: 'AAAAAQAAAAEAAABgAw==',
};

/** Turns the TV's [{name, value}] list into our key → IRCC code map. */
export function sonyKeyMap(list: { name: string; value: string }[]): KeyMap<string> {
  const byName = new Map(list.map((c) => [c.name, c.value]));
  return (Object.keys(SONY_NAMES) as Key[]).reduce<KeyMap<string>>((map, key) => {
    const name = SONY_NAMES[key].find((n) => byName.has(n));
    return name ? { ...map, [key]: byName.get(name) } : map;
  }, {});
}
