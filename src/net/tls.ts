import TcpSocket from 'react-native-tcp-socket';
import type { Identity } from '../crypto/identity';

export type TlsConnection = {
  write(bytes: Uint8Array | string): void;
  close(): void;
  /** RSA public key of the TV's certificate, as hex. */
  peerKey(): Promise<{ modulus: string; exponent: string }>;
};

type Handlers = { onData: (bytes: Uint8Array) => void; onClose?: () => void };

/**
 * TLS to a TV on the LAN. TVs use self-signed certificates, so the certificate is not checked
 * (same as the official apps); `identity` is our client certificate when the TV asks for one.
 */
export function openTls(host: string, port: number, handlers: Handlers, identity?: Identity): Promise<TlsConnection> {
  return new Promise((resolve, reject) => {
    const options = {
      host,
      port,
      connectTimeout: 5000,
      rejectUnauthorized: false,
      ...(identity && { key: identity.keyPem, cert: identity.certPem, keyAlias: 'tv-remote', certAlias: 'tv-remote' }),
    };
    const socket = TcpSocket.connectTLS(options, () =>
      resolve({
        write: (bytes) => socket.write(bytes),
        close: () => socket.destroy(),
        async peerKey() {
          const cert = await socket.getPeerCertificate();
          return { modulus: cert.modulus, exponent: cert.exponent };
        },
      }),
    );
    listen(socket, handlers, reject);
  });
}

/** Plain-TCP twin of openTls (Fire TV's ADB port is not encrypted). */
export function openTcp(host: string, port: number, handlers: Handlers): Promise<Omit<TlsConnection, 'peerKey'>> {
  return new Promise((resolve, reject) => {
    const socket = TcpSocket.createConnection({ host, port, connectTimeout: 5000 }, () =>
      resolve({ write: (bytes) => socket.write(bytes), close: () => socket.destroy() }),
    );
    listen(socket, handlers, reject);
  });
}

type AnySocket = ReturnType<typeof TcpSocket.createConnection>;

function listen(socket: AnySocket, handlers: Handlers, reject: (e: Error) => void) {
  socket.on('data', (data) => handlers.onData(typeof data === 'string' ? new TextEncoder().encode(data) : data));
  socket.on('error', reject); // after connecting, reject is a no-op and onClose reports the drop
  socket.on('close', () => handlers.onClose?.());
}

/** Joins two byte chunks (stream buffers). */
export const concat = (a: Uint8Array, b: Uint8Array) => {
  const out = new Uint8Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
};
