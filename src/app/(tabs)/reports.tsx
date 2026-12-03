import { router } from 'expo-router';
import {
  Brain,
  CalendarClock,
  ChartColumn,
  ChevronRight,
  CircleX,
  Clock,
  Coins,
  Route,
  Target,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Card,
  ChangeBadge,
  GroupedBarChart,
  ProgressBar,
  Screen,
  ScreenTitle,
  Select,
  Sparkline,
} from '@/components';
import {
  averageDailyNet,
  bestSlot,
  cumulativeNetSeries,
  goalProgress,
  greenMissed,
  hourSlots,
  percentChange,
  weeklyEvolution,
} from '@/core/analytics';
import { formatCurrency, formatPercent } from '@/core/format';
import { periodStartIso, startOfDayIso, summarize, type Period } from '@/core/summary';
import type { Platform } from '@/core/types';
import { useOffers } from '@/hooks/useOffers';
import { platformLabel } from '@/i18n/labels';
import { usePreferencesStore } from '@/stores/preferences';
import { colors, radius, spacing } from '@/theme';

const periodOptions: { value: Period; label: string }[] = [
  { value: 'today', label: 'Hoje' },
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: 'all', label: 'Tudo' },
];

const DAY = 24 * 60 * 60 * 1000;
const PERIOD_DAYS: Record<Exclude<Period, 'all'>, number> = { today: 1, '7d': 7, '30d': 30 };

/** Uber em verde-escuro e 99 em verde-cana, como no design (validado para daltonismo). */
const platformColor: Record<Platform, string> = { uber: '#3E9B3E', '99': colors.primary };

