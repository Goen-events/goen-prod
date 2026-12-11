import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Field } from '@/components/Field';
import { GoenCardView } from '@/components/GoenCardView';
import { OnbHeader, StepIntro } from '@/components/OnbHeader';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Chip } from '@/components/ui';
import { useGoen } from '@/data/store';
import type { Platform } from '@/data/types';
import { ONB, saveAndExit } from '@/features/onboarding/flow';
import { colors } from '@/theme/tokens';

const SUGGESTIONS = ['Professional', 'Networking', 'Conference', 'Close friends'];

/** Onboarding 6 · Name your first card. */
export default function NameCard() {
  const { state, actions } = useGoen();
  const [name, setName] = useState('Networking');
  const holder = `${state.profile.firstName} ${state.profile.lastName}`.trim();
  const links = state.profile.links.filter((l) => l.value).map((l) => l.platform).slice(0, 3) as Platform[];

  const [busy, setBusy] = useState(false);
  const publish = async () => {
    setBusy(true);
    // The first card's link is goen.me/<handle>; the handle was reserved on About you.
    const handle = await actions.ensureHandle().catch(() => state.profile.handle);
    setBusy(false);
    const existing = state.cards.find((c) => c.name.toLowerCase() === name.trim().toLowerCase()) ?? state.cards.find((c) => c.slug === handle);
    const id = existing
      ? (actions.updateCard(existing.id, { name: name.trim(), links, slug: handle, published: true }), existing.id)
      : actions.addCard({ name: name.trim(), links, tone: 'deep', slug: handle, published: true });
    actions.moveCardToFront(id);
    router.push({ pathname: '/publishing', params: { card: id } });
  };

  return (
    <Screen
      header={<OnbHeader title="Your first card" {...ONB.card} onRight={() => saveAndExit(actions.finishOnboarding)} />}
      footer={<Button label={busy ? 'Reserving your link…' : 'Publish card'} disabled={!name.trim() || busy} onPress={publish} />}
    >
      <StepIntro title="Name this card." body="Pick something you'll recognise in a hurry. You can make more cards later." />
      <Field label="Card name" value={name} onChangeText={setName} focused />
      <GoenCardView card={{ name: name || 'Card', links, tone: 'deep', shares: 0, inWallet: false }} holder={undefined} footerRight={holder} style={{ marginTop: 18 }} />
      <Txt variant="label" color={colors.muted} style={{ marginTop: 24, marginBottom: 10 }}>
        Suggestions
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {SUGGESTIONS.map((s) => (
          <Chip key={s} label={s} selected={name === s} onPress={() => setName(s)} />
        ))}
      </View>
    </Screen>
  );
}
