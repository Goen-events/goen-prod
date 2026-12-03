import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Flashlight, Mail, X } from 'lucide-react-native';
import { InstagramGlyph, LinkedInGlyph } from '@/components/PlatformIcon';
import { Txt } from '@/components/Txt';
import { Avatar, IconButton } from '@/components/ui';
import { findCard } from '@/data/directory';
import { useGoen } from '@/data/store';
import { colors, MAX_WIDTH } from '@/theme/tokens';

/**
 * 8 · Scan their card. Phase 2 uses expo-camera barcode scanning (QR) and on-device text
 * recognition for paper cards. Phase 1 simulates a scan of Maya Chen's goen QR.
 */
export default function Scan() {
  const insets = useSafeAreaInsets();
  const { state, actions } = useGoen();
  const [mode, setMode] = useState<'qr' | 'paper'>('qr');
  const [found, setFound] = useState(false);
  const card = findCard('maya')!;

  useEffect(() => {
    const t = setTimeout(() => setFound(true), 1400);
    return () => clearTimeout(t);
  }, [mode]);

  const save = () => {
    const existing = state.contacts.find((c) => c.goenUserId === card.goenUserId);
    const id =
      existing?.id ??
      actions.addContact({ name: card.name, headline: 'Product Lead', company: 'Goen', phone: card.links.find((l) => l.platform === 'whatsapp')?.value, photo: card.photo, source: 'scan', goenUserId: card.goenUserId, metOn: new Date().toISOString(), preferred: 'instagram' });
    if (!existing)
      card.links.filter((l) => l.platform !== 'whatsapp').forEach((l) => actions.addIdentity({ contactId: id, platform: l.platform, handle: l.value, status: 'linked', source: 'scan' }));
    actions.logInteraction({ contactId: id, kind: 'met' });
    router.replace(`/person/${id}`);
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/cards'));

  return (
    <View style={{ flex: 1, backgroundColor: '#2a2624', alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: MAX_WIDTH, paddingTop: insets.top + 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 }}>
          <IconButton icon={X} tone="glass" label="Close" onPress={close} />
          <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 999, padding: 4 }}>
            {(['qr', 'paper'] as const).map((m) => (
              <Pressable key={m} onPress={() => {
                if (m === mode) return;
                setFound(false);
                setMode(m);
              }} style={{ paddingHorizontal: 14, height: 34, justifyContent: 'center', borderRadius: 999, backgroundColor: mode === m ? colors.white : 'transparent' }}>
                <Txt variant="small" weight={700} color={mode === m ? colors.ink : colors.white}>
                  {m === 'qr' ? 'QR code' : 'Paper card'}
                </Txt>
              </Pressable>
            ))}
          </View>
          <IconButton icon={Flashlight} tone="glass" label="Torch" />
        </View>

        <View style={{ alignItems: 'center', marginTop: 70 }}>
          <View style={{ width: 240, height: mode === 'qr' ? 240 : 160, justifyContent: 'center' }}>
            {[
              { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 22 },
              { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 22 },
              { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 22 },
              { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 22 },
            ].map((s, i) => (
              <View key={i} style={[{ position: 'absolute', width: 48, height: 48, borderColor: colors.white }, s]} />
            ))}
            <View style={{ height: 2, marginHorizontal: 24, backgroundColor: colors.orange, opacity: found ? 0 : 0.9 }} />
          </View>
          <Txt variant="small" color="rgba(255,255,255,0.85)" style={{ marginTop: 28 }}>
            {mode === 'qr' ? 'Point at a goen QR. Paper cards work too.' : 'Point at a paper card. You check the details before saving.'}
          </Txt>
        </View>
      </View>

      {found ? (
        <View style={{ width: '100%', maxWidth: MAX_WIDTH, backgroundColor: colors.cream, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: insets.bottom + 20, gap: 16 }}>
          <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.tanSoft }} />
          <Txt variant="eyebrow">Found · just now</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={card.name} photo={card.photo} size={52} />
            <View>
              <Txt variant="h2">{card.name}</Txt>
              <Txt variant="small">{card.headline}</Txt>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <InstagramGlyph size={14} />
              <Txt variant="small" weight={600} color={colors.ink}>
                Instagram
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <LinkedInGlyph size={14} />
              <Txt variant="small" weight={600} color={colors.ink}>
                LinkedIn
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Mail size={14} color={colors.red} />
              <Txt variant="small" weight={600} color={colors.ink}>
                Email
              </Txt>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable onPress={() => router.replace(`/scan/${card.slug}`)} style={{ flex: 1, height: 54, borderRadius: 999, backgroundColor: colors.red, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Txt variant="bodyStrong" color={colors.white}>
                View profile
              </Txt>
              <ArrowRight size={18} color={colors.white} />
            </Pressable>
            <Pressable onPress={save} style={{ width: 80, height: 54, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.tanSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Txt variant="bodyStrong">Save</Txt>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}
