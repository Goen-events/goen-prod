import { useEffect, useRef } from 'react';
import { ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { colors } from '@/theme/tokens';
import { Txt } from './Txt';

const ROW = 32;

/** One iOS-style wheel column. */
function Wheel<T extends string | number>({ items, value, onChange, width = 56 }: { items: T[]; value: T; onChange: (v: T) => void; width?: number }) {
  const ref = useRef<ScrollViewInstance>(null);
  const idx = Math.max(0, items.indexOf(value));
  useEffect(() => {
    ref.current?.scrollTo({ y: idx * ROW, animated: false });
    // only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.y / ROW);
    const v = items[Math.min(items.length - 1, Math.max(0, i))];
    if (v !== value) onChange(v);
  };
  return (
    <ScrollView
      ref={ref}
      style={{ height: ROW * 5, width }}
      contentContainerStyle={{ paddingVertical: ROW * 2 }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ROW}
      decelerationRate="fast"
      onMomentumScrollEnd={onEnd}
      onScrollEndDrag={onEnd}
      scrollEventThrottle={16}
    >
      {items.map((it, i) => {
        const d = Math.abs(i - idx);
        return (
          <View key={String(it)} style={{ height: ROW, alignItems: 'center', justifyContent: 'center' }}>
            <Txt variant="h3" weight={d === 0 ? 800 : 500} color={d === 0 ? colors.ink : colors.muted} style={{ opacity: d === 0 ? 1 : d === 1 ? 0.7 : 0.3, fontSize: d === 0 ? 19 : 16 }}>
              {typeof it === 'number' ? String(it).padStart(2, '0').replace(/^0(?=\d$)/, '') : it}
            </Txt>
          </View>
        );
      })}
    </ScrollView>
  );
}

export type WheelTime = { h: number; m: number; pm: boolean };

export function TimeWheel({ value, onChange }: { value: WheelTime; onChange: (v: WheelTime) => void }) {
  const hours = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const mins = Array.from({ length: 12 }, (_, i) => i * 5);
  return (
    <View style={{ height: ROW * 5, justifyContent: 'center' }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: ROW * 2, height: ROW, backgroundColor: colors.blushSoft, borderRadius: 10 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
        <Wheel items={hours} value={value.h} onChange={(h) => onChange({ ...value, h })} />
        <Wheel items={mins.map((m) => String(m).padStart(2, '0'))} value={String(value.m).padStart(2, '0')} onChange={(m) => onChange({ ...value, m: Number(m) })} />
        <Wheel items={['AM', 'PM']} value={value.pm ? 'PM' : 'AM'} onChange={(p) => onChange({ ...value, pm: p === 'PM' })} />
      </View>
    </View>
  );
}

export const formatWheel = (t: WheelTime) => `${t.h}:${String(t.m).padStart(2, '0')} ${t.pm ? 'PM' : 'AM'}`;
