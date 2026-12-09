import type { Key, Remote, Tv } from '../types';

const KEYS: Record<Key, string> = {
  power: 'Power', volUp: 'VolumeUp', volDown: 'VolumeDown', mute: 'VolumeMute',
  up: 'Up', down: 'Down', left: 'Left', right: 'Right', ok: 'Select',
  back: 'Back', home: 'Home',
};

// Roku ECP: plain HTTP, no pairing. Needs "Control by mobile apps" enabled on the TV.
export async function connectRoku(tv: Tv): Promise<Remote> {
  return {
    async send(key) {
      const res = await fetch(`http://${tv.ip}:8060/keypress/${KEYS[key]}`, { method: 'POST' });
      if (!res.ok) throw new Error(`Roku answered ${res.status}`);
    },
    close() {},
  };
}
