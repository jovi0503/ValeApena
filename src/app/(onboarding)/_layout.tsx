import { Stack } from 'expo-router';

import { useConfigStore } from '@/stores/config';

/** Veículo → regras. As guardas avançam sozinhas quando cada etapa é salva. */
export default function OnboardingLayout() {
  const hasVehicle = useConfigStore((s) => s.vehicles.some((v) => v.isActive));
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
      <Stack.Protected guard={!hasVehicle}>
        <Stack.Screen name="vehicle" />
      </Stack.Protected>
      <Stack.Protected guard={hasVehicle}>
        <Stack.Screen name="rules" />
      </Stack.Protected>
    </Stack>
  );
}
