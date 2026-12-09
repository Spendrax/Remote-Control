import { getIdentity } from '../crypto/identity';
import { adbPublicKey, adbSign } from '../crypto/keys';
import { CMD, packet, unpack } from '../net/adb';
import { concat, openTcp } from '../net/tls';
import type { Key, Remote, Tv } from '../types';

// Fire TV via ADB over the network (port 5555). Needs Settings → My Fire TV → Developer options → ADB debugging ON.
// First connection: the TV asks "Allow USB debugging?" — tick "Always allow" and press OK.

const KEYCODES: Record<Key, number> = {
  power: 26, volUp: 24, volDown: 25, mute: 164,
  up: 19, down: 20, left: 21, right: 22, ok: 23,
  back: 4, home: 3,
};

const AUTH_TOKEN = 1;
const AUTH_SIGNATURE = 2;
const AUTH_RSAPUBLICKEY = 3;

export async function connectFireTv(tv: Tv): Promise<Remote> {
  const identity = await getIdentity();
  let pending: Uint8Array = new Uint8Array();
  let signedOnce = false;
  let nextStream = 1;

  return new Promise((resolve, reject) => {
    let conn: Awaited<ReturnType<typeof openTcp>> | null = null;
    const write = (bytes: Uint8Array) => conn?.write(bytes);

    openTcp(tv.ip, 5555, {
      onData(bytes) {
        const { packets, rest } = unpack(concat(pending, bytes));
        pending = rest;
        packets.forEach(({ cmd, arg0, arg1, data }) => {
          if (cmd === CMD.AUTH && arg0 === AUTH_TOKEN) {
            // First try: sign the token (works if the TV already trusts our key).
            // Second try: send our public key so the TV shows its "Allow debugging?" prompt.
            write(signedOnce
              ? packet(CMD.AUTH, AUTH_RSAPUBLICKEY, 0, adbPublicKey(identity.publicKey, 'tv-remote@phone'))
              : packet(CMD.AUTH, AUTH_SIGNATURE, 0, adbSign(identity.privateKey, data)));
            signedOnce = true;
          } else if (cmd === CMD.CNXN) {
            resolve({
              async send(key) {
                write(packet(CMD.OPEN, nextStream++, 0, `shell:input keyevent ${KEYCODES[key]}\0`));
              },
              close: () => conn?.close(),
            });
          } else if (cmd === CMD.WRTE) {
            write(packet(CMD.OKAY, arg1, arg0)); // acknowledge the shell's output
          } else if (cmd === CMD.CLSE) {
            write(packet(CMD.CLSE, arg1, arg0));
          }
        });
      },
      onClose: () => reject(new Error('Fire TV closed the connection — is ADB debugging on?')),
    }).then((c) => {
      conn = c;
      c.write(packet(CMD.CNXN, 0x01000000, 4096, 'host::tv-remote\0'));
    }, () => reject(new Error('Could not reach the Fire TV — is ADB debugging on?')));
  });
}
