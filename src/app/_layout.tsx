import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppText, Button } from '@/components';
import { useAuthStore } from '@/stores/auth';
import { useConfigStore } from '@/stores/config';
import { colors, spacing } from '@/theme';

export default function RootLayout() {
  const { initialized, session, localMode, init } = useAuthStore();
  const { loaded, vehicles, ruleSets, load } = useConfigStore();
  const [error, setError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    Promise.all([init(), load()]).catch((e: unknown) => setError(String(e)));
  }, [init, load, attempt]);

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

  if (!initialized || !loaded) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  const signedIn = localMode || session !== null;
  const configured = vehicles.some((v) => v.isActive) && ruleSets.some((r) => r.isActive);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !configured}>
          <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && configured}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="offer/[id]" options={{ title: 'Oferta' }} />
          <Stack.Screen name="vehicles/[id]" options={{ title: 'Veículo' }} />
          <Stack.Screen name="rule-sets/[id]" options={{ title: 'Regras' }} />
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
