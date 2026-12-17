import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Bell, ChevronLeft, ChevronRight, CreditCard, Eye, Link2, LogOut, Plug, Shield } from 'lucide-react-native';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Avatar, Card, Chip, Divider, IconButton, Row, Toggle } from '@/components/ui';
import { formatWheel, TimeWheel } from '@/components/WheelPicker';
import { config } from '@/config';
import { useGoen } from '@/data/store';
import { choose } from '@/features/dialog';
import { colors } from '@/theme/tokens';

const chev = <ChevronRight size={18} color={colors.tan} />;

/** 16 · Profile and settings: stats, edit, cards, morning reminders, connected apps, privacy, log out. */
export default function ProfileScreen() {
  const { state, actions } = useGoen();
  const { profile: p, settings } = state;
  const [pickTime, setPickTime] = useState(false);
  const name = `${p.firstName} ${p.lastName}`.trim();
  const reminders = state.reminders.filter((r) => r.status === 'open').length;
  const on = state.connectors.filter((c) => c.status === 'on').length + state.addedApps.length;

  const stat = (n: number, label: string) => (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Txt variant="h1">{n}</Txt>
      <Txt variant="tiny">{label}</Txt>
    </View>
  );

  return (
    <Screen>
      <View style={{ marginTop: 12 }}>
        <IconButton icon={ChevronLeft} label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))} />
      </View>
      <View style={{ alignItems: 'center', gap: 6, marginTop: 4 }}>
        <Avatar name={name} size={88} solid photo={p.useInitials ? null : p.photo} />
        <Txt variant="h1" style={{ marginTop: 10 }}>
          {name}
        </Txt>
        <Txt variant="small">{[p.headline, p.city].filter(Boolean).join(' · ')}</Txt>
        <Txt variant="small" weight={700} color={colors.red}>
          {config.cardHost}/{p.handle}
        </Txt>
      </View>
      <Card style={{ flexDirection: 'row', marginTop: 18 }}>
        {stat(state.contacts.length, 'People')}
        {stat(state.cards.length, 'Cards')}
        {stat(reminders, 'Reminders')}
      </Card>

      <Card padded={false} style={{ marginTop: 14, paddingHorizontal: 16 }}>
        <Row icon={Eye} title="Edit profile" subtitle="Name, story, photo, city" right={chev} onPress={() => router.push('/profile/edit')} divider />
        <Row icon={Link2} title="Your links" subtitle={`${p.links.filter((l) => !l.hidden).length} showing`} right={chev} onPress={() => router.push('/profile/links')} divider />
        <Row icon={CreditCard} title="My cards" subtitle={state.cards.map((c) => c.name).join(', ')} right={chev} onPress={() => router.push('/cards')} />
      </Card>

      <Card padded={false} style={{ marginTop: 14, paddingHorizontal: 16 }}>
        <Row icon={Bell} title="Morning reminders" subtitle={settings.morningReminders ? `Every day at ${formatWheel(settings.morningTime)} · up to ${config.maxNudgesPerDay}` : 'Off'} right={<Toggle value={settings.morningReminders} onChange={(v) => actions.updateSettings({ morningReminders: v })} />} divider={settings.morningReminders} />
        {settings.morningReminders ? (
          <>
            <Row title="Time" right={<Txt weight={700} color={colors.red}>{pickTime ? 'Done' : formatWheel(settings.morningTime)}</Txt>} onPress={() => setPickTime((v) => !v)} />
            {pickTime ? <TimeWheel value={settings.morningTime} onChange={(v) => actions.updateSettings({ morningTime: v })} /> : null}
          </>
        ) : null}
      </Card>

      <Card padded={false} style={{ marginTop: 14, paddingHorizontal: 16 }}>
        <Row icon={Plug} title="Connected apps" subtitle={`${on} on`} right={chev} onPress={() => router.push('/connectors')} />
      </Card>

      <Card style={{ marginTop: 14, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Shield size={18} color={colors.red} />
          <Txt variant="h3">Privacy</Txt>
        </View>
        <Txt variant="small">Show me to people at events I join</Txt>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {(['ask', 'always', 'never'] as const).map((v) => (
            <Chip key={v} small label={{ ask: 'Ask each event', always: 'Always', never: 'Never' }[v]} selected={settings.visibleAtEvents === v} onPress={() => actions.updateSettings({ visibleAtEvents: v })} />
          ))}
        </View>
        <Divider />
        <Txt variant="tiny">Your notes and reminders are private to your account. They are never shown on your card, to people you meet, or to event hosts.</Txt>
      </Card>

      <Card padded={false} style={{ marginTop: 14, marginBottom: 12, paddingHorizontal: 16 }}>
        <Row
          icon={LogOut}
          title="Log out"
          titleColor={colors.red}
          onPress={() =>
            choose('Log out of goen?', [
              {
                text: 'Log out',
                style: 'destructive',
                onPress: () => {
                  actions.signOut();
                  router.replace('/welcome');
                },
              },
              { text: 'Cancel', style: 'cancel' },
            ])
          }
        />
      </Card>
    </Screen>
  );
}
