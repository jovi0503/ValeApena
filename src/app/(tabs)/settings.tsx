import type { ReactNode } from 'react';
import { Link } from 'expo-router';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, Screen } from '@/components';
import { costPerKm } from '@/core/evaluate';
import { formatCurrency } from '@/core/format';
import { toVehicleCosts } from '@/db/models';
import { platformLabel, vehicleTypeLabel } from '@/i18n/labels';
import { useAuthStore } from '@/stores/auth';
import { useConfigStore } from '@/stores/config';
import { colors, radius, spacing } from '@/theme';

export default function SettingsScreen() {
  const { vehicles, ruleSets, setActiveVehicle, setActiveRuleSet } = useConfigStore();
  const { session, localMode, signOut, deleteAccount } = useAuthStore();

  const confirmDelete = () =>
    Alert.alert(
      'Excluir conta?',
      'Sua conta e todos os dados no servidor serão apagados. Não dá para desfazer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            const error = await deleteAccount();
            if (error) Alert.alert('Não foi possível excluir', error);
          },
        },
      ],
    );

  return (
    <Screen edges={[]}>
      <Section title="Veículos" addHref="/vehicles/new">
        {vehicles.map((v) => (
          <Item
            key={v.id}
            href={`/vehicles/${v.id}`}
            title={v.name}
            subtitle={`${vehicleTypeLabel[v.type]} · ${formatCurrency(costPerKm(toVehicleCosts(v)))}/km`}
            active={v.isActive}
            onActivate={() => setActiveVehicle(v.id)}
          />
        ))}
      </Section>

      <Section title="Regras" addHref="/rule-sets/new">
        {ruleSets.map((r) => (
          <Item
            key={r.id}
            href={`/rule-sets/${r.id}`}
            title={r.name}
            subtitle={r.platform ? `Só ${platformLabel[r.platform]}` : 'Uber e 99'}
            active={r.isActive}
            onActivate={() => setActiveRuleSet(r.id)}
          />
        ))}
        <AppText variant="caption" muted>
          Uma regra ativa por plataforma. A regra “só Uber/99” tem prioridade sobre a geral.
        </AppText>
      </Section>

      <Card>
        <AppText variant="label">Conta</AppText>
        {localMode ? (
          <AppText muted>
            Modo local: o Supabase ainda não foi configurado, então os dados ficam só neste
            aparelho.
          </AppText>
        ) : (
          <>
            <AppText muted>{session?.user.email}</AppText>
            <Button title="Sair" variant="secondary" onPress={signOut} />
            <Button title="Excluir conta e dados" variant="danger" onPress={confirmDelete} />
          </>
        )}
      </Card>
    </Screen>
  );
}

function Section({
  title,
  addHref,
  children,
}: {
  title: string;
  addHref: '/vehicles/new' | '/rule-sets/new';
  children: ReactNode;
}) {
  return (
    <Card>
      <View style={styles.sectionHeader}>
        <AppText variant="label">{title}</AppText>
        <Link href={addHref} asChild>
          <Button title="Adicionar" variant="ghost" />
        </Link>
      </View>
      {children}
    </Card>
  );
}

type ItemProps = {
  href: `/vehicles/${string}` | `/rule-sets/${string}`;
  title: string;
  subtitle: string;
  active: boolean;
  onActivate: () => void;
};

function Item({ href, title, subtitle, active, onActivate }: ItemProps) {
  return (
    <View style={styles.item}>
      <Link href={href} asChild>
        <Pressable style={styles.itemBody} accessibilityRole="button">
          <AppText variant="label">{title}</AppText>
          <AppText variant="caption" muted>
            {subtitle}
          </AppText>
        </Pressable>
      </Link>
      {active ? (
        <View style={styles.badge}>
          <AppText variant="caption" color={colors.onPrimary}>
            Ativo
          </AppText>
        </View>
      ) : (
        <Button title="Ativar" variant="secondary" onPress={onActivate} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  itemBody: { flex: 1, gap: 2, paddingVertical: spacing.xs },
  badge: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
});
