import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Screen } from '@/components/Screen';
import { Logo } from '@/components/Logo';
import { Txt } from '@/components/Txt';
import { Button } from '@/components/ui';
import { images } from '@/data/seed';
import { useGoen } from '@/data/store';
import { colors } from '@/theme/tokens';

export default function Welcome() {
  const { actions } = useGoen();
  return (
    <Screen
      footer={
        <>
          <Button label="Create an account" onPress={() => router.push('/sign-up')} />
          <Button label="I already have an account" kind="secondary" onPress={() => router.push('/log-in')} />
          <Pressable
            onPress={() => {
              actions.startDemo();
              router.replace('/today');
            }}
            style={{ alignItems: 'center', paddingTop: 4 }}
          >
            <Txt variant="small" weight={700} color={colors.muted}>
              Look around with sample data first
            </Txt>
          </Pressable>
        </>
      }
    >
      <View style={{ marginTop: 24, gap: 24 }}>
        <Logo />
        <Image
          source={images.welcome}
          contentFit="cover"
          contentPosition="top"
          style={{ width: '100%', aspectRatio: 342 / 300, borderRadius: 24, boxShadow: '0px 12px 30px rgba(31,30,27,0.12)' }}
          accessibilityLabel="Two people at a cafe sharing a goen card"
        />
        <View style={{ gap: 10 }}>
          <Txt variant="title">Make every hello count.</Txt>
          <Txt color={colors.muted}>Share your card in one tap. goen remembers who you met and reminds you to follow up.</Txt>
        </View>
      </View>
    </Screen>
  );
}
