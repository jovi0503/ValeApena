import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, EvaluationCard, FormTextField, Screen, Segmented } from '@/components';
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
          ? 'Nenhum veículo ativo. Ative um em Ajustes.'
          : `Nenhuma regra ativa para ${platformLabel[offer.platform]}. Ative uma em Ajustes.`,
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

  return (
    <Screen edges={[]}>
      <Controller
        control={control}
        name="platform"
        render={({ field }) => (
          <Segmented
            label="Plataforma"
            options={platformOptions}
            value={field.value as Platform}
            onChange={(v) => {
              field.onChange(v);
              clearResult();
            }}
          />
        )}
      />
      <FormTextField
        control={control}
        name="price"
        label="Valor da corrida"
        suffix="R$"
        numeric
        onFocus={clearResult}
      />

      <AppText variant="subtitle">Até o embarque</AppText>
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="pickupKm"
          label="Distância"
          suffix="km"
          numeric
          onFocus={clearResult}
        />
        <FormTextField
          control={control}
          name="pickupMin"
          label="Tempo"
          suffix="min"
          numeric
          onFocus={clearResult}
        />
      </View>

      <AppText variant="subtitle">Corrida</AppText>
      <View style={styles.row}>
        <FormTextField
          control={control}
          name="tripKm"
          label="Distância"
          suffix="km"
          numeric
          onFocus={clearResult}
        />
        <FormTextField
          control={control}
          name="tripMin"
          label="Tempo"
          suffix="min"
          numeric
          onFocus={clearResult}
        />
      </View>

      <View style={styles.row}>
        <FormTextField
          control={control}
          name="passengerRating"
          label="Nota do passageiro"
          numeric
          placeholder="Opcional"
          onFocus={clearResult}
        />
        <FormTextField
          control={control}
          name="destinationText"
          label="Destino"
          placeholder="Opcional"
          onFocus={clearResult}
        />
      </View>

      <Button title="Avaliar" onPress={() => void calculate()} />

      {error ? <AppText color={colors.danger}>{error}</AppText> : null}

      {result ? (
        <>
          <EvaluationCard evaluation={result.evaluation} />
          <AppText variant="caption" muted>
            Regras: {result.ruleSetName}
          </AppText>
          {saved ? null : (
            <View style={styles.row}>
              <Button
                style={styles.flex}
                title="Salvar: aceitei"
                onPress={() => save('accepted')}
              />
              <Button
                style={styles.flex}
                title="Salvar: recusei"
                variant="secondary"
                onPress={() => save('declined')}
              />
            </View>
          )}
        </>
      ) : null}

      {saved ? (
        <AppText muted>
          Salvo no histórico como {saved === 'accepted' ? 'aceita' : 'recusada'}.
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});
