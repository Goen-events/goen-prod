import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Screen } from '@/components/Screen';
import { Txt } from '@/components/Txt';
import { Button } from '@/components/ui';
import { colors, redShadow } from '@/theme/tokens';

/** Verified (Figma 355:2146). Email path continues to Create password; others go to onboarding. */
export default function Verified() {
  const { via = 'email' } = useLocalSearchParams<{ via?: string }>();
  const next = () => (via === 'email' ? router.replace('/password') : router.replace('/name'));
  const copy =
    via === 'linkedin'
      ? 'We brought in your name and photo from LinkedIn. Check them on the next screen.'
      : via === 'google' || via === 'apple'
        ? 'Your account is ready. Let’s set up your profile.'
        : `Your ${via === 'phone' ? 'number' : 'email'} is confirmed.`;
  return (
    <Screen footer={<Button label="Continue" onPress={next} />} scroll={false}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
        <View style={[{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }, redShadow]}>
          <Check size={44} color={colors.white} strokeWidth={2.5} />
        </View>
        <Txt variant="title" align="center">
          You’re verified.
        </Txt>
        <Txt color={colors.muted} align="center" style={{ maxWidth: 300 }}>
          {copy}
        </Txt>
      </View>
    </Screen>
  );
}
