// ADB wire format (the protocol behind "ADB debugging" on Fire TV): a 24-byte little-endian header + payload.

export const CMD = {
  CNXN: 0x4e584e43,
  AUTH: 0x48545541,
  OPEN: 0x4e45504f,
  OKAY: 0x59414b4f,
  CLSE: 0x45534c43,
  WRTE: 0x45545257,
};

export type Packet = { cmd: number; arg0: number; arg1: number; data: Uint8Array };

export function packet(cmd: number, arg0: number, arg1: number, data: Uint8Array | string = new Uint8Array()): Uint8Array {
  const body = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const out = new Uint8Array(24 + body.length);
  const view = new DataView(out.buffer);
  const checksum = body.reduce((sum, b) => sum + b, 0);
  [cmd, arg0, arg1, body.length, checksum, (cmd ^ 0xffffffff) >>> 0].forEach((v, i) =>
    view.setUint32(i * 4, v >>> 0, true),
  );
  out.set(body, 24);
  return out;
}

/** Splits a byte stream into ADB packets; returns the leftover bytes to keep for the next chunk. */
export function unpack(buf: Uint8Array): { packets: Packet[]; rest: Uint8Array } {
  const packets: Packet[] = [];
  let i = 0;
  while (buf.length - i >= 24) {
    const view = new DataView(buf.buffer, buf.byteOffset + i, 24);
    const len = view.getUint32(12, true);
    if (buf.length - i < 24 + len) break; // payload not fully arrived yet
    packets.push({
      cmd: view.getUint32(0, true),
      arg0: view.getUint32(4, true),
      arg1: view.getUint32(8, true),
      data: buf.slice(i + 24, i + 24 + len),
    });
    i += 24 + len;
  }
  return { packets, rest: buf.slice(i) };
}
