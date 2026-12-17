import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform as RNPlatform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Download } from 'lucide-react-native';
import { profileUrl, shareLink, vCard } from '@/actions';
import { NotFound } from '@/components/NotFound';
import { Logo } from '@/components/Logo';
import { PlatformIcon, platformLabel } from '@/components/PlatformIcon';
import { Txt } from '@/components/Txt';
import { Avatar, Button, Card } from '@/components/ui';
import { useGoen } from '@/data/store';
import { callFunction, supabase } from '@/data/supabase';
import type { Platform, Profile, ProfileLink } from '@/data/types';
import { emptyProfile } from '@/data/db';
import { colors, fonts, MAX_WIDTH, radius } from '@/theme/tokens';

/**
 * 7 · What a non-user sees: public web page for goen.me/<slug>. Works without the app.
 * Shows only the card's selected links and public profile fields — never notes (rule 5).
 * Live: loaded with rpc('public_card'), which returns only published cards and their chosen links.
 * Swap back: their details go only to the card owner, with consent, through the `swap-back` function.
 */

type PublicCard = {
  slug: string;
  name: string;
  holder: { firstName: string; lastName: string; headline: string; bio: string; city: string; photo: string | null };
  links: ProfileLink[];
};
export default function SharedCard() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const { state, actions } = useGoen();
  const demo = !!state.session.demo;
  const local = demo ? state.cards.find((c) => c.slug === slug && c.published) : undefined;
  const [remote, setRemote] = useState<PublicCard | null | undefined>(demo ? null : undefined);
  const [reach, setReach] = useState('');
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(false);
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    if (demo || !slug) return;
    let alive = true;
    // A failed request shows "not available" instead of spinning forever.
    Promise.resolve(supabase.rpc('public_card', { p_slug: String(slug).toLowerCase() }))
      .then(({ data }) => alive && setRemote((data as PublicCard | null) ?? null))
      .catch(() => alive && setRemote(null));
    return () => {
      alive = false;
    };
  }, [demo, slug]);

  if (remote === undefined && !local)
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.red} />
      </View>
    );
  if (!local && !remote) return <NotFound publicPage title="This card isn’t available" body="Ask them to share it again." />;
  const p: Profile = local ? state.profile : { ...emptyProfile(), ...remote!.holder, useInitials: !remote!.holder.photo, links: remote!.links, handle: remote!.slug };
  const card = local ?? { slug: remote!.slug, links: remote!.links.map((l) => l.platform) as Platform[] };
  const first = p.firstName || 'them';
  const links = p.links.filter((l) => card.links.includes(l.platform) && l.value && !l.hidden);

  const saveContact = () => {
    const vcf = vCard(p, card.links);
    if (RNPlatform.OS === 'web' && typeof document !== 'undefined') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([vcf], { type: 'text/vcard' }));
      a.download = `${p.firstName}-${p.lastName}.vcf`;
      a.click();
    } else shareLink(`https://goen.me/${card.slug}.vcf`);
  };

  const send = async () => {
    const r = reach.trim();
    const isPhoneNo = /^\+?[\d\s()-]{8,}$/.test(r);
    const isEmail = r.includes('@') && !r.startsWith('@');
    if (!local) {
      setFailed(null);
      try {
        await callFunction('swap-back', {
          slug: card.slug,
          name: name.trim() || r,
          phone: isPhoneNo ? r : undefined,
          email: isEmail ? r : undefined,
          links: !isPhoneNo && !isEmail ? [{ platform: 'instagram', value: r }] : [],
          consent,
        });
        setSent(true);
      } catch (e) {
        setFailed((e as Error).message);
      }
      return;
    }
    const isPhone = /^\+?[\d\s()-]{8,}$/.test(reach.trim());
    const contactId = actions.addContact({
      name: name.trim() || reach.trim(),
      phone: isPhone ? reach.trim() : undefined,
      source: 'swap_back',
      metOn: new Date().toISOString(),
      preferred: isPhone ? 'whatsapp' : reach.includes('@') && !reach.startsWith('@') ? 'email' : 'instagram',
    });
    if (!isPhone) actions.addIdentity({ contactId, platform: reach.includes('@') && !reach.startsWith('@') ? 'email' : 'instagram', handle: reach.trim(), status: 'linked', source: 'swap_back' });
    actions.logInteraction({ contactId, kind: 'met' });
    setSent(true);
  };

  const inputStyle = { height: 50, borderRadius: radius.md, borderWidth: 1, borderColor: colors.tanSoft, paddingHorizontal: 14, fontFamily: fonts[500], fontSize: 15, color: colors.ink, backgroundColor: colors.white, outlineStyle: 'none' } as object;

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center' }}>
      <ScrollView style={{ width: '100%', maxWidth: MAX_WIDTH }} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View style={{ backgroundColor: colors.blush, paddingTop: insets.top + 18, paddingBottom: 28, paddingHorizontal: 24, alignItems: 'center', gap: 16 }}>
          <View style={{ alignSelf: 'flex-start' }}>
            <Logo size={22} />
          </View>
          <Avatar name={`${p.firstName} ${p.lastName}`} size={128} solid photo={p.useInitials ? null : p.photo} />
        </View>
        <View style={{ paddingHorizontal: 24, gap: 14, marginTop: 20 }}>
          <View style={{ gap: 4 }}>
            <Txt variant="title">
              {p.firstName} {p.lastName}
            </Txt>
            <Txt variant="eyebrow">{p.headline}</Txt>
          </View>
          <Button label="Save to contacts" icon={Download} onPress={saveContact} />
          <View style={{ gap: 8 }}>
            {links.map((l) => (
              <Pressable
                key={l.platform}
                onPress={() => {
                  const u = profileUrl(l.platform, l.value);
                  if (u) Linking.openURL(u);
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 16, paddingHorizontal: 16, height: 52 }}
              >
                <PlatformIcon platform={l.platform} size={18} />
                <Txt variant="bodyStrong" style={{ flex: 1 }}>
                  {platformLabel[l.platform]}
                </Txt>
                <Txt variant="small">{l.platform === 'whatsapp' ? 'Message' : l.value.replace(/^(https?:\/\/)?(www\.)?linkedin\.com/, '')}</Txt>
              </Pressable>
            ))}
          </View>

          <Card style={{ gap: 12, marginTop: 6, padding: 18 }}>
            {sent ? (
              <View style={{ alignItems: 'center', gap: 10, paddingVertical: 10 }}>
                <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' }}>
                  <Check size={24} color={colors.white} strokeWidth={3} />
                </View>
                <Txt variant="h2">Sent to {first}.</Txt>
                <Txt variant="small" align="center">
                  Only {first} sees your details. Ask goen to delete them any time.
                </Txt>
              </View>
            ) : (
              <>
                <View style={{ gap: 4 }}>
                  <Txt variant="h2">Swap back with {first}.</Txt>
                  <Txt variant="small">So they can follow up with you.</Txt>
                </View>
                <View style={{ gap: 6 }}>
                  <Txt variant="small" weight={700} color={colors.ink}>
                    Best way to reach you
                  </Txt>
                  <TextInput value={reach} onChangeText={setReach} placeholder="WhatsApp number or @handle" placeholderTextColor={colors.tan} autoCapitalize="none" style={inputStyle} />
                </View>
                <View style={{ gap: 6 }}>
                  <Txt variant="small" weight={700} color={colors.ink}>
                    Your name <Txt variant="small">(optional)</Txt>
                  </Txt>
                  <TextInput value={name} onChangeText={setName} placeholder="Jess Wong" placeholderTextColor={colors.tan} style={inputStyle} />
                </View>
                <Pressable onPress={() => setConsent((c) => !c)} accessibilityRole="checkbox" accessibilityState={{ checked: consent }} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                  <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: consent ? colors.red : colors.tan, backgroundColor: consent ? colors.red : colors.white, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                    {consent ? <Check size={14} color={colors.white} strokeWidth={3} /> : null}
                  </View>
                  <Txt variant="tiny" style={{ flex: 1 }}>
                    I’m happy for {first} to keep these details to follow up with me.
                  </Txt>
                </Pressable>
                <Button label="Send my details" kind="dark" disabled={!reach.trim() || !consent} onPress={send} />
                {failed ? (
                  <Txt variant="small" weight={700} color={colors.red}>
                    {failed}
                  </Txt>
                ) : null}
                <Txt variant="tiny">Only {first} sees this. goen keeps it for them and deletes it if you ask.</Txt>
              </>
            )}
          </Card>
          <Pressable onPress={() => router.push('/welcome')} style={{ alignItems: 'center', marginTop: 8 }}>
            <Txt variant="label" color={colors.muted}>
              Made with goen · Get your own card
            </Txt>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
