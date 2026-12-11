import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Apple, Mail, Smartphone, type LucideProps } from 'lucide-react-native';
import { GoogleGlyph, LinkedInGlyph } from './PlatformIcon';
import { Txt } from './Txt';
import { Button } from './ui';
import { logInWithProvider } from '@/features/auth';
import { notify } from '@/features/dialog';
import { colors } from '@/theme/tokens';

/**
 * Sign up methods (Figma 355:1948). Email + password works now. Google, LinkedIn and Apple go
 * through Supabase Auth once each provider is switched on in the Supabase dashboard.
 * LinkedIn uses "Sign in with LinkedIn (OpenID Connect)": it gives name, email and photo,
 * which prefill About you. It does not give connections. Phone needs Twilio (coming soon).
 */
export function AuthMethods({ mode }: { mode: 'signup' | 'login' }) {
  const verb = mode === 'signup' ? 'Sign up' : 'Log in';
  const social = async (method: 'google' | 'linkedin' | 'apple') => {
    const r = await logInWithProvider(method);
    if (!r.ok) notify(`${verb} with ${method === 'linkedin' ? 'LinkedIn' : method === 'google' ? 'Google' : 'Apple'}`, r.error);
  };
  return (
    <View style={{ gap: 12 }}>
      <Button label={`${verb} with email`} icon={Mail} onPress={() => router.push({ pathname: '/email', params: { mode } })} />
      <Button label={`${verb} with phone`} icon={Smartphone} kind="secondary" onPress={() => notify('Phone sign-in is coming soon', 'Use email for now. Your number can go on your card as a WhatsApp link.')} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.tanSoft }} />
        <Txt variant="tiny">or continue with</Txt>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.tanSoft }} />
      </View>
      <Button label={`${verb} with Google`} icon={GoogleIcon} kind="secondary" onPress={() => social('google')} />
      <Pressable
        accessibilityRole="button"
        onPress={() => social('linkedin')}
        style={({ pressed }) => ({ height: 56, borderRadius: 999, borderWidth: 1, borderColor: colors.tanSoft, backgroundColor: colors.white, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
      >
        <LinkedInGlyph color={colors.ink} />
        <Txt variant="bodyStrong">{verb} with LinkedIn</Txt>
      </Pressable>
      <Button label={`${verb} with Apple`} icon={Apple} kind="secondary" onPress={() => social('apple')} />
    </View>
  );
}

function GoogleIcon({ size, color }: LucideProps) {
  return <GoogleGlyph size={Number(size ?? 18)} color={typeof color === 'string' ? color : undefined} />;
}
