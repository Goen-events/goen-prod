import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, Stack, SplashScreen, useSegments } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/manrope';
import { GoenProvider, useGoen } from '@/data/store';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Pages anyone can open without an account. */
const PUBLIC = new Set(['', 'welcome', '(auth)', 'c', 't', '[slug]']);

/** Signed-out visitors only reach welcome, sign-up/log-in and the public card / pick-a-time pages. */
function AuthGate({ children }: { children: ReactNode }) {
  const { state } = useGoen();
  const segments = useSegments() as string[];
  const first = segments[0] ?? '';
  const blocked = state.ready && !state.session.signedIn && !PUBLIC.has(first);
  useEffect(() => {
    if (blocked) router.replace('/welcome');
  }, [blocked]);
  if (!state.ready && !PUBLIC.has(first)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.red} />
      </View>
    );
  }
  return children;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: colors.cream }} />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <GoenProvider>
          <AuthGate>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.cream }, animation: 'slide_from_right' }}>
            {/* Editors open as a page sheet over the current screen, which scales back behind it (iOS). */}
            <Stack.Screen name="checkin/note" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="person/new" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="propose/calendar" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="cards/share" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="scan/index" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
            <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          </Stack>
          </AuthGate>
        </GoenProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
