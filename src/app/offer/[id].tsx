import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import {
  AppText,
  Button,
  Card,
  EvaluationCard,
  formatDateTime,
  Screen,
  ScreenTitle,
  Segmented,
  TextField,
} from '@/components';
import { formatCurrency, formatKm, formatMin, formatNumber, parseDecimal } from '@/core/format';
import type { OfferStatus } from '@/core/types';
import type { OfferRecord } from '@/db/models';
import { deleteOffer, getOffer, updateOffer } from '@/db/offers';
import { platformLabel, sourceLabel, statusLabel } from '@/i18n/labels';
import { colors, spacing } from '@/theme';

const statusOptions = (['accepted', 'declined', 'expired'] as OfferStatus[]).map((s) => ({
  value: s,
  label: statusLabel[s],
}));

/** RF30–RF31 */
export default function OfferDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [offer, setOffer] = useState<OfferRecord | null | undefined>(undefined);
  const [finalPrice, setFinalPrice] = useState('');
  const [priceError, setPriceError] = useState<string>();

  const apply = (o: OfferRecord | undefined) => {
    setOffer(o ?? null);
    setFinalPrice(o?.finalPrice != null ? formatNumber(o.finalPrice) : '');
  };
  const load = async () => apply(await getOffer(id));

  useEffect(() => {
    let alive = true;
    getOffer(id).then((o) => {
      if (alive) apply(o);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  if (offer === undefined) return null;
  if (offer === null) {
    return (
      <Screen>
        <AppText>Oferta não encontrada.</AppText>
      </Screen>
    );
  }

  const setStatus = async (status: OfferStatus) => {
    await updateOffer(offer.id, { status });
    await load();
  };

  const saveFinalPrice = async () => {
    const value = finalPrice.trim() === '' ? null : parseDecimal(finalPrice);
    if (value !== null && !(value >= 0)) {
      setPriceError('Valor inválido');
      return;
    }
    setPriceError(undefined);
    await updateOffer(offer.id, { finalPrice: value });
    await load();
  };

  const remove = () =>
    Alert.alert('Excluir oferta?', 'Ela some do histórico e dos relatórios.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          await deleteOffer(offer.id);
          router.back();
        },
      },
    ]);

  const hours = (offer.pickupMin + offer.tripMin) / 60;

  return (
    <Screen>
      <ScreenTitle
        back
        title="Detalhe da oferta"
        subtitle={`${platformLabel[offer.platform]} · ${formatDateTime(offer.detectedAt)} · ${sourceLabel[offer.source]}`}
      />

      <EvaluationCard
        title="Oferta avaliada"
        evaluation={{
          color: offer.color,
          perKm: offer.perKm,
          perHour: offer.perHour,
          profit: offer.profit,
          profitPerHour: hours > 0 ? offer.profit / hours : 0,
          costPerKm: offer.costPerKm,
          mainReason: offer.mainReason ?? undefined,
          failed: [],
        }}
      />

      <Card>
        <Row label="Valor ofertado" value={formatCurrency(offer.price)} />
        <Row
          label="Até o embarque"
          value={`${formatKm(offer.pickupKm)} · ${formatMin(offer.pickupMin)}`}
        />
        <Row label="Corrida" value={`${formatKm(offer.tripKm)} · ${formatMin(offer.tripMin)}`} />
        {offer.passengerRating != null ? (
          <Row label="Nota do passageiro" value={formatNumber(offer.passengerRating)} />
        ) : null}
        {offer.destinationText ? <Row label="Destino" value={offer.destinationText} /> : null}
      </Card>

      <Segmented
        label="Situação"
        options={statusOptions}
        value={offer.status}
        onChange={setStatus}
      />

      <View style={styles.priceRow}>
        <TextField
          label="Valor final recebido"
          value={finalPrice}
          onChangeText={setFinalPrice}
          keyboardType="decimal-pad"
          suffix="R$"
          placeholder={formatNumber(offer.price)}
          error={priceError}
          hint="Se a corrida pagou diferente da oferta (vazio = valor ofertado)."
        />
        <Button title="Salvar" variant="secondary" onPress={saveFinalPrice} />
      </View>

      <Button title="Excluir oferta" variant="ghost" onPress={remove} />
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <AppText muted>{label}</AppText>
      <AppText color={colors.text} style={styles.value}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  value: { flexShrink: 1, textAlign: 'right' },
  priceRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
});
