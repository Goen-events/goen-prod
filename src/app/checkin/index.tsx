import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Bell, Check, FileText, X } from 'lucide-react-native';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Avatar, Button, Card, IconButton } from '@/components/ui';
import { lastNightEvent, notesFor, openRemindersFor, peopleMetAt } from '@/data/selectors';
import { useGoen } from '@/data/store';
import { relDay } from '@/data/time';
import { colors } from '@/theme/tokens';

/** 11 · Morning check-in: people from last night, each with separate Context and Reminder. */
export default function Checkin() {
  const { event: eventId } = useLocalSearchParams<{ event?: string }>();
  const { state, actions } = useGoen();
  const ev = state.events.find((e) => e.id === eventId) ?? lastNightEvent(state);
  const people = peopleMetAt(state, ev);
  const [skipped, setSkipped] = useState<string[]>([]);
  const reminderCount = people.filter((p) => !skipped.includes(p.id) && openRemindersFor(state, p.id).length).length;

  const finish = () => {
    if (ev) actions.updateAttendance(ev.id, { checkedIn: true });
    if (router.canGoBack()) router.back();
    else router.replace('/today');
  };

  return (
    <Screen
      header={
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 12 }}>
          <IconButton icon={X} label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))} />
          <Pressable onPress={finish} hitSlop={8}>
            <Txt weight={600} color={colors.muted}>
              Skip
            </Txt>
          </Pressable>
        </View>
      }
      footer={<Button label={`Save · ${reminderCount} reminder${reminderCount === 1 ? '' : 's'} set`} onPress={finish} />}
    >
      <View style={{ gap: 6, marginTop: 22, marginBottom: 16 }}>
        <Txt variant="eyebrow">Last night · {ev?.name ?? 'your event'}</Txt>
        <Txt variant="title">Who did you meet?</Txt>
      </View>
      <View style={{ gap: 12 }}>
        {people.map((c) => {
          const skip = skipped.includes(c.id);
          const note = notesFor(state, c.id).find((n) => !ev || n.eventId === ev.id) ?? notesFor(state, c.id)[0];
          const rem = openRemindersFor(state, c.id)[0];
          return (
            <Card key={c.id} style={{ gap: 12, opacity: skip ? 0.6 : 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Avatar name={c.name} size={44} photo={c.photo} />
                <View style={{ flex: 1 }}>
                  <Txt variant="h3">{c.name}</Txt>
                  <Txt variant="small">{skip ? 'Kept for the next event' : [c.headline, c.company].filter(Boolean).join(' @ ')}</Txt>
                </View>
                <Pressable onPress={() => setSkipped((s) => s.filter((x) => x !== c.id))} accessibilityLabel={`Keep ${c.name}`} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: skip ? colors.white : colors.red, borderWidth: skip ? 1 : 0, borderColor: colors.tanSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Check size={18} color={skip ? colors.muted : colors.white} strokeWidth={2.6} />
                </Pressable>
                <Pressable onPress={() => setSkipped((s) => [...s, c.id])} accessibilityLabel={`Not now for ${c.name}`} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: skip ? colors.ink : colors.white, borderWidth: skip ? 0 : 1, borderColor: colors.tanSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <X size={18} color={skip ? colors.white : colors.muted} strokeWidth={2.4} />
                </Pressable>
              </View>
              {!skip ? (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Pressable
                    onPress={() => router.push({ pathname: '/checkin/note', params: { contact: c.id, kind: 'context', event: ev?.id } })}
                    style={{ flex: 1, minHeight: 78, borderRadius: 16, padding: 12, gap: 6, backgroundColor: note ? colors.blushSoft : colors.white, borderWidth: 1, borderStyle: note ? 'solid' : 'dashed', borderColor: note ? colors.blushSoft : colors.tan }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <FileText size={12} color={colors.muted} />
                      <Txt variant="label" color={colors.muted}>
                        Context
                      </Txt>
                    </View>
                    <Txt variant="small" weight={note ? 500 : 700} color={note ? colors.ink : colors.red} numberOfLines={3}>
                      {note ? note.text : '+ Add context'}
                    </Txt>
                  </Pressable>
                  <Pressable
                    onPress={() => router.push({ pathname: '/checkin/note', params: { contact: c.id, kind: 'reminder', event: ev?.id } })}
                    style={{ flex: 1, minHeight: 78, borderRadius: 16, padding: 12, gap: 6, backgroundColor: colors.white, borderWidth: 1, borderStyle: rem ? 'solid' : 'dashed', borderColor: rem ? colors.red : colors.tan }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Bell size={12} color={colors.red} />
                      <Txt variant="label" color={colors.red}>
                        {rem ? relDay(rem.dueAt) : 'Reminder'}
                      </Txt>
                    </View>
                    <Txt variant="small" weight={rem ? 500 : 700} color={rem ? colors.ink : colors.red} numberOfLines={3}>
                      {rem ? rem.why ?? rem.text : '+ Set reminder'}
                    </Txt>
                  </Pressable>
                </View>
              ) : null}
            </Card>
          );
        })}
        {!people.length ? (
          <Card>
            <Txt variant="small">No one saved from this event yet. Scan a card or tell the assistant who you met.</Txt>
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}
