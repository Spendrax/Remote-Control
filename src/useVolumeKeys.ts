import { useEffect, useRef } from 'react';
import { VolumeManager } from 'react-native-volume-manager';

const NEAR = 0.01; // changes smaller than this are our own resets, not a key press

/**
 * While `onUp`/`onDown` are set, the phone's volume buttons control the TV instead of the phone:
 * the phone's media volume is parked mid-way, each press is turned into a TV key, then undone.
 * The phone's own volume comes back when the remote closes.
 */
export function useVolumeKeys(active: boolean, onUp: () => void, onDown: () => void) {
  const handlers = useRef({ onUp, onDown });
  handlers.current = { onUp, onDown };

  useEffect(() => {
    if (!active) return;
    let original: number | null = null;
    let baseline: number | null = null; // the real mid-way level (Android rounds to its volume steps)
    let cancelled = false;
    VolumeManager.showNativeVolumeUI({ enabled: false }).catch(() => {});

    const sub = VolumeManager.addVolumeListener(({ volume, type }) => {
      if (baseline === null || (type && type !== 'music') || Math.abs(volume - baseline) < NEAR) return;
      (volume > baseline ? handlers.current.onUp : handlers.current.onDown)();
      VolumeManager.setVolume(baseline, { showUI: false }).catch(() => {});
    });

    (async () => {
      original = (await VolumeManager.getVolume()).volume;
      await VolumeManager.setVolume(0.5, { showUI: false });
      const parked = (await VolumeManager.getVolume()).volume;
      if (!cancelled) baseline = parked;
    })().catch(() => {}); // no volume control on this phone: buttons just keep their normal job

    return () => {
      cancelled = true;
      sub.remove();
      if (original !== null) VolumeManager.setVolume(original, { showUI: false }).catch(() => {});
      VolumeManager.showNativeVolumeUI({ enabled: true }).catch(() => {});
    };
  }, [active]);
}
