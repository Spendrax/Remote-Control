import dgram from 'react-native-udp';
import { SEARCH_TARGETS, brandOf, mSearch } from './ssdp';
import type { Tv } from './types';

const LISTEN_MS = 3000;

// react-native-udp's typings lose its EventEmitter base, so describe the bit we use.
type Events = { on(event: string, cb: (...args: any[]) => void): void };

/** Sends SSDP M-SEARCHes and collects TVs that answer within LISTEN_MS. */
export function discover(): Promise<Tv[]> {
  return new Promise((resolve, reject) => {
    const found = new Map<string, Tv>(); // keyed by IP: a TV answers several times
    const socket = dgram.createSocket({ type: 'udp4' });
    const events = socket as unknown as Events;

    events.on('message', (msg: { toString(): string }, rinfo: { address: string }) => {
      const brand = brandOf(msg.toString());
      if (brand) found.set(rinfo.address, { brand, ip: rinfo.address });
    });
    events.on('error', (err: Error) => {
      socket.close();
      reject(err);
    });

    socket.bind(0, () => {
      Object.keys(SEARCH_TARGETS).forEach((st) => {
        const msg = mSearch(st);
        socket.send(msg, 0, msg.length, 1900, '239.255.255.250');
      });
      setTimeout(() => {
        socket.close();
        resolve([...found.values()]);
      }, LISTEN_MS);
    });
  });
}
