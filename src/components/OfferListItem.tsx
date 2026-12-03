import { Link } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { dayKey } from '@/core/analytics';
import { formatCurrency, formatKm, formatMin } from '@/core/format';
import type { OfferRecord } from '@/db/models';
import { platformLabel, statusLabel } from '@/i18n/labels';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { ColorTag, PlatformBadge, StatusPill } from './badges';

/** "Hoje, 12:14" / "Ontem, 09:21" / "28/11, 18:40". */
export function formatDateTime(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (dayKey(iso) === dayKey(now.toISOString())) return `Hoje, ${time}`;
  if (dayKey(iso) === dayKey(yesterday.toISOString())) return `Ontem, ${time}`;
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}, ${time}`;
}

export function OfferListItem({ offer }: { offer: OfferRecord }) {
  const km = offer.pickupKm + offer.tripKm;
  const min = offer.pickupMin + offer.tripMin;
  return (
    <Link href={{ pathname: '/offer/[id]', params: { id: offer.id } }} asChild>
      <Pressable
        style={[styles.item, { borderLeftColor: colors.traffic[offer.color] }]}
        accessibilityRole="button"
        accessibilityLabel={`${platformLabel[offer.platform]}, ${formatDateTime(offer.detectedAt)}, ${formatCurrency(offer.finalPrice ?? offer.price)}, ${statusLabel[offer.status]}`}
      >
        <View style={styles.left}>
          <PlatformBadge platform={offer.platform} />
          <AppText variant="metric">{formatCurrency(offer.finalPrice ?? offer.price)}</AppText>
        </View>
        <View style={styles.middle}>
          <AppText variant="label">{formatDateTime(offer.detectedAt)}</AppText>
          <AppText variant="caption" muted>
            {formatKm(km)} · {formatMin(min)}
          </AppText>
          <ColorTag color={offer.color} />
        </View>
        <StatusPill status={offer.status} />
        <ChevronRight size={18} color={colors.textMuted} />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: colors.edge,
    borderLeftWidth: 4,
  },
  left: { gap: spacing.xs, alignItems: 'flex-start', minWidth: 96 },
  middle: { flex: 1, gap: 2 },
});
