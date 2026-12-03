import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import type { RuleSetInput } from '@/db/models';
import { formToRuleSetInput, PLATFORM_ALL, rulesSchema, type RulesForm } from '@/forms/schemas';
import { spacing } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Segmented } from './Segmented';
import { FormTextField } from './TextField';

type Props = {
  initial: RulesForm;
  submitLabel: string;
  onSubmit: (input: RuleSetInput) => Promise<void>;
};

const platformOptions = [
  { value: PLATFORM_ALL, label: 'Uber e 99' },
  { value: 'uber', label: 'Só Uber' },
  { value: '99', label: 'Só 99' },
] as const;

/** RF09–RF14 */
export function RulesFormView({ initial, submitLabel, onSubmit }: Props) {
  const { control, handleSubmit } = useForm<RulesForm>({
    defaultValues: initial,
    resolver: zodResolver(rulesSchema),
    mode: 'onBlur',
  });
  const [saving, setSaving] = useState(false);

  const submit = handleSubmit(async (form) => {
    setSaving(true);
    try {
      await onSubmit(formToRuleSetInput(form));
    } finally {
      setSaving(false);
    }
  });

  return (
    <View style={styles.container}>
      <FormTextField
        control={control}
        name="name"
        label="Nome do perfil"
        placeholder="Ex.: Padrão, Noite"
      />
      <Controller
        control={control}
        name="platform"
        render={({ field }) => (
          <Segmented
            label="Vale para"
            options={[...platformOptions]}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <AppText variant="subtitle">Mínimos</AppText>
      <View style={styles.row}>
        <FormTextField control={control} name="minPerKm" label="Por km" suffix="R$/km" numeric />
        <FormTextField control={control} name="minPerHour" label="Por hora" suffix="R$/h" numeric />
      </View>
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="minProfit"
          label="Lucro por corrida"
          suffix="R$"
          numeric
        />
        <FormTextField
          control={control}
          name="minRating"
          label="Nota do passageiro"
          numeric
          placeholder="Opcional"
        />
      </View>

      <AppText variant="subtitle">Máximos até o embarque</AppText>
      <View style={styles.row}>
        <FormTextField control={control} name="maxPickupKm" label="Distância" suffix="km" numeric />
        <FormTextField
          control={control}
          name="maxPickupMin"
          label="Tempo"
          suffix="min"
          keyboardType="number-pad"
        />
      </View>

      <FormTextField
        control={control}
        name="yellowTolerancePct"
        label="Tolerância da faixa amarela"
        suffix="%"
        keyboardType="number-pad"
        hint="Quanto abaixo do mínimo ainda conta como amarelo. Use 0 em um campo para desligar o critério."
      />

      <FormTextField
        control={control}
        name="avoidDestinations"
        label="Destinos a evitar"
        placeholder="Um bairro ou termo por linha"
        multiline
        style={styles.multiline}
        hint="Se o endereço de destino contiver algum termo, a corrida fica vermelha."
      />

      <Button title={submitLabel} onPress={() => void submit()} loading={saving} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  multiline: { minHeight: 96, textAlignVertical: 'top', paddingVertical: spacing.sm },
});
