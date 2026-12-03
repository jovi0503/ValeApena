import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { costPerKm } from '@/core/evaluate';
import { formatCurrency } from '@/core/format';
import type { FuelType, VehicleType } from '@/core/types';
import { toVehicleCosts, type VehicleInput } from '@/db/models';
import { formToVehicleInput, vehicleSchema, type VehicleForm } from '@/forms/schemas';
import { fuelTypeLabel, fuelUnit, vehicleTypeLabel } from '@/i18n/labels';
import { colors, spacing } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { Segmented } from './Segmented';
import { FormTextField } from './TextField';

type Props = {
  initial: VehicleForm;
  submitLabel: string;
  onSubmit: (input: VehicleInput) => Promise<void>;
};

const typeOptions = (['car', 'moto'] as VehicleType[]).map((v) => ({
  value: v,
  label: vehicleTypeLabel[v],
}));
const fuelOptions = (['gasoline', 'ethanol', 'cng', 'electric'] as FuelType[]).map((v) => ({
  value: v,
  label: fuelTypeLabel[v],
}));

/** RF04–RF06 */
export function VehicleFormView({ initial, submitLabel, onSubmit }: Props) {
  const { control, handleSubmit } = useForm<VehicleForm>({
    defaultValues: initial,
    resolver: zodResolver(vehicleSchema),
    mode: 'onBlur',
  });
  const [saving, setSaving] = useState(false);
  const values = useWatch({ control });
  const unit = fuelUnit[(values.fuelType ?? 'gasoline') as FuelType];

  // Prévia do custo/km com o que já foi digitado (RF06).
  const parsed = vehicleSchema.safeParse(values);
  const preview = parsed.success
    ? costPerKm(toVehicleCosts(formToVehicleInput(parsed.data)))
    : null;

  const submit = handleSubmit(async (form) => {
    setSaving(true);
    try {
      await onSubmit(formToVehicleInput(form));
    } finally {
      setSaving(false);
    }
  });

  return (
    <View style={styles.container}>
      <FormTextField control={control} name="name" label="Nome" placeholder="Ex.: Onix, CG 160" />
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <Segmented
            label="Tipo"
            options={typeOptions}
            value={field.value as VehicleType}
            onChange={field.onChange}
          />
        )}
      />
      <Controller
        control={control}
        name="fuelType"
        render={({ field }) => (
          <Segmented
            label="Combustível"
            options={fuelOptions}
            value={field.value as FuelType}
            onChange={field.onChange}
          />
        )}
      />
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="kmPerUnit"
          label="Consumo"
          suffix={unit.consumption}
          numeric
        />
        <FormTextField
          control={control}
          name="fuelPrice"
          label="Preço"
          suffix={unit.price}
          numeric
          placeholder="0,00"
        />
      </View>

      <AppText variant="subtitle">Outros custos (opcional)</AppText>
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="maintenancePerKm"
          label="Manutenção"
          suffix="R$/km"
          numeric
          placeholder="0,00"
        />
        <FormTextField
          control={control}
          name="depreciationPerKm"
          label="Depreciação"
          suffix="R$/km"
          numeric
          placeholder="0,00"
        />
      </View>
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="rentalDaily"
          label="Aluguel"
          suffix="R$/dia"
          numeric
          placeholder="0,00"
        />
        <FormTextField
          control={control}
          name="avgKmPerDay"
          label="Rodo por dia"
          suffix="km"
          numeric
        />
      </View>

      <Card>
        <AppText variant="caption" muted>
          Custo por km
        </AppText>
        <AppText variant="metric" color={preview === null ? colors.textMuted : colors.text}>
          {preview === null ? '—' : `${formatCurrency(preview)}/km`}
        </AppText>
      </Card>

      <Button title={submitLabel} onPress={() => void submit()} loading={saving} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
});
