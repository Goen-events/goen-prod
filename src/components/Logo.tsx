import { View } from 'react-native';
import { Image } from 'expo-image';
import { images } from '@/data/seed';
import { colors } from '@/theme/tokens';
import { Txt } from './Txt';

export function Logo({ light, size = 28 }: { light?: boolean; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Image source={images.logo} style={{ width: size, height: size, borderRadius: size / 2 }} />
      <Txt weight={800} style={{ fontSize: size * 0.72, letterSpacing: -0.6 }} color={light ? colors.white : colors.ink}>
        goen
      </Txt>
    </View>
  );
}