/** RF34–RF37 + metas e insights do design. */
export default function ReportsScreen() {
  const [period, setPeriod] = useState<Period>('today');
  const dailyGoal = usePreferencesStore((s) => s.dailyGoal);

  // Carrega o período + a base de comparação (e no mínimo 14 dias para a evolução semanal).
  const { periodStart, filters } = useMemo(() => {
    const start = periodStartIso(period);
    if (period === 'all') return { periodStart: undefined, filters: {} };
    const days = Math.max(14, PERIOD_DAYS[period] * 2);
    return {
      periodStart: start,
      filters: { from: new Date(new Date(start!).getTime() - days * DAY).toISOString() },
    };
  }, [period]);
  const { offers: loaded } = useOffers(filters);

  const offers = periodStart ? loaded.filter((o) => o.detectedAt >= periodStart) : loaded;
  const total = summarize(offers);

  let change: number | undefined;
  if (period === 'today') {
    const prev = loaded.filter(
      (o) =>
        o.detectedAt < periodStart! &&
        o.detectedAt >= new Date(new Date(periodStart!).getTime() - 7 * DAY).toISOString(),
    );
    change = percentChange(total.net, averageDailyNet(prev));
  } else if (period !== 'all') {
    const len = PERIOD_DAYS[period] * DAY;
    const prevStart = new Date(new Date(periodStart!).getTime() - len).toISOString();
    const prev = loaded.filter((o) => o.detectedAt >= prevStart && o.detectedAt < periodStart!);
    change = percentChange(total.net, summarize(prev).net > 0 ? summarize(prev).net : undefined);
  }
  const changeLabel = period === 'today' ? 'vs. média da semana' : 'vs. período anterior';

  const slots = hourSlots(offers);
  const best = bestSlot(slots);
  const missed = greenMissed(offers);
  const evolution = weeklyEvolution(loaded);
  const byPlatform = (['uber', '99'] as Platform[]).map(
    (p) => [p, summarize(offers.filter((o) => o.platform === p))] as const,
  );
  const todayNet = summarize(loaded.filter((o) => o.detectedAt >= startOfDayIso())).net;
  const goal = goalProgress(todayNet, dailyGoal);

  return (
    <Screen edges={[]}>
      <ScreenTitle
        title="Relatórios"
        right={
          <Select title="Período" options={periodOptions} value={period} onChange={setPeriod} />
        }
      />

      <Card style={styles.hero}>
        <View style={styles.flex}>
          <View style={styles.inline}>
            <Wallet size={18} color={colors.primary} />
            <AppText variant="label">Lucro líquido</AppText>
          </View>
          <AppText variant="display">{formatCurrency(total.net)}</AppText>
          {change !== undefined ? (
            <View style={styles.inline}>
              <ChangeBadge change={change} />
              <AppText variant="caption" muted>
                {changeLabel}
              </AppText>
            </View>
          ) : null}
        </View>
        <Sparkline data={cumulativeNetSeries(offers)} />
      </Card>

      <View style={styles.row}>
        <Tile icon={Route} label="R$/km médio" value={formatCurrency(total.perKm)} />
        <Tile icon={Clock} label="R$/hora" value={formatCurrency(total.perHour)} />
      </View>

      <Pressable
        onPress={() =>
          router.push({
            pathname: '/history',
            params: { period, color: 'green', status: 'declined' },
          })
        }
        accessibilityRole="button"
      >
        <Card style={styles.inlineCard}>
          <Coins size={28} color={colors.primary} />
          <View style={styles.flex}>
            <AppText variant="label">Dinheiro deixado na mesa</AppText>
            <AppText variant="title">{formatCurrency(total.leftOnTable)}</AppText>
            <AppText variant="caption" muted>
              Ofertas verdes que você não aceitou.
            </AppText>
          </View>
          <ChevronRight size={20} color={colors.textMuted} />
        </Card>
      </Pressable>

      <Card>
        <View style={styles.inline}>
          <ChartColumn size={18} color={colors.primary} />
          <AppText variant="label">Uber × 99 · lucro por hora</AppText>
        </View>
        {slots.length > 0 ? (
          <GroupedBarChart
            groups={slots.map((s) => ({
              label: s.label,
              values: [s.byPlatform.uber.profitPerHour, s.byPlatform['99'].profitPerHour],
            }))}
            series={byPlatform.map(([p, s]) => ({
              name: platformLabel[p],
              color: platformColor[p],
              total: formatCurrency(s.net),
            }))}
            format={(v) => `${formatCurrency(v)}/h`}
          />
        ) : (
          <AppText muted>Sem corridas aceitas no período.</AppText>
        )}
        <View style={styles.compare}>
          {byPlatform.map(([p, s]) => (
            <View key={p} style={styles.flex}>
              <AppText variant="caption" muted>
                {platformLabel[p]}: {s.accepted} corrida(s) · {formatCurrency(s.perKm)}/km
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      <Pressable onPress={() => router.push('/goals')} accessibilityRole="button">
        <Card highlight>
          <View style={styles.between}>
            <View style={styles.inline}>
              <Target size={18} color={colors.primary} />
              <AppText variant="label">Meta diária</AppText>
            </View>
            <ChevronRight size={20} color={colors.textMuted} />
          </View>
          {goal ? (
            <>
              <View style={styles.between}>
                <AppText variant="display">{formatCurrency(dailyGoal)}</AppText>
                <AppText variant="metric">{formatPercent(goal.ratio)}</AppText>
              </View>
              <ProgressBar ratio={goal.ratio} />
              <AppText variant="caption" muted>
                {goal.reached
                  ? 'Meta de hoje batida!'
                  : `Faltam ${formatCurrency(goal.remaining)} para a meta.`}
              </AppText>
            </>
          ) : (
            <AppText muted>Toque para definir sua meta diária.</AppText>
          )}
        </Card>
      </Pressable>

      <Card highlight>
        <View style={styles.inline}>
          <Brain size={20} color={colors.primary} />
          <AppText variant="subtitle">Insights do período</AppText>
        </View>
        <Insight
          icon={CalendarClock}
          title="Melhor faixa de horário"
          value={best ? best.label.replace('–', ' – ') : '—'}
          detail={
            best
              ? `Maior lucro por hora: ${formatCurrency(best.profitPerHour)}/h.`
              : 'Aceite corridas para descobrir seus melhores horários.'
          }
        />
        <Insight
          icon={CircleX}
          title="Ofertas verdes recusadas"
          value={`${missed.count} oferta${missed.count === 1 ? '' : 's'}`}
          detail={
            missed.count > 0
              ? `Você deixou passar ≈ ${formatCurrency(missed.total)}. Revise suas regras.`
              : 'Nenhuma oferta boa ficou para trás.'
          }
        />
        <Insight
          icon={TrendingUp}
          title="Evolução semanal"
          value={
            evolution !== undefined
              ? `${evolution >= 0 ? '+' : ''}${formatPercent(evolution)}`
              : '—'
          }
          detail={
            evolution !== undefined
              ? `Lucro dos últimos 7 dias ${evolution >= 0 ? 'acima' : 'abaixo'} da semana anterior.`
              : 'Precisa de duas semanas de corridas para comparar.'
          }
        />
      </Card>
    </Screen>
  );
}

function Tile({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <Card style={styles.flex}>
      <View style={styles.inline}>
        <Icon size={18} color={colors.primary} />
        <AppText variant="caption">{label}</AppText>
      </View>
      <AppText variant="title">{value}</AppText>
    </Card>
  );
}

function Insight({
  icon: Icon,
  title,
  value,
  detail,
}: {
  icon: LucideIcon;
  title: string;
  value: string;
  detail: string;
}) {
  return (
    <View style={styles.insight}>
      <View style={styles.insightIcon}>
        <Icon size={22} color={colors.primary} />
      </View>
      <View style={styles.flex}>
        <AppText variant="label">{title}</AppText>
        <AppText variant="title" color={colors.primary}>
          {value}
        </AppText>
        <AppText variant="caption" muted>
          {detail}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hero: { flexDirection: 'row', alignItems: 'flex-end' },
  row: { flexDirection: 'row', gap: spacing.sm },
  inlineCard: { flexDirection: 'row', alignItems: 'center' },
  compare: { flexDirection: 'row', gap: spacing.md },
  insight: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  insightIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
