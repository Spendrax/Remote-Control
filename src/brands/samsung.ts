import { loadToken, saveToken } from '../tokens';
import { codeFor, keysOf, type KeyMap, type Remote, type Tv } from '../types';

const KEYS: KeyMap<string> = {
  power: 'KEY_POWER', volUp: 'KEY_VOLUP', volDown: 'KEY_VOLDOWN', mute: 'KEY_MUTE',
  chUp: 'KEY_CHUP', chDown: 'KEY_CHDOWN',
  up: 'KEY_UP', down: 'KEY_DOWN', left: 'KEY_LEFT', right: 'KEY_RIGHT', ok: 'KEY_ENTER',
  back: 'KEY_RETURN', home: 'KEY_HOME', menu: 'KEY_MENU', input: 'KEY_SOURCE', exit: 'KEY_EXIT',
  rewind: 'KEY_REWIND', play: 'KEY_PLAY', pause: 'KEY_PAUSE', forward: 'KEY_FF',
  guide: 'KEY_GUIDE', info: 'KEY_INFO', subtitles: 'KEY_CAPTION',
  num0: 'KEY_0', num1: 'KEY_1', num2: 'KEY_2', num3: 'KEY_3', num4: 'KEY_4',
  num5: 'KEY_5', num6: 'KEY_6', num7: 'KEY_7', num8: 'KEY_8', num9: 'KEY_9',
};

const APP_NAME = 'UniversalRemote';

// Resolves once the TV accepts us (the user approved the on-screen prompt, or a saved token matched).
export async function connectSamsung(tv: Tv): Promise<Remote> {
  const token = await loadToken(tv);
  const info = await fetch(`http://${tv.ip}:8001/api/v2/`).then((r) => r.json(), () => null);
  // shortcut: plain ws on 8001; TVs that only accept wss://:8002 (self-signed cert) need a native TLS trust override.
  const url =
    `ws://${tv.ip}:8001/api/v2/channels/samsung.remote.control` +
    `?name=${btoa(APP_NAME)}` + (token ? `&token=${token}` : '');
  const ws = new WebSocket(url);

  await new Promise<void>((resolve, reject) => {
    ws.onmessage = (e) => {
      const msg = JSON.parse(String(e.data));
      if (msg.event === 'ms.channel.connect') {
        if (msg.data?.token) saveToken(tv, String(msg.data.token));
        resolve();
      } else if (msg.event === 'ms.channel.unauthorized') {
        reject(new Error('Pairing refused on the TV'));
      }
    };
    ws.onerror = () => reject(new Error('Could not reach the Samsung TV'));
    ws.onclose = () => reject(new Error('Samsung TV closed the connection'));
  });

  return {
    keys: keysOf(KEYS),
    mac: info?.device?.wifiMac,
    async send(key) {
      if (ws.readyState !== WebSocket.OPEN) throw new Error('Disconnected — reconnect');
      ws.send(JSON.stringify({
        method: 'ms.remote.control',
        params: { Cmd: 'Click', DataOfCmd: codeFor(KEYS, key), Option: 'false', TypeOfRemote: 'SendRemoteKey' },
      }));
    },
    async typeText(text) {
      const utf8 = String.fromCharCode(...new TextEncoder().encode(text));
      ws.send(JSON.stringify({
        method: 'ms.remote.control',
        params: { Cmd: btoa(utf8), DataOfCmd: 'base64', TypeOfRemote: 'SendInputString' },
      }));
    },
    close: () => ws.close(),
  };
}
