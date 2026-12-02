import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { MessageCircle, Sparkle } from 'lucide-react-native';
import { OnbHeader, StepIntro } from '@/components/OnbHeader';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Badge, Button, Card, Divider, IconTile, Toggle, type Icon } from '@/components/ui';
import { formatWheel, TimeWheel } from '@/components/WheelPicker';
import { config } from '@/config';
import { useGoen } from '@/data/store';
import { ONB } from '@/features/onboarding/flow';
import { colors } from '@/theme/tokens';

/**
 * 11 · Set up assistant (PROFILE SETUP 7/7). v1: the assistant lives in the app.
 * The WhatsApp assistant is on the canvas but is future state (no WhatsApp Business bot in v1),
 * so it shows as "Soon" and can't be picked.
 */
export default function Setup() {
  const { state, actions } = useGoen();
  const s = state.settings;
  const option = (key: 'whatsapp' | 'app', title: string, body: string, icon: Icon, badge?: string, disabled?: boolean) => {
    const on = s.assistantChannel === key;
    return (
      <Pressable
        disabled={disabled}
        onPress={() => actions.updateSettings({ assistantChannel: key })}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 22, backgroundColor: colors.white, borderWidth: 1.5, borderColor: on ? colors.red : colors.white, opacity: disabled ? 0.6 : 1, boxShadow: '0px 1px 2px rgba(31,30,27,0.04), 0px 8px 24px rgba(31,30,27,0.06)' }}
      >
        <IconTile icon={icon} size={44} tone={on ? 'red' : 'blush'} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="h3">{title}</Txt>
          <Txt variant="small">{body}</Txt>
        </View>
        {badge ? <Badge label={badge} tone="blush" /> : null}
      </Pressable>
    );
  };

  return (
    <Screen
      header={<OnbHeader title="Your assistant" right="Skip" {...ONB.setup} onRight={() => router.push('/contacts')} />}
      footer={
        <>
          <Button label="Continue" onPress={() => router.push('/contacts')} />
          <Txt variant="tiny" align="center">
            goen only reads what you tell it.
          </Txt>
        </>
      }
    >
      <StepIntro title="Now meet your assistant." body="After you meet someone, tell goen what mattered. It keeps the context and reminds you to follow up." />
      <View style={{ gap: 12 }}>
        {option('app', 'In the goen app', 'Type or talk from the assistant tab.', Sparkle, 'BEST')}
        {option('whatsapp', 'Use it on WhatsApp', 'Send a voice note between conversations.', MessageCircle, 'SOON', !config.flags.whatsappAssistant)}
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt variant="h3">Morning reminders</Txt>
              <Txt variant="small">One message a day. Never more.</Txt>
            </View>
            <Toggle value={s.morningReminders} onChange={(v) => actions.updateSettings({ morningReminders: v })} />
          </View>
          {s.morningReminders ? (
            <>
              <Divider />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Txt weight={600}>Send at</Txt>
                <Badge label={formatWheel(s.morningTime)} tone="blush" />
              </View>
              <TimeWheel value={s.morningTime} onChange={(t) => actions.updateSettings({ morningTime: t })} />
            </>
          ) : null}
        </Card>
      </View>
    </Screen>
  );
}
