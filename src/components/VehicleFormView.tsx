import { zodResolver } from '@hookform/resolvers/zod';
import {
  Calculator,
  Car,
  ChartColumn,
  CircleDollarSign,
  Coins,
  Fuel,
  Gauge,
  Route,
  Tag,
  Wrench,
} from 'lucide-react-native';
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
import { Select } from './Select';
import { FormFieldRow, RowShell } from './TextField';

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

/** RF04–RF06 — layout "Veículos e custos" (página 5 do design). */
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
      <FormFieldRow control={control} name="name" label="Nome" icon={Tag} placeholder="Ex.: HB20" />
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <RowShell label="Tipo" icon={Car}>
            <Select
              title="Tipo de veículo"
              options={typeOptions}
              value={field.value as VehicleType}
              onChange={field.onChange}
            />
          </RowShell>
        )}
      />
      <Controller
        control={control}
        name="fuelType"
        render={({ field }) => (
          <RowShell label="Combustível" icon={Fuel}>
            <Select
              title="Combustível"
              options={fuelOptions}
              value={field.value as FuelType}
              onChange={field.onChange}
            />
          </RowShell>
        )}
      />
      <FormFieldRow
        control={control}
        name="kmPerUnit"
        label="Consumo"
        icon={Gauge}
        suffix={unit.consumption}
        numeric
      />
      <FormFieldRow
        control={control}
        name="fuelPrice"
        label="Preço do combustível"
        icon={Coins}
        suffix={unit.price.replace('R$', '')}
        numeric
        placeholder="0,00"
      />
      <FormFieldRow
        control={control}
        name="maintenancePerKm"
        label="Manutenção por km"
        icon={Wrench}
        suffix="R$"
        numeric
        placeholder="0,00"
      />
      <FormFieldRow
        control={control}
        name="depreciationPerKm"
        label="Depreciação por km"
        icon={ChartColumn}
        suffix="R$"
        numeric
        placeholder="0,00"
      />

      <AppText variant="label" muted>
        Carro alugado? A diária vira custo por km.
      </AppText>
      <FormFieldRow
        control={control}
        name="rentalDaily"
        label="Aluguel por dia"
        icon={CircleDollarSign}
        suffix="R$"
        numeric
        placeholder="0,00"
      />
      <FormFieldRow
        control={control}
        name="avgKmPerDay"
        label="Km rodados por dia"
        icon={Route}
        suffix="km"
        numeric
      />

      <Card highlight style={styles.cost}>
        <Calculator size={26} color={colors.primary} />
        <AppText variant="subtitle" style={styles.flex}>
          Custo por km:
        </AppText>
        <AppText variant="title" color={preview === null ? colors.textMuted : colors.text}>
          {preview === null ? '—' : formatCurrency(preview)}
        </AppText>
      </Card>

      <Button title={submitLabel} onPress={() => void submit()} loading={saving} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  cost: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.sm },
  flex: { flex: 1 },
});
