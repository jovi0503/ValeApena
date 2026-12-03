import { zodResolver } from '@hookform/resolvers/zod';
import {
  Calculator,
  Car,
  Check,
  Clock,
  DollarSign,
  Flag,
  MapPin,
  Play,
  Route,
  Star,
  Timer,
  X,
} from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  EvaluationCard,
  FormFieldRow,
  RowShell,
  Screen,
  ScreenTitle,
  Select,
} from '@/components';
import type { Evaluation, Offer, OfferStatus, Platform } from '@/core/types';
import { insertOffer } from '@/db/offers';
import { formToOffer, offerFormDefaults, offerSchema, type OfferForm } from '@/forms/schemas';
import { platformLabel } from '@/i18n/labels';
import { evaluateWithActiveConfig, useConfigStore } from '@/stores/config';
import { colors, spacing } from '@/theme';

const platformOptions = (['uber', '99'] as Platform[]).map((p) => ({
  value: p,
  label: platformLabel[p],
}));

type Result = { offer: Offer; evaluation: Evaluation; vehicleId: string; ruleSetName: string };

/** RF15–RF17 */
export default function CalculatorScreen() {
  const vehicles = useConfigStore((s) => s.vehicles);
  const ruleSets = useConfigStore((s) => s.ruleSets);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<OfferStatus | null>(null);

  const { control, handleSubmit, reset, getValues } = useForm<OfferForm>({
    defaultValues: offerFormDefaults,
    resolver: zodResolver(offerSchema),
  });

  const clearResult = () => {
    setResult(null);
    setSaved(null);
  };

  const calculate = handleSubmit((form) => {
    const offer = formToOffer(form);
    const ctx = evaluateWithActiveConfig(offer, { vehicles, ruleSets });
    setSaved(null);
    if (!ctx.ok) {
      setResult(null);
      setError(
        ctx.missing === 'vehicle'
          ? 'Nenhum veículo ativo. Ative um em Veículos e custos.'
          : `Nenhuma regra ativa para ${platformLabel[offer.platform]}. Ative uma em Regras de avaliação.`,
      );
      return;
    }
    setError(null);
    setResult({
      offer,
      evaluation: ctx.evaluation,
      vehicleId: ctx.vehicle.id,
      ruleSetName: ctx.ruleSet.name,
    });
  });

  const save = async (status: OfferStatus) => {
    if (!result) return;
    await insertOffer({ ...result, source: 'manual', status });
    setSaved(status);
    reset({ ...offerFormDefaults, platform: getValues('platform') });
  };

  const row = { control, numeric: true, onFocus: clearResult } as const;

  return (
    <Screen edges={[]}>
      <ScreenTitle
        icon={Calculator}
        title="Calculadora de corrida"
        subtitle="Simule, avalie e decida com segurança."
      />

      <View style={styles.rows}>
        <FormFieldRow
          {...row}
          name="price"
          label="Valor da corrida"
          icon={DollarSign}
          suffix="R$"
        />
        <FormFieldRow {...row} name="pickupKm" label="Km até embarque" icon={MapPin} suffix="km" />
        <FormFieldRow
          {...row}
          name="pickupMin"
          label="Min até embarque"
          icon={Clock}
          suffix="min"
        />
        <FormFieldRow {...row} name="tripKm" label="Km da corrida" icon={Route} suffix="km" />
        <FormFieldRow {...row} name="tripMin" label="Min da corrida" icon={Timer} suffix="min" />
        <Controller
          control={control}
          name="platform"
          render={({ field }) => (
            <RowShell label="Plataforma" icon={Car}>
              <Select
                title="Plataforma"
                options={platformOptions}
                value={field.value as Platform}
                onChange={(v) => {
                  field.onChange(v);
                  clearResult();
                }}
              />
            </RowShell>
          )}
        />
        <FormFieldRow
          {...row}
          name="passengerRating"
          label="Nota do passageiro"
          icon={Star}
          placeholder="Opcional"
        />
        <FormFieldRow
          control={control}
          onFocus={clearResult}
          name="destinationText"
          label="Destino"
          icon={Flag}
          placeholder="Opcional"
        />
      </View>

      <Button title="Avaliar corrida" icon={Play} onPress={() => void calculate()} />

      {error ? <AppText color={colors.danger}>{error}</AppText> : null}

      {result ? (
        <>
          <EvaluationCard evaluation={result.evaluation} />
          <AppText variant="caption" muted>
            Regras usadas: {result.ruleSetName}
          </AppText>
          {saved ? (
            <AppText color={colors.primary}>
              Salvo no histórico como {saved === 'accepted' ? 'aceita' : 'recusada'}.
            </AppText>
          ) : (
            <View style={styles.actions}>
              <Button
                style={styles.flex}
                title="Aceitei"
                icon={Check}
                variant="secondary"
                onPress={() => save('accepted')}
              />
              <Button
                style={styles.flex}
                title="Recusei"
                icon={X}
                variant="secondary"
                onPress={() => save('declined')}
              />
            </View>
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rows: { gap: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});
