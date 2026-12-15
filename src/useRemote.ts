import { useEffect, useState } from 'react';
import { connect } from './brands';
import type { Key, Remote, Tv } from './types';

export type Question = { text: string; resolve: (answer: string) => void; reject: (e: Error) => void };

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Connects to a TV while the screen is open; exposes the pairing question, errors and a press() function. */
export function useRemote(tv: Tv) {
  const [remote, setRemote] = useState<Remote | null>(null);
  const [connecting, setConnecting] = useState(true);
  const [error, setError] = useState('');
  const [question, setQuestion] = useState<Question | null>(null);

  useEffect(() => {
    let r: Remote | null = null;
    let cancelled = false;
    const ask = (text: string) => new Promise<string>((resolve, reject) => setQuestion({ text, resolve, reject }));
    connect(tv, ask)
      .then((res) => {
        r = res;
        if (cancelled) return res.close();
        setRemote(res);
      })
      .catch((e) => !cancelled && setError(message(e)))
      .finally(() => !cancelled && setConnecting(false));
    return () => {
      cancelled = true;
      r?.close();
    };
  }, [tv]);

  const press = (key: Key) => {
    setError('');
    remote?.send(key).catch((e) => setError(message(e)));
  };
  const disabled = (key: Key) => !remote?.keys.includes(key);
  const typeText = (text: string) => {
    setError('');
    remote?.typeText?.(text).catch((e) => setError(message(e)));
  };

  return { remote, connecting, error, question, setQuestion, press, disabled, typeText };
}
