/// <reference types="node" />
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import forge from 'node-forge';
import { adbPublicKey, adbSign, googleTvSecret, makeCert } from '../src/crypto/keys';
import { textToKeycodes } from '../src/brands/androidKeycodes';
import { magicPacket } from '../src/net/magicPacket';
import { OP, decodeFrames, encodeFrame } from '../src/net/wsFrames';
import { sonyKeyMap } from '../src/brands/sonyCodes';
import * as pana from '../src/crypto/panasonic';
import { brandOfMdns, mdnsQuery } from '../src/mdns';
import { CMD, packet, unpack } from '../src/net/adb';
import { parseHttp } from '../src/net/http';
import { decode, encode, frame, unframe, varint } from '../src/net/protobuf';

// --- protobuf ---
assert.deepEqual(varint(300), [0xac, 0x02]);
const msg = encode([[1, 2], [2, 200], [10, [[1, 'atvremote'], [2, 'TV']]]]);
const fields = decode(msg);
assert.equal(fields.get(1), 2);
assert.equal(fields.get(2), 200);
assert.equal(new TextDecoder().decode(decode(fields.get(10) as Uint8Array).get(1) as Uint8Array), 'atvremote');

// framing: two messages split across chunks
const stream = Uint8Array.from([...frame(msg), ...frame(encode([[8, [[1, 5]]]]))]);
const first = unframe(stream.slice(0, 7));
assert.equal(first.messages.length, 0);
const all = unframe(stream);
assert.equal(all.messages.length, 2);
assert.equal(all.rest.length, 0);
assert.equal(decode(decode(all.messages[1]).get(8) as Uint8Array).get(1), 5);

// --- mDNS ---
const q = mdnsQuery();
assert.equal(q[5], 3); // 3 questions
assert.ok(Buffer.from(q).toString('latin1').includes('_androidtvremote2'));
assert.equal(brandOfMdns(Buffer.from('\x00\x00\x84\x00..\x11_androidtvremote2\x04_tcp\x05local', 'latin1')), 'androidtv');
assert.equal(brandOfMdns(Buffer.from('..\x0a_viziocast..', 'latin1')), 'vizio');
assert.equal(brandOfMdns(Buffer.from('nothing here', 'latin1')), null);

// --- ADB packets ---
const cnxn = packet(CMD.CNXN, 0x01000000, 4096, 'host::\0');
assert.equal(Buffer.from(cnxn.slice(0, 4)).toString('latin1'), 'CNXN');
const split = unpack(Uint8Array.from([...cnxn, ...packet(CMD.OKAY, 1, 2)]).slice(0, 40));
assert.equal(split.packets.length, 1);
assert.equal(split.packets[0].cmd, CMD.CNXN);
assert.equal(split.packets[0].arg1, 4096);
assert.equal(split.rest.length, 40 - cnxn.length);

// --- HTTP parsing ---
assert.deepEqual(parseHttp('HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\n{}'), { status: 200, body: '{}' });
assert.deepEqual(
  parseHttp('HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n4\r\n{"a"\r\n3\r\n:1}\r\n0\r\n\r\n'),
  { status: 200, body: '{"a":1}' },
);

// --- keys (one real 2048-bit key) ---
const keys = forge.pki.rsa.generateKeyPair({ bits: 2048 });
const { certPem, keyPem } = makeCert(keys);
assert.match(keyPem, /BEGIN PRIVATE KEY/); // PKCS#8, what the TLS module expects
assert.ok(new crypto.X509Certificate(certPem).verify(crypto.createPublicKey(keyPem)));

// ADB public key: 524-byte struct, n0inv = -1/n mod 2^32
const pub = Buffer.from(adbPublicKey(keys.publicKey, 'me')).toString('latin1');
assert.ok(pub.endsWith(' me\0'));
const struct = Buffer.from(pub.split(' ')[0], 'base64');
assert.equal(struct.length, 524);
assert.equal(struct.readUInt32LE(0), 64);
const n0 = BigInt('0x' + keys.publicKey.n.toString(16)) & 0xffffffffn;
assert.equal((n0 * BigInt(struct.readUInt32LE(4))) & 0xffffffffn, 0xffffffffn);
assert.equal(struct.readUInt32LE(520), 65537);

// ADB signature: PKCS#1 v1.5 over the token as a SHA-1 digest
const token = crypto.randomBytes(20);
const sig = adbSign(keys.privateKey, token);
const decrypted = crypto.publicDecrypt({ key: crypto.createPublicKey(keyPem), padding: crypto.constants.RSA_PKCS1_PADDING }, sig);
assert.equal(decrypted.toString('hex'), '3021300906052b0e03021a05000414' + token.toString('hex'));

