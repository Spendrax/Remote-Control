import { decrypt, encrypt, pinKeys, sessionKeys } from '../crypto/panasonic';
import { clearToken, loadToken, saveToken } from '../tokens';
import { codeFor, keysOf, type Ask, type KeyMap, type Remote, type Tv } from '../types';

// Panasonic Viera "network remote" (SOAP over HTTP, port 55000).
// Older TVs take plain commands; 2019+ models pair with a 4-digit PIN and encrypt every command.

const URN = 'panasonic-com:service:p00NetworkControl:1';

const KEYS: KeyMap<string> = {
  power: 'NRC_POWER-ONOFF', volUp: 'NRC_VOLUP-ONOFF', volDown: 'NRC_VOLDOWN-ONOFF', mute: 'NRC_MUTE-ONOFF',
  chUp: 'NRC_CH_UP-ONOFF', chDown: 'NRC_CH_DOWN-ONOFF',
  up: 'NRC_UP-ONOFF', down: 'NRC_DOWN-ONOFF', left: 'NRC_LEFT-ONOFF', right: 'NRC_RIGHT-ONOFF', ok: 'NRC_ENTER-ONOFF',
  back: 'NRC_RETURN-ONOFF', home: 'NRC_HOME-ONOFF', menu: 'NRC_MENU-ONOFF', input: 'NRC_CHG_INPUT-ONOFF', exit: 'NRC_CANCEL-ONOFF',
  rewind: 'NRC_REW-ONOFF', play: 'NRC_PLAY-ONOFF', pause: 'NRC_PAUSE-ONOFF', forward: 'NRC_FF-ONOFF',
  guide: 'NRC_EPG-ONOFF', info: 'NRC_INFO-ONOFF', subtitles: 'NRC_STTL-ONOFF', netflix: 'NRC_NETFLIX-ONOFF',
  num0: 'NRC_D0-ONOFF', num1: 'NRC_D1-ONOFF', num2: 'NRC_D2-ONOFF', num3: 'NRC_D3-ONOFF', num4: 'NRC_D4-ONOFF',
  num5: 'NRC_D5-ONOFF', num6: 'NRC_D6-ONOFF', num7: 'NRC_D7-ONOFF', num8: 'NRC_D8-ONOFF', num9: 'NRC_D9-ONOFF',
};

const tag = (xml: string, name: string) => xml.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1];

/** One SOAP call; returns the response body, or throws with the TV's error text. */
async function soap(tv: Tv, action: string, params: string): Promise<string> {
  const body =
    '<?xml version="1.0" encoding="utf-8"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" ' +
    's:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body>' +
    `<u:${action} xmlns:u="urn:${URN}">${params}</u:${action}></s:Body></s:Envelope>`;
  const res = await fetch(`http://${tv.ip}:55000/nrc/control_0`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: `"urn:${URN}#${action}"` },
    body,
  });
  const text = await res.text();
  if (!res.ok) {
    if (tag(text, 'errorCode') === '600') throw new Error('Wrong PIN — try again');
    throw new Error(`Panasonic said: ${tag(text, 'errorDescription') ?? res.status}`);
  }
  return text;
}

async function pair(tv: Tv, ask: Ask) {
  const shown = await soap(tv, 'X_DisplayPinCode', '<X_DeviceName>TV Remote</X_DeviceName>');
  const keys = pinKeys(tag(shown, 'X_ChallengeKey') ?? '');
  const pin = (await ask('Enter the 4-digit PIN shown on the TV')).trim();
  const auth = await soap(tv, 'X_RequestAuth', `<X_AuthInfo>${encrypt(`<X_PinCode>${pin}</X_PinCode>`, keys)}</X_AuthInfo>`);
  const result = decrypt(tag(auth, 'X_AuthResult') ?? '', keys);
  const creds = { appId: tag(result, 'X_ApplicationId'), keyword: tag(result, 'X_Keyword') };
  if (!creds.appId || !creds.keyword) throw new Error('Pairing failed');
  await saveToken(tv, JSON.stringify(creds));
  return creds as { appId: string; keyword: string };
}

/** Encrypted session: a session id plus a counter that goes up with every command. */
async function openSession(tv: Tv, creds: { appId: string; keyword: string }) {
  const keys = sessionKeys(creds.keyword);
  const appId = `<X_ApplicationId>${creds.appId}</X_ApplicationId>`;
  const res = await soap(tv, 'X_GetEncryptSessionId', `${appId}<X_EncInfo>${encrypt(appId, keys)}</X_EncInfo>`);
  const id = tag(decrypt(tag(res, 'X_EncResult') ?? '', keys), 'X_SessionId');
  if (!id) throw new Error('Panasonic refused the session');
  let seq = 1;
  return (code: string) => {
    seq += 1;
    const inner =
      `<X_SessionId>${id}</X_SessionId><X_SequenceNumber>${String(seq).padStart(8, '0')}</X_SequenceNumber>` +
      `<X_OriginalCommand><u:X_SendKey xmlns:u="urn:${URN}"><X_KeyEvent>${code}</X_KeyEvent></u:X_SendKey></X_OriginalCommand>`;
    return soap(tv, 'X_EncryptedCommand', `${appId}<X_EncInfo>${encrypt(inner, keys)}</X_EncInfo>`);
  };
}

export async function connectPanasonic(tv: Tv, ask: Ask): Promise<Remote> {
  const description = await fetch(`http://${tv.ip}:55000/nrc/sdd_0.xml`).then((r) => r.text(), () => '');
  if (!description) throw new Error('Could not reach the Panasonic TV — is it on and on the same Wi-Fi?');

  if (!description.includes('X_GetEncryptSessionId')) {
    // Older model: plain commands, no pairing.
    return {
      keys: keysOf(KEYS),
      send: async (key) => void (await soap(tv, 'X_SendKey', `<X_KeyEvent>${codeFor(KEYS, key)}</X_KeyEvent>`)),
      close() {},
    };
  }

  const saved = await loadToken(tv);
  const creds = saved ? JSON.parse(saved) : await pair(tv, ask);
  let send = await openSession(tv, creds).catch(async (e) => {
    await clearToken(tv); // the TV may have dropped our pairing: pair again on next connect
    throw e;
  });

  return {
    keys: keysOf(KEYS),
    async send(key) {
      const code = codeFor(KEYS, key);
      // Sessions expire after a while: on failure, open a fresh one and try once more.
      await send(code).catch(async () => {
        send = await openSession(tv, creds);
        await send(code);
      });
    },
    close() {},
  };
}
