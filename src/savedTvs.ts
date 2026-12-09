import * as SecureStore from 'expo-secure-store';
import type { Tv } from './types';

// TVs found or added by hand, kept between launches so the list is there without scanning.
const KEY = 'saved_tvs';

export const sameTv = (a: Tv, b: Tv) => a.brand === b.brand && a.ip === b.ip;

export async function loadTvs(): Promise<Tv[]> {
  try {
    return JSON.parse((await SecureStore.getItemAsync(KEY)) ?? '[]');
  } catch {
    return []; // unreadable list: start fresh rather than crash
  }
}

export const saveTvs = (tvs: Tv[]) => SecureStore.setItemAsync(KEY, JSON.stringify(tvs));

/** Adds the new TVs that aren't in the list yet. */
export const mergeTvs = (list: Tv[], extra: Tv[]) =>
  extra.reduce((out, tv) => (out.some((t) => sameTv(t, tv)) ? out : [...out, tv]), list);
