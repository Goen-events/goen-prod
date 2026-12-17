import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NotFound } from '@/components/NotFound';
import { DictatePill } from '@/components/DictatePill';
import { Txt } from '@/components/Txt';
import { Avatar, Chip } from '@/components/ui';
import { contactById, firstName, notesFor, openRemindersFor } from '@/data/selectors';
import { useGoen } from '@/data/store';
import { at, weekday } from '@/data/time';
import { choose } from '@/features/dialog';
import { colors, fonts, MAX_WIDTH } from '@/theme/tokens';

/**
 * 11b · Note sheet (Granola-style page sheet). Cancel / CONTEXT or REMINDER tag / Done,
 * a big question, a borderless writing area, a floating "Tap to dictate" pill,
 * and When chips for reminders. Context and reminders are saved separately (rule 3).
 */
export default function NoteSheet() {
  const { contact: contactId, kind: kindParam = 'context', event } = useLocalSearchParams<{ contact: string; kind?: 'context' | 'reminder'; event?: string }>();
  const insets = useSafeAreaInsets();
  const { state, actions } = useGoen();
  const c = contactById(state, contactId);
  const [kind, setKind] = useState<'context' | 'reminder'>(kindParam);
  const existingNote = notesFor(state, contactId).find((n) => !event || n.eventId === event);
  // Check-in (with an event) updates the open reminder; "+ Add" on a person always makes a new one.
  const existingRem = event ? openRemindersFor(state, contactId)[0] : undefined;
  const [text, setText] = useState(kind === 'context' ? '' : existingRem?.why ?? '');
  const [voice, setVoice] = useState(false);
  const [when, setWhen] = useState(existingRem?.dueAt ?? at(1, 9));
  if (!c) return <NotFound title="Person not found" />;
  const first = firstName(c.name);
  const ev = state.events.find((e) => e.id === event);
  const whenOptions = [
    { label: 'Tomorrow', iso: at(1, 9) },
    { label: `${weekday(at(3, 9))} 9 am`, iso: at(3, 9) },
    { label: 'Next week', iso: at(7, 9) },
  ];

  const close = () => (router.canGoBack() ? router.back() : router.replace(`/person/${c.id}`));
  const cancel = () => {
    const initial = kind === 'reminder' ? existingRem?.why ?? '' : '';
    if (!text.trim() || text.trim() === initial.trim()) return close();
    choose('Discard this note?', [
      { text: 'Discard', style: 'destructive', onPress: close },
      { text: 'Keep writing', style: 'cancel' },
    ]);
  };
  const done = () => {
    const t = text.trim();
    if (t) {
      if (kind === 'context') actions.addNote({ contactId: c.id, text: t, source: voice ? 'voice' : 'typed', eventId: event });
      else if (existingRem) actions.updateReminder(existingRem.id, { why: t, dueAt: when, status: 'open' });
      else actions.addReminder({ contactId: c.id, text: `Message ${first}`, why: t, dueAt: when, source: voice ? 'voice' : 'typed', channel: c.preferred ?? 'whatsapp', kind: 'followup' });
    }
    close();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: MAX_WIDTH, paddingTop: 14, paddingHorizontal: 24 }}>
        <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.tanSoft, marginBottom: 14 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={cancel} hitSlop={10}>
            <Txt weight={500} color={colors.muted}>
              Cancel
            </Txt>
          </Pressable>
          <Pressable onPress={() => setKind((k) => (k === 'context' ? 'reminder' : 'context'))} style={{ backgroundColor: colors.blush, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }} accessibilityLabel="Switch between context and reminder">
            <Txt variant="label" color={colors.red}>
              {kind}
            </Txt>
          </Pressable>
          <Pressable onPress={done} hitSlop={10}>
            <Txt weight={800} color={colors.red}>
              Done
            </Txt>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 24 }}>
          <Avatar name={c.name} size={28} photo={c.photo} />
          <Txt variant="small" weight={700} color={colors.ink}>
            {c.name}
          </Txt>
          {ev || c.metAt ? <Txt variant="small">· {ev?.name ?? c.metAt}</Txt> : null}
        </View>
        <Txt variant="h1" style={{ marginTop: 18 }}>
          {kind === 'context' ? `What stood out about ${first}?` : `What do you want to do for ${first}?`}
        </Txt>
        {kind === 'context' && existingNote ? (
          <Txt variant="small" style={{ marginTop: 6 }}>
            Already noted: {existingNote.text}
          </Txt>
        ) : null}
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          autoFocus
          placeholder={kind === 'context' ? 'What they do, what they need, how you met…' : 'Send them the quote'}
          placeholderTextColor={colors.tan}
          accessibilityLabel={kind === 'context' ? 'Context' : 'Reminder'}
          style={{ marginTop: 14, fontFamily: fonts[500], fontSize: 19, lineHeight: 27, color: colors.ink, minHeight: 160, textAlignVertical: 'top', outlineStyle: 'none' } as object}
        />
        {kind === 'reminder' ? (
          <View style={{ gap: 10 }}>
            <Txt variant="label" color={colors.muted}>
              When
            </Txt>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {whenOptions.map((w) => (
                <Chip key={w.label} label={w.label} selected={when.slice(0, 10) === w.iso.slice(0, 10)} onPress={() => setWhen(w.iso)} />
              ))}
            </View>
          </View>
        ) : null}
      </View>
      <View style={{ position: 'absolute', bottom: insets.bottom + 24, left: 0, right: 0 }}>
        <DictatePill
          sample={kind === 'context' ? 'Wants a quote for a launch site in Feb.' : 'Send them the quote.'}
          onText={(t) => {
            setVoice(true);
            setText(t);
          }}
        />
      </View>
    </View>
  );
}
