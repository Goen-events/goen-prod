import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { ChevronLeft, Link2 } from 'lucide-react-native';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card, Divider, IconButton, Toggle } from '@/components/ui';
import { useGoen } from '@/data/store';
import { at, clock, dayNum, monthShort } from '@/data/time';
import type { GoenEvent } from '@/data/types';
import { colors, fonts } from '@/theme/tokens';

/**
 * 3 · Join an event: paste the invite link (Luma, Eventbrite, Meetup…). No organiser needed.
 * Phase 2: the `event-lookup` function reads the public event page for name, time and place.
 */
export default function JoinEvent() {
  const { state, actions } = useGoen();
  // The sample link is only for the demo; real users start with an empty field.
  const [url, setUrl] = useState(state.session.demo ? 'lu.ma/founders-after-dark' : '');
  const [findable, setFindable] = useState(true);
  const [goal, setGoal] = useState(state.attendance.find((a) => a.goal)?.goal ?? '');
  const match: GoenEvent | undefined = state.events.find((e) => e.url && url.trim().replace(/^https?:\/\//, '').startsWith(e.url));
  const found: Omit<GoenEvent, 'id'> | undefined = match ?? (url.trim().length > 8 ? { name: 'New event', subtitle: url.trim(), city: state.profile.city || 'Melbourne', startsAt: at(3, 18), endsAt: at(3, 21), attending: 0, onGoen: 0, url: url.trim() } : undefined);

  const join = () => {
    if (!found) return;
    const id = match?.id ?? actions.addEvent(found);
    actions.joinEvent({ eventId: id, joined: true, findable, goal: goal.trim() || undefined });
    router.replace(`/event/${id}`);
  };

  return (
    <Screen footer={<Button label={found ? 'Join event' : 'Paste an event link to join'} disabled={!found} onPress={join} />}>
      <View style={{ marginTop: 16 }}>
        <IconButton icon={ChevronLeft} label="Back" onPress={() => router.back()} />
      </View>
      <View style={{ gap: 8, marginTop: 24, marginBottom: 20 }}>
        <Txt variant="title">Join an event.</Txt>
        <Txt color={colors.muted}>Paste the invite. No organiser needed.</Txt>
      </View>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
        <Link2 size={18} color={colors.muted} />
        <TextInput
          value={url}
          onChangeText={setUrl}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Paste an event link"
          placeholderTextColor={colors.tan}
          accessibilityLabel="Event link"
          style={{ flex: 1, fontFamily: fonts[500], fontSize: 15, color: colors.ink, outlineStyle: 'none' } as object}
        />
        <Pressable onPress={async () => setUrl((await Clipboard.getStringAsync()) || url)} style={{ backgroundColor: colors.blushSoft, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
          <Txt variant="small" weight={700} color={colors.red}>
            Paste
          </Txt>
        </Pressable>
      </Card>

      {found ? (
        <View style={{ backgroundColor: colors.deep, borderRadius: 22, padding: 16, marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 48, height: 52, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
            <Txt variant="tiny" weight={800} color={colors.white}>
              {monthShort(found.startsAt).toUpperCase()}
            </Txt>
            <Txt variant="h2" color={colors.white}>
              {dayNum(found.startsAt)}
            </Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="h3" color={colors.white}>
              {found.name}
            </Txt>
            <Txt variant="small" color="rgba(255,255,255,0.8)">
              {clock(found.startsAt)} to {clock(found.endsAt)}
              {found.onGoen ? ` · ${found.onGoen} already on goen` : ''}
            </Txt>
          </View>
        </View>
      ) : null}

      <Card style={{ marginTop: 12, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Txt variant="h3">Let attendees find me</Txt>
            <Txt variant="small">They see your {state.cards.at(-1)?.name ?? 'Networking'} card. Hide any time.</Txt>
          </View>
          <Toggle value={findable} onChange={setFindable} />
        </View>
        <Divider />
        <Field label="What are you here for?" value={goal} onChangeText={setGoal} placeholder="A marketing partner for launches" hint="Only used to suggest people. Never shown on your card." />
      </Card>
    </Screen>
  );
}
