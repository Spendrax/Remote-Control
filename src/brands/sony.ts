import { clearToken, loadToken, saveToken } from '../tokens';
import type { Ask, Key, Remote, Tv } from '../types';

// Sony Bravia IRCC over HTTP. Needs, on the TV: Settings → Network → Home network → IP control →
// Authentication "Normal and Pre-Shared Key", and a Pre-Shared Key you choose there.

const IRCC: Record<Key, string> = {
  power: 'AAAAAQAAAAEAAAAVAw==', volUp: 'AAAAAQAAAAEAAAASAw==', volDown: 'AAAAAQAAAAEAAAATAw==',
  mute: 'AAAAAQAAAAEAAAAUAw==', up: 'AAAAAQAAAAEAAAB0Aw==', down: 'AAAAAQAAAAEAAAB1Aw==',
  left: 'AAAAAQAAAAEAAAA0Aw==', right: 'AAAAAQAAAAEAAAAzAw==', ok: 'AAAAAQAAAAEAAABlAw==',
  back: 'AAAAAgAAAJcAAAAjAw==', home: 'AAAAAQAAAAEAAABgAw==',
};

const envelope = (code: string) =>
  '<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" ' +
  's:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body>' +
  `<u:X_SendIRCC xmlns:u="urn:schemas-sony-com:service:IRCC:1"><IRCCCode>${code}</IRCCCode></u:X_SendIRCC>` +
  '</s:Body></s:Envelope>';

export async function connectSony(tv: Tv, ask: Ask): Promise<Remote> {
  let saved = await loadToken(tv);
  const psk = saved ?? (await ask('Enter the Pre-Shared Key you set on the TV (Settings → Network → IP control)')).trim();

  return {
    async send(key) {
      const res = await fetch(`http://${tv.ip}/sony/IRCC`, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/xml; charset=UTF-8',
          SOAPACTION: '"urn:schemas-sony-com:service:IRCC:1#X_SendIRCC"',
          'X-Auth-PSK': psk,
        },
        body: envelope(IRCC[key]),
      });
      if (res.status === 403) {
        await clearToken(tv);
        throw new Error('Wrong Pre-Shared Key — go back and reconnect');
      }
      if (!res.ok) throw new Error(`Sony answered ${res.status}`);
      if (!saved) await saveToken(tv, (saved = psk)); // only remember a key the TV accepted
    },
    close() {},
  };
}
