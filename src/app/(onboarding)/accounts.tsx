import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Check, Lock, Mail, Plus, Upload } from 'lucide-react-native';
import { InstagramGlyph, LinkedInGlyph, XGlyph } from '@/components/PlatformIcon';
import { OnbHeader, StepIntro } from '@/components/OnbHeader';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card, Divider, IconTile } from '@/components/ui';
import { isLive, useGoen } from '@/data/store';
import { notify } from '@/features/dialog';
import { runImport } from '@/features/contacts/sync';
import { ONB } from '@/features/onboarding/flow';
import { colors } from '@/theme/tokens';

type Key = 'linkedin' | 'instagram' | 'email' | 'x';

/**
 * Onboarding 9 · Sign in to enrich (YOUR NETWORK 2/3). Read only.
 * Platform limits (see docs/v1-build-plan.md): LinkedIn sign-in gives your own name/photo only,
 * so contacts' LinkedIn profiles come from the Connections.csv export. Instagram only shares
 * Business/Creator accounts' own profile, so handles are linked to people by the user.
 */
export default function Accounts() {
  const { state, actions } = useGoen();
  const [on, setOn] = useState<Record<Key, boolean>>({ linkedin: false, instagram: state.connectors.find((c) => c.id === 'instagram')?.status === 'on', email: false, x: false });
  const [csv, setCsv] = useState<'idle' | 'busy' | 'done'>('idle');
  const count = Object.values(on).filter(Boolean).length;

  const toggle = (k: Key) => {
    setOn((s) => ({ ...s, [k]: !s[k] }));
    if (k === 'linkedin' || k === 'instagram') actions.setConnector(k, on[k] ? 'off' : 'on');
  };

  const importCsv = async () => {
    if (isLive(state)) return notify('LinkedIn import is coming soon', 'Uploading Connections.csv arrives in an upcoming update. Nothing was imported.');
    setCsv('busy');
    const res = await runImport('linkedin_csv');
    res.suggestions.forEach(({ forName, ...s }) => {
      const c = state.contacts.find((x) => x.name === forName);
      if (c) actions.addIdentity({ ...s, contactId: c.id });
    });
    setCsv('done');
  };

  const row = (k: Key, icon: React.ReactNode, title: string, body: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
      <IconTile size={40}>{icon}</IconTile>
      <View style={{ flex: 1 }}>
        <Txt variant="h3">{title}</Txt>
        <Txt variant="small">{body}</Txt>
      </View>
      <Pressable
        onPress={() => toggle(k)}
        style={{ height: 34, borderRadius: 999, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: on[k] ? colors.blush : colors.white, borderWidth: 1, borderColor: on[k] ? colors.blush : colors.tanSoft }}
      >
        {on[k] ? <Check size={14} color={colors.red} strokeWidth={2.6} /> : null}
        <Txt variant="small" weight={700} color={on[k] ? colors.red : colors.ink}>
          {on[k] ? 'Connected' : 'Sign in'}
        </Txt>
      </Pressable>
    </View>
  );

  return (
    <Screen
      header={<OnbHeader title="Accounts" right="Skip" {...ONB.accounts} onRight={() => router.push('/match')} />}
      footer={
        <>
          <Button label={count ? `Continue · ${count} connected` : 'Continue'} onPress={() => router.push('/match')} />
          <Button label="Skip for now" kind="ghost" size="md" onPress={() => router.push('/match')} />
        </>
      }
    >
      <StepIntro title="Fill in the gaps." body="Sign in where you already follow people. goen adds their roles, handles and photos to your contacts." />
      <Card padded={false} style={{ paddingHorizontal: 16 }}>
        {row('linkedin', <LinkedInGlyph />, 'LinkedIn', 'Your name, photo and role')}
        <Pressable onPress={importCsv} disabled={csv !== 'idle'} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.blushSoft, borderRadius: 14, padding: 12, marginBottom: 12 }}>
          <Upload size={16} color={colors.red} />
          <View style={{ flex: 1 }}>
            <Txt variant="small" weight={700} color={colors.ink}>
              {csv === 'done' ? 'Connections imported · review next' : csv === 'busy' ? 'Importing…' : 'Import your LinkedIn connections'}
            </Txt>
            <Txt variant="tiny">Download Connections.csv from LinkedIn settings, then upload it here.</Txt>
          </View>
          {csv === 'done' ? <Check size={16} color={colors.green} /> : null}
        </Pressable>
        <Divider />
        {row('instagram', <InstagramGlyph />, 'Instagram', 'Handles and profile photos')}
        <Divider />
        {row('email', <Mail size={18} color={colors.red} />, 'Gmail or Outlook', 'Email addresses and who you reply to')}
        <Divider />
        {row('x', <XGlyph />, 'X', 'Handles and bios')}
        <Divider />
        <Pressable onPress={() => router.push('/connectors/more')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
          <IconTile icon={Plus} size={40} tone="dashed" />
          <View style={{ flex: 1 }}>
            <Txt variant="h3" color={colors.red}>
              Add other
            </Txt>
            <Txt variant="small">TikTok, WeChat, Slack, GitHub and more.</Txt>
          </View>
        </Pressable>
      </Card>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, paddingHorizontal: 4 }}>
        <Lock size={14} color={colors.muted} style={{ marginTop: 2 }} />
        <Txt variant="small" style={{ flex: 1 }}>
          Read only. goen never posts, follows or messages anyone for you.
        </Txt>
      </View>
    </Screen>
  );
}
