import type { Brand } from './types';

// How each brand shows up in the app, and what to switch on for the TV to accept a phone remote.
export const BRAND_INFO: Record<Brand, { label: string; color: string; setup: string }> = {
  roku: { label: 'Roku', color: '#8b5cf6', setup: 'Settings → System → Advanced → Control by mobile apps: Enabled' },
  samsung: { label: 'Samsung', color: '#3b82f6', setup: 'Accept the prompt on the TV the first time' },
  lg: { label: 'LG', color: '#e11d48', setup: 'Accept the prompt on the TV the first time' },
  androidtv: { label: 'Google TV', color: '#22c55e', setup: 'Type the code the TV shows the first time' },
  firetv: { label: 'Fire TV', color: '#f97316', setup: 'Settings → My Fire TV → Developer options → ADB debugging: ON' },
  vizio: { label: 'Vizio', color: '#eab308', setup: 'Type the PIN the TV shows the first time' },
  sony: { label: 'Sony', color: '#94a3b8', setup: 'Settings → Network → IP control: set a Pre-Shared Key' },
};
