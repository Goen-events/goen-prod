import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Bell, BellOff, CalendarDays, Check, ChevronLeft, ChevronRight, Mic, MoreHorizontal, Plus } from 'lucide-react-native';
import { NotFound } from '@/components/NotFound';
import { PlatformIcon, platformLabel } from '@/components/PlatformIcon';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Avatar, Badge, Card, Chip, IconButton, IconTile, SectionHeader } from '@/components/ui';
import { config } from '@/config';
import { aboutSummary, aboutTags, contactById, firstName, linkedIdentities, notesFor, openRemindersFor, suggestedIdentities, whoTheyKnow } from '@/data/selectors';
import { useGoen } from '@/data/store';
import { dueLabel, shortDate } from '@/data/time';
import type { Platform } from '@/data/types';
import { choose } from '@/features/dialog';
import { useOpenChat } from '@/features/people/useOpenChat';
import { validateLink } from '@/features/profile/validate';
import { colors, fonts, radius } from '@/theme/tokens';

const ADDABLE: Platform[] = ['linkedin', 'instagram', 'email', 'whatsapp', 'x', 'telegram', 'wechat', 'website'];
const sourceLabel: Record<string, string> = { voice: 'Voice note', typed: 'Typed', scan: 'Scan', linkedin: 'LinkedIn', instagram: 'Instagram', phone: 'Phone', google: 'Google', swap_back: 'Swap back', manual: 'Added by you', checkin: 'Check-in', assistant: 'Assistant' };

