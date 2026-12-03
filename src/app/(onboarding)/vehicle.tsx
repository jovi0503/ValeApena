import { AppText, Screen, VehicleFormView } from '@/components';
import { vehicleFormDefaults } from '@/forms/schemas';
import { useConfigStore } from '@/stores/config';

export default function OnboardingVehicle() {
  const saveVehicle = useConfigStore((s) => s.saveVehicle);
  return (
    <Screen>
      <AppText muted>
        Com o consumo e o preço do combustível calculamos quanto cada km custa para você.
      </AppText>
      <VehicleFormView
        initial={vehicleFormDefaults('car')}
        submitLabel="Continuar"
        onSubmit={async (input) => {
          await saveVehicle(input);
        }}
      />
    </Screen>
  );
}
