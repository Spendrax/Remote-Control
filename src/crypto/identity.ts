import { getRandomBytes } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import forge from 'node-forge';
import { makeCert } from './keys';

// The phone's own RSA key + certificate, made once. Google TV and Fire TV remember it after pairing.
export type Identity = {
  privateKey: forge.pki.rsa.PrivateKey;
  publicKey: forge.pki.rsa.PublicKey;
  keyPem: string;
  certPem: string;
};

const KEY = 'identity_key';
const CERT = 'identity_cert';

function generate(): Promise<forge.pki.rsa.KeyPair> {
  // forge's own random generator would fall back to Math.random on Hermes; seed it from the OS.
  (forge.random as unknown as { collect(bytes: string): void }).collect(String.fromCharCode(...getRandomBytes(64)));
  return new Promise((resolve, reject) =>
    forge.pki.rsa.generateKeyPair({ bits: 2048, workers: -1 }, (err, keys) => (err ? reject(err) : resolve(keys))),
  );
}

async function loadOrCreate(): Promise<Identity> {
  const [keyPem, certPem] = await Promise.all([SecureStore.getItemAsync(KEY), SecureStore.getItemAsync(CERT)]);
  if (keyPem && certPem) {
    const privateKey = forge.pki.privateKeyFromPem(keyPem) as forge.pki.rsa.PrivateKey;
    return { privateKey, publicKey: forge.pki.setRsaPublicKey(privateKey.n, privateKey.e), keyPem, certPem };
  }
  const keys = await generate();
  const pems = makeCert(keys);
  await SecureStore.setItemAsync(KEY, pems.keyPem);
  await SecureStore.setItemAsync(CERT, pems.certPem);
  return { ...keys, ...pems };
}

let identity: Promise<Identity> | null = null;
/** First call can take a minute (2048-bit key in JavaScript); later calls are instant. */
export const getIdentity = () => (identity ??= loadOrCreate().catch((e) => ((identity = null), Promise.reject(e))));
