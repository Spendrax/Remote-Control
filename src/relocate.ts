import { discover } from './discovery';
import { loadTvs, sameTv, saveLastTv, saveTvs } from './savedTvs';
import { moveToken } from './tokens';
import type { Tv } from './types';

/**
 * After a TV stopped answering: scans for one of the same brand at an address not in the list.
 * Returns it only when there's exactly one such TV, so we never guess between two.
 */
export async function findMoved(tv: Tv): Promise<Tv | null> {
  const [found, saved] = await Promise.all([discover(), loadTvs()]);
  const sameBrand = found.filter((f) => f.brand === tv.brand);
  if (sameBrand.some((f) => f.ip === tv.ip)) return null; // it's still there: not a move
  const fresh = sameBrand.filter((f) => !saved.some((s) => sameTv(s, f)));
  return fresh.length === 1 ? fresh[0] : null;
}

/** Points the saved TV (name, pairing, MAC) at its new address. */
export async function relocate(tv: Tv, ip: string): Promise<Tv> {
  const next = { ...tv, ip };
  await moveToken(tv, next);
  const tvs = await loadTvs();
  await saveTvs(tvs.map((t) => (sameTv(t, tv) ? next : t)));
  await saveLastTv(next);
  return next;
}
