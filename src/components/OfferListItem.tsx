import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatCurrency, formatKm } from '@/core/format';
import type { OfferRecord } from '@/db/models';
import { platformLabel, statusLabel } from '@/i18n/labels';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function OfferListItem({ offer }: { offer: OfferRecord }) {
  return (
    <Link href={{ pathname: '/offer/[id]', params: { id: offer.id } }} asChild>
      <Pressable style={styles.item} accessibilityRole="button">
        <View style={[styles.dot, { backgroundColor: colors.traffic[offer.color] }]} />
        <View style={styles.body}>
          <AppText variant="label">
            {formatCurrency(offer.finalPrice ?? offer.price)} ·{' '}
            {formatKm(offer.pickupKm + offer.tripKm)}
          </AppText>
          <AppText variant="caption" muted>
            {platformLabel[offer.platform]} · {formatDateTime(offer.detectedAt)} ·{' '}
            {statusLabel[offer.status]}
          </AppText>
        </View>
        <AppText variant="label">{formatCurrency(offer.perKm)}/km</AppText>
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
  },
  dot: { width: 14, height: 14, borderRadius: radius.pill },
  body: { flex: 1, gap: 2 },
});
