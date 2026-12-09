import { parseHttp } from './http';
import { concat, openTls } from './tls';

/** JSON request over HTTPS to a TV's self-signed certificate (fetch() refuses those). */
export async function httpsJson(
  host: string,
  port: number,
  method: string,
  path: string,
  body: object,
  headers: Record<string, string> = {},
): Promise<{ status: number; json: any }> {
  const payload = JSON.stringify(body);
  let raw: Uint8Array = new Uint8Array();

  return new Promise((resolve, reject) => {
    openTls(host, port, {
      onData: (bytes) => (raw = concat(raw, bytes)),
      onClose() {
        try {
          const { status, body: text } = parseHttp(new TextDecoder().decode(raw));
          resolve({ status, json: text ? JSON.parse(text) : null });
        } catch (e) {
          reject(e);
        }
      },
    }).then((conn) => {
      const extra = Object.entries(headers).reduce((out, [k, v]) => out + `${k}: ${v}\r\n`, '');
      conn.write(
        `${method} ${path} HTTP/1.1\r\nHost: ${host}:${port}\r\nContent-Type: application/json\r\n` +
          `Content-Length: ${new TextEncoder().encode(payload).length}\r\nConnection: close\r\n${extra}\r\n${payload}`,
      );
    }, reject);
  });
}
