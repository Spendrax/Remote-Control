import { getIdentity } from '../crypto/identity';
import { adbPublicKey, adbSign } from '../crypto/keys';
import { CMD, packet, unpack } from '../net/adb';
import { concat, openTcp } from '../net/tls';
import { codeFor, keysOf, type Remote, type Tv, type TvApp } from '../types';
import { ANDROID_KEYCODES } from './androidKeycodes';

// Fire TV via ADB over the network (port 5555). Needs Settings → My Fire TV → Developer options → ADB debugging ON.
// First connection: the TV asks "Allow USB debugging?" — tick "Always allow" and press OK.

const AUTH_TOKEN = 1;
const AUTH_SIGNATURE = 2;
const AUTH_RSAPUBLICKEY = 3;

// Friendly names for common Fire TV apps; others show their package name, tidied.
const APP_NAMES: Record<string, string> = {
  'com.netflix.ninja': 'Netflix', 'com.amazon.firetv.youtube': 'YouTube', 'com.disney.disneyplus': 'Disney+',
  'com.amazon.avod': 'Prime Video', 'com.spotify.tv.android': 'Spotify', 'com.crunchyroll.crunchyroid': 'Crunchyroll',
  'com.plexapp.android': 'Plex', 'com.hbo.hbonow': 'Max', 'tv.twitch.android.viewer': 'Twitch',
  'ca.bell.fiberemote': 'Fibe TV', 'ca.cbc.android.cbctv': 'CBC Gem', 'ca.tou.tv': 'ICI TOU.TV',
};
const appName = (pkg: string) => APP_NAMES[pkg] ?? pkg.split('.').slice(-1)[0].replace(/^\w/, (c) => c.toUpperCase());

/** Splits `pm list packages` output ("package:com.x" per line) into apps. */
export const parsePackages = (out: string) =>
  out.split('\n').reduce<TvApp[]>((apps, line) => {
    const pkg = line.trim().replace(/^package:/, '');
    return /^[\w.]+$/.test(pkg) ? [...apps, { id: pkg, name: appName(pkg) }] : apps;
  }, []);

export async function connectFireTv(tv: Tv): Promise<Remote> {
  const identity = await getIdentity();
  let pending: Uint8Array = new Uint8Array();
  let signedOnce = false;
  let nextStream = 1;
  // Output of running shell commands, by our stream id; resolved when the TV closes the stream.
  const streams = new Map<number, { out: string; done: (out: string) => void }>();
  let closeConn = () => {};

  const connected = await new Promise<(bytes: Uint8Array) => void>((resolve, reject) => {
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
            resolve(write);
          } else if (cmd === CMD.WRTE) {
            const stream = streams.get(arg1);
            if (stream) stream.out += new TextDecoder().decode(data);
            write(packet(CMD.OKAY, arg1, arg0)); // acknowledge the shell's output
          } else if (cmd === CMD.CLSE) {
            write(packet(CMD.CLSE, arg1, arg0));
            streams.get(arg1)?.done(streams.get(arg1)!.out);
            streams.delete(arg1);
          }
        });
      },
      onClose: () => reject(new Error('Fire TV closed the connection — is ADB debugging on?')),
    }).then((c) => {
      conn = c;
      c.write(packet(CMD.CNXN, 0x01000000, 4096, 'host::tv-remote\0'));
      closeConn = () => c.close();
    }, () => reject(new Error('Could not reach the Fire TV — is ADB debugging on?')));
  });
  const write = connected;

  /** Runs a shell command on the TV and resolves with what it printed. */
  const shell = (command: string) =>
    new Promise<string>((done) => {
      const id = nextStream++;
      streams.set(id, { out: '', done });
      write(packet(CMD.OPEN, id, 0, `shell:${command}\0`));
    });

  const mac = (await shell('cat /sys/class/net/wlan0/address /sys/class/net/eth0/address 2>/dev/null')).match(/([0-9a-f]{2}:){5}[0-9a-f]{2}/i)?.[0];

  return {
    keys: keysOf(ANDROID_KEYCODES),
    mac,
    async send(key) {
      await shell(`input keyevent ${codeFor(ANDROID_KEYCODES, key)}`);
    },
    async typeText(text) {
      // `input text` wants %s for spaces; single quotes keep the shell from reading the rest.
      await shell(`input text '${text.replace(/ /g, '%s').replace(/'/g, `'\\''`)}'`);
    },
    listApps: async () => parsePackages(await shell('pm list packages -3')),
    async launchApp(pkg) {
      if (!/^[\w.]+$/.test(pkg)) throw new Error('Bad app name');
      await shell(`monkey -p ${pkg} -c android.intent.category.LEANBACK_LAUNCHER 1`);
    },
    close: () => closeConn(),
  };
}
