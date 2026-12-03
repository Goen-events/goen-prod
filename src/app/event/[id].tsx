import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronLeft, ScanLine, Star } from 'lucide-react-native';
import { NotFound } from '@/components/NotFound';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Avatar, Card, IconButton } from '@/components/ui';
import { rankedAttendees } from '@/data/selectors';
import { useGoen } from '@/data/store';
import { clock, dayDiff, relDay } from '@/data/time';
import { colors, fonts } from '@/theme/tokens';

/**
 * 4 · Who to meet: attendees ranked by the user's stated goal, with reasons.
 * v1 change: "Want to meet" (private shortlist for the night) replaces "Send intro". Nothing is sent.
 */
export default function WhoToMeet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, actions } = useGoen();
  const insets = useSafeAreaInsets();
  const e = state.events.find((x) => x.id === id);
  const att = state.attendance.find((a) => a.eventId === id);
  const [editing, setEditing] = useState(false);
  const [goal, setGoal] = useState(att?.goal ?? '');
  const [now] = useState(Date.now);
  if (!e) return <NotFound title="Event not found" />;
  const people = rankedAttendees(state, e.id);
  const live = dayDiff(e.startsAt) === 0 && new Date(e.endsAt).getTime() > now;
  const shortlisted = people.filter((p) => state.wantToMeet.includes(p.id)).length;

  return (
    <Screen
      padded={false}
      footer={
        <Pressable onPress={() => router.push('/scan')} style={{ height: 56, borderRadius: 999, backgroundColor: colors.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginHorizontal: 24 }}>
          <ScanLine size={18} color={colors.white} />
          <Txt variant="bodyStrong" color={colors.white}>
            Met someone? Scan their card
          </Txt>
        </Pressable>
      }
      bg={colors.cream}
      dark
      edgeTop
    >
      <View style={{ backgroundColor: colors.deep, paddingHorizontal: 24, paddingBottom: 22, paddingTop: 16 + insets.top, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, gap: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <IconButton icon={ChevronLeft} tone="glass" label="Back" onPress={() => router.back()} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {live ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.orange }} /> : null}
            <Txt variant="label" color={colors.white}>
              {live ? `Live · ${e.onGoen} on goen` : `${relDay(e.startsAt)} · ${e.onGoen} on goen`}
            </Txt>
          </View>
        </View>
        <View style={{ gap: 4 }}>
          <Txt variant="title" color={colors.white}>
            {e.name}
          </Txt>
          <Txt variant="small" color="rgba(255,255,255,0.8)">
            {e.subtitle} · until {clock(e.endsAt)}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16, paddingHorizontal: 14, height: 48, gap: 8 }}>
          {editing ? (
            <TextInput
              value={goal}
              onChangeText={setGoal}
              autoFocus
              onSubmitEditing={() => {
                actions.updateAttendance(e.id, { goal });
                setEditing(false);
              }}
              placeholder="What are you here for?"
              placeholderTextColor="rgba(255,255,255,0.5)"
              style={{ flex: 1, color: colors.white, fontFamily: fonts[600], fontSize: 14, outlineStyle: 'none' } as object}
            />
          ) : (
            <Txt variant="small" color="rgba(255,255,255,0.85)" style={{ flex: 1 }}>
              Looking for{' '}
              <Txt variant="small" weight={800} color={colors.white}>
                {goal ? goal.replace(/^an?\s/i, 'a ').toLowerCase() : 'anyone interesting'}
              </Txt>
            </Txt>
          )}
          <Pressable
            onPress={() => {
              if (editing) actions.updateAttendance(e.id, { goal });
              setEditing((x) => !x);
            }}
            hitSlop={8}
          >
            <Txt variant="small" weight={700} color={colors.white}>
              {editing ? 'Save' : 'Edit'}
            </Txt>
          </Pressable>
        </View>
      </View>

      <View style={{ paddingHorizontal: 24 }}>
        <View style={{ gap: 4, marginTop: 24, marginBottom: 14 }}>
          <Txt variant="h2">{people.length >= 3 ? 'Three worth meeting.' : people.length ? 'Worth meeting.' : 'No one has joined yet.'}</Txt>
          <Txt variant="small">Only people who chose to be found here appear.{shortlisted ? ` ${shortlisted} on your list for tonight.` : ''}</Txt>
        </View>
        <View style={{ gap: 10 }}>
          {people.map((p) => {
            const want = state.wantToMeet.includes(p.id);
            return (
              <Card key={p.id} style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar name={p.name} size={44} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="h3">{p.name}</Txt>
                    <Txt variant="small">{p.headline}</Txt>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: want }}
                    onPress={() => actions.toggleWantToMeet(p.id)}
                    style={{ height: 36, borderRadius: 999, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: want ? colors.red : colors.white, borderWidth: 1, borderColor: want ? colors.red : colors.tanSoft }}
                  >
                    {want ? <Check size={14} color={colors.white} strokeWidth={2.6} /> : <Star size={14} color={colors.ink} />}
                    <Txt variant="small" weight={700} color={want ? colors.white : colors.ink}>
                      {want ? 'On your list' : 'Want to meet'}
                    </Txt>
                  </Pressable>
                </View>
                <Txt variant="small" color={colors.ink}>
                  {p.reason}
                </Txt>
              </Card>
            );
          })}
        </View>
        <Txt variant="tiny" align="center" style={{ marginTop: 14 }}>
          Your list is private. goen doesn’t tell anyone you want to meet them.
        </Txt>
      </View>
    </Screen>
  );
}
