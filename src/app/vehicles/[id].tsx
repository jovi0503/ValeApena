import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

import { AppText, Button, Screen, ScreenTitle, VehicleFormView } from '@/components';
import { vehicleFormDefaults, vehicleToForm } from '@/forms/schemas';
import { useConfigStore } from '@/stores/config';

/** Cria (id = "new") ou edita um veículo. */
export default function VehicleEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vehicles, saveVehicle, deleteVehicle } = useConfigStore();
  const isNew = id === 'new';
  const vehicle = vehicles.find((v) => v.id === id);

  if (!isNew && !vehicle) {
    return (
      <Screen>
        <AppText>Veículo não encontrado.</AppText>
      </Screen>
    );
  }

  const remove = () => {
    if (!vehicle) return;
    if (vehicle.isActive) {
      Alert.alert('Veículo ativo', 'Ative outro veículo antes de excluir este.');
      return;
    }
    Alert.alert('Excluir veículo?', vehicle.name, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          await deleteVehicle(vehicle.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScreenTitle back title={vehicle ? 'Editar veículo' : 'Novo veículo'} />
      <VehicleFormView
        initial={vehicle ? vehicleToForm(vehicle) : vehicleFormDefaults()}
        submitLabel="Salvar"
        onSubmit={async (input) => {
          await saveVehicle(input, vehicle?.id);
          router.back();
        }}
      />
      {vehicle ? <Button title="Excluir veículo" variant="ghost" onPress={remove} /> : null}
    </Screen>
  );
}
