import { codeFor, keysOf, type KeyMap, type Remote, type Tv } from '../types';

// Older (non-Android) Philips TVs: jointSPACE API v1, plain HTTP on port 1925, no pairing.
// Android Philips TVs don't answer this: use the Google TV option for them instead.

const KEYS: KeyMap<string> = {
  power: 'Standby', volUp: 'VolumeUp', volDown: 'VolumeDown', mute: 'Mute',
  chUp: 'ChannelStepUp', chDown: 'ChannelStepDown',
  up: 'CursorUp', down: 'CursorDown', left: 'CursorLeft', right: 'CursorRight', ok: 'Confirm',
  back: 'Back', home: 'Home', menu: 'Options', input: 'Source',
  rewind: 'Rewind', play: 'PlayPause', pause: 'Pause', forward: 'FastForward',
  info: 'Info', subtitles: 'Subtitle',
  num0: 'Digit0', num1: 'Digit1', num2: 'Digit2', num3: 'Digit3', num4: 'Digit4',
  num5: 'Digit5', num6: 'Digit6', num7: 'Digit7', num8: 'Digit8', num9: 'Digit9',
};

export async function connectPhilips(tv: Tv): Promise<Remote> {
  const base = `http://${tv.ip}:1925/1`;
  const ok = await fetch(`${base}/system`).then((r) => r.ok, () => false);
  if (!ok) throw new Error("This Philips doesn't answer the old Philips remote API. If it runs Android / Google TV, add it as Google TV instead.");

  return {
    keys: keysOf(KEYS),
    async send(key) {
      const res = await fetch(`${base}/input/key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: codeFor(KEYS, key) }),
      });
      if (!res.ok) throw new Error(`Philips answered ${res.status}`);
    },
    close() {},
  };
}
