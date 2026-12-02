import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { BellOff, MessageCircle } from 'lucide-react-native';
import { contactById } from '@/data/selectors';
import { useGoen } from '@/data/store';
import { addMinutes, dayDiff, relDay } from '@/data/time';
import type { Reminder } from '@/data/types';
import { useOpenChat } from '@/features/people/useOpenChat';
import { colors } from '@/theme/tokens';
import { PlatformIcon, platformLabel } from './PlatformIcon';
import { Txt } from './Txt';
import { Avatar, Badge, Card } from './ui';

/** Today's reminder card: who + why, then Open <app> / Tomorrow / Done. */
export function ReminderCard({ reminder, expanded, onExpand }: { reminder: Reminder; expanded?: boolean; onExpand?: () => void }) {
  const { state, actions } = useGoen();
  const openChat = useOpenChat();
  const c = contactById(state, reminder.contactId);
  if (!c) return null;
  const ch = reminder.channel ?? c.preferred ?? 'whatsapp';
  const due = dayDiff(reminder.dueAt);
  const tone = due <= 0 ? 'red' : due === 1 ? 'blush' : 'outline';
  const why = [reminder.why, due > 0 || !expanded ? `on ${platformLabel[ch]}` : null].filter(Boolean).join(' · ');

  return (
    <Card onPress={expanded ? undefined : onExpand} style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={() => router.push(`/person/${c.id}`)}>
          <Avatar name={c.name} size={44} photo={c.photo} />
        </Pressable>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="h3" style={{ fontSize: 17 }}>
            {reminder.text}
          </Txt>
          <Txt variant="small" numberOfLines={1}>
            {why}
          </Txt>
        </View>
        <Badge label={relDay(reminder.dueAt)} tone={tone} />
      </View>
      {expanded ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            onPress={() => openChat(c, ch)}
            style={({ pressed }) => ({ flex: 1.5, height: 44, borderRadius: 999, backgroundColor: pressed ? colors.bright : colors.red, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 })}
          >
            {ch === 'whatsapp' ? <MessageCircle size={16} color={colors.white} /> : <PlatformIcon platform={ch} size={16} color={colors.white} />}
            <Txt variant="small" weight={700} color={colors.white}>
              Open {platformLabel[ch]}
            </Txt>
          </Pressable>
          <Pressable
            onPress={() => actions.updateReminder(reminder.id, { status: 'snoozed', dueAt: addMinutes(reminder.dueAt, (Math.max(0, -due) + 1) * 1440) })}
            style={{ flex: 1, height: 44, borderRadius: 999, backgroundColor: colors.blushSoft, alignItems: 'center', justifyContent: 'center' }}
          >
            <Txt variant="small" weight={700}>
              Tomorrow
            </Txt>
          </Pressable>
          <Pressable
            onPress={() => {
              actions.updateReminder(reminder.id, { status: 'done' });
              actions.logInteraction({ contactId: c.id, kind: 'reminder_done', channel: ch });
            }}
            style={{ flex: 0.8, height: 44, borderRadius: 999, backgroundColor: colors.blushSoft, alignItems: 'center', justifyContent: 'center' }}
          >
            <Txt variant="small" weight={700}>
              Done
            </Txt>
          </Pressable>
        </View>
      ) : null}
    </Card>
  );
}

/** Keep-warm nudge card (brief §6.2, rules-based): Open chat / Snooze / Mute. */
export function NudgeCard({ contactId, title, reason, onSnooze }: { contactId: string; title: string; reason: string; onSnooze: () => void }) {
  const { state, actions } = useGoen();
  const openChat = useOpenChat();
  const c = contactById(state, contactId);
  if (!c) return null;
  return (
    <Card style={{ gap: 14, borderWidth: 1, borderColor: colors.blush }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={c.name} size={44} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="h3">{title}</Txt>
          <Txt variant="small">{reason}</Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable onPress={() => openChat(c)} style={{ flex: 1.4, height: 40, borderRadius: 999, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
          <Txt variant="small" weight={700} color={colors.white}>
            Open chat
          </Txt>
        </Pressable>
        <Pressable onPress={onSnooze} style={{ flex: 1, height: 40, borderRadius: 999, backgroundColor: colors.blushSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Txt variant="small" weight={700}>
            Snooze
          </Txt>
        </Pressable>
        <Pressable
          onPress={() => actions.updateContact(c.id, { muted: true })}
          style={{ flex: 1, height: 40, borderRadius: 999, backgroundColor: colors.blushSoft, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4 }}
        >
          <BellOff size={14} color={colors.ink} />
          <Txt variant="small" weight={700}>
            Mute
          </Txt>
        </Pressable>
      </View>
    </Card>
  );
}
