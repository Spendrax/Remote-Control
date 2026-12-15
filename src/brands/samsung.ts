import { openSocket, type Socket } from '../net/socket';
import { loadToken, saveToken } from '../tokens';
import { codeFor, keysOf, type KeyMap, type Remote, type Tv, type TvApp } from '../types';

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

/** Opens the remote channel and waits until the TV accepts us (prompt approved, or saved token matched). */
async function join(tv: Tv, base: string, token: string | null): Promise<Socket> {
  const ws = await openSocket(`${base}/api/v2/channels/samsung.remote.control?name=${btoa(APP_NAME)}` + (token ? `&token=${token}` : ''));
  await new Promise<void>((resolve, reject) => {
    ws.onmessage = (text) => {
      const msg = JSON.parse(text);
      if (msg.event === 'ms.channel.connect') {
        if (msg.data?.token) saveToken(tv, String(msg.data.token));
        resolve();
      } else if (msg.event === 'ms.channel.unauthorized') {
        reject(new Error('Pairing refused on the TV'));
      }
    };
    ws.onclose = () => reject(new Error('Samsung TV closed the connection'));
  });
  return ws;
}

export async function connectSamsung(tv: Tv): Promise<Remote> {
  const token = await loadToken(tv);
  const info = await fetch(`http://${tv.ip}:8001/api/v2/`).then((r) => r.json(), () => null);
  // Older TVs answer on plain port 8001; 2018+ models often want the encrypted port 8002 instead.
  const ws = await join(tv, `ws://${tv.ip}:8001`, token).catch((e) =>
    e.message === 'Pairing refused on the TV' ? Promise.reject(e) : join(tv, `wss://${tv.ip}:8002`, token),
  );

  // App list arrives as an event on the same channel; app_type 2 apps open by deep link, others natively.
  let appTypes = new Map<string, number>();
  let gotApps: ((apps: TvApp[]) => void) | null = null;
  ws.onmessage = (text) => {
    const msg = JSON.parse(text);
    if (msg.event !== 'ed.installedApp.get' || !gotApps) return;
    const list: { appId: string; name: string; app_type: number }[] = msg.data?.data ?? [];
    appTypes = new Map(list.map((a) => [a.appId, a.app_type]));
    gotApps(list.reduce<TvApp[]>((apps, a) => [...apps, { id: a.appId, name: a.name }], []));
    gotApps = null;
  };
  const emit = (event: string, data?: object) =>
    ws.send(JSON.stringify({ method: 'ms.channel.emit', params: { event, to: 'host', ...(data && { data }) } }));

  return {
    keys: keysOf(KEYS),
    mac: info?.device?.wifiMac,
    listApps: () =>
      new Promise<TvApp[]>((resolve, reject) => {
        gotApps = resolve;
        emit('ed.installedApp.get');
        setTimeout(() => reject(new Error("The Samsung TV didn't send its app list")), 5000);
      }),
    async launchApp(id) {
      emit('ed.apps.launch', { appId: id, action_type: appTypes.get(id) === 2 ? 'DEEP_LINK' : 'NATIVE_LAUNCH' });
    },
    async send(key) {
      if (!ws.isOpen()) throw new Error('Disconnected — reconnect');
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
