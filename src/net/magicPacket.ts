/** Wake-on-LAN "magic packet": 6 × 0xFF, then the MAC address 16 times. */
export function magicPacket(mac: string): Uint8Array {
  const bytes = mac.split(/[:-]/).map((h) => parseInt(h, 16));
  if (bytes.length !== 6 || bytes.some((b) => Number.isNaN(b) || b < 0 || b > 255)) throw new Error(`Bad MAC address: ${mac}`);
  return Uint8Array.from([...Array(6).fill(0xff), ...Array.from({ length: 16 }, () => bytes).flat()]);
}
