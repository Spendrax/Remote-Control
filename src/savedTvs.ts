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

// The TV the remote was last opened on, so the app can start straight on it.
const LAST = 'last_tv';
export const saveLastTv = (tv: Tv | null) =>
  tv ? SecureStore.setItemAsync(LAST, `${tv.brand}@${tv.ip}`) : SecureStore.deleteItemAsync(LAST);
export async function loadLastTv(): Promise<Tv | null> {
  const [last, tvs] = await Promise.all([SecureStore.getItemAsync(LAST), loadTvs()]);
  return tvs.find((t) => `${t.brand}@${t.ip}` === last) ?? null; // gone from the list = don't reopen it
}

/** Changes one saved TV (found by brand + ip) and returns the updated TV. */
export async function updateTv(tv: Tv, patch: Partial<Tv>): Promise<Tv> {
  const next = { ...tv, ...patch };
  const tvs = await loadTvs();
  await saveTvs(tvs.map((t) => (sameTv(t, tv) ? next : t)));
  return next;
}
