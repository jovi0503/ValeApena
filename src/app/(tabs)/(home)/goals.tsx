import { Target } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, Card, ProgressBar, Screen, ScreenTitle, TextField } from '@/components';
import { dayKey, goalProgress } from '@/core/analytics';
import { formatCurrency, formatNumber, formatPercent, parseDecimal } from '@/core/format';
import { periodStartIso, summarize } from '@/core/summary';
import { useOffers } from '@/hooks/useOffers';
import { usePreferencesStore } from '@/stores/preferences';
import { colors, spacing } from '@/theme';

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/** RF33 — meta diária de lucro líquido. */
export default function GoalsScreen() {
  const { dailyGoal, setDailyGoal } = usePreferencesStore();
  const [input, setInput] = useState(dailyGoal > 0 ? formatNumber(dailyGoal) : '');
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  const filters = useMemo(() => ({ from: periodStartIso('7d') }), []);
  const { offers } = useOffers(filters);

  // Últimos 7 dias, do mais antigo para hoje.
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = dayKey(d.toISOString());
    const net = summarize(offers.filter((o) => dayKey(o.detectedAt) === key)).net;
    return { key, label: i === 6 ? 'Hoje' : WEEKDAYS[d.getDay()]!, net };
  });
  const today = days[6]!;
  const progress = goalProgress(today.net, dailyGoal);
  const hits = days.filter((d) => dailyGoal > 0 && d.net >= dailyGoal).length;

  const save = async () => {
    const value = input.trim() === '' ? 0 : parseDecimal(input);
    if (!(value >= 0)) {
      setError('Valor inválido');
      return;
    }
    setError(undefined);
    await setDailyGoal(value);
    setSaved(true);
  };

  return (
    <Screen edges={[]}>
      <ScreenTitle
        icon={Target}
        title="Metas"
        subtitle="Quanto você quer lucrar por dia, já descontando o custo do veículo."
      />

      <Card highlight>
        <View style={styles.between}>
          <AppText variant="label">Meta diária</AppText>
          {progress ? <AppText variant="metric">{formatPercent(progress.ratio)}</AppText> : null}
        </View>
        <AppText variant="display">{formatCurrency(dailyGoal)}</AppText>
        {progress ? (
          <>
            <ProgressBar ratio={progress.ratio} />
            <AppText variant="caption" muted>
              {progress.reached
                ? `Meta batida! Lucro de hoje: ${formatCurrency(today.net)}.`
                : `Faltam ${formatCurrency(progress.remaining)} para a meta.`}
            </AppText>
          </>
        ) : (
          <AppText variant="caption" muted>
            Defina um valor abaixo para acompanhar o progresso na tela inicial.
          </AppText>
        )}
      </Card>

      <View style={styles.inputRow}>
        <TextField
          label="Nova meta diária"
          value={input}
          onChangeText={(t) => {
            setInput(t);
            setSaved(false);
          }}
          keyboardType="decimal-pad"
          suffix="R$"
          placeholder="Ex.: 350,00"
          error={error}
          hint="Deixe vazio para ficar sem meta."
        />
      </View>
      <Button title={saved ? 'Meta salva ✓' : 'Salvar meta'} onPress={save} />

      {dailyGoal > 0 ? (
        <Card>
          <AppText variant="label">Últimos 7 dias</AppText>
          <AppText variant="caption" muted>
            Meta batida em {hits} de 7 dias.
          </AppText>
          {days.map((d) => (
            <View key={d.key} style={styles.day}>
              <AppText variant="caption" style={styles.dayLabel}>
                {d.label}
              </AppText>
              <View style={styles.flex}>
                <ProgressBar ratio={goalProgress(d.net, dailyGoal)?.ratio ?? 0} />
              </View>
              <AppText
                variant="caption"
                style={styles.dayValue}
                color={d.net >= dailyGoal ? colors.primary : colors.text}
              >
                {formatCurrency(d.net)}
              </AppText>
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  inputRow: { flexDirection: 'row' },
  day: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dayLabel: { width: 36 },
  dayValue: { width: 84, textAlign: 'right' },
  flex: { flex: 1 },
});
