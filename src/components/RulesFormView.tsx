import { zodResolver } from '@hookform/resolvers/zod';
import {
  Ban,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  Layers,
  MapPin,
  Percent,
  Route,
  Star,
  Tag,
  Timer,
} from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import type { RuleSetInput } from '@/db/models';
import {
  formToRuleSetInput,
  minProfitWarning,
  parseAvoidList,
  PLATFORM_ALL,
  rulesSchema,
  type RulesForm,
} from '@/forms/schemas';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { RuleSlider } from './RuleSlider';
import { Select } from './Select';
import { FormFieldRow, FormTextField, RowShell } from './TextField';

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

export function RulesFormView({ initial, submitLabel, onSubmit }: Props) {
  const { control, handleSubmit } = useForm<RulesForm>({
    defaultValues: initial,
    resolver: zodResolver(rulesSchema),
    mode: 'onBlur',
  });
  const [saving, setSaving] = useState(false);
  const [showAvoid, setShowAvoid] = useState(false);
  const avoidList = parseAvoidList(useWatch({ control, name: 'avoidDestinations' }));
  const minProfit = useWatch({ control, name: 'minProfit' });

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
      <FormFieldRow
        control={control}
        name="name"
        label="Perfil"
        icon={Tag}
        placeholder="Padrão, Noite…"
      />
      <Controller
        control={control}
        name="platform"
        render={({ field }) => (
          <RowShell label="Vale para" icon={Layers}>
            <Select
              title="Vale para"
              options={[...platformOptions]}
              value={field.value}
              onChange={field.onChange}
            />
          </RowShell>
        )}
      />

      <RuleSlider
        control={control}
        name="minPerKm"
        label="R$/km mínimo"
        icon={Route}
        min={0}
        max={5}
        step={0.05}
        decimals={2}
        prefix="R$"
      />
      <RuleSlider
        control={control}
        name="minPerHour"
        label="R$/hora mínimo"
        icon={Clock}
        min={0}
        max={150}
        step={1}
        decimals={2}
        prefix="R$"
      />
      <RuleSlider
        control={control}
        name="minProfit"
        label="Lucro mínimo"
        icon={Coins}
        min={0}
        max={60}
        step={0.5}
        decimals={2}
        prefix="R$"
        hint="O que sobra no bolso, já descontado o custo do veículo."
        warning={minProfitWarning(minProfit ?? '')}
      />
      <RuleSlider
        control={control}
        name="maxPickupKm"
        label="Máx. km até embarque"
        icon={MapPin}
        min={0}
        max={15}
        step={0.5}
        decimals={1}
        suffix="km"
      />
      <RuleSlider
        control={control}
        name="maxPickupMin"
        label="Máx. min até embarque"
        icon={Timer}
        min={0}
        max={30}
        step={1}
        decimals={0}
        suffix="min"
      />
      <RuleSlider
        control={control}
        name="minRating"
        label="Nota mínima do passageiro"
        icon={Star}
        min={1}
        max={5}
        step={0.05}
        decimals={2}
      />
      <RuleSlider
        control={control}
        name="yellowTolerancePct"
        label="Tolerância da faixa amarela"
        icon={Percent}
        min={0}
        max={30}
        step={1}
        decimals={0}
        suffix="%"
      />
      <AppText variant="caption" muted>
        Use 0 para desligar um critério. Nota vazia = não checar. A tolerância define quanto abaixo
        do mínimo ainda conta como “talvez”.
      </AppText>

      <Pressable
        style={styles.avoidRow}
        accessibilityRole="button"
        accessibilityState={{ expanded: showAvoid }}
        onPress={() => setShowAvoid((v) => !v)}
      >
        <Ban size={22} color={colors.primary} />
        <View style={styles.flex}>
          <AppText variant="label">Destinos a evitar</AppText>
          <AppText variant="caption" muted numberOfLines={1}>
            {avoidList.length === 0 ? 'Nenhum destino' : avoidList.join(', ')}
          </AppText>
        </View>
        {showAvoid ? (
          <ChevronUp size={20} color={colors.textMuted} />
        ) : (
          <ChevronDown size={20} color={colors.textMuted} />
        )}
      </Pressable>
      {showAvoid ? (
        <FormTextField
          control={control}
          name="avoidDestinations"
          label="Um bairro ou termo por linha"
          placeholder={'Ex.:\nPituba\nPedágio'}
          multiline
          style={styles.multiline}
          hint="Se o endereço de destino contiver algum termo, a corrida fica vermelha."
        />
      ) : null}

      <Button
        title={submitLabel}
        onPress={() => void submit()}
        loading={saving}
        style={styles.submit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  flex: { flex: 1 },
  avoidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: colors.edge,
    borderRadius: radius.md,
  },
  multiline: { minHeight: 110, textAlignVertical: 'top', paddingVertical: spacing.sm },
  submit: { marginTop: spacing.md },
});
