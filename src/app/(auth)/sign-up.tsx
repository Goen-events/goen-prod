import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { AuthHeader } from '@/components/AuthHeader';
import { AuthMethods } from '@/components/AuthMethods';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { colors } from '@/theme/tokens';

export default function SignUp() {
  return (
    <Screen
      header={<AuthHeader left="Cancel" />}
      footer={
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
          <Txt variant="small">Already have an account?</Txt>
          <Pressable onPress={() => router.replace('/log-in')}>
            <Txt variant="small" weight={800} color={colors.ink}>
              Log in
            </Txt>
          </Pressable>
        </View>
      }
    >
      <View style={{ gap: 8, marginTop: 28, marginBottom: 24 }}>
        <Txt variant="title">Create your account</Txt>
        <Txt color={colors.muted}>Choose how you’d like to join. You can change your sign-in method later.</Txt>
      </View>
      <AuthMethods mode="signup" />
      <Txt variant="tiny" align="center" style={{ marginTop: 20 }}>
        By continuing, you agree to goen’s Terms and Privacy Policy.
      </Txt>
    </Screen>
  );
}
