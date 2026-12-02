import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { colors, space } from '@/theme/tokens';
import { Logo } from './Logo';
import { Txt } from './Txt';

/** Header for the Figma auth screens: left action, centred logo or title. */
export function AuthHeader({ left = 'Back', title, onLeft }: { left?: string; title?: string; onLeft?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.gutter, paddingTop: 16, minHeight: 44 }}>
      <Pressable hitSlop={10} onPress={onLeft ?? (() => (router.canGoBack() ? router.back() : router.replace('/welcome')))} style={{ width: 70 }}>
        <Txt weight={500} color={colors.muted}>
          {left}
        </Txt>
      </Pressable>
      {title ? <Txt variant="h3">{title}</Txt> : <Logo size={22} />}
      <View style={{ width: 70 }} />
    </View>
  );
}
