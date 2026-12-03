import { router } from 'expo-router';
import { Car, ChevronDown, ChevronUp, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, Screen, ScreenTitle, VehicleFormView } from '@/components';
import { costPerKm } from '@/core/evaluate';
import { formatCurrency } from '@/core/format';
import { toVehicleCosts } from '@/db/models';
import { vehicleToForm } from '@/forms/schemas';
import { vehicleTypeLabel } from '@/i18n/labels';
import { selectActiveVehicle, useConfigStore } from '@/stores/config';
import { colors, radius, spacing } from '@/theme';

/** M2 — edita o veículo ativo; troca/adiciona pela lista expansível. */
export default function VehiclesCostsScreen() {
  const vehicles = useConfigStore((s) => s.vehicles);
  const active = useConfigStore(selectActiveVehicle);
  const { saveVehicle, setActiveVehicle } = useConfigStore();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <Screen>
      <ScreenTitle
        icon={Car}
        title="Veículos e custos"
        subtitle="Gerencie seu veículo, consumo e custos de operação."
      />

      <Pressable
        style={styles.activeRow}
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <Car size={26} color={colors.primary} />
        <View style={styles.flex}>
          <AppText variant="label">Veículo ativo</AppText>
          <AppText muted>{active?.name ?? '—'}</AppText>
        </View>
        {open ? (
          <ChevronUp size={20} color={colors.textMuted} />
        ) : (
          <ChevronDown size={20} color={colors.textMuted} />
        )}
      </Pressable>

      {open ? (
        <Card>
          {vehicles.map((v) => (
            <View key={v.id} style={styles.vehicle}>
              <Pressable
                style={styles.flex}
                onPress={() => router.push(`/vehicles/${v.id}`)}
                accessibilityRole="button"
              >
                <AppText variant="label">{v.name}</AppText>
                <AppText variant="caption" muted>
                  {vehicleTypeLabel[v.type]} · {formatCurrency(costPerKm(toVehicleCosts(v)))}/km
                </AppText>
              </Pressable>
              {v.isActive ? (
                <AppText variant="label" color={colors.primary}>
                  Ativo
                </AppText>
              ) : (
                <Button
                  title="Usar"
                  variant="secondary"
                  onPress={async () => {
                    await setActiveVehicle(v.id);
                    setOpen(false);
                  }}
                />
              )}
            </View>
          ))}
          <Button
            title="Adicionar veículo"
            icon={Plus}
            variant="ghost"
            onPress={() => router.push('/vehicles/new')}
          />
        </Card>
      ) : null}

      {active ? (
        <VehicleFormView
          // Remonta o formulário ao trocar de veículo ou salvar.
          key={`${active.id}-${active.updatedAt}`}
          initial={vehicleToForm(active)}
          submitLabel={saved ? 'Salvo ✓' : 'Salvar alterações'}
          onSubmit={async (input) => {
            await saveVehicle(input, active.id);
            setSaved(true);
          }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: colors.edge,
    backgroundColor: colors.surface,
  },
  vehicle: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
