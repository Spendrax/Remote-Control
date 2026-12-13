import type { Brand } from './types';

// SSDP search target (ST) each brand answers to.
export const SEARCH_TARGETS: Record<string, Brand> = {
  'roku:ecp': 'roku',
  'urn:samsung.com:device:RemoteControlReceiver:1': 'samsung',
  'urn:lge-com:service:webos-second-screen:1': 'lg',
  'urn:schemas-sony-com:service:IRCC:1': 'sony',
  'urn:panasonic-com:service:p00NetworkControl:1': 'panasonic',
};

export const mSearch = (st: string) =>
  'M-SEARCH * HTTP/1.1\r\n' +
  'HOST: 239.255.255.250:1900\r\n' +
  'MAN: "ssdp:discover"\r\n' +
  'MX: 2\r\n' +
  `ST: ${st}\r\n\r\n`;

/** Brand of an SSDP response, or null if it isn't one of ours. */
export function brandOf(response: string): Brand | null {
  const st = response.match(/^ST:\s*(.+?)\s*$/im)?.[1];
  return (st && SEARCH_TARGETS[st]) || null;
}
