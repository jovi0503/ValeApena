import { Ban, Info, SteeringWheel, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { formatCurrency } from '@/core/format';
import type { Color, Evaluation } from '@/core/types';
import { colorHint } from '@/i18n/labels';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { VerdictBadge } from './badges';
import { Card } from './Card';

const reasonIcon: Record<Color, LucideIcon> = { green: Info, yellow: TriangleAlert, red: Ban };

/**
 * Resultado da avaliação (RF16 / RF26): métricas, veredito e motivo principal.
 * Mesmo conteúdo do overlay da fase 2.
 */
export function EvaluationCard({
  evaluation,
  title = 'Resultado da avaliação',
}: {
  evaluation: Evaluation;
  title?: string;
}) {
  const accent = evaluation.color === 'green' ? colors.primary : colors.traffic[evaluation.color];
  const ReasonIcon = reasonIcon[evaluation.color];

  return (
    <Card accent={accent} accessibilityRole="summary">
      <View style={styles.header}>
        <SteeringWheel size={22} color={colors.primary} />
        <AppText variant="label">{title}</AppText>
      </View>

      <View style={styles.metrics}>
        <Metric label="R$/km" value={formatCurrency(evaluation.perKm)} />
        <View style={styles.divider} />
        <Metric label="R$/hora" value={formatCurrency(evaluation.perHour)} />
        <View style={styles.divider} />
        <Metric label="Lucro estimado" value={formatCurrency(evaluation.profit)} />
      </View>

      <VerdictBadge color={evaluation.color} />

      <View style={styles.reason}>
        <ReasonIcon size={18} color={colors.traffic[evaluation.color]} />
        <AppText variant="label" style={styles.flex}>
          {evaluation.mainReason ?? colorHint[evaluation.color]}
        </AppText>
      </View>

      <AppText variant="caption" muted>
        Lucro/hora {formatCurrency(evaluation.profitPerHour)} · custo do veículo{' '}
        {formatCurrency(evaluation.costPerKm)}/km
      </AppText>
    </Card>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <AppText variant="caption" color={colors.primaryGlow}>
        {label}
      </AppText>
      <AppText variant="metric">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  metrics: { flexDirection: 'row', alignItems: 'stretch' },
  metric: { flex: 1, alignItems: 'center', gap: 2 },
  divider: { width: 1, backgroundColor: colors.borderStrong },
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
  },
  flex: { flex: 1 },
});
