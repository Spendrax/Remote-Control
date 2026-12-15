import { openSocket } from '../net/socket';
import { loadToken, saveToken } from '../tokens';
import { codeFor, keysOf, type KeyMap, type Remote, type Tv, type TvApp } from '../types';

// Button names on webOS's pointer input socket. Power goes through ssap instead.
const BUTTONS: KeyMap<string> = {
  volUp: 'VOLUMEUP', volDown: 'VOLUMEDOWN', mute: 'MUTE', chUp: 'CHANNELUP', chDown: 'CHANNELDOWN',
  up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', ok: 'ENTER',
  back: 'BACK', home: 'HOME', menu: 'MENU', exit: 'EXIT', info: 'INFO', guide: 'GUIDE',
  num0: '0', num1: '1', num2: '2', num3: '3', num4: '4', num5: '5', num6: '6', num7: '7', num8: '8', num9: '9',
};

// shortcut: unsigned manifest; if a TV rejects registration, add LG's "signed" block as open-source webOS libs do.
const MANIFEST = {
  manifestVersion: 1,
  appVersion: '1.0',
  permissions: [
    'CONTROL_POWER', 'CONTROL_AUDIO', 'CONTROL_INPUT_JOYSTICK',
    'CONTROL_MOUSE_AND_KEYBOARD', 'CONTROL_INPUT_TV', 'READ_INPUT_DEVICE_LIST', 'CONTROL_INPUT_TEXT', 'READ_UPDATE_INFO', 'READ_INSTALLED_APPS', 'LAUNCH',
  ],
};

// Resolves once the TV accepts us (the user approved the on-screen prompt, or a saved client-key matched).
export async function connectLg(tv: Tv): Promise<Remote> {
  // Older firmware answers on plain port 3000; newer webOS only on the encrypted port 3001.
  const ws = await openSocket(`ws://${tv.ip}:3000`).catch(() => openSocket(`wss://${tv.ip}:3001`)).catch(() => {
    throw new Error('Could not reach the LG TV');
  });
  const pending = new Map<string, { resolve: (p: any) => void; reject: (e: Error) => void }>();
  let nextId = 0;

  ws.onmessage = (text) => {
    const msg = JSON.parse(text);
    const waiter = pending.get(msg.id);
    if (!waiter) return;
    if (msg.type === 'error') {
      pending.delete(msg.id);
      waiter.reject(new Error(msg.error ?? 'LG TV error'));
    } else if (msg.type === 'registered' || (msg.type === 'response' && msg.id !== 'register')) {
      pending.delete(msg.id);
      waiter.resolve(msg.payload);
    }
    // a plain 'response' to 'register' just means the pairing prompt is showing: keep waiting.
  };
  ws.onclose = () => pending.forEach((w) => w.reject(new Error('LG TV closed the connection')));

  const call = (msg: object, id = String(nextId++)) =>
    new Promise<any>((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ ...msg, id }));
    });

  const clientKey = await loadToken(tv);
  const registered = await call(
    { type: 'register', payload: { pairingType: 'PROMPT', 'client-key': clientKey ?? undefined, manifest: MANIFEST } },
    'register',
  );
  if (registered['client-key']) await saveToken(tv, registered['client-key']);

  const { socketPath } = await call({ type: 'request', uri: 'ssap://com.webos.service.networkinput/getPointerInputSocket' });
  const pointer = await openSocket(socketPath);
  // webOS reports its MAC as "device_id" here (needed for Wake-on-LAN, with "Mobile TV On" set on the TV).
  const sw = await call({ type: 'request', uri: 'ssap://com.webos.service.update/getCurrentSWInformation' }).catch(() => null);

  return {
    mac: sw?.device_id,
    keys: ['power', ...keysOf(BUTTONS)],
    async send(key) {
      if (key === 'power') {
        await call({ type: 'request', uri: 'ssap://system/turnOff' });
        return;
      }
      if (!pointer.isOpen()) throw new Error('Disconnected — reconnect');
      pointer.send(`type:button\nname:${codeFor(BUTTONS, key)}\n\n`);
    },
    async listApps() {
      const { launchPoints = [] } = await call({ type: 'request', uri: 'ssap://com.webos.applicationManager/listLaunchPoints' });
      return launchPoints.reduce((apps: TvApp[], p: { id: string; title: string }) => [...apps, { id: p.id, name: p.title }], []);
    },
    async launchApp(id) {
      await call({ type: 'request', uri: 'ssap://system.launcher/launch', payload: { id } });
    },
    async typeText(text) {
      await call({ type: 'request', uri: 'ssap://com.webos.service.ime/insertText', payload: { text, replace: false } });
    },
    close() {
      pointer.close();
      ws.close();
    },
  };
}
