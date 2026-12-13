import type { Brand } from './types';

// How each brand shows up in the app, and what to switch on for the TV to accept a phone remote.
export const BRAND_INFO: Record<Brand, { label: string; color: string; setup: string }> = {
  roku: { label: 'Roku', color: '#8b5cf6', setup: 'Settings → System → Advanced → Control by mobile apps: Enabled' },
  samsung: { label: 'Samsung', color: '#3b82f6', setup: 'Accept the prompt on the TV the first time' },
  lg: { label: 'LG', color: '#e11d48', setup: 'Accept the prompt on the TV the first time' },
  // Also Philips, TCL, Xiaomi, Hisense and Sony TVs that run Google TV / Android TV.
  androidtv: { label: 'Google TV', color: '#22c55e', setup: 'Type the code the TV shows the first time. Also for TCL, Xiaomi, Philips, Hisense on Google TV' },
  firetv: { label: 'Fire TV', color: '#f97316', setup: 'Settings → My Fire TV → Developer options → ADB debugging: ON' },
  vizio: { label: 'Vizio', color: '#eab308', setup: 'Type the PIN the TV shows the first time' },
  sony: { label: 'Sony', color: '#94a3b8', setup: 'Settings → Network → IP control: set a Pre-Shared Key' },
  panasonic: { label: 'Panasonic', color: '#0ea5e9', setup: 'Menu → Network → TV Remote App Settings: On. Newer models show a PIN the first time' },
  philips: { label: 'Philips', color: '#14b8a6', setup: 'Older (non-Android) Philips only — Android Philips: use Google TV' },
};
