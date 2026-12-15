import { router, type Href } from 'expo-router';
import {
  Calculator,
  Car,
  ChartColumn,
  ChevronRight,
  Clock,
  History,
  Play,
  SlidersHorizontal,
  Target,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { RideReader } from '../../../../modules/ride-reader';

import {
  AppText,
  Card,
  ChangeBadge,
  PlatformBadge,
  ProgressBar,
  Screen,
  Sparkline,
} from '@/components';
import {
  averageDailyNet,
  cumulativeNetSeries,
  goalProgress,
  greeting,
  percentChange,
} from '@/core/analytics';
import { formatCurrency, formatPercent } from '@/core/format';
import { startOfDayIso, summarize } from '@/core/summary';
import { useOffers } from '@/hooks/useOffers';
import { useAuthStore } from '@/stores/auth';
import { usePreferencesStore } from '@/stores/preferences';
import { colors, glow, radius, spacing } from '@/theme';

const shortcuts: { label: string; icon: LucideIcon; href: Href }[] = [
  { label: 'Calculadora\nde corrida', icon: Calculator, href: '/calculator' },
  { label: 'Veículos\ne custos', icon: Car, href: '/vehicles-costs' },
  { label: 'Regras de\navaliação', icon: SlidersHorizontal, href: '/evaluation-rules' },
  { label: 'Histórico\nde ofertas', icon: History, href: '/history' },
  { label: 'Relatórios', icon: ChartColumn, href: '/reports' },
  { label: 'Metas', icon: Target, href: '/goals' },
];

export default function HomeScreen() {
  const displayName = usePreferencesStore((s) => s.displayName);
  const dailyGoal = usePreferencesStore((s) => s.dailyGoal);
  const accountName = useAuthStore(
    (s) => s.session?.user.user_metadata?.name as string | undefined,
  );
  const name = (displayName || accountName || '').split(' ')[0];

  const { todayStart, filters } = useMemo(() => {
    const start = startOfDayIso();
    const from = new Date(start);
    from.setDate(from.getDate() - 7);
    return { todayStart: start, filters: { from: from.toISOString() } };
  }, []);
  const { offers } = useOffers(filters);
  const todayOffers = offers.filter((o) => o.detectedAt >= todayStart);
  const today = summarize(todayOffers);
  const change = percentChange(
    today.net,
    averageDailyNet(offers.filter((o) => o.detectedAt < todayStart)),
  );
  const goal = goalProgress(today.net, dailyGoal);
  const guideSeen = usePreferencesStore((s) => s.readerGuideSeen);

  useEffect(() => {
    if (guideSeen || !RideReader) return;
    const ready =
      RideReader.hasConsent() &&
      RideReader.isAccessibilityEnabled() &&
      RideReader.isScreenCaptureActive() &&
      RideReader.isBatteryUnrestricted();
    if (ready) void usePreferencesStore.getState().setReaderGuideSeen();
    else router.push('/realtime-guide');
  }, [guideSeen]);

  return (
    <Screen>
      <View>
        <AppText variant="title">
          {greeting()}
          {name ? `, ${name}` : ''}! 👋
        </AppText>
        <AppText muted>Vamos maximizar seus ganhos hoje?</AppText>
      </View>

      <Card style={styles.earnings}>
        <View style={styles.flex}>
          <View style={styles.inline}>
            <ChartColumn size={18} color={colors.primary} />
            <AppText variant="label">Ganhos do dia</AppText>
          </View>
          <AppText variant="display">{formatCurrency(today.net)}</AppText>
          {change !== undefined ? (
            <View style={styles.inline}>
              <ChangeBadge change={change} />
              <AppText variant="caption" muted>
                vs. média da semana
              </AppText>
            </View>
          ) : (
            <AppText variant="caption" muted>
              lucro líquido estimado
            </AppText>
          )}
        </View>
        <Sparkline data={cumulativeNetSeries(todayOffers)} />
      </Card>

      <View style={styles.kpis}>
        <Pressable
          style={styles.kpi}
          onPress={() => router.push('/goals')}
          accessibilityRole="button"
        >
          <View style={styles.inline}>
            <Target size={16} color={colors.primary} />
            <AppText variant="caption">Meta do dia</AppText>
          </View>
          {goal ? (
            <>
              <AppText variant="metric">{formatCurrency(dailyGoal)}</AppText>
              <View style={styles.inline}>
                <View style={styles.flex}>
                  <ProgressBar ratio={goal.ratio} />
                </View>
                <AppText variant="caption">{formatPercent(goal.ratio)}</AppText>
              </View>
            </>
          ) : (
            <AppText variant="label" color={colors.primary}>
              Definir meta
            </AppText>
          )}
        </Pressable>
        <View style={styles.kpi}>
          <View style={styles.inline}>
            <Car size={16} color={colors.primary} />
            <AppText variant="caption">Corridas</AppText>
          </View>
          <AppText variant="metric">{today.accepted}</AppText>
        </View>
        <View style={styles.kpi}>
          <View style={styles.inline}>
            <Clock size={16} color={colors.primary} />
            <AppText variant="caption">R$/hora</AppText>
          </View>
          <AppText variant="metric">{formatCurrency(today.perHour)}</AppText>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/realtime')}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Card highlight style={styles.realtime}>
          <View style={styles.play}>
            <Play size={20} color={colors.onPrimary} fill={colors.onPrimary} />
          </View>
          <View style={styles.flex}>
            <AppText variant="label">Avaliador em tempo real</AppText>
            <View style={styles.inline}>
              <AppText variant="caption" muted>
                Em testes na
              </AppText>
              <PlatformBadge platform="uber" />
              <PlatformBadge platform="99" />
            </View>
          </View>
          <ChevronRight size={22} color={colors.textMuted} />
        </Card>
      </Pressable>

      <View style={styles.grid}>
        {shortcuts.map(({ label, icon: Icon, href }) => (
          <Pressable
            key={label}
            style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}
            onPress={() => router.push(href)}
            accessibilityRole="button"
            accessibilityLabel={label.replace('\n', ' ')}
          >
            <Icon size={28} color={colors.primary} strokeWidth={2} />
            <AppText variant="label" style={styles.tileLabel}>
              {label}
            </AppText>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  earnings: { flexDirection: 'row', alignItems: 'flex-end' },
  kpis: { flexDirection: 'row', gap: spacing.sm },
  kpi: {
    flex: 1,
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: colors.edge,
    backgroundColor: colors.surface,
  },
  realtime: { flexDirection: 'row', alignItems: 'center' },
  play: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: glow.strong,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '31.8%',
    aspectRatio: 1.1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: colors.edge,
    backgroundColor: colors.surface,
  },
  tilePressed: { borderColor: colors.primary },
  pressed: { opacity: 0.85 },
  tileLabel: { textAlign: 'center' },
});
