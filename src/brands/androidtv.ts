import { getIdentity, type Identity } from '../crypto/identity';
import { googleTvSecret } from '../crypto/keys';
import { decode, encode, frame, unframe, type Field } from '../net/protobuf';
import { concat, openTls, type TlsConnection } from '../net/tls';
import { clearToken, loadToken, saveToken } from '../tokens';
import { codeFor, keysOf, type Ask, type Remote, type Tv } from '../types';
import { ANDROID_KEYCODES, textToKeycodes } from './androidKeycodes';

// Google TV / Android TV "remote protocol v2" (what the Google TV app on phones uses).
// Pairing on port 6467 (TV shows a 6-character code), then key presses on port 6466.

type Message = Map<number, number | Uint8Array>;

/** Opens a TLS link that delivers decoded protobuf messages, one at a time, through next(). */
type Send = (fields: Field[]) => void;

async function openChannel(
  tv: Tv,
  port: number,
  identity: Identity,
  onMessage?: (m: Message, send: Send) => void,
  onClose?: () => void,
) {
  let pending: Uint8Array = new Uint8Array();
  const inbox: Message[] = [];
  let waiting: ((m: Message) => void) | null = null;
  let closed: ((e: Error) => void) | null = null;
  const send: Send = (fields) => conn.write(frame(encode(fields)));

  const conn: TlsConnection = await openTls(tv.ip, port, {
    onData(bytes) {
      const { messages, rest } = unframe(concat(pending, bytes));
      pending = rest;
      messages.map(decode).forEach((m) => {
        if (onMessage) return onMessage(m, send);
        if (waiting) {
          waiting(m);
          waiting = null;
        } else inbox.push(m);
      });
    },
    onClose() {
      closed?.(new Error('Google TV closed the connection'));
      onClose?.();
    },
  }, identity);

  return {
    conn,
    send,
    next: () =>
      new Promise<Message>((resolve, reject) => {
        const queued = inbox.shift();
        if (queued) return resolve(queued);
        waiting = resolve;
        closed = reject;
      }),
  };
}

async function pair(tv: Tv, identity: Identity, ask: Ask) {
  const { conn, send, next } = await openChannel(tv, 6467, identity);
  // Every pairing message carries protocol version 2 and status 200 (OK).
  const step = async (fields: Field[], expect: number) => {
    send([[1, 2], [2, 200], ...fields]);
    const reply = await next();
    if (reply.get(2) !== 200 || !reply.has(expect)) throw new Error(`Pairing refused (status ${reply.get(2)})`);
  };
  const hexEncoding: Field[] = [[1, 3], [2, 6]]; // 6 hexadecimal characters

  try {
    await step([[10, [[1, 'atvremote'], [2, 'TV Remote']]]], 11);
    await step([[20, [[1, hexEncoding], [3, 1]]]], 20);
    await step([[30, [[1, hexEncoding], [2, 1]]]], 31);
    const pin = (await ask('Enter the 6-character code shown on the TV')).trim().toUpperCase();
    const ours = { modulus: identity.publicKey.n.toString(16), exponent: identity.publicKey.e.toString(16) };
    await step([[40, [[1, googleTvSecret(ours, await conn.peerKey(), pin)]]]], 41);
  } finally {
    conn.close();
  }
}

async function openRemote(tv: Tv, identity: Identity): Promise<{ send: Send; close(): void }> {
  return new Promise((resolve, reject) => {
    let conn: TlsConnection | null = null;
    openChannel(
      tv,
      6466,
      identity,
      (m, send) => {
        if (m.has(1)) {
          // remote_configure → introduce ourselves
          send([[1, [[1, 622], [2, [[1, 'TV Remote'], [2, 'tv-remote'], [3, 1], [4, '1'], [5, 'tv-remote'], [6, '1.0.0']]]]]]);
        } else if (m.has(2)) {
          send([[2, [[1, 622]]]]); // remote_set_active → we're ready
          resolve({ send, close: () => conn?.close() });
        } else if (m.has(8)) {
          const ping = decode(m.get(8) as Uint8Array).get(1) ?? 0;
          send([[9, [[1, ping as number]]]]); // keep-alive, or the TV hangs up
        }
      },
      () => reject(new Error('Google TV closed the connection')),
    ).then((l) => (conn = l.conn), reject);
  });
}

export async function connectAndroidTv(tv: Tv, ask: Ask): Promise<Remote> {
  const identity = await getIdentity();
  if (!(await loadToken(tv))) {
    await pair(tv, identity, ask);
    await saveToken(tv, 'paired');
  }
  const remote = await openRemote(tv, identity).catch(async (e) => {
    await clearToken(tv); // the TV may have forgotten us: next connect pairs again
    throw e;
  });

  return {
    keys: keysOf(ANDROID_KEYCODES),
    async send(key) {
      remote.send([[10, [[1, codeFor(ANDROID_KEYCODES, key)], [2, 3 /* short press */]]]]);
    },
    async typeText(text) {
      textToKeycodes(text).forEach((code) => remote.send([[10, [[1, code], [2, 3]]]]));
    },
    close: remote.close,
  };
}