// Google TV secret: right code accepted, wrong first byte refused
const server = forge.pki.rsa.generateKeyPair({ bits: 1024 });
const client = { modulus: keys.publicKey.n.toString(16), exponent: keys.publicKey.e.toString(16) };
const tvKey = { modulus: server.publicKey.n.toString(16).toUpperCase(), exponent: '0x10001' }; // as the TLS module reports it
const md = forge.md.sha256.create();
[client.modulus, '010001', server.publicKey.n.toString(16), '010001', 'A1B2'].forEach((h) => md.update(forge.util.hexToBytes(h)));
const firstByte = md.digest().getBytes().charCodeAt(0).toString(16).padStart(2, '0').toUpperCase();
assert.equal(googleTvSecret(client, tvKey, firstByte + 'A1B2').length, 32);
const wrong = ((parseInt(firstByte, 16) + 1) % 256).toString(16).padStart(2, '0');
assert.throws(() => googleTvSecret(client, tvKey, wrong + 'A1B2'), /Wrong code/);

// --- Sony button list ---
const sony = sonyKeyMap([
  { name: 'Num1', value: 'A' }, { name: 'Confirm', value: 'B' }, { name: 'EPG', value: 'C' },
  { name: 'Netflix', value: 'D' }, { name: 'SomethingElse', value: 'E' },
]);
assert.deepEqual(sony, { num1: 'A', ok: 'B', guide: 'C', netflix: 'D' });
assert.deepEqual(sonyKeyMap([{ name: 'PowerOff', value: 'P' }]), { power: 'P' });

// --- Panasonic crypto: same output as an independent Python (pycryptodome) version ---
const b64 = (b: number[]) => Buffer.from(b).toString('base64');
const seven = '\x07'.repeat(12);
const session = pana.sessionKeys(b64([...Array(16).keys()]));
const sealed = pana.encrypt('<X_ApplicationId>abc</X_ApplicationId>', session, seven);
assert.equal(sealed, 'palkPOGnGCPFLnjd0jjKjanHQl77m9JihXJdl6081OwHs538bM4JtUiZi73a9l2fAsklj4+ivZybYo+aixleHSzRAAOqSY7lbrlo09z5APU+MPTom1G7LTnVuFfXGBG/');
assert.equal(pana.decrypt(sealed, session), '<X_ApplicationId>abc</X_ApplicationId>');
const pin = pana.pinKeys(b64([...Array(16).keys()].map((i) => i + 100)));
assert.equal(
  pana.encrypt('<X_PinCode>1234</X_PinCode>', pin, seven),
  '56cSrwHDoBSMqcPA0JtKMcdio0BBEA5Czh7P99teE6qLqkrG4HVE2xcc0I/ps/mb9o30AG3Azjkg9ccxXj/84vxEF+lwBv3v3V5NP9yFK9o=',
);

// --- typing on Android TV: a=29, space=62, digits from 7, unsupported characters skipped ---
assert.deepEqual(textToKeycodes('Ab 1!'), [29, 30, 62, 8]);

// --- Wake-on-LAN packet: 6 × FF then the MAC 16 times ---
const magic = magicPacket('AA:bb:01:02:03:04');
assert.equal(magic.length, 102);
assert.deepEqual([...magic.slice(0, 12)], [255, 255, 255, 255, 255, 255, 0xaa, 0xbb, 1, 2, 3, 4]);
assert.deepEqual([...magic.slice(96)], [0xaa, 0xbb, 1, 2, 3, 4]);
assert.throws(() => magicPacket('nope'), /Bad MAC/);

// --- WebSocket frames: masked out, decoded back; long payload; frame split across chunks ---
const mask4 = Uint8Array.from([1, 2, 3, 4]);
const hello = encodeFrame(OP.TEXT, new TextEncoder().encode('hello'), mask4);
assert.deepEqual([...hello.slice(0, 2)], [0x81, 0x85]); // FIN+text, masked, length 5
const back = decodeFrames(hello);
assert.equal(new TextDecoder().decode(back.frames[0].payload), 'hello');
const big = new Uint8Array(300).fill(65);
const bigFrame = encodeFrame(OP.TEXT, big, mask4);
assert.equal(bigFrame[1], 0x80 | 126);
assert.equal(decodeFrames(bigFrame).frames[0].payload.length, 300);
// server frames are unmasked: build one by hand and feed it in two pieces
const fromTv = Uint8Array.from([0x81, 3, 0x61, 0x62, 0x63]);
const part = decodeFrames(fromTv.slice(0, 3));
assert.equal(part.frames.length, 0);
assert.equal(new TextDecoder().decode(decodeFrames(Uint8Array.from([...part.rest, ...fromTv.slice(3)])).frames[0].payload), 'abc');

console.log('protocols: all checks passed');
