import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Check, Lock, MapPin, Smartphone } from 'lucide-react-native';
import { GoogleGlyph } from '@/components/PlatformIcon';
import { OnbHeader } from '@/components/OnbHeader';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Avatar, Button, Card, Divider, IconTile } from '@/components/ui';
import { PHONE_CONTACT_COUNT } from '@/data/seed';
import { isLive, useGoen } from '@/data/store';
import { notify } from '@/features/dialog';
import { runImport } from '@/features/contacts/sync';
import { ONB } from '@/features/onboarding/flow';
import { colors } from '@/theme/tokens';

/**
 * Onboarding 8 · Sync contacts (YOUR NETWORK 1/3). Asks for the phone address book and,
 * separately, Google Contacts. "Not now" is allowed.
 */
export default function SyncContacts() {
  const { state, actions } = useGoen();
  const [phone, setPhone] = useState(true);
  const [google, setGoogle] = useState(true);
  const [busy, setBusy] = useState(false);

  const sync = async () => {
    // The import is still sample data: never put made-up people into a real account.
    if (isLive(state)) {
      notify('Contact sync is coming soon', 'We’ll bring in your phone and Google contacts in an upcoming update. Nothing was imported.');
      router.push('/accounts');
      return;
    }
    setBusy(true);
    try {
      const sources = [phone && 'phone', google && 'google'].filter(Boolean) as ('phone' | 'google')[];
      for (const src of sources) {
        const res = await runImport(src);
        res.contacts.forEach((c) => {
          if (!state.contacts.some((x) => x.name === c.name)) actions.addContact(c);
        });
        res.suggestions.forEach(({ forName, ...s }) => {
          const c = state.contacts.find((x) => x.name === forName);
          if (c) actions.addIdentity({ ...s, contactId: c.id });
        });
      }
      actions.updateSettings({ contactsSynced: phone, googleContactsSynced: google });
      router.push('/accounts');
    } catch (e) {
      notify('Couldn’t sync contacts', (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const source = (on: boolean, set: (v: boolean) => void, icon: React.ReactNode, title: string, sub: string) => (
    <Pressable onPress={() => set(!on)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
      <IconTile size={40}>{icon}</IconTile>
      <View style={{ flex: 1 }}>
        <Txt variant="h3">{title}</Txt>
        <Txt variant="small">{sub}</Txt>
      </View>
      <View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 1.5, borderColor: on ? colors.red : colors.tan, backgroundColor: on ? colors.red : colors.white, alignItems: 'center', justifyContent: 'center' }}>
        {on ? <Check size={16} color={colors.white} strokeWidth={3} /> : null}
      </View>
    </Pressable>
  );

  const benefit = (icon: typeof Lock, title: string, body: string) => {
    const I = icon;
    return (
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <I size={18} color={colors.red} style={{ marginTop: 2 }} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="bodyStrong" style={{ fontSize: 14 }}>
            {title}
          </Txt>
          <Txt variant="small">{body}</Txt>
        </View>
      </View>
    );
  };

  return (
    <Screen
      header={<OnbHeader title="Contacts" right="Skip" {...ONB.contacts} onRight={() => router.push('/accounts')} />}
      footer={
        <>
          <Button label={busy ? 'Syncing…' : 'Sync contacts'} disabled={busy || (!phone && !google)} onPress={sync} />
          <Button label="Not now" kind="ghost" size="md" onPress={() => router.push('/accounts')} />
        </>
      }
    >
      <View style={{ height: 150, alignItems: 'center', justifyContent: 'center', marginTop: 12 }}>
        <View style={{ position: 'absolute', left: '18%', top: 22 }}><Avatar name="Jess Wong" size={52} ring /></View>
        <View style={{ position: 'absolute', right: '18%', top: 22 }}><Avatar name="Rafi Khan" size={52} ring /></View>
        <View style={{ position: 'absolute', left: '10%', top: 82 }}><Avatar name="Priya Nair" size={40} ring /></View>
        <View style={{ position: 'absolute', right: '10%', top: 82 }}><Avatar name="Tom Lee" size={40} ring /></View>
        <View style={{ marginTop: -24 }}><Avatar name="Angela Jones" size={72} solid ring /></View>
        <View style={{ position: 'absolute', top: 90, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.ink, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
          <Smartphone size={13} color={colors.white} />
          <Txt variant="tiny" weight={700} color={colors.white}>
            {PHONE_CONTACT_COUNT} contacts
          </Txt>
        </View>
      </View>
      <View style={{ gap: 8, marginTop: 18, marginBottom: 16 }}>
        <Txt variant="title">Bring your contacts in.</Txt>
        <Txt color={colors.muted}>Your phone already knows who you know. goen builds on it.</Txt>
      </View>
      <Card padded={false} style={{ paddingHorizontal: 16, paddingVertical: 4 }}>
        {source(phone, setPhone, <Smartphone size={18} color={colors.red} />, 'Phone contacts', `${PHONE_CONTACT_COUNT} people on this phone`)}
        <Divider />
        {source(google, setGoogle, <GoogleGlyph size={18} color={colors.red} />, 'Google Contacts', 'Sign in with Google, read only')}
      </Card>
      <View style={{ gap: 16, marginTop: 22 }}>
        {benefit(Smartphone, 'Your phone stays the main record', 'Names and numbers come from your contacts. Everything else attaches to them.')}
        {benefit(MapPin, 'Spot people you already know', 'See who from your contacts is at the same event.')}
        {benefit(Lock, 'Nothing is sent or shared', 'goen never messages your contacts or uploads them for others to see.')}
      </View>
    </Screen>
  );
}
