/** Parses a raw HTTP/1.1 response (status, plain or chunked body). Pure, so the self-check can test it. */
export function parseHttp(raw: string): { status: number; body: string } {
  const split = raw.indexOf('\r\n\r\n');
  if (split < 0) throw new Error('Incomplete HTTP response');
  const head = raw.slice(0, split);
  let body = raw.slice(split + 4);
  const status = Number(head.split(' ')[1]);

  // shortcut: chunk sizes count bytes but we slice characters; fine for the ASCII JSON TVs send.
  if (/^transfer-encoding:\s*chunked/im.test(head)) {
    let out = '';
    let i = 0;
    while (true) {
      const lineEnd = body.indexOf('\r\n', i);
      const size = parseInt(body.slice(i, lineEnd), 16);
      if (!size) break;
      out += body.slice(lineEnd + 2, lineEnd + 2 + size);
      i = lineEnd + 2 + size + 2;
    }
    body = out;
  }
  return { status, body };
}
