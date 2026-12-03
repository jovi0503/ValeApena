import { StyleSheet, View } from 'react-native';

import { formatCurrency } from '@/core/format';
import type { Evaluation } from '@/core/types';
import { colorLabel } from '@/i18n/labels';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';

/** Semáforo + métricas. Mesmo conteúdo do overlay (RF16 / RF26). */
export function EvaluationCard({ evaluation }: { evaluation: Evaluation }) {
  const bg = colors.traffic[evaluation.color];
  const fg = colors.onTraffic[evaluation.color];
  return (
    <View style={[styles.card, { backgroundColor: bg }]} accessibilityRole="summary">
      <AppText variant="title" color={fg}>
        {colorLabel[evaluation.color]}
      </AppText>
      {evaluation.mainReason ? (
        <AppText variant="body" color={fg}>
          {evaluation.mainReason}
        </AppText>
      ) : null}
      <View style={styles.grid}>
        <Metric label="R$/km" value={formatCurrency(evaluation.perKm)} color={fg} />
        <Metric label="R$/hora" value={formatCurrency(evaluation.perHour)} color={fg} />
        <Metric label="Lucro" value={formatCurrency(evaluation.profit)} color={fg} />
        <Metric label="Lucro/hora" value={formatCurrency(evaluation.profitPerHour)} color={fg} />
      </View>
      <AppText variant="caption" color={fg}>
        Custo do veículo: {formatCurrency(evaluation.costPerKm)}/km
      </AppText>
    </View>
  );
}

function Metric({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.metric}>
      <AppText variant="caption" color={color}>
        {label}
      </AppText>
      <AppText variant="metric" color={color}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  metric: { width: '50%' },
});
