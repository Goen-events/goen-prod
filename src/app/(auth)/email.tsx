import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckCircle2, Mail } from 'lucide-react-native';
import { AuthHeader } from '@/components/AuthHeader';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button } from '@/components/ui';
import { validateEmail } from '@/features/profile/validate';
import { colors } from '@/theme/tokens';

/** Email entry with live validation (Figma 355:1553). */
export default function EmailEntry() {
  const { mode = 'signup' } = useLocalSearchParams<{ mode?: string }>();
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const ok = validateEmail(email);
  const next = () => ok && router.push({ pathname: mode === 'login' ? '/log-in-password' : '/password', params: { email: email.trim() } });
  const error = touched && email.length > 0 && !ok ? 'Enter a valid email, like you@example.com.' : null;

  return (
    <Screen
      header={<AuthHeader title={mode === 'login' ? 'Log in' : 'Sign up'} />}
      footer={<Button label="Continue" disabled={!ok} onPress={next} />}
    >
      <View style={{ gap: 8, marginTop: 28, marginBottom: 24 }}>
        <Txt variant="title">What’s your email?</Txt>
        <Txt color={colors.muted}>{mode === 'login' ? 'The one you signed up with.' : 'You’ll use it with a password to log in.'}</Txt>
      </View>
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        onBlur={() => setTouched(true)}
        onSubmitEditing={next}
        returnKeyType="next"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        placeholder="you@example.com"
        autoFocus
        error={error}
        focused
        left={<Mail size={18} color={colors.muted} />}
        right={ok ? <CheckCircle2 size={18} color={colors.green} /> : null}
      />
    </Screen>
  );
}
