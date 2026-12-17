import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Plus, QrCode, ScanLine, SlidersHorizontal } from 'lucide-react-native';
import { GoenCardView } from '@/components/GoenCardView';
import { Screen } from '@/components/Screen';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Txt } from '@/components/Txt';
import { Avatar, Card, IconButton } from '@/components/ui';
import { useGoen } from '@/data/store';
import { colors, redShadow } from '@/theme/tokens';

const PEEK = 54;

/**
 * 5 · Cards tab: the card stack (Figma 355:2401) plus Scan and My QR.
 * The last card in `state.cards` is the front card. Tap a card behind to bring it forward.
 */
export default function Cards() {
  const { state, actions } = useGoen();
  const [hint, setHint] = useState(true);
  const cards = state.cards;
  const front = cards.at(-1);
  const shares = cards.reduce((a, c) => a + c.shares, 0);
  const lastScan = [...state.contacts].filter((c) => c.source === 'scan').sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const holder = `${state.profile.firstName} ${state.profile.lastName}`.trim();

  const addCard = () => {
    const id = actions.addCard({ name: `New card ${cards.length + 1}`, links: state.profile.links.slice(0, 2).map((l) => l.platform), tone: 'red' });
    actions.moveCardToFront(id);
    router.push(`/cards/${id}`);
  };

  return (
    <Screen bottomInset={TAB_BAR_SPACE}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 24 }}>
        <View style={{ gap: 6 }}>
          <Txt variant="label" color={colors.muted}>
            {cards.length} cards · shared {shares} times
          </Txt>
          <Txt variant="title">Cards.</Txt>
        </View>
        <IconButton icon={Plus} tone="white" label="New card" onPress={addCard} />
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
        <Pressable onPress={() => router.push('/scan')} style={[{ flex: 1, height: 56, borderRadius: 20, backgroundColor: colors.red, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }, redShadow]}>
          <ScanLine size={18} color={colors.white} />
          <Txt variant="bodyStrong" color={colors.white}>
            Scan
          </Txt>
        </Pressable>
        <Pressable onPress={() => router.push(`/cards/share?card=${front?.id ?? ''}`)} style={{ flex: 1, height: 56, borderRadius: 20, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: '0px 1px 2px rgba(31,30,27,0.04), 0px 8px 24px rgba(31,30,27,0.06)' }}>
          <QrCode size={18} color={colors.ink} />
          <Txt variant="bodyStrong">My QR</Txt>
        </Pressable>
      </View>

      <View style={{ marginTop: 22, paddingTop: (cards.length - 1) * PEEK }}>
        {cards.slice(0, -1).map((c, i) => (
          <Pressable
            key={c.id}
            accessibilityLabel={`Bring ${c.name} to the front`}
            onPress={() => {
              actions.moveCardToFront(c.id);
              setHint(false);
            }}
            style={{ position: 'absolute', top: i * PEEK, left: 0, right: 0 }}
          >
            <GoenCardView card={c} compact style={{ minHeight: 130 }} />
          </Pressable>
        ))}
        {front ? (
          <Pressable onPress={() => router.push(`/cards/share?card=${front.id}`)} onLongPress={() => router.push(`/cards/${front.id}`)}>
            <GoenCardView card={front} holder={holder} headline={state.profile.headline} footerRight={front.inWallet ? 'In Wallet' : 'Not in Wallet'} style={{ minHeight: 200 }} />
          </Pressable>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, paddingHorizontal: 4 }}>
        <Txt variant="tiny">{hint && cards.length > 1 ? 'Tap a card behind to bring it forward' : 'Tap the front card to share it'}</Txt>
        {front ? (
          <Pressable onPress={() => router.push(`/cards/${front.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} hitSlop={8}>
            <SlidersHorizontal size={14} color={colors.red} />
            <Txt variant="small" weight={700} color={colors.red}>
              Edit links
            </Txt>
          </Pressable>
        ) : null}
      </View>

      {lastScan ? (
        <Card onPress={() => router.push(`/person/${lastScan.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 }}>
          <Avatar name={lastScan.name} size={40} photo={lastScan.photo} />
          <View style={{ flex: 1 }}>
            <Txt variant="h3">{lastScan.name}</Txt>
            <Txt variant="small">Last scan{lastScan.metAt ? ` · ${lastScan.metAt}` : ''}</Txt>
          </View>
          <ChevronRight size={18} color={colors.muted} />
        </Card>
      ) : null}
    </Screen>
  );
}
