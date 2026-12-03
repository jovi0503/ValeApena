import { AppText, Screen, ScreenTitle, VehicleFormView } from '@/components';
import { Car } from 'lucide-react-native';
import { vehicleFormDefaults } from '@/forms/schemas';
import { useConfigStore } from '@/stores/config';

export default function OnboardingVehicle() {
  const saveVehicle = useConfigStore((s) => s.saveVehicle);
  return (
    <Screen>
      <ScreenTitle icon={Car} title="Seu veículo" subtitle="Passo 1 de 2" />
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
