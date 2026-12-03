import { Stack } from 'expo-router';

import { useConfigStore } from '@/stores/config';

/** Veículo → regras. As guardas avançam sozinhas quando cada etapa é salva. */
export default function OnboardingLayout() {
  const hasVehicle = useConfigStore((s) => s.vehicles.some((v) => v.isActive));
  return (
    <Stack>
      <Stack.Protected guard={!hasVehicle}>
        <Stack.Screen name="vehicle" options={{ title: 'Seu veículo' }} />
      </Stack.Protected>
      <Stack.Protected guard={hasVehicle}>
        <Stack.Screen name="rules" options={{ title: 'Suas regras' }} />
      </Stack.Protected>
    </Stack>
  );
}
