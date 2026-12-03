import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, Check, ChevronLeft, MapPin } from 'lucide-react-native';
import { NotFound } from '@/components/NotFound';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Avatar, Button, Card, IconButton } from '@/components/ui';
import { sendTimeOptions } from '@/actions';
import { contactById, firstName } from '@/data/selectors';
import { useGoen } from '@/data/store';
import { clock, dayNum, monthShort, weekday } from '@/data/time';
import { randomToken, threeFreeSlots } from '@/features/calendar/freeBusy';
import { colors, fonts, radius } from '@/theme/tokens';

/**
 * 14 · Propose: "Three times you're free". Untick any to skip. Send options opens the share
 * sheet with a pick-a-time link; goen never books or sends on its own (rule 1).
 */
export default function Propose() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, actions } = useGoen();
  const c = contactById(state, id);
  const initial = useMemo(() => threeFreeSlots().map((s) => ({ ...s, selected: true })), []);
  const [slots, setSlots] = useState(initial);
  const [place, setPlace] = useState('');
  const [note, setNote] = useState('');
  if (!c) return <NotFound title="Person not found" />;
  const first = firstName(c.name);
  const chosen = slots.filter((s) => s.selected).length;

  const send = async () => {
    const token = randomToken();
    const title = `Coffee with ${state.profile.firstName}`;
    const draft = { contactId: c.id, title, slots, place: place || undefined, note: note || undefined, publicToken: token, pickedIndex: null, parties: [{ role: 'proposer' as const }, { role: 'invitee' as const, contactId: c.id, confirmedAt: null }] };
    const res = await sendTimeOptions({ ...draft, id: 'pending', createdAt: new Date().toISOString() });
    if (!res.ok) return; // share cancelled: nothing saved, stay here so they can try again
    actions.saveTimeOptions(draft);
    actions.logInteraction({ contactId: c.id, kind: 'sent_times' });
    router.back();
  };

  return (
    <Screen footer={<Button label={`Send ${chosen} option${chosen === 1 ? '' : 's'}`} disabled={!chosen} onPress={send} />}>
      <View style={{ marginTop: 12 }}>
        <IconButton icon={ChevronLeft} label="Back" onPress={() => router.back()} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18 }}>
        <Avatar name={c.name} size={32} photo={c.photo} />
        <Txt variant="small" weight={700} color={colors.ink}>
          Meet {first}
        </Txt>
      </View>
      <Txt variant="title" style={{ marginTop: 10 }}>
        Three times you’re free
      </Txt>
      <Txt color={colors.muted} style={{ marginTop: 6 }}>
        From your calendar. Untick any you don’t want to offer.
      </Txt>

      <View style={{ gap: 10, marginTop: 18 }}>
        {slots.map((s, i) => (
          <Card key={s.start} onPress={() => setSlots((all) => all.map((x, j) => (j === i ? { ...x, selected: !x.selected } : x)))} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, opacity: s.selected ? 1 : 0.55 }}>
            <View style={{ width: 52, alignItems: 'center' }}>
              <Txt variant="label" color={colors.red}>
                {weekday(s.start)}
              </Txt>
              <Txt variant="h1">{dayNum(s.start)}</Txt>
              <Txt variant="tiny">{monthShort(s.start)}</Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="h3">
                {clock(s.start)} – {clock(s.end)}
              </Txt>
              <Txt variant="small" color={colors.green}>
                Free
              </Txt>
            </View>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: s.selected ? colors.red : colors.white, borderWidth: s.selected ? 0 : 1.5, borderColor: colors.tan, alignItems: 'center', justifyContent: 'center' }}>
              {s.selected ? <Check size={16} color={colors.white} strokeWidth={3} /> : null}
            </View>
          </Card>
        ))}
      </View>
      <Pressable onPress={() => router.push('/propose/calendar')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', marginTop: 14 }}>
        <CalendarDays size={15} color={colors.red} />
        <Txt variant="small" weight={700} color={colors.red}>
          View calendar
        </Txt>
      </Pressable>

      <View style={{ gap: 10, marginTop: 22 }}>
        <Txt variant="label" color={colors.muted}>
          Where
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderRadius: radius.md, paddingHorizontal: 14, height: 50 }}>
          <MapPin size={16} color={colors.muted} />
          <TextInput value={place} onChangeText={setPlace} placeholder="Cafe, office or video call" placeholderTextColor={colors.tan} style={{ flex: 1, fontFamily: fonts[500], fontSize: 15, color: colors.ink, outlineStyle: 'none' } as object} />
        </View>
        <TextInput value={note} onChangeText={setNote} multiline placeholder={`A note for ${first} (optional)`} placeholderTextColor={colors.tan} style={{ minHeight: 80, backgroundColor: colors.white, borderRadius: radius.md, padding: 14, fontFamily: fonts[500], fontSize: 15, color: colors.ink, textAlignVertical: 'top', outlineStyle: 'none' } as object} />
        <Txt variant="tiny">You send the link yourself. {first} picks a time; nothing is booked until you add it to your calendar.</Txt>
      </View>
    </Screen>
  );
}
