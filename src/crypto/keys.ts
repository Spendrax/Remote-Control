import forge from 'node-forge';

// Pure key helpers (no React Native imports, so the self-check can run them in Node).

const toBinary = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join('');
const fromBinary = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const evenHex = (hex: string) => (hex.length % 2 ? '0' + hex : hex);

/** Self-signed certificate for our RSA key (Google TV pins it at pairing). PEMs in the format the TLS module reads. */
export function makeCert(keys: forge.pki.rsa.KeyPair) {
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = '01';
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date(Date.now() + 20 * 365 * 24 * 3600 * 1000);
  const attrs = [{ name: 'commonName', value: 'tv-remote' }];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keys.privateKey, forge.md.sha256.create());
  const pkcs8 = forge.pki.wrapRsaPrivateKey(forge.pki.privateKeyToAsn1(keys.privateKey));
  return { certPem: forge.pki.certificateToPem(cert), keyPem: forge.pki.privateKeyInfoToPem(pkcs8) };
}

/**
 * Google TV pairing secret: SHA-256 over both public keys and the last 4 hex digits of the PIN.
 * The PIN's first 2 hex digits must equal the hash's first byte — that's how a typo is caught.
 */
export function googleTvSecret(
  client: { modulus: string; exponent: string },
  server: { modulus: string; exponent: string },
  pin: string,
): Uint8Array {
  const md = forge.md.sha256.create();
  [client.modulus, client.exponent, server.modulus, server.exponent, pin.slice(2)].forEach((hex) =>
    md.update(forge.util.hexToBytes(evenHex(hex.replace(/^0x/i, '')))),
  );
  const hash = fromBinary(md.digest().getBytes());
  if (hash[0] !== parseInt(pin.slice(0, 2), 16)) throw new Error('Wrong code — check the code on the TV');
  return hash;
}

/** Signs an ADB auth token. ADB treats the 20-byte token as an already-computed SHA-1 digest. */
export function adbSign(key: forge.pki.rsa.PrivateKey, token: Uint8Array): Uint8Array {
  const digest = { algorithm: 'sha1', digest: () => forge.util.createBuffer(toBinary(token)) };
  return fromBinary(key.sign(digest as unknown as forge.md.MessageDigest));
}

/** Public key in Android's adbkey.pub format: base64 of a little-endian struct, then " name\0". */
export function adbPublicKey(key: forge.pki.rsa.PublicKey, name: string): Uint8Array {
  const words = 64; // 2048-bit key = 64 32-bit words
  const two32 = new forge.jsbn.BigInteger('100000000', 16);
  const n0inv = two32.subtract(key.n.mod(two32).modInverse(two32));
  const rr = forge.jsbn.BigInteger.ONE.shiftLeft(words * 64).mod(key.n); // R² mod n, R = 2^2048
  const le = (n: forge.jsbn.BigInteger, bytes: number) =>
    forge.util.hexToBytes(evenHex(n.toString(16)).padStart(bytes * 2, '0')).split('').reverse().join('');
  const u32 = (n: number) => le(new forge.jsbn.BigInteger(String(n), 10), 4);

  const struct = u32(words) + le(n0inv, 4) + le(key.n, words * 4) + le(rr, words * 4) + le(key.e, 4);
  return fromBinary(forge.util.encode64(struct) + ` ${name}\0`);
}
