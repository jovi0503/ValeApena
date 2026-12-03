import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Card, Screen, Segmented } from '@/components';
import { formatCurrency, formatKm, formatNumber } from '@/core/format';
import { periodStartIso, summarize, type Period, type Summary } from '@/core/summary';
import type { Platform } from '@/core/types';
import { useOffers } from '@/hooks/useOffers';
import { platformLabel } from '@/i18n/labels';
import { spacing } from '@/theme';

const periodOptions: { value: Period; label: string }[] = [
  { value: 'today', label: 'Hoje' },
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: 'all', label: 'Tudo' },
];

/** Versão inicial de RF34–RF36 (metas e melhores horários ficam para a fase 3). */
export default function ReportsScreen() {
  const [period, setPeriod] = useState<Period>('7d');
  const filters = useMemo(() => ({ from: periodStartIso(period) }), [period]);
  const { offers } = useOffers(filters);

  const total = summarize(offers);
  const byPlatform = (['uber', '99'] as Platform[]).map(
    (p) => [p, summarize(offers.filter((o) => o.platform === p))] as const,
  );

  return (
    <Screen edges={[]}>
      <Segmented options={periodOptions} value={period} onChange={setPeriod} />

      <Card>
        <AppText variant="label">Resumo</AppText>
        <SummaryRows s={total} />
      </Card>

      <Card>
        <AppText variant="label">Dinheiro deixado na mesa</AppText>
        <AppText variant="metric">{formatCurrency(total.leftOnTable)}</AppText>
        <AppText variant="caption" muted>
          Soma das ofertas verdes que você não aceitou.
        </AppText>
      </Card>

      <View style={styles.row}>
        {byPlatform.map(([p, s]) => (
          <Card key={p} style={styles.flex}>
            <AppText variant="label">{platformLabel[p]}</AppText>
            <Line label="Líquido" value={formatCurrency(s.net)} />
            <Line label="R$/km" value={formatCurrency(s.perKm)} />
            <Line label="R$/h" value={formatCurrency(s.perHour)} />
            <Line label="Corridas" value={String(s.accepted)} />
          </Card>
        ))}
      </View>
    </Screen>
  );
}

function SummaryRows({ s }: { s: Summary }) {
  return (
    <>
      <Line label="Bruto" value={formatCurrency(s.gross)} />
      <Line label="Custo estimado" value={formatCurrency(s.cost)} />
      <Line label="Líquido" value={formatCurrency(s.net)} />
      <Line label="Km rodados" value={formatKm(s.km)} />
      <Line label="Horas" value={formatNumber(s.minutes / 60, 1)} />
      <Line label="R$/km médio" value={formatCurrency(s.perKm)} />
      <Line label="R$/h médio" value={formatCurrency(s.perHour)} />
      <Line label="Aceitas / ofertas" value={`${s.accepted} / ${s.offers}`} />
    </>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <AppText muted>{label}</AppText>
      <AppText>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
});
