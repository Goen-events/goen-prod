import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Flashlight, X } from 'lucide-react-native';
import { PlatformIcon, platformLabel } from '@/components/PlatformIcon';
import { QrCamera } from '@/components/QrCamera';
import { Txt } from '@/components/Txt';
import { Avatar, Button, IconButton } from '@/components/ui';
import { fetchPublicCard, findCard, slugFromQr, type PublicCard } from '@/data/directory';
import { useGoen } from '@/data/store';
import { useSaveCard } from '@/features/scan/useSaveCard';
import { colors, MAX_WIDTH } from '@/theme/tokens';

type Found = { kind: 'loading' } | { kind: 'card'; card: PublicCard } | { kind: 'other'; text: string } | { kind: 'missing' };

/**
 * 8 · Scan their card. The camera reads goen QR codes (goen.me/<slug> or this site's /<slug>)
 * and shows their public card; other QR codes can be opened as plain links.
 * Paper cards: add them by hand for now.
 */
export default function Scan() {
  const insets = useSafeAreaInsets();
  const { state } = useGoen();
  const demo = !!state.session.demo;
  const save = useSaveCard();
  const [mode, setMode] = useState<'qr' | 'paper'>('qr');
  const [torch, setTorch] = useState(false);
  const [found, setFound] = useState<Found | null>(null);

  const onCode = async (text: string) => {
    const slug = slugFromQr(text);
    if (!slug) return setFound({ kind: 'other', text });
    setFound({ kind: 'loading' });
    const card = demo ? findCard(slug) : await fetchPublicCard(slug).catch(() => null);
    setFound(card ? { kind: 'card', card } : { kind: 'missing' });
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/cards'));
  const isUrl = found?.kind === 'other' && /^https?:\/\//i.test(found.text);

  return (
    <View style={{ flex: 1, backgroundColor: '#2a2624', alignItems: 'center' }}>
      {mode === 'qr' ? <QrCamera onCode={onCode} torch={torch} paused={!!found && found.kind !== 'loading'} /> : null}
      <View style={{ flex: 1, width: '100%', maxWidth: MAX_WIDTH, paddingTop: insets.top + 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 }}>
          <IconButton icon={X} tone="glass" label="Close" onPress={close} />
          <View style={{ flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 999, padding: 4 }}>
            {(['qr', 'paper'] as const).map((m) => (
              <Pressable
                key={m}
                onPress={() => {
                  setFound(null);
                  setMode(m);
                }}
                style={{ paddingHorizontal: 14, height: 34, justifyContent: 'center', borderRadius: 999, backgroundColor: mode === m ? colors.white : 'transparent' }}
              >
                <Txt variant="small" weight={700} color={mode === m ? colors.ink : colors.white}>
                  {m === 'qr' ? 'QR code' : 'Paper card'}
                </Txt>
              </Pressable>
            ))}
          </View>
          <IconButton icon={Flashlight} tone="glass" label={torch ? 'Torch off' : 'Torch on'} onPress={() => setTorch((t) => !t)} />
        </View>

        {mode === 'qr' ? (
          <View style={{ alignItems: 'center', marginTop: 70 }}>
            <View style={{ width: 240, height: 240 }}>
              {[
                { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 22 },
                { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 22 },
                { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 22 },
                { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 22 },
              ].map((s, i) => (
                <View key={i} style={[{ position: 'absolute', width: 48, height: 48, borderColor: colors.white }, s]} />
              ))}
            </View>
            <Txt variant="small" color={colors.white} style={{ marginTop: 28, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6 } as object}>
              Point at a goen QR code.
            </Txt>
            {demo ? (
              <Pressable onPress={() => onCode('https://goen.me/maya')} style={{ marginTop: 14 }}>
                <Txt variant="small" weight={700} color={colors.white}>
                  Sample data: try a sample scan
                </Txt>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={{ alignItems: 'center', marginTop: 120, paddingHorizontal: 32, gap: 16 }}>
            <Txt variant="h2" color={colors.white} align="center">
              Reading paper cards is coming soon
            </Txt>
            <Txt color="rgba(255,255,255,0.8)" align="center">
              For now, add them by hand. It takes about 20 seconds.
            </Txt>
            <Button label="Add someone by hand" onPress={() => router.replace('/person/new')} />
          </View>
        )}
      </View>

      {found ? (
        <View style={{ width: '100%', maxWidth: MAX_WIDTH, backgroundColor: colors.cream, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: insets.bottom + 20, gap: 16 }}>
          <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.tanSoft }} />
          {found.kind === 'loading' ? (
            <ActivityIndicator color={colors.red} style={{ paddingVertical: 24 }} />
          ) : found.kind === 'card' ? (
            <>
              <Txt variant="eyebrow">Found · just now</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Avatar name={found.card.name} photo={found.card.photo} size={52} />
                <View style={{ flex: 1 }}>
                  <Txt variant="h2">{found.card.name}</Txt>
                  {found.card.headline ? <Txt variant="small">{found.card.headline}</Txt> : null}
                </View>
              </View>
              {found.card.links.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
                  {found.card.links.slice(0, 4).map((l) => (
                    <View key={l.platform} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <PlatformIcon platform={l.platform} size={14} />
                      <Txt variant="small" weight={600} color={colors.ink}>
                        {platformLabel[l.platform]}
                      </Txt>
                    </View>
                  ))}
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable onPress={() => router.replace(`/scan/${found.card.slug}`)} style={{ flex: 1, height: 54, borderRadius: 999, backgroundColor: colors.red, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <Txt variant="bodyStrong" color={colors.white}>
                    View profile
                  </Txt>
                  <ArrowRight size={18} color={colors.white} />
                </Pressable>
                <Pressable onPress={() => save(found.card)} style={{ width: 80, height: 54, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.tanSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Txt variant="bodyStrong">Save</Txt>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Txt variant="h2">{found.kind === 'missing' ? 'This card isn’t available' : 'That’s not a goen card'}</Txt>
              <Txt variant="small" numberOfLines={2}>
                {found.kind === 'missing' ? 'It may have been unpublished. Ask them to share it again.' : found.text}
              </Txt>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {isUrl ? <Button label="Open link" kind="secondary" onPress={() => found.kind === 'other' && Linking.openURL(found.text)} style={{ flex: 1 }} /> : null}
                <Button label="Scan again" onPress={() => setFound(null)} style={{ flex: 1 }} />
              </View>
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}
