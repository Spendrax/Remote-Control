import { getRandomBytes } from 'expo-crypto';
import { concat, openTls } from './tls';
import { OP, decodeFrames, encodeFrame } from './wsFrames';

/** The bit of a WebSocket the TV connectors use, the same for ws:// and wss://. */
export type Socket = {
  send(text: string): void;
  close(): void;
  isOpen(): boolean;
  onmessage?: (text: string) => void;
  onclose?: () => void;
};

/**
 * Opens a WebSocket. ws:// uses React Native's own; wss:// goes over our TLS socket,
 * because TVs use self-signed certificates that the built-in WebSocket refuses.
 */
export function openSocket(url: string): Promise<Socket> {
  return url.startsWith('wss://') ? openSecure(url) : openPlain(url);
}

function openPlain(url: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    const sock: Socket = {
      send: (text) => ws.send(text),
      close: () => ws.close(),
      isOpen: () => ws.readyState === WebSocket.OPEN,
    };
    ws.onopen = () => resolve(sock);
    ws.onmessage = (e) => sock.onmessage?.(String(e.data));
    ws.onerror = () => reject(new Error(`Could not open ${url}`));
    ws.onclose = () => sock.onclose?.();
  });
}

async function openSecure(url: string): Promise<Socket> {
  // React Native's URL class can't read host/port, so split the address by hand.
  const [, hostname, port = '443', path = '/'] = url.match(/^wss:\/\/([^/:]+)(?::(\d+))?(\/.*)?$/) ?? [];
  if (!hostname) throw new Error(`Bad address: ${url}`);
  let pending: Uint8Array = new Uint8Array();
  let upgraded = false;
  let open = false;
  let message: Uint8Array = new Uint8Array(); // parts of a message split over several frames
  let ready!: (s: Socket) => void;
  let fail!: (e: Error) => void;
  const done = new Promise<Socket>((res, rej) => ((ready = res), (fail = rej)));

  const frame = (opcode: number, payload: Uint8Array) => conn.write(encodeFrame(opcode, payload, getRandomBytes(4)));
  const sock: Socket = {
    send: (text) => frame(OP.TEXT, new TextEncoder().encode(text)),
    close: () => {
      if (open) frame(OP.CLOSE, new Uint8Array());
      open = false;
      conn.close();
    },
    isOpen: () => open,
  };

  const conn = await openTls(hostname, Number(port), {
    onData(bytes) {
      pending = concat(pending, bytes);
      if (!upgraded) {
        const text = new TextDecoder().decode(pending);
        const end = text.indexOf('\r\n\r\n');
        if (end < 0) return; // handshake answer not complete yet
        if (!/^HTTP\/1\.1 101/.test(text)) return fail(new Error(`TV refused the connection (${text.split('\r\n')[0]})`));
        upgraded = open = true;
        pending = pending.slice(new TextEncoder().encode(text.slice(0, end + 4)).length);
        ready(sock);
      }
      const { frames, rest } = decodeFrames(pending);
      pending = rest;
      frames.forEach(({ fin, opcode, payload }) => {
        if (opcode === OP.PING) return frame(OP.PONG, payload);
        if (opcode === OP.CLOSE) return sock.close();
        if (opcode !== OP.TEXT && opcode !== OP.CONT) return;
        message = concat(message, payload);
        if (fin) {
          sock.onmessage?.(new TextDecoder().decode(message));
          message = new Uint8Array();
        }
      });
    },
    onClose() {
      open = false;
      if (!upgraded) fail(new Error(`Could not open ${url}`));
      sock.onclose?.();
    },
  });

  const key = btoa(String.fromCharCode(...getRandomBytes(16)));
  conn.write(
    `GET ${path} HTTP/1.1\r\nHost: ${hostname}:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n` +
      `Sec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`,
  );
  return done;
}
