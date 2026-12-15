import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { BRAND_INFO } from '../brandInfo';
import { connect } from '../brands';
import { loadLastTv } from '../savedTvs';
import type { Key } from '../types';
import { RemoteWidget } from './RemoteWidget';

const KEYS: Key[] = ['power', 'volDown', 'mute', 'volUp'];

/**
 * Runs in the background when the widget is drawn or tapped: connects to the last-used TV,
 * sends the key, disconnects. Pairing can't happen here (no screen), so a TV must be paired in the app first.
 */
export async function widgetTaskHandler({ widgetAction, clickAction, renderWidget }: WidgetTaskHandlerProps) {
  const tv = await loadLastTv().catch(() => null);
  const title = tv ? (tv.name ?? BRAND_INFO[tv.brand].label) : 'TV Remote';
  if (!tv) return renderWidget(<RemoteWidget title={title} status="Open the app to pick a TV" />);
  if (widgetAction !== 'WIDGET_CLICK' || !KEYS.includes(clickAction as Key)) return renderWidget(<RemoteWidget title={title} />);

  try {
    const remote = await connect(tv, () => Promise.reject(new Error('Pair this TV in the app first')));
    try {
      await remote.send(clickAction as Key);
      await new Promise((r) => setTimeout(r, 300)); // let the key leave the phone before hanging up
    } finally {
      remote.close();
    }
    renderWidget(<RemoteWidget title={title} />);
  } catch {
    renderWidget(<RemoteWidget title={title} status="Not reachable" />);
  }
}
