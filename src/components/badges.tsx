import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Scale,
  ThumbsDown,
  ThumbsUp,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { formatPercent } from '@/core/format';
import type { Color, OfferStatus, Platform } from '@/core/types';
import { colorLabel, colorTagLabel, platformLabel, statusLabel } from '@/i18n/labels';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';

const verdictIcon: Record<Color, LucideIcon> = { green: ThumbsUp, yellow: Scale, red: ThumbsDown };

/** Selo do semáforo: "VALE A PENA" / "TALVEZ" / "NÃO VALE" (ícone + texto, nunca só cor). */
export function VerdictBadge({ color, compact }: { color: Color; compact?: boolean }) {
  const Icon = verdictIcon[color];
  return (
    <View style={[styles.verdict, compact && styles.verdictCompact]}>
      <LinearGradient colors={colors.verdict[color]} style={StyleSheet.absoluteFill} />
      <Icon size={compact ? 18 : 28} color="#FFFFFF" fill="#FFFFFF" strokeWidth={1.5} />
      <AppText variant={compact ? 'label' : 'verdict'} color="#FFFFFF">
        {colorLabel[color]}
      </AppText>
    </View>
  );
}

/** Variação contra a base (ex.: "+12%" vs. média da semana). */
export function ChangeBadge({ change }: { change: number }) {
  const up = change >= 0;
  const color = up ? colors.traffic.green : colors.traffic.red;
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <View style={[styles.pill, { backgroundColor: `${color}22` }]}>
      <Icon size={12} color={color} strokeWidth={3} />
      <AppText variant="caption" color={color}>
        {up ? '+' : ''}
        {formatPercent(change)}
      </AppText>
    </View>
  );
}

export function PlatformBadge({ platform }: { platform: Platform }) {
  const p = colors.platform[platform];
  return (
    <View style={[styles.platform, { backgroundColor: p.bg, borderColor: p.border }]}>
      <AppText variant="label" color={p.fg}>
        {platformLabel[platform]}
      </AppText>
    </View>
  );
}

/** Tag da cor do semáforo ("Verde", "Amarela", "Vermelha"). */
export function ColorTag({ color }: { color: Color }) {
  const c = colors.traffic[color];
  return (
    <View style={[styles.pill, styles.outlined, { borderColor: c, backgroundColor: `${c}1A` }]}>
      <AppText variant="caption" color={c}>
        {colorTagLabel[color]}
      </AppText>
    </View>
  );
}

const statusStyle: Record<OfferStatus, { icon: LucideIcon; color: string }> = {
  accepted: { icon: Check, color: colors.traffic.green },
  declined: { icon: X, color: colors.traffic.red },
  expired: { icon: Clock, color: colors.textMuted },
};

export function StatusPill({ status }: { status: OfferStatus }) {
  const { icon: Icon, color } = statusStyle[status];
  return (
    <View
      style={[
        styles.pill,
        styles.outlined,
        styles.status,
        { borderColor: `${color}88`, backgroundColor: `${color}1A` },
      ]}
    >
      <Icon size={14} color={color} strokeWidth={3} />
      <AppText variant="caption" color={colors.text}>
        {statusLabel[status]}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  verdict: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    minHeight: 60,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  verdictCompact: { minHeight: 40, gap: spacing.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 3,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  outlined: { borderWidth: 1 },
  status: { paddingVertical: 4, paddingHorizontal: spacing.sm + 2 },
  platform: {
    minWidth: 48,
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
});
