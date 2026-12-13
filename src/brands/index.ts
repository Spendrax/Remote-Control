import type { Ask, Brand, Remote, Tv } from '../types';
import { connectAndroidTv } from './androidtv';
import { connectFireTv } from './firetv';
import { connectLg } from './lg';
import { connectPanasonic } from './panasonic';
import { connectPhilips } from './philips';
import { connectRoku } from './roku';
import { connectSamsung } from './samsung';
import { connectSony } from './sony';
import { connectVizio } from './vizio';

// Adding a brand = one file in this folder + one line here, its discovery target
// (ssdp.ts or mdns.ts) and its entry in brandInfo.ts.
const CONNECTORS: Record<Brand, (tv: Tv, ask: Ask) => Promise<Remote>> = {
  roku: connectRoku,
  samsung: connectSamsung,
  lg: connectLg,
  androidtv: connectAndroidTv,
  firetv: connectFireTv,
  vizio: connectVizio,
  sony: connectSony,
  panasonic: connectPanasonic,
  philips: connectPhilips,
};

export const connect = (tv: Tv, ask: Ask) => CONNECTORS[tv.brand](tv, ask);
