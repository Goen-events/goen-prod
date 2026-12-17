import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { Screen } from '@/components/Screen';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Txt } from '@/components/Txt';
import { Avatar, Button, Card, SectionHeader } from '@/components/ui';
import { eventBuckets, peopleMetAt, rankedAttendees } from '@/data/selectors';
import { useGoen } from '@/data/store';
import { clock, dayDiff, dayNum, monthShort } from '@/data/time';
import type { GoenEvent } from '@/data/types';
import { colors } from '@/theme/tokens';

function DateTile({ iso }: { iso: string }) {
  return (
    <View style={{ width: 48, height: 52, backgroundColor: colors.blush, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
      <Txt variant="tiny" weight={800} color={colors.red}>
        {monthShort(iso).toUpperCase()}
      </Txt>
      <Txt variant="h2" color={colors.red}>
        {dayNum(iso)}
      </Txt>
    </View>
  );
}

/** 2 · Events tab: live tonight, coming up, last night's check-in. */
export default function Events() {
  const { state } = useGoen();
  const { live, upcoming, past } = eventBuckets(state);
  const joinedThisWeek = state.attendance.filter((a) => a.joined).length;
  const lastNight = past.filter((e) => dayDiff(e.startsAt) >= -1);

  const liveCard = (e: GoenEvent) => {
    const att = rankedAttendees(state, e.id).slice(0, 3);
    return (
      <View key={e.id} style={{ backgroundColor: colors.deep, borderRadius: 26, padding: 20, gap: 14, marginTop: 20, boxShadow: '0px 14px 30px rgba(74,23,21,0.25)' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.orange }} />
            <Txt variant="label" color={colors.white}>
              Live · tonight {clock(e.startsAt)}
            </Txt>
          </View>
          <Txt variant="tiny" weight={600} color="rgba(255,255,255,0.8)">
            {e.city}
          </Txt>
        </View>
        <View style={{ gap: 2 }}>
          <Txt variant="h1" color={colors.white}>
            {e.name}
          </Txt>
          <Txt variant="small" color="rgba(255,255,255,0.8)">
            {e.subtitle}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flexDirection: 'row' }}>
            {att.map((a, i) => (
              <View key={a.id} style={{ marginLeft: i ? -8 : 0 }}>
                <Avatar name={a.name} size={28} ring />
              </View>
            ))}
          </View>
          <Txt variant="small" color={colors.white}>
            {e.onGoen} here on goen
          </Txt>
        </View>
        <Button label="See who to meet" kind="secondary" size="md" onPress={() => router.push(`/event/${e.id}`)} />
      </View>
    );
  };

  return (
    <Screen bottomInset={TAB_BAR_SPACE}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 24 }}>
        <View style={{ gap: 6 }}>
          <Txt variant="label" color={colors.muted}>
            {joinedThisWeek} joined this week
          </Txt>
          <Txt variant="title">Events.</Txt>
        </View>
        <Pressable onPress={() => router.push('/event/join')} style={{ height: 40, borderRadius: 999, paddingHorizontal: 16, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 6, boxShadow: '0px 1px 2px rgba(31,30,27,0.04), 0px 8px 24px rgba(31,30,27,0.06)' }}>
          <Plus size={16} color={colors.ink} />
          <Txt variant="small" weight={700}>
            Join
          </Txt>
        </Pressable>
      </View>

      {live.map(liveCard)}

      <SectionHeader title="Coming up" />
      <View style={{ gap: 10 }}>
        {upcoming.length || live.length ? null : (
          <Card onPress={() => router.push('/event/join')}>
            <Txt variant="small">Nothing coming up yet. Tap Join to add an event with its code or link.</Txt>
          </Card>
        )}
        {upcoming.map((e) => (
          <Card key={e.id} onPress={() => router.push(`/event/${e.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <DateTile iso={e.startsAt} />
            <View style={{ flex: 1 }}>
              <Txt variant="h3">{e.name}</Txt>
              <Txt variant="small">
                {e.city === 'Sydney' ? `${e.attending} attending · ${e.onGoen} on goen` : `${e.city} · ${e.attending} attending`}
              </Txt>
            </View>
          </Card>
        ))}
      </View>

      {lastNight.length ? <SectionHeader title="Last night" /> : null}
      <View style={{ gap: 10 }}>
        {lastNight.map((e) => {
          const n = peopleMetAt(state, e).length;
          const done = state.attendance.find((a) => a.eventId === e.id)?.checkedIn;
          return (
            <Card key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <DateTile iso={e.startsAt} />
              <View style={{ flex: 1 }}>
                <Txt variant="h3">{e.name}</Txt>
                <Txt variant="small">{done ? 'Checked in' : `${n} ${n === 1 ? 'person' : 'people'} to check in on`}</Txt>
              </View>
              {!done && n ? (
                <Pressable onPress={() => router.push(`/checkin?event=${e.id}`)} style={{ backgroundColor: colors.red, borderRadius: 999, paddingHorizontal: 12, height: 30, justifyContent: 'center' }}>
                  <Txt variant="tiny" weight={700} color={colors.white}>
                    Check in
                  </Txt>
                </Pressable>
              ) : null}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
