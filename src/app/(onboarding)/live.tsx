import { View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, Check } from 'lucide-react-native';
import { cardUrl, shareCard } from '@/actions';
import { GoenCardView } from '@/components/GoenCardView';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Badge, Button, ProgressBar } from '@/components/ui';
import { images } from '@/data/seed';
import { useGoen } from '@/data/store';
import { ONB } from '@/features/onboarding/flow';
import { colors, redShadow } from '@/theme/tokens';
import { Image } from 'expo-image';

/** Onboarding 7 · Your card is live. */
export default function CardLive() {
  const { card: cardId } = useLocalSearchParams<{ card?: string }>();
  const { state } = useGoen();
  const card = state.cards.find((c) => c.id === cardId) ?? state.cards.at(-1);
  if (!card) return <Redirect href="/card" />;
  const url = cardUrl(card.slug).replace('https://', '');
  return (
    <Screen
      header={
        <View style={{ paddingHorizontal: 24, paddingTop: 16, gap: 18 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Logo size={24} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.green, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 }}>
              <Check size={14} color={colors.white} strokeWidth={2.6} />
              <Txt variant="small" weight={700} color={colors.white}>
                Card saved
              </Txt>
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt variant="eyebrow" color={colors.ink}>
                {ONB.live.section}
              </Txt>
              <Txt variant="tiny" weight={600}>
                {ONB.live.step}/{ONB.live.of}
              </Txt>
            </View>
            <ProgressBar value={ONB.live.step / ONB.live.of} />
          </View>
        </View>
      }
      footer={
        <>
          <Button label="Set up your assistant" iconRight={ArrowRight} onPress={() => router.push('/setup')} />
          <Button label="Share it now" kind="secondary" onPress={() => shareCard(card)} />
        </>
      }
    >
      <View style={{ alignItems: 'center', marginTop: 40 }}>
        <View style={[{ width: 112, height: 112, borderRadius: 56, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }, redShadow]}>
          <Image source={images.logo} style={{ width: 112, height: 112, borderRadius: 56 }} />
          <View style={{ position: 'absolute', right: -2, bottom: -2, width: 34, height: 34, borderRadius: 17, backgroundColor: colors.green, borderWidth: 3, borderColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
            <Check size={16} color={colors.white} strokeWidth={3} />
          </View>
        </View>
        <Txt variant="title" align="center" style={{ marginTop: 28 }}>
          Your card is live.
        </Txt>
        <Txt color={colors.muted} align="center" style={{ marginTop: 8, maxWidth: 320 }}>
          Share it by QR, tap or link. Edits sync wherever it’s been shared.
        </Txt>
      </View>
      <GoenCardView card={card} footerRight={url} style={{ marginTop: 32 }} />
      <View style={{ alignItems: 'center', marginTop: 12 }}>
        <Badge label={card.published ? 'Published' : 'Draft'} tone={card.published ? 'green' : 'outline'} />
      </View>
    </Screen>
  );
}
