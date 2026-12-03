import { Stack } from 'expo-router';

import { AppHeader } from '@/components';
import { useConfigStore } from '@/stores/config';
import { colors } from '@/theme';

/** Veículo → regras. As guardas avançam sozinhas quando cada etapa é salva. */
export default function OnboardingLayout() {
  const hasVehicle = useConfigStore((s) => s.vehicles.some((v) => v.isActive));
  return (
    <Stack
      screenOptions={{
        header: () => <AppHeader />,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={!hasVehicle}>
        <Stack.Screen name="vehicle" />
      </Stack.Protected>
      <Stack.Protected guard={hasVehicle}>
        <Stack.Screen name="rules" />
      </Stack.Protected>
    </Stack>
  );
}
