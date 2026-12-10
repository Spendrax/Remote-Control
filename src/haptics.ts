import { AndroidHaptics, performAndroidHapticsAsync } from 'expo-haptics';

/** The phone's own tiny "virtual key" tick, the same one as the Android keyboard. Follows the system's touch-feedback setting. */
export const tick = () => {
  performAndroidHapticsAsync(AndroidHaptics.Virtual_Key).catch(() => {}); // no haptics on this phone: stay silent
};
