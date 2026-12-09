import dgram from 'react-native-udp';
import { brandOfMdns, mdnsQuery } from './mdns';
import { SEARCH_TARGETS, brandOf, mSearch } from './ssdp';
import type { Tv } from './types';

const LISTEN_MS = 3000;

// react-native-udp's typings lose its EventEmitter base, so describe the bit we use.
type Events = { on(event: string, cb: (...args: any[]) => void): void };

/** Asks the network (SSDP + mDNS) for TVs and collects those that answer within LISTEN_MS. */
export function discover(): Promise<Tv[]> {
  return new Promise((resolve, reject) => {
    const found = new Map<string, Tv>(); // a TV answers several times; key by brand + IP
    const socket = dgram.createSocket({ type: 'udp4' });
    const events = socket as unknown as Events;

    events.on('message', (msg: Uint8Array & { toString(): string }, rinfo: { address: string }) => {
      const brand = brandOf(msg.toString()) ?? brandOfMdns(msg);
      if (brand) found.set(`${brand}@${rinfo.address}`, { brand, ip: rinfo.address });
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
      const query = mdnsQuery();
      socket.send(query, 0, query.length, 5353, '224.0.0.251');
      setTimeout(() => {
        socket.close();
        resolve([...found.values()]);
      }, LISTEN_MS);
    });
  });
}
