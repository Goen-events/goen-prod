import { Pressable, View } from 'react-native';
import { Check, HelpCircle, Smartphone } from 'lucide-react-native';
import { useGoen } from '@/data/store';
import type { Contact, ContactIdentity } from '@/data/types';
import { colors } from '@/theme/tokens';
import { PlatformIcon, platformLabel } from './PlatformIcon';
import { Txt } from './Txt';
import { Avatar, Badge, Card, IconTile } from './ui';

const mask = (phone?: string) => (phone ? phone.replace(/(\+\d+\s\d{3})\s?\d{3}\s?(\d{3})$/, '$1 ••• $2') : '');

/**
 * Suggested matches under each phone contact (rule 4): goen suggests, the user links.
 * Two suggestions for the same platform become "Which Daniel?" — pick one or neither.
 */
export function MatchReview({ only }: { only?: 'pending' | 'all' }) {
  const { state, actions } = useGoen();
  const byContact = new Map<string, ContactIdentity[]>();
  for (const i of state.identities) {
    if (i.source === 'phone' || i.source === 'scan') continue;
    if (only === 'pending' && i.status !== 'suggested') continue;
    byContact.set(i.contactId, [...(byContact.get(i.contactId) ?? []), i]);
  }
  const groups = [...byContact.entries()]
    .map(([cid, ids]) => ({ contact: state.contacts.find((c) => c.id === cid), ids }))
    .filter((g): g is { contact: Contact; ids: ContactIdentity[] } => !!g.contact && g.ids.some((i) => i.status !== 'linked' || i.source !== 'phone'));

  if (!groups.length)
    return (
      <Card>
        <Txt variant="small">Nothing to review right now. New suggestions show up here after you connect an app or import contacts.</Txt>
      </Card>
    );

  return (
    <View style={{ gap: 12 }}>
      {groups.map(({ contact, ids }) => {
        const first = contact.name.split(' ')[0];
        const platforms = new Set(ids.map((i) => i.platform));
        const ambiguous = [...platforms].some((p) => ids.filter((i) => i.platform === p && i.status === 'suggested').length > 1);
        return (
          <Card key={contact.id} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={contact.name} size={40} solid />
              <View style={{ flex: 1 }}>
                <Txt variant="h3">{contact.name}</Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Smartphone size={12} color={colors.muted} />
                  <Txt variant="tiny">{contact.phone ? `${mask(contact.phone)} · from your contacts` : `From ${contact.source}`}</Txt>
                </View>
              </View>
            </View>
            {ambiguous ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
                <HelpCircle size={14} color={colors.red} />
                <Txt variant="small" weight={700} color={colors.red}>
                  Which {first}?
                </Txt>
                <Txt variant="small">Pick one, or neither.</Txt>
              </View>
            ) : null}
            {ids.map((i) => (
              <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.blushSoft, borderRadius: 16, padding: 12, opacity: i.status === 'rejected' ? 0.55 : 1 }}>
                <IconTile size={34} tone="white">
                  <PlatformIcon platform={i.platform} size={16} />
                </IconTile>
                <View style={{ flex: 1 }}>
                  <Txt variant="bodyStrong" style={{ fontSize: 14 }}>
                    {i.displayName ?? i.handle}
                  </Txt>
                  <Txt variant="tiny">{[i.detail ?? i.handle, platformLabel[i.platform]].join(' · ')}</Txt>
                </View>
                {i.status === 'suggested' ? (
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    <Pressable onPress={() => actions.setIdentityStatus(i.id, 'rejected')} hitSlop={6} style={{ paddingHorizontal: 6 }}>
                      <Txt variant="small" weight={600} color={colors.muted}>
                        Not them
                      </Txt>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        actions.setIdentityStatus(i.id, 'linked');
                        // linking one of several same-platform suggestions rejects the rest
                        ids.filter((o) => o.id !== i.id && o.platform === i.platform && o.status === 'suggested').forEach((o) => actions.setIdentityStatus(o.id, 'rejected'));
                      }}
                      style={{ backgroundColor: colors.red, borderRadius: 999, paddingHorizontal: 14, height: 32, justifyContent: 'center' }}
                    >
                      <Txt variant="small" weight={700} color={colors.white}>
                        Link
                      </Txt>
                    </Pressable>
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                    {i.status === 'linked' ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.blush, borderRadius: 999, paddingHorizontal: 10, height: 30 }}>
                        <Check size={13} color={colors.red} strokeWidth={2.6} />
                        <Txt variant="small" weight={700} color={colors.red}>
                          Linked
                        </Txt>
                      </View>
                    ) : (
                      <Badge label="Not them" tone="outline" />
                    )}
                    <Pressable onPress={() => actions.setIdentityStatus(i.id, 'suggested')} hitSlop={6}>
                      <Txt variant="tiny" weight={700} color={colors.muted}>
                        Undo
                      </Txt>
                    </Pressable>
                  </View>
                )}
              </View>
            ))}
          </Card>
        );
      })}
    </View>
  );
}

export function useReviewCount() {
  const { state } = useGoen();
  const all = state.identities.filter((i) => i.source !== 'phone' && i.source !== 'scan');
  return { reviewed: all.filter((i) => i.status !== 'suggested').length, total: all.length };
}
