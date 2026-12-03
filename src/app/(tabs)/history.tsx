import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { AppText, Segmented } from '@/components';
import { OfferListItem } from '@/components/OfferListItem';
import { periodStartIso, type Period } from '@/core/summary';
import type { Color, OfferStatus, Platform } from '@/core/types';
import { useOffers } from '@/hooks/useOffers';
import { colorLabel, platformLabel, statusLabel } from '@/i18n/labels';
import { colors, spacing } from '@/theme';

type Any = 'any';
const ANY: Any = 'any';

const periodOptions: { value: Period; label: string }[] = [
  { value: 'today', label: 'Hoje' },
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: 'all', label: 'Tudo' },
];
const platformOptions = [
  { value: ANY, label: 'Todas' },
  ...(['uber', '99'] as Platform[]).map((p) => ({ value: p, label: platformLabel[p] })),
];
const colorOptions = [
  { value: ANY, label: 'Todas' },
  ...(['green', 'yellow', 'red'] as Color[]).map((c) => ({ value: c, label: colorLabel[c] })),
];
const statusOptions = [
  { value: ANY, label: 'Todas' },
  ...(['accepted', 'declined', 'expired'] as OfferStatus[]).map((s) => ({
    value: s,
    label: statusLabel[s],
  })),
];

/** RF29 */
export default function HistoryScreen() {
  const [period, setPeriod] = useState<Period>('7d');
  const [platform, setPlatform] = useState<Platform | Any>(ANY);
  const [color, setColor] = useState<Color | Any>(ANY);
  const [status, setStatus] = useState<OfferStatus | Any>(ANY);

  const filters = useMemo(
    () => ({
      from: periodStartIso(period),
      platform: platform === ANY ? undefined : platform,
      color: color === ANY ? undefined : color,
      status: status === ANY ? undefined : status,
    }),
    [period, platform, color, status],
  );
  const { offers, loading } = useOffers(filters);

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={offers}
      keyExtractor={(o) => o.id}
      renderItem={({ item }) => <OfferListItem offer={item} />}
      ListHeaderComponent={
        <View style={styles.filters}>
          <Segmented label="Período" options={periodOptions} value={period} onChange={setPeriod} />
          <Segmented
            label="Plataforma"
            options={platformOptions}
            value={platform}
            onChange={setPlatform}
          />
          <Segmented label="Cor" options={colorOptions} value={color} onChange={setColor} />
          <Segmented label="Situação" options={statusOptions} value={status} onChange={setStatus} />
        </View>
      }
      ListEmptyComponent={
        loading ? undefined : (
          <AppText muted style={styles.empty}>
            Nenhuma oferta neste filtro. Avalie uma corrida na calculadora e salve no histórico.
          </AppText>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.sm },
  filters: { gap: spacing.md, marginBottom: spacing.md },
  empty: { textAlign: 'center', marginTop: spacing.xl },
});
