import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_700Bold_Italic,
  useFonts,
} from '@expo-google-fonts/poppins';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppHeader, AppText, Button } from '@/components';
import { useAuthStore } from '@/stores/auth';
import { useConfigStore } from '@/stores/config';
import { usePreferencesStore } from '@/stores/preferences';
import { colors, spacing } from '@/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { initialized, session, localMode, init } = useAuthStore();
  const { loaded, vehicles, ruleSets, load } = useConfigStore();
  const loadPreferences = usePreferencesStore((s) => s.load);
  const preferencesLoaded = usePreferencesStore((s) => s.loaded);
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_700Bold_Italic,
  });
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    Promise.all([init(), load(), loadPreferences()]).catch((e: unknown) => setError(String(e)));
  }, [init, load, loadPreferences, attempt]);

  // Sem a fonte o app segue com a do sistema; não trava o motorista.
  const ready = initialized && loaded && preferencesLoaded && (fontsLoaded || fontError !== null);

  useEffect(() => {
    if (ready || error) void SplashScreen.hideAsync();
  }, [ready, error]);

  const retry = () => {
    setError(null);
    setAttempt((n) => n + 1);
  };

  if (error) {
    return (
      <View style={styles.center}>
        <AppText variant="subtitle">Não foi possível abrir os dados do app.</AppText>
        <AppText muted>{error}</AppText>
        <Button title="Tentar de novo" onPress={retry} />
      </View>
    );
  }

  if (!ready) return null;

  const signedIn = localMode || session !== null;
  const configured = vehicles.some((v) => v.isActive) && ruleSets.some((r) => r.isActive);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          header: () => <AppHeader />,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !configured}>
          <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && configured}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="offer/[id]" />
          <Stack.Screen name="vehicles/[id]" />
          <Stack.Screen name="rule-sets/[id]" />
        </Stack.Protected>
      </Stack>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
});
