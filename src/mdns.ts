import type { Brand } from './types';

// mDNS service each brand advertises.
export const MDNS_SERVICES: Record<string, Brand> = {
  '_androidtvremote2._tcp.local': 'androidtv',
  '_amzn-wplay._tcp.local': 'firetv',
  '_viziocast._tcp.local': 'vizio',
};

/**
 * One DNS query asking for PTR records of every service above.
 * Sent from a random port, so TVs answer straight back to us (RFC 6762 "legacy unicast").
 */
export function mdnsQuery(): Uint8Array {
  const names = Object.keys(MDNS_SERVICES);
  const header = [0, 0, 0, 0, 0, names.length, 0, 0, 0, 0, 0, 0];
  const questions = names.reduce<number[]>((out, name) => {
    const labels = name.split('.').reduce<number[]>(
      (acc, label) => [...acc, label.length, ...Array.from(label, (c) => c.charCodeAt(0))],
      [],
    );
    return [...out, ...labels, 0, 0, 12 /* PTR */, 0x80 /* unicast reply */, 1 /* IN */];
  }, []);
  return Uint8Array.from([...header, ...questions]);
}

/** Brand of an mDNS answer: looks for one of our service names in the raw packet. */
export function brandOfMdns(packet: Uint8Array): Brand | null {
  const text = Array.from(packet, (b) => String.fromCharCode(b)).join('');
  const hit = Object.keys(MDNS_SERVICES).find((name) => text.includes(name.split('.')[0]));
  return hit ? MDNS_SERVICES[hit] : null;
}
