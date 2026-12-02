import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Nfc } from 'lucide-react-native';
import type { GoenCard, Platform } from '@/data/types';
import { colors, radius } from '@/theme/tokens';
import { PlatformIcon } from './PlatformIcon';
import { Txt } from './Txt';

export const cardTones: Record<GoenCard['tone'], { bg: string; fg: string; sub: string; chip: string }> = {
  deep: { bg: colors.deep, fg: colors.white, sub: 'rgba(255,255,255,0.72)', chip: 'rgba(255,255,255,0.14)' },
  red: { bg: '#7a2422', fg: colors.white, sub: 'rgba(255,255,255,0.72)', chip: 'rgba(255,255,255,0.14)' },
  bright: { bg: colors.bright, fg: colors.white, sub: 'rgba(255,255,255,0.72)', chip: 'rgba(255,255,255,0.16)' },
  blush: { bg: colors.blush, fg: colors.deep, sub: colors.muted, chip: 'rgba(140,42,40,0.1)' },
};

function LinkDots({ links, color, chip }: { links: Platform[]; color: string; chip: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {links.slice(0, 3).map((p) => (
        <View key={p} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: chip, alignItems: 'center', justifyContent: 'center' }}>
          <PlatformIcon platform={p} size={14} color={color} />
        </View>
      ))}
    </View>
  );
}

/** The card face: name strip with link icons, then holder + "Ready to share" footer. */
export function GoenCardView({
  card,
  holder,
  headline,
  footerRight,
  compact,
  style,
}: {
  card: Pick<GoenCard, 'name' | 'links' | 'tone' | 'shares' | 'inWallet'>;
  holder?: string;
  headline?: string;
  footerRight?: string;
  compact?: boolean; // only the title strip (stacked cards)
  style?: StyleProp<ViewStyle>;
}) {
  const t = cardTones[card.tone];
  return (
    <View
      style={[
        {
          backgroundColor: t.bg,
          borderRadius: radius.card,
          padding: 18,
          minHeight: compact ? 64 : 150,
          justifyContent: 'space-between',
          boxShadow: '0px 14px 30px rgba(74,23,21,0.22)',
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 3, height: 18, borderRadius: 2, backgroundColor: card.tone === 'blush' ? colors.red : 'rgba(255,255,255,0.7)' }} />
          <Txt variant="h3" weight={800} color={t.fg} style={{ fontSize: 17 }}>
            {card.name}
          </Txt>
        </View>
        <LinkDots links={card.links} color={t.fg} chip={t.chip} />
      </View>
      {!compact ? (
        <>
          {holder && headline ? (
            <View style={{ marginTop: 22, gap: 4 }}>
              <Txt variant="h1" color={t.fg}>
                {holder}
              </Txt>
              <Txt variant="small" color={t.sub}>
                {headline}
              </Txt>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {holder && headline ? null : <Nfc size={13} color={t.fg} />}
              <Txt variant={holder && headline ? 'tiny' : 'label'} weight={700} color={t.fg}>
                {holder && headline ? `Shared ${card.shares} times` : 'Ready to share'}
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {holder && headline && card.inWallet ? <Nfc size={13} color={t.fg} /> : null}
              <Txt variant="tiny" weight={600} color={t.fg}>
                {footerRight ?? (card.inWallet ? 'In Wallet' : holder)}
              </Txt>
            </View>
          </View>
        </>
      ) : null}
    </View>
  );
}
