import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useGoen } from '@/data/store';
import { colors } from '@/theme/tokens';

export default function Index() {
  const { state } = useGoen();
  if (!state.ready)
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.red} />
      </View>
    );
  if (!state.session.signedIn) return <Redirect href="/welcome" />;
  if (!state.session.onboarded) return <Redirect href="/name" />;
  return <Redirect href="/today" />;
}
