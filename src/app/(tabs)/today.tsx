import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, MapPin } from 'lucide-react-native';
import { NudgeCard, ReminderCard } from '@/components/ReminderCard';
import { Screen } from '@/components/Screen';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Txt } from '@/components/Txt';
import { Avatar, Card, SectionHeader } from '@/components/ui';
import { eventBuckets, lastNightEvent, openReminders, peopleMetAt, todaysNudges, weekProgress } from '@/data/selectors';
import { useGoen } from '@/data/store';
import { dayDiff, dayNum, monthShort, todayHeading, weekday } from '@/data/time';
import { colors } from '@/theme/tokens';

const WORDS = ['Nobody', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];

/** 12 · Today: reminders (Open app / Tomorrow / Done), weekly progress, check-in, coming up. */
export default function Today() {
  const { state } = useGoen();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [snoozed, setSnoozed] = useState<string[]>([]);
  const reminders = openReminders(state).slice(0, 5);
  const { keepWarm } = todaysNudges(state);
  const nudges = keepWarm.filter((n) => !snoozed.includes(n.id));
  const dueCount = reminders.filter((r) => dayDiff(r.dueAt) <= 0).length + nudges.length;
  const toMessage = Math.min(3, Math.max(dueCount, reminders.length ? Math.min(3, reminders.length) : 0));
  const wk = weekProgress(state);
  const last = lastNightEvent(state);
  const lastPeople = peopleMetAt(state, last);
  const checkedIn = state.attendance.find((a) => a.eventId === last?.id)?.checkedIn;
  const { upcoming, live } = eventBuckets(state);
  const coming = [...live, ...upcoming].slice(0, 4);
  const p = state.profile;
  const openId = expanded ?? reminders[0]?.id;

  return (
    <Screen bottomInset={TAB_BAR_SPACE}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 24 }}>
        <View style={{ gap: 6, flex: 1 }}>
          <Txt variant="label" color={colors.muted}>
            {todayHeading()}
          </Txt>
          <Txt variant="title">{toMessage ? `${WORDS[toMessage]} to message.` : 'All caught up.'}</Txt>
        </View>
        <Pressable onPress={() => router.push('/profile')} accessibilityLabel="Profile and settings">
          <Avatar name={`${p.firstName} ${p.lastName}`} size={46} solid photo={p.useInitials ? null : p.photo} />
        </Pressable>
      </View>

      <View style={{ backgroundColor: colors.deep, borderRadius: 24, padding: 20, marginTop: 20, flexDirection: 'row', alignItems: 'center', boxShadow: '0px 14px 30px rgba(74,23,21,0.25)' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="label" color="rgba(255,255,255,0.75)">
            This week
          </Txt>
          <Txt variant="title" color={colors.white}>
            {wk.total ? `${wk.done} of ${wk.total}` : 'Fresh start'}
          </Txt>
          <Txt variant="small" color="rgba(255,255,255,0.8)">
            {wk.total ? 'people followed up' : 'Save someone you meet and it counts here'}
          </Txt>
        </View>
        <View style={{ width: 90, flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' }}>
          {Array.from({ length: Math.min(wk.total, 12) }).map((_, i) => (
            <View key={i} style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: i < wk.done ? colors.white : 'transparent', borderWidth: 1.5, borderColor: colors.white }} />
          ))}
        </View>
      </View>

      {last && lastPeople.length && !checkedIn ? (
        <Pressable onPress={() => router.push('/checkin')} style={{ marginTop: 12, backgroundColor: colors.blush, borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
            <MapPin size={16} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="bodyStrong" color={colors.deep}>
              Check in on last night
            </Txt>
            <Txt variant="small" color={colors.deep}>
              {lastPeople.length} people from {last.name}
            </Txt>
          </View>
          <ChevronRight size={18} color={colors.deep} />
        </Pressable>
      ) : null}

      <SectionHeader title="Reminders" action="See all" onAction={() => router.push('/people?filter=reminder')} />
      <View style={{ gap: 10 }}>
        {reminders.length ? (
          reminders.map((r) => <ReminderCard key={r.id} reminder={r} expanded={openId === r.id} onExpand={() => setExpanded(r.id)} />)
        ) : (
          <Card>
            <Txt variant="small">No reminders. After you meet someone, tell the assistant what you promised.</Txt>
          </Card>
        )}
      </View>

      {nudges.length ? (
        <>
          <SectionHeader title="Keep warm" />
          <View style={{ gap: 10 }}>
            {nudges.map((n) => (
              <NudgeCard key={n.id} contactId={n.contactId} title={n.title} reason={n.reason} onSnooze={() => setSnoozed((s) => [...s, n.id])} />
            ))}
          </View>
        </>
      ) : null}

      <SectionHeader title="Coming up" action="All events" onAction={() => router.push('/events')} />
      {coming.length ? null : (
        <Card onPress={() => router.push('/event/join')}>
          <Txt variant="small">No events coming up. Tap to join one with a code or link.</Txt>
        </Card>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 24 }} style={{ marginHorizontal: -24, paddingHorizontal: 24 }}>
        {coming.map((e) => (
          <Card key={e.id} onPress={() => router.push(`/event/${e.id}`)} style={{ width: 172, gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ backgroundColor: colors.blush, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center' }}>
                <Txt variant="tiny" weight={800} color={colors.red}>
                  {monthShort(e.startsAt).toUpperCase()}
                </Txt>
                <Txt variant="h2" color={colors.red}>
                  {dayNum(e.startsAt)}
                </Txt>
              </View>
              <Txt variant="small" weight={700} color={dayDiff(e.startsAt) === 0 ? colors.red : colors.muted}>
                {dayDiff(e.startsAt) === 0 ? 'Tonight' : weekday(e.startsAt)}
              </Txt>
            </View>
            <View style={{ gap: 2 }}>
              <Txt variant="h3" numberOfLines={2}>
                {e.name}
              </Txt>
              <Txt variant="tiny">{e.city === 'Sydney' ? `${e.onGoen} on goen` : `${e.city} · ${e.attending} going`}</Txt>
            </View>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}
