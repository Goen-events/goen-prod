import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Txt } from '@/components/Txt';
import { Chip } from '@/components/ui';
import { at, weekday } from '@/data/time';
import { busyBlocks, threeFreeSlots } from '@/features/calendar/freeBusy';
import { colors, MAX_WIDTH } from '@/theme/tokens';

const START = 8;
const END = 19;
const HOUR = 52;

/** 14b · ProposeCal: one day at a time. Busy (grey), Offering (red), the rest is free. */
export default function ProposeCalendar() {
  const [day, setDay] = useState(1);
  const busy = useMemo(() => busyBlocks(), []);
  const offering = useMemo(() => threeFreeSlots(), []);
  const dayStart = new Date(at(day, 0)).getTime();
  const inDay = (iso: string) => {
    const t = new Date(iso).getTime();
    return t >= dayStart && t < dayStart + 864e5;
  };
  const top = (iso: string) => ((new Date(iso).getHours() + new Date(iso).getMinutes() / 60 - START) * HOUR);
  const height = (s: string, e: string) => ((new Date(e).getTime() - new Date(s).getTime()) / 36e5) * HOUR;

  const block = (s: string, e: string, label: string, kind: 'busy' | 'offer', key: string) => (
    <View key={key} style={{ position: 'absolute', left: 56, right: 0, top: top(s), height: height(s, e) - 3, borderRadius: 12, padding: 10, backgroundColor: kind === 'busy' ? colors.tanSoft : colors.red }}>
      <Txt variant="small" weight={700} color={kind === 'busy' ? colors.muted : colors.white}>
        {label}
      </Txt>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: MAX_WIDTH, paddingHorizontal: 24, paddingTop: 14 }}>
        <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.tanSoft, marginBottom: 14 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Txt variant="h2">Your calendar</Txt>
          <Pressable onPress={() => router.back()} hitSlop={10}>
            <Txt weight={800} color={colors.red}>
              Done
            </Txt>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 14 }} style={{ flexGrow: 0 }}>
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <Chip key={d} small label={`${weekday(at(d, 12))} ${new Date(at(d, 12)).getDate()}`} selected={d === day} onPress={() => setDay(d)} />
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 14, marginBottom: 10 }}>
          {[
            ['Busy', colors.tanSoft],
            ['Offering', colors.red],
            ['Free', colors.white],
          ].map(([l, c]) => (
            <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: c, borderWidth: 1, borderColor: colors.tanSoft }} />
              <Txt variant="tiny">{l}</Txt>
            </View>
          ))}
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={{ height: (END - START) * HOUR }}>
            {Array.from({ length: END - START }, (_, i) => (
              <View key={i} style={{ position: 'absolute', top: i * HOUR, left: 0, right: 0, flexDirection: 'row', gap: 8 }}>
                <Txt variant="tiny" style={{ width: 48, textAlign: 'right', marginTop: -7 }}>
                  {((START + i - 1) % 12) + 1} {START + i < 12 ? 'am' : 'pm'}
                </Txt>
                <View style={{ flex: 1, height: 1, backgroundColor: colors.tanSoft }} />
              </View>
            ))}
            {busy.filter((b) => inDay(b.start)).map((b, i) => block(b.start, b.end, 'Busy', 'busy', `b${i}`))}
            {offering.filter((o) => inDay(o.start)).map((o, i) => block(o.start, o.end, 'Offering', 'offer', `o${i}`))}
          </View>
        </ScrollView>
        <Txt variant="tiny" style={{ paddingBottom: 20 }}>
          Event titles stay on your phone. Only free and busy are used.
        </Txt>
      </View>
    </View>
  );
}
