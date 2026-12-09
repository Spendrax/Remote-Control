import type { Brand, Remote, Tv } from '../types';
import { connectLg } from './lg';
import { connectRoku } from './roku';
import { connectSamsung } from './samsung';

// Adding a brand = one file in this folder + one line here (and its SSDP target in ssdp.ts).
const CONNECTORS: Record<Brand, (tv: Tv) => Promise<Remote>> = {
  roku: connectRoku,
  samsung: connectSamsung,
  lg: connectLg,
};

export const connect = (tv: Tv) => CONNECTORS[tv.brand](tv);
