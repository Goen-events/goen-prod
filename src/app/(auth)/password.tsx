import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Check, Circle, Eye, EyeOff } from 'lucide-react-native';
import { AuthHeader } from '@/components/AuthHeader';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button } from '@/components/ui';
import { passwordRules } from '@/features/profile/validate';
import { colors } from '@/theme/tokens';

/** Create password (Figma 355:1899). Email path only. Live rule checklist. */
export default function CreatePassword() {
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const rules = passwordRules(pw);
  const allOk = rules.every((r) => r.ok);
  const mismatch = confirm.length > 0 && confirm !== pw;
  const Eyecon = show ? EyeOff : Eye;

  return (
    <Screen header={<AuthHeader title="Create password" />} footer={<Button label="Continue" disabled={!allOk || confirm !== pw} onPress={() => router.replace('/name')} />}>
      <View style={{ gap: 8, marginTop: 28, marginBottom: 24 }}>
        <Txt variant="title">Create a password</Txt>
        <Txt color={colors.muted}>You’ll use it with your email to log in.</Txt>
      </View>
      <View style={{ gap: 18 }}>
        <Field
          label="Password"
          value={pw}
          onChangeText={setPw}
          secureTextEntry={!show}
          autoComplete="new-password"
          textContentType="newPassword"
          autoFocus
          right={
            <Pressable onPress={() => setShow((s) => !s)} hitSlop={10} accessibilityLabel={show ? 'Hide password' : 'Show password'}>
              <Eyecon size={18} color={colors.muted} />
            </Pressable>
          }
        />
        <View style={{ gap: 8 }}>
          {rules.map((r) => (
            <View key={r.label} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              {r.ok ? <Check size={16} color={colors.green} strokeWidth={2.6} /> : <Circle size={16} color={colors.tan} />}
              <Txt variant="small" color={r.ok ? colors.ink : colors.muted} weight={r.ok ? 600 : 500}>
                {r.label}
              </Txt>
            </View>
          ))}
        </View>
        <Field label="Confirm password" value={confirm} onChangeText={setConfirm} secureTextEntry={!show} autoComplete="new-password" error={mismatch ? 'Passwords don’t match yet.' : null} />
      </View>
    </Screen>
  );
}
