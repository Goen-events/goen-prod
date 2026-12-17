import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View, type TextInputInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AlertCircle } from 'lucide-react-native';
import { AuthHeader } from '@/components/AuthHeader';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button } from '@/components/ui';
import { resendSignupCode, verifySignupCode } from '@/features/auth';
import { notify } from '@/features/dialog';
import { colors, fonts } from '@/theme/tokens';

/**
 * Verify code (Figma 355:1417): six boxes, error state, resend countdown, "Use a different email".
 * Shown when Supabase asks new accounts to confirm their email. Tapping the link in the
 * email works too: the session then appears and the app moves on by itself.
 */
export default function Verify() {
  const { via = 'email', to = '' } = useLocalSearchParams<{ via?: string; to?: string }>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [left, setLeft] = useState(30);
  const input = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const submit = async (value = code) => {
    if (busy || value.length < 6) return;
    setBusy(true);
    const r = await verifySignupCode(to, value);
    setBusy(false);
    if (!r.ok) {
      setError(true);
      setMessage(r.error);
      return;
    }
    router.replace({ pathname: '/verified', params: { via } });
  };

  return (
    <Screen
      header={<AuthHeader title="Verify" />}
      footer={<Button label={busy ? 'Checking…' : 'Verify code'} disabled={code.length < 6 || busy} onPress={() => submit()} />}
    >
      <View style={{ gap: 8, marginTop: 28, marginBottom: 28 }}>
        <Txt variant="title">{via === 'phone' ? 'Check your messages' : 'Check your email'}</Txt>
        <Txt color={colors.muted}>
          Enter the 6-digit code sent to {to || 'you'}, or tap the link in that email.
        </Txt>
      </View>
      <Pressable onPress={() => input.current?.focus()} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        {Array.from({ length: 6 }).map((_, i) => {
          const ch = code[i];
          const active = i === code.length;
          return (
            <View
              key={i}
              style={{
                flex: 1,
                aspectRatio: 0.82,
                maxWidth: 56,
                borderRadius: 14,
                borderWidth: 1.5,
                borderColor: error ? colors.red : active ? colors.ink : ch ? colors.tan : colors.tanSoft,
                backgroundColor: colors.white,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Txt variant="h1">{ch ?? ''}</Txt>
            </View>
          );
        })}
      </Pressable>
      <TextInput
        ref={input}
        value={code}
        onChangeText={(t) => {
          setError(false);
          const next = t.replace(/\D/g, '').slice(0, 6);
          setCode(next);
          // Pasted or autofilled codes submit by themselves.
          if (next.length === 6 && code.length < 6) submit(next);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoFocus
        maxLength={6}
        accessibilityLabel="Verification code"
        style={{ position: 'absolute', opacity: 0, height: 1, width: 1, fontFamily: fonts[500] }}
      />
      {error ? (
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', marginTop: 16 }}>
          <AlertCircle size={16} color={colors.red} />
          <Txt variant="small" weight={700} color={colors.ink}>
            {message && /expired/i.test(message)
              ? 'That code has expired. Tap “Resend code” for a new one.'
              : message && !/invalid/i.test(message)
                ? message
                : 'That code doesn’t match. Try again.'}
          </Txt>
        </View>
      ) : null}
      <View style={{ alignItems: 'center', gap: 18, marginTop: 28 }}>
        {left > 0 ? (
          <Txt variant="small">Resend code in 0:{String(left).padStart(2, '0')}</Txt>
        ) : (
          <Pressable
            onPress={async () => {
              setLeft(30);
              setCode('');
              setError(false);
              try {
                await resendSignupCode(to);
                notify('New code sent', `Check ${to} for a fresh 6-digit code.`);
              } catch (e) {
                notify('Couldn’t resend the code', (e as Error).message);
              }
            }}
          >
            <Txt variant="small" weight={800} color={colors.red}>
              Resend code
            </Txt>
          </Pressable>
        )}
        <Pressable onPress={() => router.back()}>
          <Txt variant="small" weight={800} color={colors.ink}>
            {via === 'phone' ? 'Use a different number' : 'Use a different email'}
          </Txt>
        </Pressable>
      </View>
    </Screen>
  );
}
