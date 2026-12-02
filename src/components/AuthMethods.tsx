import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Apple, Mail, Smartphone, type LucideProps } from 'lucide-react-native';
import { GoogleGlyph, LinkedInGlyph } from './PlatformIcon';
import { Txt } from './Txt';
import { Button } from './ui';
import { useGoen } from '@/data/store';
import { colors } from '@/theme/tokens';

/**
 * Sign up methods (Figma 355:1948). Social sign-in goes through Supabase Auth in Phase 2.
 * LinkedIn uses "Sign in with LinkedIn (OpenID Connect)": it gives name, email and photo,
 * which prefill About you. It does not give connections.
 */
export function AuthMethods({ mode }: { mode: 'signup' | 'login' }) {
  const { actions } = useGoen();
  const verb = mode === 'signup' ? 'Sign up' : 'Log in';
  const social = (method: 'google' | 'linkedin' | 'apple') => {
    actions.signIn(method);
    if (mode === 'login') {
      actions.finishOnboarding();
      router.replace('/today');
    } else {
      if (method === 'linkedin') actions.updateProfile({ firstName: 'Mia', lastName: 'Casey', email: 'mia@goen.me' });
      router.replace({ pathname: '/verified', params: { via: method } });
    }
  };
  return (
    <View style={{ gap: 12 }}>
      <Button label={`${verb} with email`} icon={Mail} onPress={() => router.push({ pathname: '/email', params: { mode } })} />
      <Button label={`${verb} with phone`} icon={Smartphone} kind="secondary" onPress={() => router.push({ pathname: '/phone', params: { mode } })} />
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
