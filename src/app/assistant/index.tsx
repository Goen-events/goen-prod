import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUp, Bell, ChevronLeft, ChevronRight, FileText, History, Mic, Square } from 'lucide-react-native';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Avatar, Chip, IconButton } from '@/components/ui';
import { config } from '@/config';
import { askNetwork, firstName, summaryLine } from '@/data/selectors';
import { isLive, useGoen } from '@/data/store';
import { at, dayNum, monthShort, weekday } from '@/data/time';
import type { Contact } from '@/data/types';
import { askNetworkRemote, extractNote, type Extraction } from '@/features/assistant/extract';
import { colors, fonts, radius } from '@/theme/tokens';

type Msg =
  | { id: string; kind: 'user'; text: string; voice?: boolean }
  | { id: string; kind: 'draft'; ex: Extraction; source: 'voice' | 'typed'; quote: string; saved?: boolean }
  | { id: string; kind: 'answer'; text: string; people: Contact[] }
  | { id: string; kind: 'info'; text: string };

const SAMPLE = 'Met Angela, runs a marketing agency, wants to partner on launches. Remind me to message her about coffee.';
const isQuestion = (t: string) => /\?\s*$/.test(t) || /^(who|what|where|which|do i|does|is there|find|anyone)\b/i.test(t.trim());

const WHEN = [
  { label: () => `${weekday(at(2, 9))} 9 am`, at: () => at(2, 9) },
  { label: () => weekday(at(3, 9)), at: () => at(3, 9) },
  { label: () => 'Next week', at: () => at(7, 9) },
];

/**
 * 10 · Assistant. v1 is a capture tool, not an agent: what you say is split into CONTEXT
 * and a REMINDER, which you edit and save. Nothing is saved silently, nothing is sent.
 * It also answers "Who do I know in…?" from your own notes only.
 */
