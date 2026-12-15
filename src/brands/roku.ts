import { unescapeXml } from '../net/xml';
import { codeFor, keysOf, type KeyMap, type Remote, type Tv, type TvApp } from '../types';

const KEYS: KeyMap<string> = {
  power: 'Power', volUp: 'VolumeUp', volDown: 'VolumeDown', mute: 'VolumeMute',
  chUp: 'ChannelUp', chDown: 'ChannelDown',
  up: 'Up', down: 'Down', left: 'Left', right: 'Right', ok: 'Select',
  back: 'Back', home: 'Home', info: 'Info',
  rewind: 'Rev', play: 'Play', forward: 'Fwd',
};

// Roku ECP: plain HTTP, no pairing. Needs "Control by mobile apps" enabled on the TV.
export async function connectRoku(tv: Tv): Promise<Remote> {
  const info = await fetch(`http://${tv.ip}:8060/query/device-info`).then((r) => r.text());
  return {
    keys: keysOf(KEYS),
    mac: info.match(/<(?:wifi|ethernet)-mac>([0-9a-f:]{17})</i)?.[1],
    async send(key) {
      const res = await fetch(`http://${tv.ip}:8060/keypress/${codeFor(KEYS, key)}`, { method: 'POST' });
      if (!res.ok) throw new Error(`Roku answered ${res.status}`);
    },
    async typeText(text) {
      for (const c of text) await fetch(`http://${tv.ip}:8060/keypress/Lit_${encodeURIComponent(c)}`, { method: 'POST' });
    },
    async listApps() {
      const xml = await fetch(`http://${tv.ip}:8060/query/apps`).then((r) => r.text());
      return [...xml.matchAll(/<app id="([^"]+)"[^>]*>([^<]*)<\/app>/g)].reduce<TvApp[]>(
        (apps, [, id, name]) => [...apps, { id, name: unescapeXml(name) }],
        [],
      );
    },
    async launchApp(id) {
      await fetch(`http://${tv.ip}:8060/launch/${encodeURIComponent(id)}`, { method: 'POST' });
    },
    close() {},
  };
}
