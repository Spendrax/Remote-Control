/// <reference types="node" />
import assert from 'node:assert/strict';
import { brandOf, mSearch } from '../src/ssdp';

const reply = (st: string) =>
  `HTTP/1.1 200 OK\r\nCache-Control: max-age=3600\r\nst: ${st}\r\nLocation: http://192.168.1.5:8060/\r\n\r\n`;

assert.equal(brandOf(reply('roku:ecp')), 'roku');
assert.equal(brandOf(reply('urn:samsung.com:device:RemoteControlReceiver:1')), 'samsung');
assert.equal(brandOf(reply('urn:lge-com:service:webos-second-screen:1')), 'lg');
assert.equal(brandOf(reply('urn:panasonic-com:service:p00NetworkControl:1')), 'panasonic');
assert.equal(brandOf(reply('upnp:rootdevice')), null);
assert.equal(brandOf('garbage'), null);
assert.match(mSearch('roku:ecp'), /^M-SEARCH \* HTTP\/1\.1\r\n[\s\S]*ST: roku:ecp\r\n\r\n$/);

console.log('ssdp: all checks passed');