export default function Assistant() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { state, actions } = useGoen();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [rec, setRec] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (mode === 'dictate') startRec();
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The dictation timer outlives renders; always call the latest submit.
  const submitRef = useRef<(raw: string, voice?: boolean) => void>(() => {});
  useEffect(() => {
    submitRef.current = submit;
  });

  const push = (m: Msg) => {
    setMsgs((x) => [...x, m]);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
  };

  const submit = async (raw: string, voice = false) => {
    const t = raw.trim();
    if (!t) return;
    setText('');
    push({ id: `u${Date.now()}`, kind: 'user', text: t, voice });
    const live = isLive(state);
    const thinkingId = `t${Date.now()}`;
    if (live) push({ id: thinkingId, kind: 'info', text: 'Thinking…' });
    const done = () => setMsgs((x) => x.filter((m) => m.id !== thinkingId));
    if (isQuestion(t) && config.flags.askYourNetwork) {
      if (live) {
        try {
          const r = await askNetworkRemote(t);
          done();
          push({ id: `a${Date.now()}`, kind: 'answer', text: r.answer, people: r.contactIds.map((id) => state.contacts.find((c) => c.id === id)).filter((c): c is Contact => !!c) });
          return;
        } catch {
          done(); // fall through to the on-device keyword search
        }
      }
      const people = askNetwork(state, t);
      push({
        id: `a${Date.now()}`,
        kind: 'answer',
        text: people.length ? `${people.map((p) => firstName(p.name)).join(', ')}. ${people[0].metAt ? `You met ${firstName(people[0].name)} at ${people[0].metAt}.` : ''}` : 'I couldn’t find anyone in your notes for that. Try a company, a city or a skill.',
        people,
      });
      return;
    }
    const ex = await extractNote(t, state.contacts, live);
    done();
    push({ id: `d${Date.now()}`, kind: 'draft', ex, source: voice ? 'voice' : 'typed', quote: t });
  };

  // Phase 1 dictation simulation (Phase 2: expo-speech-recognition).
  function startRec() {
    if (rec) {
      if (timer.current) clearInterval(timer.current);
      setRec(false);
      return;
    }
    setRec(true);
    const words = SAMPLE.split(' ');
    let i = 0;
    timer.current = setInterval(() => {
      i += 1;
      setText(words.slice(0, i).join(' '));
      if (i >= words.length) {
        if (timer.current) clearInterval(timer.current);
        setRec(false);
        submitRef.current(SAMPLE, true);
      }
    }, 90);
  }

  const updateDraft = (id: string, patch: Partial<Extraction>) =>
    setMsgs((x) =>
      x.map((m) => {
        if (m.id !== id || m.kind !== 'draft') return m;
        const ex = { ...m.ex, ...patch };
        // Name edited: drop the old match and re-match against existing contacts by full name.
        if ('personName' in patch) ex.contactId = state.contacts.find((c) => c.name.toLowerCase() === (patch.personName ?? '').trim().toLowerCase())?.id;
        return { ...m, ex };
      }),
    );

  const saveDraft = (m: Extract<Msg, { kind: 'draft' }>) => {
    let contactId = m.ex.contactId;
    const name = m.ex.personName?.trim();
    if (!contactId && name) contactId = actions.addContact({ name, source: 'manual', metOn: new Date().toISOString() });
    if (!contactId) return;
    const noteIds: string[] = [];
    const reminderIds: string[] = [];
    if (m.ex.context?.trim()) noteIds.push(actions.addNote({ contactId, text: m.ex.context.trim(), source: m.source }));
    if (m.ex.reminder?.text.trim()) {
      const c = state.contacts.find((x) => x.id === contactId);
      reminderIds.push(actions.addReminder({ contactId, text: m.ex.reminder.text.trim(), why: m.ex.reminder.why, dueAt: m.ex.reminder.dueAt, source: m.source, channel: c?.preferred ?? 'whatsapp', kind: 'followup' }));
    }
    actions.addCapture({ title: name ?? 'Note', quote: m.quote, source: m.source, noteIds, reminderIds });
    setMsgs((x) => x.map((y) => (y.id === m.id ? { ...m, saved: true } : y)));
  };

  return (
    <Screen
      scroll={false}
      padded={false}
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 }}>
          <IconButton icon={ChevronLeft} label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Txt variant="h3" style={{ fontSize: 17 }}>
              goen assistant
            </Txt>
            <Txt variant="tiny">Type or talk. Only you see this.</Txt>
          </View>
          <IconButton icon={History} label="History" onPress={() => router.push('/assistant/history')} />
        </View>
      }
      footer={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderRadius: radius.pill, paddingLeft: 18, paddingRight: 6, height: 58, boxShadow: '0px 1px 2px rgba(31,30,27,0.04), 0px 8px 24px rgba(31,30,27,0.08)' }}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={rec ? 'Listening…' : 'Message goen'}
            placeholderTextColor={colors.tan}
            onSubmitEditing={() => submit(text)}
            returnKeyType="send"
            accessibilityLabel="Message goen"
            style={{ flex: 1, fontFamily: fonts[500], fontSize: 15, color: colors.ink, outlineStyle: 'none' } as object}
          />
          <Pressable onPress={startRec} accessibilityLabel={rec ? 'Stop' : 'Talk'} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: rec ? colors.ink : colors.blushSoft, alignItems: 'center', justifyContent: 'center' }}>
            {rec ? <Square size={14} color={colors.white} fill={colors.white} /> : <Mic size={18} color={colors.red} />}
          </Pressable>
          <Pressable onPress={() => submit(text)} accessibilityLabel="Send" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
            <ArrowUp size={18} color={colors.white} />
          </Pressable>
        </View>
      }
    >
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 20, gap: 14, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        {!msgs.length ? (
          <View style={{ flex: 1, justifyContent: 'center', gap: 14, paddingVertical: 40 }}>
            <Txt variant="h1">Who did you meet?</Txt>
            <Txt color={colors.muted}>Say what mattered and what you promised. goen keeps the context and sets the reminder. You check both before anything is saved.</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              <Chip label="Tap the mic to try it" tone="blush" icon={Mic} onPress={startRec} />
              <Chip label="Who do I know in branding?" onPress={() => submit('Who do I know in branding?')} />
              <Chip label="Who do I know in climate?" onPress={() => submit('Who do I know in climate?')} />
            </View>
          </View>
        ) : null}
        {msgs.map((m) => {
          if (m.kind === 'user')
            return (
              <View key={m.id} style={{ alignItems: 'flex-end', gap: 6 }}>
                {m.voice ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.red, borderRadius: 22, paddingHorizontal: 16, height: 44 }}>
                    <Mic size={14} color={colors.white} />
                    {[6, 12, 18, 10, 16, 8, 14, 6, 12].map((h, i) => (
                      <View key={i} style={{ width: 3, height: h, borderRadius: 2, backgroundColor: colors.white }} />
                    ))}
                    <Txt variant="tiny" weight={700} color={colors.white}>
                      0:{String(Math.min(59, Math.round(m.text.split(' ').length / 2.2))).padStart(2, '0')}
                    </Txt>
                  </View>
                ) : null}
                {m.voice ? (
                  <Txt variant="small" align="right" style={{ maxWidth: '85%' }}>
                    “{m.text}”
                  </Txt>
                ) : (
                  <View style={{ backgroundColor: colors.red, borderRadius: 20, borderBottomRightRadius: 6, paddingHorizontal: 16, paddingVertical: 10, maxWidth: '85%' }}>
                    <Txt color={colors.white}>{m.text}</Txt>
                  </View>
                )}
              </View>
            );
          if (m.kind === 'answer')
            return (
              <View key={m.id} style={{ backgroundColor: colors.white, borderRadius: 22, padding: 16, gap: 12, maxWidth: '92%', boxShadow: '0px 1px 2px rgba(31,30,27,0.04), 0px 8px 24px rgba(31,30,27,0.06)' }}>
                <Txt>{m.text}</Txt>
                {m.people.map((p) => (
                  <Pressable key={p.id} onPress={() => router.push(`/person/${p.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.blushSoft, borderRadius: 14, padding: 10 }}>
                    <Avatar name={p.name} size={32} photo={p.photo} />
                    <View style={{ flex: 1 }}>
                      <Txt variant="small" weight={700} color={colors.ink}>
                        {p.name}
                      </Txt>
                      <Txt variant="tiny" numberOfLines={1}>
                        {summaryLine(state, p)}
                      </Txt>
                    </View>
                    <ChevronRight size={16} color={colors.muted} />
                  </Pressable>
                ))}
                <Txt variant="tiny">From your own notes only.</Txt>
              </View>
            );
          if (m.kind === 'info') return <Txt key={m.id} variant="small">{m.text}</Txt>;
          return <DraftCard key={m.id} m={m} onChange={(p) => updateDraft(m.id, p)} onSave={() => saveDraft(m)} onDiscard={() => setMsgs((x) => x.filter((y) => y.id !== m.id))} />;
        })}
      </ScrollView>
    </Screen>
  );
}

function DraftCard({ m, onChange, onSave, onDiscard }: { m: Extract<Msg, { kind: 'draft' }>; onChange: (p: Partial<Extraction>) => void; onSave: () => void; onDiscard: () => void }) {
  const ex = m.ex;
  const who = ex.personName ? firstName(ex.personName) : null;
  const inputStyle = { fontFamily: fonts[500], fontSize: 14, color: colors.ink, padding: 0, outlineStyle: 'none' } as object;
  return (
    <View style={{ backgroundColor: colors.white, borderRadius: 22, padding: 16, gap: 12, maxWidth: '94%', boxShadow: '0px 1px 2px rgba(31,30,27,0.04), 0px 8px 24px rgba(31,30,27,0.06)' }}>
      <Txt variant="bodyStrong">{m.saved ? 'Saved. I split it into two things.' : 'I split it into two things. Check them, then save.'}</Txt>
      {!ex.contactId ? (
        <View style={{ gap: 4 }}>
          <Txt variant="label" color={colors.muted}>
            Who is this?
          </Txt>
          <TextInput editable={!m.saved} value={ex.personName ?? ''} onChangeText={(t) => onChange({ personName: t })} placeholder="Their name" placeholderTextColor={colors.tan} style={[inputStyle, { borderBottomWidth: 1, borderBottomColor: colors.tanSoft, paddingBottom: 6 }]} />
          <Txt variant="tiny">New person. They’ll be added to People.</Txt>
        </View>
      ) : null}
      <View style={{ backgroundColor: colors.blushSoft, borderRadius: 16, padding: 12, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <FileText size={12} color={colors.muted} />
          <Txt variant="label" color={colors.muted}>
            Context{who ? ` · ${who}` : ''}
          </Txt>
        </View>
        <TextInput editable={!m.saved} multiline value={ex.context ?? ''} onChangeText={(t) => onChange({ context: t })} placeholder="What you know about them" placeholderTextColor={colors.tan} style={inputStyle} />
      </View>
      <View style={{ borderWidth: 1, borderColor: colors.tanSoft, borderRadius: 16, padding: 12, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Bell size={12} color={colors.red} />
          <Txt variant="label" color={colors.red}>
            Reminder
          </Txt>
        </View>
        {ex.reminder ? (
          <>
            <TextInput
              editable={!m.saved}
              value={[ex.reminder.text, ex.reminder.why ? ex.reminder.why.toLowerCase() : ''].filter(Boolean).join(' ')}
              onChangeText={(t) => onChange({ reminder: { ...ex.reminder!, text: t, why: undefined } })}
              style={[inputStyle, { fontFamily: fonts[700] }]}
            />
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              {WHEN.map((w) => {
                const iso = w.at();
                const on = ex.reminder!.dueAt.slice(0, 10) === iso.slice(0, 10);
                return <Chip key={w.label()} label={w.label()} small selected={on} onPress={m.saved ? undefined : () => onChange({ reminder: { ...ex.reminder!, dueAt: iso } })} />;
              })}
              <Chip label={`${dayNum(ex.reminder.dueAt)} ${monthShort(ex.reminder.dueAt)}`} small tone="blush" />
            </View>
          </>
        ) : (
          <Pressable disabled={m.saved} onPress={() => onChange({ reminder: { text: who ? `Message ${who}` : 'Follow up', dueAt: at(2, 9) } })}>
            <Txt variant="small" weight={700} color={colors.red}>
              + Set reminder
            </Txt>
          </Pressable>
        )}
      </View>
      {!m.saved ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={onSave} disabled={!ex.contactId && !ex.personName?.trim()} style={{ flex: 1, height: 44, borderRadius: 999, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', opacity: !ex.contactId && !ex.personName?.trim() ? 0.5 : 1 }}>
            <Txt variant="small" weight={700} color={colors.white}>
              Save
            </Txt>
          </Pressable>
          <Pressable onPress={onDiscard} style={{ paddingHorizontal: 18, height: 44, borderRadius: 999, backgroundColor: colors.blushSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Txt variant="small" weight={700}>
              Discard
            </Txt>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
