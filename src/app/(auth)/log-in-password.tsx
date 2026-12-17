import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import { AuthHeader } from '@/components/AuthHeader';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button } from '@/components/ui';
import { logInWithEmail, resendSignupCode, sendPasswordReset } from '@/features/auth';
import { notify } from '@/features/dialog';
import { colors } from '@/theme/tokens';

/** Log in with email + password. The store loads the account; `/` then routes to Today or onboarding. */
export default function LogInPassword() {
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const Eyecon = show ? EyeOff : Eye;

  const logIn = async () => {
    setBusy(true);
    setFailed(null);
    const r = await logInWithEmail(email, pw);
    setBusy(false);
    if (!r.ok) {
      // Signed up but never confirmed: send a fresh code and take them to enter it.
      if (/confirm your email/i.test(r.error)) {
        await resendSignupCode(email).catch(() => {});
        return router.push({ pathname: '/verify', params: { via: 'email', to: email } });
      }
      return setFailed(r.error);
    }
    router.replace('/');
  };

  const [sending, setSending] = useState(false);
  const forgot = async () => {
    if (sending || !email) return;
    setSending(true);
    const r = await sendPasswordReset(email);
    setSending(false);
    notify(r.ok ? 'Check your email' : 'Couldn’t send the reset email', r.ok ? `We sent a link to ${email} to set a new password.` : r.error);
  };

  return (
    <Screen header={<AuthHeader title="Log in" />} footer={<Button label={busy ? 'Logging in…' : 'Log in'} disabled={!pw || busy || !email} onPress={logIn} />}>
      <View style={{ gap: 8, marginTop: 28, marginBottom: 24 }}>
        <Txt variant="title">Enter your password</Txt>
        <Txt color={colors.muted}>For {email}.</Txt>
      </View>
      <Field
        label="Password"
        value={pw}
        onChangeText={(t) => {
          setPw(t);
          setFailed(null);
        }}
        onSubmitEditing={() => pw && logIn()}
        secureTextEntry={!show}
        autoComplete="current-password"
        textContentType="password"
        autoFocus
        error={failed}
        right={
          <Pressable onPress={() => setShow((s) => !s)} hitSlop={10} accessibilityLabel={show ? 'Hide password' : 'Show password'}>
            <Eyecon size={18} color={colors.muted} />
          </Pressable>
        }
      />
      <Pressable onPress={forgot} disabled={sending} hitSlop={10} accessibilityRole="button" style={{ marginTop: 18, alignSelf: 'flex-start' }}>
        <Txt variant="small" weight={800} color={sending ? colors.muted : colors.ink}>
          {sending ? 'Sending reset link…' : 'Forgot your password?'}
        </Txt>
      </Pressable>
    </Screen>
  );
}
