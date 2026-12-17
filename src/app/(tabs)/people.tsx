import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight, Link2, Mic, ScanLine, Search, UserPlus } from 'lucide-react-native';
import { platformLabel } from '@/components/PlatformIcon';
import { Screen } from '@/components/Screen';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Txt } from '@/components/Txt';
import { Avatar, Badge, Card, Chip, IconButton } from '@/components/ui';
import { filterPeople, openReminders, summaryLine, type PeopleFilter } from '@/data/selectors';
import { useGoen } from '@/data/store';
import { isThisMonth, shortDate } from '@/data/time';
import { colors, fonts, radius } from '@/theme/tokens';

/** 15 · People: search, filters, Dictate / Add manually (Figma 388:592). */
export default function People() {
  const { state } = useGoen();
  const params = useLocalSearchParams<{ filter?: PeopleFilter }>();
  const [q, setQ] = useState('');
  const [f, setF] = useState<PeopleFilter>(params.filter ?? 'all');
  // The tab stays mounted, so follow "See all" links that arrive with a new filter.
  const [seenFilter, setSeenFilter] = useState(params.filter);
  if (params.filter !== seenFilter) {
    setSeenFilter(params.filter);
    if (params.filter) setF(params.filter);
  }
  const list = filterPeople(state, q, f);
  const withReminder = new Set(openReminders(state).map((r) => r.contactId)).size;
  const thisMonth = state.contacts.filter((c) => c.metOn && isThisMonth(c.metOn)).length;
  const apps = state.connectors.filter((c) => c.status === 'on').length + state.addedApps.length;
  const pending = state.identities.filter((i) => i.status === 'suggested').length;

  return (
    <Screen bottomInset={TAB_BAR_SPACE}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 24 }}>
        <View style={{ gap: 6 }}>
          <Txt variant="label" color={colors.muted}>
            {state.contacts.length} people, {apps} apps
          </Txt>
          <Txt variant="title">People.</Txt>
        </View>
        <IconButton icon={ScanLine} tone="white" label="Scan a card" onPress={() => router.push('/scan')} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: 18, height: 52, marginTop: 18, boxShadow: '0px 1px 2px rgba(31,30,27,0.04), 0px 8px 24px rgba(31,30,27,0.06)' }}>
        <Search size={18} color={colors.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Try ‘agency’ or ‘Sydney’"
          placeholderTextColor={colors.tan}
          style={{ flex: 1, fontFamily: fonts[500], fontSize: 15, color: colors.ink, outlineStyle: 'none' } as object}
          accessibilityLabel="Search people"
        />
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
        <Chip label={`All · ${state.contacts.length}`} selected={f === 'all'} onPress={() => setF('all')} />
        <Chip label={`Has a reminder · ${withReminder}`} selected={f === 'reminder'} onPress={() => setF('reminder')} />
        <Chip label={`Met this month · ${thisMonth}`} selected={f === 'month'} onPress={() => setF('month')} />
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
        <Pressable onPress={() => router.push('/assistant?mode=dictate')} style={{ flex: 1, height: 46, borderRadius: 999, backgroundColor: colors.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Mic size={16} color={colors.white} />
          <Txt variant="small" weight={700} color={colors.white}>
            Dictate
          </Txt>
        </Pressable>
        <Pressable onPress={() => router.push('/person/new')} style={{ flex: 1, height: 46, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.tanSoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <UserPlus size={16} color={colors.ink} />
          <Txt variant="small" weight={700}>
            Add manually
          </Txt>
        </Pressable>
      </View>

      {pending ? (
        <Pressable onPress={() => router.push('/person/matches')} style={{ marginTop: 14, backgroundColor: colors.blush, borderRadius: 18, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Link2 size={16} color={colors.deep} />
          <Txt variant="small" weight={700} color={colors.deep} style={{ flex: 1 }}>
            {pending} profile {pending === 1 ? 'match' : 'matches'} to review
          </Txt>
          <ChevronRight size={16} color={colors.deep} />
        </Pressable>
      ) : null}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 22, marginBottom: 10 }}>
        <Txt variant="label" color={colors.muted}>
          {list.length} {list.length === 1 ? 'person' : 'people'}
        </Txt>
        <Txt variant="small" weight={700} color={colors.ink}>
          Recently met
        </Txt>
      </View>
      <View style={{ gap: 10 }}>
        {list.map((c) => (
          <Card key={c.id} onPress={() => router.push(`/person/${c.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={c.name} size={46} photo={c.photo} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="h3">{c.name}</Txt>
              <Txt variant="small" numberOfLines={1}>
                {summaryLine(state, c)}
              </Txt>
              {c.metAt ? (
                <Txt variant="tiny" weight={700} color={colors.red}>
                  {c.metAt}
                  {c.metOn ? `, ${shortDate(c.metOn)}` : ''}
                </Txt>
              ) : null}
            </View>
            {c.preferred ? <Badge label={platformLabel[c.preferred]} tone="outline" /> : null}
          </Card>
        ))}
        {!list.length ? (
          <Card>
            <Txt variant="small">No one matches that. Try a company, a city or something you noted.</Txt>
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}
