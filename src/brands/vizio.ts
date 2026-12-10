import { httpsJson } from '../net/https';
import { clearToken, loadToken, saveToken } from '../tokens';
import { codeFor, keysOf, type Ask, type KeyMap, type Remote, type Tv } from '../types';

// Vizio SmartCast API (HTTPS, port 7345). Pairing: the TV shows a 4-digit PIN.

const PORT = 7345; // shortcut: SmartCast firmware older than 4.0 uses port 9000; add a fallback if one turns up
const DEVICE_ID = 'tv-remote-android';

// [codeset, code] from the SmartCast API.
const KEYS: KeyMap<[number, number]> = {
  power: [11, 2], volUp: [5, 1], volDown: [5, 0], mute: [5, 4], chUp: [8, 1], chDown: [8, 0],
  up: [3, 8], down: [3, 0], left: [3, 1], right: [3, 7], ok: [3, 2],
  back: [4, 0], home: [4, 15], menu: [4, 8], input: [7, 1], info: [4, 6], subtitles: [4, 4],
  rewind: [2, 1], play: [2, 3], pause: [2, 2], forward: [2, 0],
};

const ok = (json: any) => json?.STATUS?.RESULT === 'SUCCESS';

async function pair(tv: Tv, ask: Ask): Promise<string> {
  const start = await httpsJson(tv.ip, PORT, 'PUT', '/pairing/start', { DEVICE_ID, DEVICE_NAME: 'TV Remote' });
  if (!ok(start.json)) throw new Error(`Vizio refused pairing (${start.json?.STATUS?.RESULT ?? start.status})`);
  const pin = (await ask('Enter the 4-digit PIN shown on the TV')).trim();
  const done = await httpsJson(tv.ip, PORT, 'PUT', '/pairing/pair', {
    DEVICE_ID,
    CHALLENGE_TYPE: start.json.ITEM.CHALLENGE_TYPE,
    RESPONSE_VALUE: pin,
    PAIRING_REQ_TOKEN: start.json.ITEM.PAIRING_REQ_TOKEN,
  });
  const token = done.json?.ITEM?.AUTH_TOKEN;
  if (!token) throw new Error(`Wrong PIN or pairing failed (${done.json?.STATUS?.RESULT ?? done.status})`);
  await saveToken(tv, token);
  return token;
}

export async function connectVizio(tv: Tv, ask: Ask): Promise<Remote> {
  const token = (await loadToken(tv)) ?? (await pair(tv, ask));
  return {
    keys: keysOf(KEYS),
    async send(key) {
      const [CODESET, CODE] = codeFor(KEYS, key);
      const res = await httpsJson(tv.ip, PORT, 'PUT', '/key_command/', { KEYLIST: [{ CODESET, CODE, ACTION: 'KEYPRESS' }] }, { AUTH: token });
      if (!ok(res.json)) {
        await clearToken(tv); // likely un-paired on the TV: pair again on next connect
        throw new Error(`Vizio said ${res.json?.STATUS?.RESULT ?? res.status} — go back and reconnect`);
      }
    },
    close() {},
  };
}
