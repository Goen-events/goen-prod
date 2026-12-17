import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { Nfc, Share2, Wallet, X } from 'lucide-react-native';
import { addToWallet, cardUrl, shareCard } from '@/actions';
import { Logo } from '@/components/Logo';
import { Txt } from '@/components/Txt';
import { IconButton } from '@/components/ui';
import { NotFound } from '@/components/NotFound';
import { config } from '@/config';
import { useGoen } from '@/data/store';
import { colors, MAX_WIDTH } from '@/theme/tokens';

/**
 * 6 · Show my QR. Equal white space around the QR. Add to Wallet makes an Apple/Google Wallet
 * pass carrying the same QR (Phase 2 `wallet-pass` function). Tap-to-share needs Apple's NFC
 * pass certificate, so it's shown as coming with the Wallet pass until approved.
 */
export default function ShareCard() {
  const { card: cardId } = useLocalSearchParams<{ card?: string }>();
  const { state, actions } = useGoen();
  const insets = useSafeAreaInsets();
  const [id, setId] = useState(cardId || state.cards.at(-1)?.id);
  const card = state.cards.find((c) => c.id === id) ?? state.cards.at(-1);
  const holder = `${state.profile.firstName} ${state.profile.lastName}`.trim();
  if (!card) return <NotFound title="No card yet" body="Make a card on the Cards tab with the + button, then share it from here." />;
  const url = cardUrl(card.slug);

  const wallet = async () => {
    const r = await addToWallet(card);
    if (r.ok) actions.updateCard(card.id, { inWallet: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.red, alignItems: 'center' }}>
      <ScrollView style={{ width: '100%', maxWidth: MAX_WIDTH }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 24, paddingBottom: insets.bottom + 24, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton icon={X} tone="glass" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/cards'))} />
          <Logo light size={22} />
          <View style={{ width: 44 }} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, justifyContent: 'center', flexGrow: 1 }}>
          {[...state.cards].reverse().map((c) => {
            const on = c.id === card.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => setId(c.id)}
                style={{ height: 38, borderRadius: 999, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: on ? colors.white : 'rgba(255,255,255,0.14)' }}
              >
                <Txt variant="small" weight={700} color={on ? colors.red : colors.white}>
                  {c.name}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ backgroundColor: colors.white, borderRadius: 28, padding: 28, alignItems: 'center', gap: 18, boxShadow: '0px 18px 40px rgba(31,30,27,0.25)' }}>
          <View accessibilityLabel={`QR code for ${url}`}>
            <QRCode value={url} size={236} color={colors.ink} backgroundColor={colors.white} ecl="M" />
          </View>
          <View style={{ alignItems: 'center', gap: 2 }}>
            <Txt variant="h1">{holder}</Txt>
            <Txt variant="small">{state.profile.headline}</Txt>
          </View>
        </View>

        <Txt variant="small" align="center" color="rgba(255,255,255,0.9)">
          They don’t need goen. It opens{' '}
          <Txt variant="small" weight={800} color={colors.white} style={{ textDecorationLine: 'underline' }}>
            {url.replace('https://', '')}
          </Txt>{' '}
          in their browser, and they can swap back.
        </Txt>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 20, padding: 14 }}>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
            <Nfc size={18} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="bodyStrong" color={colors.white}>
              Or tap phones
            </Txt>
            <Txt variant="tiny" color="rgba(255,255,255,0.85)">
              {config.walletNfcEnabled ? 'Hold the top of your phone to theirs.' : 'Coming with your Wallet pass. Show the QR for now.'}
            </Txt>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={wallet} style={{ flex: 1, height: 54, borderRadius: 999, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Wallet size={18} color={colors.red} />
            <Txt variant="bodyStrong" color={colors.red}>
              {card.inWallet ? 'In Wallet' : 'Add to Wallet'}
            </Txt>
          </Pressable>
          <Pressable
            onPress={() => {
              shareCard(card);
              actions.updateCard(card.id, { shares: card.shares + 1 });
            }}
            style={{ flex: 1, height: 54, borderRadius: 999, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <Share2 size={18} color={colors.white} />
            <Txt variant="bodyStrong" color={colors.white}>
              Share link
            </Txt>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
