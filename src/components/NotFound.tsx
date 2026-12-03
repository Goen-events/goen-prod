import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from './Screen';
import { Txt } from './Txt';
import { Button } from './ui';
import { colors } from '@/theme/tokens';

/** Shown when a route's id isn't in the store (e.g. after a web refresh of mock data). */
export function NotFound({ title = 'We couldn’t find that', body = 'It may have been removed, or the link is out of date.', publicPage }: { title?: string; body?: string; publicPage?: boolean }) {
  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 10, marginTop: 120 }}>
        <Txt variant="h2" align="center">
          {title}
        </Txt>
        <Txt align="center" color={colors.muted}>
          {body}
        </Txt>
        {publicPage ? null : (
          <View style={{ marginTop: 16, alignSelf: 'stretch' }}>
            <Button label={router.canGoBack() ? 'Go back' : 'Go to Today'} kind="secondary" onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))} />
          </View>
        )}
      </View>
    </Screen>
  );
}
