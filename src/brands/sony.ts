import { clearToken, loadToken, saveToken } from '../tokens';
import { codeFor, keysOf, type Ask, type KeyMap, type Remote, type Tv } from '../types';
import { FALLBACK_IRCC, sonyKeyMap } from './sonyCodes';

// Sony Bravia IRCC over HTTP. Needs, on the TV: Settings → Network → Home network → IP control →
// Authentication "Normal and Pre-Shared Key", and a Pre-Shared Key you choose there.

const envelope = (code: string) =>
  '<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" ' +
  's:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body>' +
  `<u:X_SendIRCC xmlns:u="urn:schemas-sony-com:service:IRCC:1"><IRCCCode>${code}</IRCCCode></u:X_SendIRCC>` +
  '</s:Body></s:Envelope>';

/** Asks the TV which remote buttons it has and their codes. */
async function loadCodes(tv: Tv, psk: string): Promise<KeyMap<string>> {
  try {
    const res = await fetch(`http://${tv.ip}/sony/system`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Auth-PSK': psk },
      body: JSON.stringify({ method: 'getRemoteControllerInfo', params: [], id: 1, version: '1.0' }),
    });
    const list = (await res.json())?.result?.[1];
    return { ...FALLBACK_IRCC, ...(Array.isArray(list) ? sonyKeyMap(list) : {}) };
  } catch {
    return FALLBACK_IRCC; // older firmware without this call: the basic keys still work
  }
}

export async function connectSony(tv: Tv, ask: Ask): Promise<Remote> {
  let saved = await loadToken(tv);
  const psk = saved ?? (await ask('Enter the Pre-Shared Key you set on the TV (Settings → Network → IP control)')).trim();
  const codes = await loadCodes(tv, psk);
  const system = await fetch(`http://${tv.ip}/sony/system`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Auth-PSK': psk },
    body: JSON.stringify({ method: 'getSystemInformation', params: [], id: 1, version: '1.0' }),
  }).then((r) => r.json(), () => null);

  return {
    mac: system?.result?.[0]?.macAddr,
    keys: keysOf(codes),
    async send(key) {
      const res = await fetch(`http://${tv.ip}/sony/IRCC`, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/xml; charset=UTF-8',
          SOAPACTION: '"urn:schemas-sony-com:service:IRCC:1#X_SendIRCC"',
          'X-Auth-PSK': psk,
        },
        body: envelope(codeFor(codes, key)),
      });
      if (res.status === 403) {
        await clearToken(tv);
        throw new Error('Wrong Pre-Shared Key — go back and reconnect');
      }
      if (!res.ok) throw new Error(`Sony answered ${res.status}`);
      if (!saved) await saveToken(tv, (saved = psk)); // only remember a key the TV accepted
    },
    async typeText(text) {
      const res = await fetch(`http://${tv.ip}/sony/appControl`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Auth-PSK': psk },
        body: JSON.stringify({ method: 'setTextForm', params: [text], id: 1, version: '1.0' }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || json?.error) throw new Error("This Sony can't receive typed text — open a search box on the TV first");
    },
    close() {},
  };
}
