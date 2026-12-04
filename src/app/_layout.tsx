import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_700Bold_Italic,
  useFonts,
} from '@expo-google-fonts/poppins';
import { BlurTargetView } from 'expo-blur';
import { DarkTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppBackground, AppText, Button, GlassHeader, GlassTabBar } from '@/components';
import { useAuthStore } from '@/stores/auth';
import { useConfigStore } from '@/stores/config';
import { usePreferencesStore } from '@/stores/preferences';
import { colors, spacing } from '@/theme';

void SplashScreen.preventAutoHideAsync();

const BlurTarget = Platform.OS === 'android' && Platform.Version < 31 ? View : BlurTargetView;

const navigationTheme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: 'transparent',
    card: 'transparent',
    primary: colors.primary,
    text: colors.text,
    border: colors.border,
  },
};

const stackOptions = {
  headerShown: false,
  animation: 'fade',
  contentStyle: { backgroundColor: 'transparent' },
} as const;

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
  const blurTarget = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    Promise.all([init(), load(), loadPreferences()]).catch((e: unknown) => setError(String(e)));
  }, [init, load, loadPreferences, attempt]);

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
      <ThemeProvider value={navigationTheme}>
        <StatusBar style="light" />
        <View style={styles.root}>
          <BlurTarget ref={blurTarget} style={StyleSheet.absoluteFill}>
            <AppBackground />
            <Stack screenOptions={stackOptions}>
              <Stack.Protected guard={!signedIn}>
                <Stack.Screen name="(auth)" />
              </Stack.Protected>
              <Stack.Protected guard={signedIn && !configured}>
                <Stack.Screen name="(onboarding)" />
              </Stack.Protected>
              <Stack.Protected guard={signedIn && configured}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="offer/[id]" />
                <Stack.Screen name="vehicles/[id]" />
                <Stack.Screen name="rule-sets/[id]" />
                <Stack.Screen name="realtime" />
              </Stack.Protected>
            </Stack>
          </BlurTarget>
          <GlassHeader target={blurTarget} />
          <GlassTabBar target={blurTarget} />
        </View>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
});
