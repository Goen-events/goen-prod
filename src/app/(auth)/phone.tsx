import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import { AuthHeader } from '@/components/AuthHeader';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button, Card } from '@/components/ui';
import { colors, radius } from '@/theme/tokens';

const COUNTRIES = [
  { code: '+61', name: 'Australia', flag: '🇦🇺' },
  { code: '+64', name: 'New Zealand', flag: '🇳🇿' },
  { code: '+65', name: 'Singapore', flag: '🇸🇬' },
  { code: '+44', name: 'United Kingdom', flag: '🇬🇧' },
  { code: '+1', name: 'United States', flag: '🇺🇸' },
];

/** Phone entry (Figma 355:1463): country code picker plus mobile number. OTP via Supabase + Twilio in Phase 2. */
export default function PhoneEntry() {
  const { mode = 'signup' } = useLocalSearchParams<{ mode?: string }>();
  const [country, setCountry] = useState(COUNTRIES[0]);
  const [open, setOpen] = useState(false);
  const [num, setNum] = useState('');
  const digits = num.replace(/\D/g, '');
  const ok = digits.length >= 8 && digits.length <= 11;

  return (
    <Screen
      header={<AuthHeader title={mode === 'login' ? 'Log in' : 'Sign up'} />}
      footer={
        <>
          <Button label="Send verification code" disabled={!ok} onPress={() => router.push({ pathname: '/verify', params: { via: 'phone', to: `${country.code} ${num.trim()}`, mode } })} />
          <Txt variant="tiny" align="center">
            We’ll text you a code. Message and data rates may apply.
          </Txt>
        </>
      }
    >
      <View style={{ gap: 8, marginTop: 28, marginBottom: 24 }}>
        <Txt variant="title">What’s your number?</Txt>
        <Txt color={colors.muted}>Use your mobile. It becomes your WhatsApp link too, if you want.</Txt>
      </View>
      <Txt variant="label" style={{ marginBottom: 8 }}>
        Mobile number
      </Txt>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable
          onPress={() => setOpen((o) => !o)}
          style={{ height: 54, borderRadius: radius.md, borderWidth: 1, borderColor: open ? colors.red : colors.tanSoft, backgroundColor: colors.white, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}
        >
          <Txt>{country.flag}</Txt>
          <Txt weight={600}>{country.code}</Txt>
          <ChevronDown size={16} color={colors.muted} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Field value={num} onChangeText={setNum} keyboardType="phone-pad" placeholder="400 000 000" autoComplete="tel" autoFocus />
        </View>
      </View>
      {open ? (
        <Card style={{ marginTop: 8 }} padded={false}>
          {COUNTRIES.map((c) => (
            <Pressable
              key={c.code}
              onPress={() => {
                setCountry(c);
                setOpen(false);
              }}
              style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 12, alignItems: 'center' }}
            >
              <Txt>{c.flag}</Txt>
              <Txt weight={600} style={{ flex: 1 }}>
                {c.name}
              </Txt>
              <Txt variant="small">{c.code}</Txt>
            </Pressable>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
