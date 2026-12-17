import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Plus, Sparkle } from 'lucide-react-native';
import { NotFound } from '@/components/NotFound';
import { AuthHeader } from '@/components/AuthHeader';
import { Field } from '@/components/Field';
import { GoenCardView } from '@/components/GoenCardView';
import { PlatformIcon, platformLabel } from '@/components/PlatformIcon';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Chip, IconTile } from '@/components/ui';
import { useGoen } from '@/data/store';
import type { GoenCard, Platform } from '@/data/types';
import { colors, radius } from '@/theme/tokens';

const TONES: GoenCard['tone'][] = ['deep', 'red', 'bright', 'blush'];

/** 5b · Choose links per card (Figma 355:2178). "Three links keep this card focused". */
export default function CardLinks() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, actions } = useGoen();
  const card = state.cards.find((c) => c.id === id);
  const [name, setName] = useState(card?.name ?? '');
  const [picked, setPicked] = useState<Platform[]>(card?.links ?? []);
  const [tone, setTone] = useState<GoenCard['tone']>(card?.tone ?? 'deep');
  if (!card) return <NotFound title="Card not found" />;
  const links = state.profile.links.filter((l) => l.value);
  const toggle = (p: Platform) => setPicked((x) => (x.includes(p) ? x.filter((y) => y !== p) : [...x, p]));
  const save = () => {
    actions.updateCard(card.id, { name: name.trim() || card.name, links: picked, tone, published: true });
    router.back();
  };

  return (
    <Screen header={<AuthHeader title="Card links" />} footer={<Button label={picked.length ? `Continue with ${picked.length} ${picked.length === 1 ? 'link' : 'links'}` : 'Pick at least one link'} disabled={!picked.length} onPress={save} />}>
      <View style={{ gap: 8, marginTop: 24, marginBottom: 18 }}>
        <Txt variant="title">Choose ways to connect.</Txt>
        <Txt color={colors.muted}>Only selected links appear on this card. Hidden links stay on your profile.</Txt>
      </View>
      <GoenCardView card={{ ...card, name: name || card.name, links: picked, tone }} footerRight={`${state.profile.firstName} ${state.profile.lastName}`} style={{ marginBottom: 16 }} />
      <Field label="Card name" value={name} onChangeText={setName} />
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        {TONES.map((t) => (
          <Chip key={t} label={t === 'deep' ? 'Deep' : t === 'red' ? 'Red' : t === 'bright' ? 'Bright' : 'Blush'} selected={tone === t} onPress={() => setTone(t)} small />
        ))}
      </View>
      <View style={{ gap: 10, marginTop: 18 }}>
        {links.map((l) => {
          const on = picked.includes(l.platform);
          return (
            <Pressable
              key={l.platform}
              onPress={() => toggle(l.platform)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: colors.white, borderWidth: 1.5, borderColor: on ? colors.red : colors.tanSoft }}
            >
              <IconTile size={38}>
                <PlatformIcon platform={l.platform} size={17} />
              </IconTile>
              <View style={{ flex: 1 }}>
                <Txt variant="h3">{platformLabel[l.platform]}</Txt>
                <Txt variant="small" numberOfLines={1}>
                  {l.value}
                  {on ? '' : ' · hidden on this card'}
                </Txt>
              </View>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: on ? colors.red : colors.white, borderWidth: on ? 0 : 1.5, borderColor: colors.tan, alignItems: 'center', justifyContent: 'center' }}>
                {on ? <Check size={14} color={colors.white} strokeWidth={3} /> : null}
              </View>
            </Pressable>
          );
        })}
        <Pressable onPress={() => router.push('/profile/links')} style={{ height: 52, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.tanSoft, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Plus size={18} color={colors.ink} />
          <Txt variant="bodyStrong">Add new link</Txt>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.blushSoft, borderRadius: radius.md, padding: 12, marginTop: 14 }}>
        <Sparkle size={14} color={colors.red} />
        <Txt variant="small" color={picked.length > 3 ? colors.red : colors.muted}>
          {picked.length > 3 ? 'More than three links makes the card harder to scan.' : 'Three links keep this card focused and easy to scan.'}
        </Txt>
      </View>
    </Screen>
  );
}
