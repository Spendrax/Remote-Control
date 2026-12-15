// WebSocket frame format (RFC 6455), just what a client needs: masked frames out, unmasked frames in.

export const OP = { CONT: 0, TEXT: 1, BINARY: 2, CLOSE: 8, PING: 9, PONG: 10 };

export type Frame = { fin: boolean; opcode: number; payload: Uint8Array };

/** A client frame (clients must mask). `mask` is 4 random bytes. */
export function encodeFrame(opcode: number, payload: Uint8Array, mask: Uint8Array): Uint8Array {
  const len = payload.length;
  const head =
    len < 126 ? [0x80 | opcode, 0x80 | len]
    : len < 65536 ? [0x80 | opcode, 0x80 | 126, len >> 8, len & 0xff]
    : [0x80 | opcode, 0x80 | 127, 0, 0, 0, 0, (len >>> 24) & 0xff, (len >>> 16) & 0xff, (len >>> 8) & 0xff, len & 0xff];
  const out = new Uint8Array(head.length + 4 + len);
  out.set(head);
  out.set(mask, head.length);
  payload.forEach((b, i) => (out[head.length + 4 + i] = b ^ mask[i & 3]));
  return out;
}

/** Splits a byte stream into frames; returns the leftover bytes to keep for the next chunk. */
export function decodeFrames(buf: Uint8Array): { frames: Frame[]; rest: Uint8Array } {
  const frames: Frame[] = [];
  let i = 0;
  while (buf.length - i >= 2) {
    const fin = (buf[i] & 0x80) !== 0;
    const opcode = buf[i] & 0x0f;
    const masked = (buf[i + 1] & 0x80) !== 0;
    let len = buf[i + 1] & 0x7f;
    let at = i + 2;
    if (len === 126) {
      if (buf.length < at + 2) break;
      len = (buf[at] << 8) | buf[at + 1];
      at += 2;
    } else if (len === 127) {
      if (buf.length < at + 8) break;
      len = ((buf[at + 4] << 24) >>> 0) + (buf[at + 5] << 16) + (buf[at + 6] << 8) + buf[at + 7]; // TVs never send > 4 GB
      at += 8;
    }
    const mask = masked ? buf.slice(at, at + 4) : null;
    if (masked) at += 4;
    if (buf.length < at + len) break; // frame not fully arrived yet
    const payload = buf.slice(at, at + len);
    if (mask) payload.forEach((b, j) => (payload[j] = b ^ mask[j & 3]));
    frames.push({ fin, opcode, payload });
    i = at + len;
  }
  return { frames, rest: buf.slice(i) };
}
