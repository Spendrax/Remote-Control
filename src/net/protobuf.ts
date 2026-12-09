// Just enough protobuf for the Google TV remote protocol: varints and nested messages.

export type Field = [num: number, value: number | string | Uint8Array | Field[]];

export function varint(n: number): number[] {
  const out: number[] = [];
  while (n > 0x7f) {
    out.push((n & 0x7f) | 0x80);
    n = Math.floor(n / 128);
  }
  out.push(n);
  return out;
}

export function encode(fields: Field[]): Uint8Array {
  const bytes = fields.reduce<number[]>((out, [num, value]) => {
    if (typeof value === 'number') return [...out, ...varint(num << 3), ...varint(value)];
    const body =
      typeof value === 'string' ? new TextEncoder().encode(value)
      : value instanceof Uint8Array ? value
      : encode(value);
    return [...out, ...varint((num << 3) | 2), ...varint(body.length), ...body];
  }, []);
  return Uint8Array.from(bytes);
}

/** Top-level fields of a message: field number → varint value or raw bytes (decode again for nested). */
export function decode(buf: Uint8Array): Map<number, number | Uint8Array> {
  const fields = new Map<number, number | Uint8Array>();
  let i = 0;
  const readVarint = () => {
    let n = 0;
    let mult = 1;
    while (true) {
      const b = buf[i++];
      if (b === undefined) throw new Error('Truncated protobuf');
      n += (b & 0x7f) * mult;
      if (!(b & 0x80)) return n;
      mult *= 128;
    }
  };
  while (i < buf.length) {
    const key = readVarint();
    const num = Math.floor(key / 8);
    const wire = key & 7;
    if (wire === 0) fields.set(num, readVarint());
    else if (wire === 2) {
      const len = readVarint();
      fields.set(num, buf.slice(i, i + len));
      i += len;
    } else throw new Error(`Unsupported protobuf wire type ${wire}`);
  }
  return fields;
}

/** Messages on the wire are prefixed with their varint length. */
export const frame = (msg: Uint8Array) => Uint8Array.from([...varint(msg.length), ...msg]);

/**
 * Splits a byte stream into length-prefixed messages.
 * Returns the complete messages and the leftover bytes to keep for the next chunk.
 */
export function unframe(buf: Uint8Array): { messages: Uint8Array[]; rest: Uint8Array } {
  const messages: Uint8Array[] = [];
  let i = 0;
  while (i < buf.length) {
    let len = 0;
    let mult = 1;
    let j = i;
    for (; j < buf.length; j++) {
      len += (buf[j] & 0x7f) * mult;
      mult *= 128;
      if (!(buf[j] & 0x80)) break;
    }
    if (j >= buf.length || j + 1 + len > buf.length) break; // incomplete: wait for more data
    messages.push(buf.slice(j + 1, j + 1 + len));
    i = j + 1 + len;
  }
  return { messages, rest: buf.slice(i) };
}
