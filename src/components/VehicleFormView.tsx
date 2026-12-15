import { zodResolver } from '@hookform/resolvers/zod';
import {
  Calculator,
  Car,
  ChartColumn,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  Coins,
  Fuel,
  Gauge,
  House,
  KeyRound,
  Percent,
  PlugZap,
  Route,
  Tag,
  Wrench,
} from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import { costPerKm } from '@/core/evaluate';
import { formatCurrency, formatNumber } from '@/core/format';
import { DEFAULT_CHARGING, DEFAULT_FUEL_PRICE, DEFAULT_VEHICLE } from '@/core/rules';
import type { FuelType, VehicleType } from '@/core/types';
import { toVehicleCosts, type VehicleInput } from '@/db/models';
import {
  consumptionWarning,
  formToVehicleInput,
  vehicleSchema,
  type VehicleForm,
} from '@/forms/schemas';
import { fuelTypeLabel, fuelUnit, vehicleTypeLabel } from '@/i18n/labels';
import { colors, spacing } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { Segmented } from './Segmented';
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
const ownershipOptions = [
  { value: 'own' as const, label: 'Próprio' },
  { value: 'rented' as const, label: 'Alugado' },
];

const VISIBLE_FIELDS = ['name', 'type', 'ownership', 'rentalDaily'];

export function VehicleFormView({ initial, submitLabel, onSubmit }: Props) {
  const { control, handleSubmit } = useForm<VehicleForm>({
    defaultValues: initial,
    resolver: zodResolver(vehicleSchema),
    mode: 'onBlur',
  });
  const [saving, setSaving] = useState(false);
  const [showCosts, setShowCosts] = useState(false);
  const values = useWatch({ control });
  const type = (values.type ?? 'car') as VehicleType;
  const fuelType = (values.fuelType ?? 'gasoline') as FuelType;
  const rented = values.ownership === 'rented';
  const unit = fuelUnit[fuelType];

  const parsed = vehicleSchema.safeParse({ ...values, name: 'preview' });
  const preview = parsed.success
    ? costPerKm(toVehicleCosts(formToVehicleInput(parsed.data)))
    : null;

  const submit = handleSubmit(
    async (form) => {
      setSaving(true);
      try {
        await onSubmit(formToVehicleInput(form));
      } finally {
        setSaving(false);
      }
    },
    (errors) => {
      if (Object.keys(errors).some((k) => !VISIBLE_FIELDS.includes(k))) setShowCosts(true);
    },
  );

  const Chevron = showCosts ? ChevronUp : ChevronDown;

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
        name="ownership"
        render={({ field }) => (
          <RowShell label="Veículo" icon={KeyRound}>
            <Segmented options={ownershipOptions} value={field.value} onChange={field.onChange} />
          </RowShell>
        )}
      />
      {rented ? (
        <FormFieldRow
          control={control}
          name="rentalDaily"
          label="Aluguel por dia"
          icon={CircleDollarSign}
          suffix="R$"
          numeric
          placeholder="0,00"
        />
      ) : null}

      <Card highlight style={styles.cost}>
        <Calculator size={26} color={colors.primary} />
        <View style={styles.flex}>
          <AppText variant="subtitle">Custo por km</AppText>
          <AppText variant="caption" muted>
            Estimado com médias. Ajuste abaixo se quiser.
          </AppText>
        </View>
        <AppText variant="title" color={preview === null ? colors.textMuted : colors.text}>
          {preview === null ? '—' : formatCurrency(preview)}
        </AppText>
      </Card>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showCosts }}
        onPress={() => setShowCosts((v) => !v)}
        style={styles.toggle}
      >
        <AppText variant="label" color={colors.primary}>
          Ajustar custos (opcional)
        </AppText>
        <Chevron size={18} color={colors.primary} />
      </Pressable>

      {showCosts ? (
        <>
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
            placeholder={formatNumber(DEFAULT_VEHICLE[type].kmPerUnit[fuelType], 1, true)}
            warning={consumptionWarning(type, fuelType, values.kmPerUnit ?? '')}
          />
          {fuelType === 'electric' ? (
            <>
              <FormFieldRow
                control={control}
                name="chargeHomePrice"
                label="Recarga em casa"
                icon={House}
                suffix={unit.price}
                numeric
                placeholder={formatNumber(DEFAULT_FUEL_PRICE.electric, 2)}
                hint="Preço de 1 kWh na conta de luz. Ex.: 0,95"
              />
              <FormFieldRow
                control={control}
                name="chargePublicPrice"
                label="Recarga na rua"
                icon={PlugZap}
                suffix={unit.price}
                numeric
                placeholder={formatNumber(DEFAULT_CHARGING.publicPrice, 2)}
                hint="Preço de 1 kWh no carregador da rua. Ex.: 2,50"
              />
              <FormFieldRow
                control={control}
                name="chargeHomePct"
                label="Carga feita em casa"
                icon={Percent}
                suffix="%"
                numeric
                placeholder={formatNumber(DEFAULT_CHARGING.homePct, 0)}
              />
            </>
          ) : (
            <FormFieldRow
              control={control}
              name="fuelPrice"
              label="Preço do combustível"
              icon={Coins}
              suffix={unit.price}
              numeric
              placeholder={formatNumber(DEFAULT_FUEL_PRICE[fuelType], 2)}
            />
          )}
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
          {rented ? (
            <FormFieldRow
              control={control}
              name="avgKmPerDay"
              label="Km rodados por dia"
              icon={Route}
              suffix="km"
              numeric
              placeholder={formatNumber(DEFAULT_VEHICLE[type].kmPerDay, 0)}
            />
          ) : null}
        </>
      ) : null}

      <Button title={submitLabel} onPress={() => void submit()} loading={saving} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  cost: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginVertical: spacing.sm },
  flex: { flex: 1 },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
});
