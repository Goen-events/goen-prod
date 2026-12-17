import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Check, Circle } from 'lucide-react-native';
import { AuthHeader } from '@/components/AuthHeader';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button } from '@/components/ui';
import { useGoen } from '@/data/store';
import { clearRecoveryLink, recoveryLink, supabase } from '@/data/supabase';
import { passwordRules } from '@/features/profile/validate';
import { colors } from '@/theme/tokens';

/** Opened from the "reset your password" email: the link signs the user in, then they choose a new password. */
export default function NewPassword() {
  const { state } = useGoen();
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const rules = passwordRules(pw);
  const ok = rules.every((r) => r.ok) && pw === confirm;

  const save = async () => {
    setBusy(true);
    setFailed(null);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setFailed(/session/i.test(error.message) ? 'This reset link has expired. Go back and ask for a new one.' : error.message);
    clearRecoveryLink();
    router.replace('/');
  };

  const leave = () => {
    clearRecoveryLink();
    router.replace('/welcome');
  };

  // The link failed (expired or already used), or it never signed anyone in.
  const linkError = recoveryLink()?.error ?? (state.ready && !state.session.signedIn ? 'This reset link has expired or was already used. Ask for a new one.' : null);
  if (linkError)
    return (
      <Screen header={<AuthHeader left="Close" title="New password" onLeft={leave} />} footer={<Button label="Back to log in" onPress={() => { clearRecoveryLink(); router.replace('/log-in'); }} />}>
        <View style={{ gap: 8, marginTop: 28 }}>
          <Txt variant="title">Link expired</Txt>
          <Txt color={colors.muted}>{linkError} On the log-in screen, enter your email, then tap “Forgot your password?”.</Txt>
        </View>
      </Screen>
    );

  return (
    <Screen header={<AuthHeader left="Cancel" title="New password" onLeft={leave} />} footer={<Button label={busy ? 'Saving…' : 'Save new password'} disabled={!ok || busy || !state.ready} onPress={save} />}>
      <View style={{ gap: 8, marginTop: 28, marginBottom: 24 }}>
        <Txt variant="title">Choose a new password</Txt>
        <Txt color={colors.muted}>You’ll use it with your email from now on.</Txt>
      </View>
      <View style={{ gap: 18 }}>
        <Field label="New password" value={pw} onChangeText={setPw} secureTextEntry autoComplete="new-password" autoFocus />
        <View style={{ gap: 8 }}>
          {rules.map((r) => (
            <View key={r.label} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              {r.ok ? <Check size={16} color={colors.green} strokeWidth={2.6} /> : <Circle size={16} color={colors.tan} />}
              <Txt variant="small" color={r.ok ? colors.ink : colors.muted}>
                {r.label}
              </Txt>
            </View>
          ))}
        </View>
        <Field label="Confirm password" value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" error={confirm && confirm !== pw ? 'Passwords don’t match yet.' : failed} />
      </View>
    </Screen>
  );
}