/** 13 · Person: platforms, reminders, "About" built from notes, where to reach them, link prompt. */
export default function Person() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, actions } = useGoen();
  const openChat = useOpenChat();
  const [showNotes, setShowNotes] = useState(false);
  const [adding, setAdding] = useState<Platform | null>(null);
  const [handle, setHandle] = useState('');
  const [handleErr, setHandleErr] = useState<string | null>(null);
  const c = contactById(state, id);
  if (!c) return <NotFound title="Person not found" />;
  const first = firstName(c.name);
  const linked = linkedIdentities(state, c.id);
  const suggested = suggestedIdentities(state, c.id);
  const reminders = openRemindersFor(state, c.id);
  const notes = notesFor(state, c.id);
  const about = aboutSummary(state, c.id);
  const tags = aboutTags(state, c);
  const knows = config.flags.whoTheyKnow ? whoTheyKnow(state, c.id) : [];
  const channels: Platform[] = [...new Set<Platform>([...(c.phone ? (['whatsapp'] as Platform[]) : []), ...linked.map((i) => i.platform)])];
  const primary = c.preferred && channels.includes(c.preferred) ? c.preferred : channels[0] ?? 'whatsapp';

  const addPlatform = () => {
    if (!adding || !handle.trim()) return;
    const err = validateLink(adding, handle);
    if (err) return setHandleErr(err);
    setHandleErr(null);
    if (adding === 'whatsapp') actions.updateContact(c.id, { phone: handle.trim() });
    else actions.addIdentity({ contactId: c.id, platform: adding, handle: handle.trim(), status: 'linked', source: 'manual' });
    setAdding(null);
    setHandle('');
  };

  const more = () =>
    choose(c.name, [
      { text: c.muted ? 'Unmute nudges' : 'Mute nudges', onPress: () => actions.updateContact(c.id, { muted: !c.muted }) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const action = (label: string, icon: React.ReactNode, onPress: () => void, primaryBtn?: boolean) => (
    <Pressable onPress={onPress} style={{ flex: 1, height: 64, borderRadius: 18, backgroundColor: primaryBtn ? colors.red : colors.white, alignItems: 'center', justifyContent: 'center', gap: 4, boxShadow: '0px 1px 2px rgba(31,30,27,0.04), 0px 8px 24px rgba(31,30,27,0.06)' }}>
      {icon}
      <Txt variant="small" weight={700} color={primaryBtn ? colors.white : colors.ink}>
        {label}
      </Txt>
    </Pressable>
  );

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
        <IconButton icon={ChevronLeft} label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/people'))} />
        <IconButton icon={MoreHorizontal} label="More" onPress={more} />
      </View>
      <View style={{ alignItems: 'center', gap: 6, marginTop: 4 }}>
        <Avatar name={c.name} size={88} solid photo={c.photo} />
        <Txt variant="h1" align="center" style={{ marginTop: 10 }}>
          {c.name}
        </Txt>
        {c.headline || c.company ? <Txt variant="eyebrow">{[c.headline, c.company].filter(Boolean).join(' @ ')}</Txt> : null}
        {c.metAt ? (
          <Txt variant="small">
            Met at {c.metAt}
            {c.metOn ? ` · ${shortDate(c.metOn)}` : ''}
          </Txt>
        ) : null}
        {c.muted ? <Badge label="Nudges muted" tone="outline" /> : null}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
          {channels.map((p) => (
            <Pressable key={p} onPress={() => openChat(c, p)} accessibilityLabel={`Open ${platformLabel[p]}`} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.tanSoft, alignItems: 'center', justifyContent: 'center' }}>
              <PlatformIcon platform={p} size={18} />
            </Pressable>
          ))}
          <Pressable onPress={() => (adding ? (setAdding(null), setHandle(''), setHandleErr(null)) : setAdding(c.phone ? 'linkedin' : 'whatsapp'))} accessibilityRole="button" style={{ height: 42, borderRadius: 21, borderWidth: 1.2, borderStyle: 'dashed', borderColor: colors.tan, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Plus size={15} color={colors.red} style={adding ? { transform: [{ rotate: '45deg' }] } : undefined} />
            <Txt variant="small" weight={700} color={colors.red}>
              {adding ? 'Cancel' : 'Add platform'}
            </Txt>
          </Pressable>
        </View>
      </View>

      {adding ? (
        <Card style={{ marginTop: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {ADDABLE.map((p) => (
              <Chip key={p} label={platformLabel[p]} small selected={adding === p} onPress={() => setAdding(p)} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TextInput value={handle} onChangeText={(t) => (setHandle(t), setHandleErr(null))} onSubmitEditing={addPlatform} autoFocus autoCapitalize="none" placeholder={adding === 'whatsapp' ? '+61 400 000 000' : adding === 'email' ? 'name@example.com' : '@handle or link'} placeholderTextColor={colors.tan} style={{ flex: 1, height: 44, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.tanSoft, paddingHorizontal: 12, fontFamily: fonts[500], fontSize: 15, color: colors.ink, outlineStyle: 'none' } as object} />
            <Pressable onPress={addPlatform} style={{ height: 44, borderRadius: 999, paddingHorizontal: 16, backgroundColor: colors.red, justifyContent: 'center' }}>
              <Txt variant="small" weight={700} color={colors.white}>
                Link
              </Txt>
            </Pressable>
          </View>
          {handleErr ? (
            <Txt variant="small" color={colors.red}>
              {handleErr}
            </Txt>
          ) : null}
          <Txt variant="tiny">You’re linking this to {c.name}. goen never links profiles on a guess.</Txt>
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
        {channels.length
          ? action(platformLabel[primary], <PlatformIcon platform={primary} size={18} color={colors.white} />, () => openChat(c, primary), true)
          : action('Add contact', <Plus size={18} color={colors.white} />, () => setAdding('whatsapp'), true)}
        {action('Suggest times', <CalendarDays size={18} color={colors.red} />, () => router.push(`/propose/${c.id}`))}
        {action('Add context', <Mic size={18} color={colors.red} />, () => router.push({ pathname: '/checkin/note', params: { contact: c.id, kind: 'context' } }))}
      </View>

      <SectionHeader title={`Reminders · ${reminders.length}`} action="+ Add" onAction={() => router.push({ pathname: '/checkin/note', params: { contact: c.id, kind: 'reminder' } })} />
      <View style={{ gap: 8 }}>
        {reminders.map((r) => (
          <Card key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconTile icon={Bell} size={38} />
            <View style={{ flex: 1 }}>
              <Txt variant="h3">{r.why ?? r.text}</Txt>
              <Txt variant="small">{dueLabel(r.dueAt)}</Txt>
            </View>
            <Pressable
              accessibilityLabel="Mark done"
              onPress={() => {
                actions.updateReminder(r.id, { status: 'done' });
                actions.logInteraction({ contactId: c.id, kind: 'reminder_done' });
              }}
              style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.tanSoft, alignItems: 'center', justifyContent: 'center' }}
            >
              <Check size={18} color={colors.ink} />
            </Pressable>
          </Card>
        ))}
        {!reminders.length ? <Txt variant="small">Nothing to do for {first} right now.</Txt> : null}
      </View>

      <SectionHeader title={`About ${first}`} action="+ Add context" onAction={() => router.push({ pathname: '/checkin/note', params: { contact: c.id, kind: 'context' } })} />
      <Card style={{ gap: 12 }}>
        <Txt style={{ fontSize: 16, lineHeight: 24 }}>{about.text || `Nothing yet. Add what you know about ${first}: what they do, what they need, how you met.`}</Txt>
        {tags.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {tags.map((t) => (
              <Badge key={t} label={t} />
            ))}
          </View>
        ) : null}
        {about.count ? (
          <>
            <View style={{ height: 1, backgroundColor: colors.tanSoft }} />
            <Pressable onPress={() => setShowNotes((s) => !s)} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Txt variant="tiny" style={{ flex: 1 }}>
                Built from {about.count} {about.count === 1 ? 'note' : 'notes'}
                {about.updated ? ` · updated ${shortDate(about.updated)}` : ''}
              </Txt>
              <Txt variant="small" weight={700} color={colors.red}>
                {showNotes ? 'Hide notes' : 'See notes'}
              </Txt>
              <ChevronRight size={14} color={colors.red} />
            </Pressable>
            {showNotes
              ? notes.map((n) => (
                  <View key={n.id} style={{ gap: 2, paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: colors.blush }}>
                    <Txt variant="small" color={colors.ink}>
                      {n.text}
                    </Txt>
                    <Txt variant="tiny">
                      {sourceLabel[n.source] ?? n.source} · {shortDate(n.capturedAt)}
                      {n.eventId ? ` · ${state.events.find((e) => e.id === n.eventId)?.name ?? ''}` : ''}
                    </Txt>
                  </View>
                ))
              : null}
          </>
        ) : null}
      </Card>

      <SectionHeader title={`Where to reach ${first}`} action="+ Add platform" onAction={() => setAdding('linkedin')} />
      <View style={{ gap: 8 }}>
        {channels.map((p) => {
          const h = p === 'whatsapp' ? c.phone : linked.find((i) => i.platform === p)?.handle;
          return (
            <Card key={p} onPress={() => openChat(c, p)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
              <PlatformIcon platform={p} size={18} />
              <Txt variant="bodyStrong" style={{ flex: 1 }}>
                {platformLabel[p]}
              </Txt>
              {p === c.preferred ? <Badge label="Replies here" /> : <Txt variant="small">{h}</Txt>}
            </Card>
          );
        })}
        {suggested.map((s) => (
          <View key={s.id} style={{ borderWidth: 1.2, borderStyle: 'dashed', borderColor: colors.tan, borderRadius: radius.card, padding: 16, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <PlatformIcon platform={s.platform} size={18} />
              <Txt variant="bodyStrong" style={{ flex: 1 }}>
                Is {s.handle} on {platformLabel[s.platform]} {first} too?
              </Txt>
            </View>
            {s.detail ? <Txt variant="tiny">{[s.displayName, s.detail].filter(Boolean).join(' · ')}</Txt> : null}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={() => actions.setIdentityStatus(s.id, 'linked')} style={{ height: 40, borderRadius: 999, paddingHorizontal: 16, backgroundColor: colors.ink, justifyContent: 'center' }}>
                <Txt variant="small" weight={700} color={colors.white}>
                  Yes, link it
                </Txt>
              </Pressable>
              <Pressable onPress={() => actions.setIdentityStatus(s.id, 'rejected')} style={{ height: 40, borderRadius: 999, paddingHorizontal: 16, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.tanSoft, justifyContent: 'center' }}>
                <Txt variant="small" weight={700}>
                  Not {first}
                </Txt>
              </Pressable>
            </View>
          </View>
        ))}
      </View>

      {knows.length ? (
        <>
          <SectionHeader title={`Who ${first} knows`} />
          <Card style={{ gap: 12 }}>
            {knows.map((k) => (
              <View key={k.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Avatar name={k.name} size={36} photo={k.photo} />
                <View style={{ flex: 1 }}>
                  <Txt variant="h3">{k.name}</Txt>
                  <Txt variant="tiny">From your notes about {first}</Txt>
                </View>
                <Pressable
                  onPress={async () => {
                    if (!(await openChat(c, primary))) return;
                    actions.addReminder({ contactId: c.id, text: `Follow up with ${first}`, why: `Intro to ${firstName(k.name)}`, dueAt: new Date(Date.now() + 3 * 864e5).toISOString(), source: 'manual', channel: primary, kind: 'intro' });
                  }}
                  style={{ height: 34, borderRadius: 999, paddingHorizontal: 12, backgroundColor: colors.blushSoft, justifyContent: 'center' }}
                >
                  <Txt variant="small" weight={700} color={colors.red}>
                    Ask for an intro
                  </Txt>
                </Pressable>
              </View>
            ))}
            <Txt variant="tiny">Opens a chat with {first}. You ask; goen just reminds you to follow up.</Txt>
          </Card>
        </>
      ) : null}

      <Pressable onPress={() => actions.updateContact(c.id, { muted: !c.muted })} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 24 }}>
        <BellOff size={14} color={colors.muted} />
        <Txt variant="small" weight={600}>
          {c.muted ? `Unmute ${first}` : `Mute nudges about ${first}`}
        </Txt>
      </Pressable>
    </Screen>
  );
}
