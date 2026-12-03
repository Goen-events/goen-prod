import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Check, ChevronRight, Mic, Plus, X } from 'lucide-react-native';
import { openChat } from '@/actions';
import { NotFound } from '@/components/NotFound';
import { Logo } from '@/components/Logo';
import { PlatformIcon, platformLabel } from '@/components/PlatformIcon';
import { Txt } from '@/components/Txt';
import { Avatar, Button, Card, IconButton, IconTile } from '@/components/ui';
import { findCard } from '@/data/directory';
import { useGoen } from '@/data/store';
import { colors, MAX_WIDTH } from '@/theme/tokens';

const mask = (v: string) => v.replace(/(\+\d+\s\d{3})\s?\d{3}\s?(\d{3})$/, '$1 ••• $2');

/**
 * 9 · Their profile after a scan. Full-bleed photo fading into cream.
 * The + on each row is a one-tap action in that app (connect, follow, save contact) — the user does it there.
 */
export default function ScanProfile() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const { state, actions } = useGoen();
  const card = findCard(slug);
  const [done, setDone] = useState<string[]>([]);
  if (!card) return <NotFound title="Card not found" />;

  const save = (withNote: boolean) => {
    const existing = state.contacts.find((c) => c.goenUserId === card.goenUserId);
    const id =
      existing?.id ??
      actions.addContact({
        name: card.name,
        headline: card.headline.split(' @ ')[0],
        company: card.headline.split(' @ ')[1],
        phone: card.links.find((l) => l.platform === 'whatsapp')?.value,
        photo: card.photo,
        source: 'scan',
        goenUserId: card.goenUserId,
        metOn: new Date().toISOString(),
        preferred: 'instagram',
      });
    if (!existing) card.links.filter((l) => l.platform !== 'whatsapp').forEach((l) => actions.addIdentity({ contactId: id, platform: l.platform, handle: l.value, status: 'linked', source: 'scan' }));
    actions.logInteraction({ contactId: id, kind: 'met' });
    if (withNote) router.replace({ pathname: '/checkin/note', params: { contact: id, kind: 'context' } });
    else router.replace(`/person/${id}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center' }}>
      <ScrollView style={{ width: '100%', maxWidth: MAX_WIDTH }} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View style={{ height: 380 }}>
          {card.photo ? <Image source={card.photo} style={{ position: 'absolute', inset: 0 } as object} contentFit="cover" contentPosition="top" /> : <View style={{ flex: 1, backgroundColor: colors.blush, alignItems: 'center', justifyContent: 'center' }}><Avatar name={card.name} size={120} solid /></View>}
          {/* fade into cream */}
          {[0.15, 0.35, 0.6, 0.85, 1].map((o, i) => (
            <View key={i} style={{ position: 'absolute', left: 0, right: 0, bottom: (4 - i) * 22, height: 24, backgroundColor: colors.cream, opacity: o }} />
          ))}
          <View style={{ position: 'absolute', top: insets.top + 12, left: 24, right: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Logo size={22} />
            <IconButton icon={X} tone="white" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/cards'))} />
          </View>
        </View>
        <View style={{ paddingHorizontal: 24, marginTop: -40, gap: 16 }}>
          <View style={{ gap: 4 }}>
            <Txt variant="title">{card.name}</Txt>
            <Txt variant="eyebrow">{card.headline}</Txt>
          </View>
          <Card style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}>
            <Txt variant="bodyStrong" style={{ flex: 1 }}>
              Mutuals
            </Txt>
            <Txt variant="bodyStrong" color={colors.red}>
              {card.mutuals}
            </Txt>
            <ChevronRight size={16} color={colors.red} />
          </Card>
          <View style={{ gap: 10 }}>
            {card.links
              .filter((l) => l.platform !== 'email')
              .map((l) => {
                const did = done.includes(l.platform);
                return (
                  <Card key={l.platform} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
                    <IconTile size={36}>
                      <PlatformIcon platform={l.platform} size={16} />
                    </IconTile>
                    <Txt variant="bodyStrong" style={{ flex: 1 }}>
                      {platformLabel[l.platform]}
                    </Txt>
                    <Txt variant="small">{l.platform === 'whatsapp' ? mask(l.value) : l.value}</Txt>
                    <Pressable
                      accessibilityLabel={l.platform === 'whatsapp' ? 'Save contact' : l.platform === 'linkedin' ? 'Connect on LinkedIn' : 'Follow on Instagram'}
                      onPress={async () => {
                        if (l.platform !== 'whatsapp') await openChat(l.platform, l.value);
                        setDone((d) => [...d, l.platform]);
                      }}
                      style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: did ? colors.green : colors.red, alignItems: 'center', justifyContent: 'center' }}
                    >
                      {did ? <Check size={15} color={colors.white} strokeWidth={3} /> : <Plus size={16} color={colors.white} strokeWidth={2.6} />}
                    </Pressable>
                  </Card>
                );
              })}
          </View>
          <Button label="Save and add a note" icon={Mic} onPress={() => save(true)} />
          <Pressable onPress={() => save(false)} style={{ alignItems: 'center', paddingVertical: 6 }}>
            <Txt variant="small" weight={700} color={colors.red}>
              Just save, no note
            </Txt>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
