import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarCheck, CreditCard, MapPin, Sparkle, Users } from 'lucide-react-native';
import { colors, MAX_WIDTH, redShadow } from '@/theme/tokens';
import { Txt } from './Txt';
import type { Icon } from './ui';

const TABS: { name: string; label: string; icon: Icon }[] = [
  { name: 'today', label: 'Today', icon: CalendarCheck },
  { name: 'people', label: 'People', icon: Users },
  { name: 'events', label: 'Events', icon: MapPin },
  { name: 'cards', label: 'Cards', icon: CreditCard },
];

export const TAB_BAR_SPACE = 110;

type TabBarProps = {
  state: { index: number; routes: { name: string; key: string }[] };
  navigation: { navigate: (name: string) => void };
};

/**
 * Floating pill with five slots: Today, People, Assistant (raised red sparkle), Events, Cards.
 * The Assistant lives outside the tabs so it can hide the nav and show a back button.
 */
export function TabBar({ state, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const active = state.routes[state.index]?.name;
  const item = (t: (typeof TABS)[number]) => {
    const on = active === t.name;
    const C = t.icon;
    return (
      <Pressable key={t.name} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label} onPress={() => navigation.navigate(t.name)} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 6 }}>
        <C size={21} color={on ? colors.red : colors.muted} strokeWidth={1.8} />
        <Txt variant="tiny" weight={on ? 700 : 500} color={on ? colors.red : colors.muted} style={{ fontSize: 11 }}>
          {t.label}
        </Txt>
      </Pressable>
    );
  };
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, 12) + 4, alignItems: 'center' }}>
      <View
        style={{
          width: '92%',
          maxWidth: MAX_WIDTH - 32,
          height: 68,
          borderRadius: 34,
          backgroundColor: colors.white,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 8,
          boxShadow: '0px 1px 2px rgba(31,30,27,0.05), 0px 12px 32px rgba(31,30,27,0.12)',
        }}
      >
        {TABS.slice(0, 2).map(item)}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Assistant"
            onPress={() => router.push('/assistant')}
            style={({ pressed }) => [
              { width: 54, height: 54, borderRadius: 27, backgroundColor: pressed ? colors.bright : colors.red, alignItems: 'center', justifyContent: 'center', marginTop: -4 },
              redShadow,
            ]}
          >
            <Sparkle size={22} color={colors.white} strokeWidth={2} />
          </Pressable>
        </View>
        {TABS.slice(2).map(item)}
      </View>
    </View>
  );
}
