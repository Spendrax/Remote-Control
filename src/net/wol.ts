import dgram from 'react-native-udp';
import { magicPacket } from './magicPacket';

/** Broadcasts the magic packet on the Wi-Fi (ports 9 and 7, the usual Wake-on-LAN ports). */
export function wake(mac: string): Promise<void> {
  const packet = magicPacket(mac);
  return new Promise((resolve, reject) => {
    const socket = dgram.createSocket({ type: 'udp4' });
    socket.bind(0, () => {
      try {
        socket.setBroadcast(true);
        socket.send(packet, 0, packet.length, 9, '255.255.255.255');
        socket.send(packet, 0, packet.length, 7, '255.255.255.255', () => {
          socket.close();
          resolve();
        });
      } catch (e) {
        socket.close();
        reject(e);
      }
    });
  });
}
