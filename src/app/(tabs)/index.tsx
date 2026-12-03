import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, Card, Screen, TextField } from '@/components';
import { costPerKm } from '@/core/evaluate';
import { formatCurrency, formatKm, formatNumber, parseDecimal } from '@/core/format';
import { startOfDayIso, summarize } from '@/core/summary';
import { toVehicleCosts } from '@/db/models';
import { useOffers } from '@/hooks/useOffers';
import { fuelUnit } from '@/i18n/labels';
import { selectActiveVehicle, useConfigStore } from '@/stores/config';
import { colors, spacing } from '@/theme';

export default function HomeScreen() {
  const vehicle = useConfigStore(selectActiveVehicle);
  const updateFuelPrice = useConfigStore((s) => s.updateFuelPrice);
  const filters = useMemo(() => ({ from: startOfDayIso() }), []);
  const { offers } = useOffers(filters);
  const today = summarize(offers);

  const [fuel, setFuel] = useState('');
  const [fuelError, setFuelError] = useState<string>();
  const [fuelSaved, setFuelSaved] = useState(false);

  // RF08
  const saveFuel = async () => {
    const value = parseDecimal(fuel);
    if (!vehicle || !(value > 0)) {
      setFuelError('Preço inválido');
      return;
    }
    await updateFuelPrice(vehicle.id, value);
    setFuel('');
    setFuelError(undefined);
    setFuelSaved(true);
  };

  return (
    <Screen edges={[]}>
      {/* RF28 — liga/desliga do serviço entra na fase 2 (módulo nativo). */}
      <Card>
        <AppText variant="label">Leitura automática</AppText>
        <AppText muted>
          Em breve: o app vai ler as ofertas da Uber e da 99 e mostrar o semáforo por cima. Por
          enquanto, use a calculadora.
        </AppText>
      </Card>

      <Card>
        <AppText variant="label">Hoje</AppText>
        <AppText variant="metric">{formatCurrency(today.net)}</AppText>
        <AppText variant="caption" muted>
          lucro líquido estimado
        </AppText>
        <View style={styles.row}>
          <Stat label="Bruto" value={formatCurrency(today.gross)} />
          <Stat label="Corridas" value={String(today.accepted)} />
          <Stat label="Rodado" value={formatKm(today.km)} />
        </View>
        <AppText variant="caption" muted>
          {today.offers} oferta(s) avaliada(s) hoje
        </AppText>
      </Card>

      {vehicle ? (
        <Card>
          <AppText variant="label">{vehicle.name}</AppText>
          <AppText muted>
            Custo: {formatCurrency(costPerKm(toVehicleCosts(vehicle)))}/km · combustível a{' '}
            {formatCurrency(vehicle.fuelPrice)}
            {fuelUnit[vehicle.fuelType].price.replace('R$', '')}
          </AppText>
          <View style={styles.fuelRow}>
            <TextField
              label="Atualizar preço do combustível"
              value={fuel}
              onChangeText={(t) => {
                setFuel(t);
                setFuelSaved(false);
              }}
              keyboardType="decimal-pad"
              placeholder={formatNumber(vehicle.fuelPrice)}
              suffix={fuelUnit[vehicle.fuelType].price}
              error={fuelError}
              hint={fuelSaved ? 'Preço atualizado.' : undefined}
            />
            <Button title="Salvar" variant="secondary" onPress={saveFuel} disabled={fuel === ''} />
          </View>
        </Card>
      ) : null}

      <Link href="/calculator" asChild>
        <Button title="Avaliar uma corrida" />
      </Link>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="caption" muted>
        {label}
      </AppText>
      <AppText variant="label" color={colors.text}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  stat: { flex: 1 },
  fuelRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
});
