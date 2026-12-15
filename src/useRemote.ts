import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { BRAND_INFO } from './brandInfo';
import { connect } from './brands';
import { wake } from './net/wol';
import { findMoved, relocate } from './relocate';
import { updateTv } from './savedTvs';
import type { Key, Remote, Tv } from './types';

export type Question = { text: string; resolve: (answer: string) => void; reject: (e: Error) => void };

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const WAKE_WAIT_MS = 8000; // time a TV needs after Wake-on-LAN before it answers

const confirm = (title: string, text: string) =>
  new Promise<boolean>((resolve) =>
    Alert.alert(title, text, [
      { text: 'No', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Yes', onPress: () => resolve(true) },
    ], { onDismiss: () => resolve(false) }),
  );

/**
 * Connects to a TV while the screen is open; exposes the pairing question, errors and press().
 * `onTvChange` gets the TV back when the app learns something new about it (MAC, new IP).
 */
export function useRemote(tv: Tv, onTvChange: (tv: Tv) => void) {
  const [remote, setRemote] = useState<Remote | null>(null);
  const [connecting, setConnecting] = useState(true);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [question, setQuestion] = useState<Question | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let r: Remote | null = null;
    let cancelled = false;
    let asked = false; // the TV showed a pairing prompt, so it's reachable: a failure isn't a move
    const ask = (text: string) => {
      asked = true;
      return new Promise<string>((resolve, reject) => setQuestion({ text, resolve, reject }));
    };
    setRemote(null);
    setConnecting(true);
    setError('');

    (async () => {
      try {
        const res = await connect(tv, ask);
        r = res;
        if (cancelled) return res.close();
        setRemote(res);
        if (res.mac && res.mac.toLowerCase() !== tv.mac?.toLowerCase()) onTvChange(await updateTv(tv, { mac: res.mac }));
      } catch (e) {
        if (cancelled) return;
        if (!asked) {
          // Maybe the router gave the TV a new address: look for it before giving up.
          setStatus('Not answering — looking for it on the Wi-Fi…');
          const moved = await findMoved(tv).catch(() => null);
          const label = BRAND_INFO[tv.brand].label;
          if (moved && !cancelled && (await confirm('Did the TV move?', `A ${label} TV answered at ${moved.ip} instead of ${tv.ip}. Is it this one?`))) {
            return onTvChange(await relocate(tv, moved.ip)); // new IP → this effect runs again
          }
        }
        if (!cancelled) setError(message(e) + (tv.mac ? ' If the TV is off, press power to turn it on.' : ''));
      } finally {
        if (!cancelled) {
          setConnecting(false);
          setStatus('');
        }
      }
    })();

    return () => {
      cancelled = true;
      r?.close();
    };
    // Reconnect only for a different TV (brand/IP) or a retry, not when its name or MAC changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tv.brand, tv.ip, attempt]);

  const press = (key: Key) => {
    setError('');
    remote?.send(key).catch((e) => setError(message(e)));
  };
  const disabled = (key: Key) => !remote?.keys.includes(key);
  const typeText = (text: string) => {
    setError('');
    remote?.typeText?.(text).catch((e) => setError(message(e)));
  };

  const launchApp = (id: string) => {
    setError('');
    remote?.launchApp?.(id).catch((e) => setError(message(e)));
  };

  /** Power while disconnected: Wake-on-LAN, then reconnect once the TV has had time to start. */
  const wakeUp = async () => {
    if (!tv.mac) return;
    setError('');
    setStatus('Turning the TV on…');
    try {
      await wake(tv.mac);
      setTimeout(() => setAttempt((a) => a + 1), WAKE_WAIT_MS);
    } catch (e) {
      setStatus('');
      setError(message(e));
    }
  };

  return { remote, connecting, status, error, question, setQuestion, press, disabled, typeText, launchApp, wakeUp };
}
