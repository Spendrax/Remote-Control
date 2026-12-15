import * as SecureStore from 'expo-secure-store';
import type { Tv } from './types';

// Pairing tokens/client-keys, one per TV, so the TV only prompts once.
const keyFor = (tv: Tv) => `token_${tv.brand}_${tv.ip.replace(/\./g, '_')}`;

export const loadToken = (tv: Tv) => SecureStore.getItemAsync(keyFor(tv));
export const saveToken = (tv: Tv, token: string) => SecureStore.setItemAsync(keyFor(tv), token);
export const clearToken = (tv: Tv) => SecureStore.deleteItemAsync(keyFor(tv));

/** Keeps a TV's pairing when its IP changes. */
export async function moveToken(from: Tv, to: Tv) {
  const token = await loadToken(from);
  if (!token) return;
  await saveToken(to, token);
  await clearToken(from);
}
