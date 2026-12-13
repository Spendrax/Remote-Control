import forge from 'node-forge';

// Panasonic's encrypted remote protocol (2019+ Viera TVs), ported from the panasonic-viera Python library.
// All byte strings here are forge "binary strings" (one char per byte).

export type Keys = { key: string; iv: string; hmacKey: string };

// forge's finish() takes a padding function that its typings leave out; () => true means "no padding".
type Finishable = { finish(pad: () => boolean): boolean };

const bytes = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const str = (b: number[]) => String.fromCharCode(...b);

/** Reorders each group of 4 bytes of `src` (with an optional transform) into a 16-byte key. */
const shuffle = (src: number[], order: number[], f = (b: number) => b) =>
  str(Array.from({ length: 16 }, (_, i) => f(src[(i & ~3) + order[i & 3]])));

/** Session keys, from the X_Keyword the TV gives at pairing. */
export function sessionKeys(keywordB64: string): Keys {
  const iv = forge.util.decode64(keywordB64);
  return { iv, key: shuffle(bytes(iv), [2, 3, 0, 1]), hmacKey: iv + iv };
}

// HMAC key mask, from the libtvconnect.so in Panasonic's own app.
const HMAC_MASK = [
  0x15, 0xc9, 0x5a, 0xc2, 0xb0, 0x8a, 0xa7, 0xeb, 0x4e, 0x22, 0x8f, 0x81, 0x1e, 0x34, 0xd0, 0x4f,
  0xa5, 0x4b, 0xa7, 0xdc, 0xac, 0x98, 0x79, 0xfa, 0x8a, 0xcd, 0xa3, 0xfc, 0x24, 0x4f, 0x38, 0x54,
];

/** Keys for the PIN step, from the X_ChallengeKey the TV sends when it shows the PIN. */
export function pinKeys(challengeB64: string): Keys {
  const iv = forge.util.decode64(challengeB64);
  const v = bytes(iv);
  const order = [2, 3, 0, 1];
  return {
    iv,
    key: shuffle(v, [3, 2, 1, 0], (b) => ~b & 0xff),
    hmacKey: str(HMAC_MASK.map((m, i) => m ^ v[((i & ~3) + order[i & 3]) & 0xf])),
  };
}

/** AES-CBC (zero padding) + HMAC-SHA256, base64. `random12` is only passed by the self-check. */
export function encrypt(data: string, k: Keys, random12 = forge.random.getBytesSync(12)): string {
  const len = data.length;
  let payload = random12 + str([len >>> 24, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff]) + data;
  payload += '\0'.repeat(16 - (payload.length % 16)); // always pads, even a full block, as the TV expects
  const cipher = forge.cipher.createCipher('AES-CBC', k.key);
  cipher.start({ iv: k.iv });
  cipher.update(forge.util.createBuffer(payload));
  (cipher as unknown as Finishable).finish(() => true); // no PKCS#7: already zero-padded
  const ciphertext = cipher.output.getBytes();
  const mac = forge.hmac.create();
  mac.start('sha256', k.hmacKey);
  mac.update(ciphertext);
  return forge.util.encode64(ciphertext + mac.digest().getBytes());
}

/** Reverse of encrypt: skips the 16-byte header and stops at the zero padding. */
export function decrypt(dataB64: string, k: Keys): string {
  const decipher = forge.cipher.createDecipher('AES-CBC', k.key);
  decipher.start({ iv: k.iv });
  decipher.update(forge.util.createBuffer(forge.util.decode64(dataB64)));
  (decipher as unknown as Finishable).finish(() => true);
  return decipher.output.getBytes().slice(16).split('\0')[0];
}
