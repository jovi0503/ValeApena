import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, OfferListItem, ScreenTitle, Select, useChromeInsets } from '@/components';
import { periodStartIso, type Period } from '@/core/summary';
import type { Color, OfferStatus, Platform } from '@/core/types';
import { useOffers } from '@/hooks/useOffers';
import { colorFilterLabel, platformLabel, statusLabel } from '@/i18n/labels';
import { spacing } from '@/theme';

type Any = 'any';
const ANY: Any = 'any';

const periodOptions: { value: Period; label: string }[] = [
  { value: 'today', label: 'Hoje' },
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: 'all', label: 'Tudo' },
];
const platformOptions = [
  { value: ANY, label: 'Uber e 99' },
  ...(['uber', '99'] as Platform[]).map((p) => ({ value: p, label: platformLabel[p] })),
];
const colorOptions = [
  { value: ANY, label: 'Todas as cores' },
  ...(['green', 'yellow', 'red'] as Color[]).map((c) => ({ value: c, label: colorFilterLabel[c] })),
];
const statusOptions = [
  { value: ANY, label: 'Todas' },
  ...(['accepted', 'declined', 'expired'] as OfferStatus[]).map((s) => ({
    value: s,
    label: `${statusLabel[s]}s`,
  })),
];

const pick = <T extends string>(value: unknown, allowed: readonly T[]): T | undefined =>
  allowed.includes(value as T) ? (value as T) : undefined;

/** RF29. Aceita filtros iniciais por parâmetro (ex.: vindo de "Dinheiro deixado na mesa"). */
type Params = { period?: string; color?: string; status?: string };

export default function HistoryScreen() {
  const params = useLocalSearchParams<Params>();
  // Remonta quando outra tela abre o histórico com filtros novos.
  return <HistoryList key={JSON.stringify(params)} params={params} />;
}

function HistoryList({ params }: { params: Params }) {
  const [period, setPeriod] = useState<Period>(
    pick(params.period, ['today', '7d', '30d', 'all'] as const) ?? 'today',
  );
  const [platform, setPlatform] = useState<Platform | Any>(ANY);
  const [color, setColor] = useState<Color | Any>(
    pick(params.color, ['green', 'yellow', 'red'] as const) ?? ANY,
  );
  const [status, setStatus] = useState<OfferStatus | Any>(
    pick(params.status, ['accepted', 'declined', 'expired'] as const) ?? ANY,
  );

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
  const chrome = useChromeInsets();

  return (
    <FlatList
      contentContainerStyle={[
        styles.content,
        { paddingTop: chrome.top + spacing.sm, paddingBottom: chrome.bottom + spacing.xl },
      ]}
      data={offers}
      keyExtractor={(o) => o.id}
      renderItem={({ item }) => <OfferListItem offer={item} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <ScreenTitle title="Histórico de ofertas" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chips}>
              <Select
                variant="chip"
                title="Período"
                options={periodOptions}
                value={period}
                onChange={setPeriod}
              />
              <Select
                variant="chip"
                title="Plataforma"
                options={platformOptions}
                value={platform}
                onChange={setPlatform}
                neutral={ANY}
              />
              <Select
                variant="chip"
                title="Cor"
                options={colorOptions}
                value={color}
                onChange={setColor}
                neutral={ANY}
              />
              <Select
                variant="chip"
                title="Situação"
                options={statusOptions}
                value={status}
                onChange={setStatus}
                neutral={ANY}
              />
            </View>
          </ScrollView>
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
  content: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  header: { gap: spacing.md, marginBottom: spacing.sm },
  chips: { flexDirection: 'row', gap: spacing.sm },
  empty: { textAlign: 'center', marginTop: spacing.xl },
});
