import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { AuthHeader } from '@/components/AuthHeader';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { colors } from '@/theme/tokens';
import { AuthMethods } from '@/components/AuthMethods';

/** Log in reuses the email/phone and code screens, then lands on Today. */
export default function LogIn() {
  return (
    <Screen
      header={<AuthHeader left="Cancel" />}
      footer={
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
          <Txt variant="small">New to goen?</Txt>
          <Pressable onPress={() => router.replace('/sign-up')}>
            <Txt variant="small" weight={800} color={colors.ink}>
              Create an account
            </Txt>
          </Pressable>
        </View>
      }
    >
      <View style={{ gap: 8, marginTop: 28, marginBottom: 24 }}>
        <Txt variant="title">Welcome back</Txt>
        <Txt color={colors.muted}>Log in the way you signed up.</Txt>
      </View>
      <AuthMethods mode="login" />
    </Screen>
  );
}
