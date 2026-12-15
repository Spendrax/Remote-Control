import { FlexWidget, IconWidget, TextWidget } from 'react-native-android-widget';
import { colors } from '../theme';
import type { Key } from '../types';

// Home-screen widgets can't use the app's icon component; they draw glyphs from the same icon font.
const FONT = 'MaterialCommunityIcons';
const glyph = (codepoint: number) => String.fromCodePoint(codepoint);
const BUTTONS: [Key, number, string, `#${string}`][] = [
  ['power', 984101, 'Power', colors.danger],
  ['volDown', 984926, 'Volume down', colors.text],
  ['mute', 984449, 'Mute', colors.text],
  ['volUp', 984925, 'Volume up', colors.text],
];

type Props = { title: string; status?: string };

/** Power / volume / mute for the last-used TV. Tapping the title opens the app. */
export function RemoteWidget({ title, status }: Props) {
  return (
    <FlexWidget
      style={{
        height: 'match_parent', width: 'match_parent', backgroundColor: colors.bg, borderRadius: 24,
        padding: 12, flexDirection: 'column', justifyContent: 'space-between',
      }}
    >
      <FlexWidget clickAction="OPEN_APP" accessibilityLabel="Open TV Remote" style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <TextWidget text={title} maxLines={1} truncate="END" style={{ fontSize: 16, fontWeight: '700', color: colors.text }} />
        {status ? <TextWidget text={status} style={{ fontSize: 12, color: colors.muted }} /> : <TextWidget text="" style={{ fontSize: 12 }} />}
      </FlexWidget>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between' }}>
        {BUTTONS.map(([key, code, label, color]) => (
          <FlexWidget
            key={key}
            clickAction={key}
            accessibilityLabel={label}
            style={{
              width: 52, height: 52, borderRadius: 26, backgroundColor: colors.raised,
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <IconWidget font={FONT} icon={glyph(code)} size={26} style={{ color }} />
          </FlexWidget>
        ))}
      </FlexWidget>
    </FlexWidget>
  );
}
