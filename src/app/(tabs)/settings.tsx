import { router, type Href } from 'expo-router';
import {
  Car,
  ChevronRight,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  Trash2,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, Screen, ScreenTitle, TextField } from '@/components';
import { formatCurrency } from '@/core/format';
import { PRIVACY_POLICY_URL } from '@/core/links';
import { useAuthStore } from '@/stores/auth';
import { selectActiveVehicle, useConfigStore } from '@/stores/config';
import { usePreferencesStore } from '@/stores/preferences';
import { colors, radius, spacing } from '@/theme';

export default function SettingsScreen() {
  const vehicle = useConfigStore(selectActiveVehicle);
  const ruleSets = useConfigStore((s) => s.ruleSets);
  const activeRules = ruleSets.filter((r) => r.isActive);
  const { displayName, setDisplayName, dailyGoal } = usePreferencesStore();
  const { session, localMode, signOut, deleteAccount } = useAuthStore();
  const [name, setName] = useState(displayName);
  const [nameSaved, setNameSaved] = useState(false);

  const handleSignOut = async () => {
    const error = await signOut();
    if (error) Alert.alert('Não foi possível sair', error);
  };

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
    <Screen>
      <ScreenTitle title="Configurações" />

      <Card>
        <View style={styles.inline}>
          <User size={20} color={colors.primary} />
          <AppText variant="label">Perfil</AppText>
        </View>
        <View style={styles.nameRow}>
          <TextField
            label="Como quer ser chamado"
            value={name}
            onChangeText={(t) => {
              setName(t);
              setNameSaved(false);
            }}
            placeholder="Seu nome"
            autoCapitalize="words"
          />
          <Button
            title={nameSaved ? '✓' : 'Salvar'}
            variant="secondary"
            onPress={async () => {
              await setDisplayName(name);
              setNameSaved(true);
            }}
          />
        </View>
      </Card>

      <View style={styles.links}>
        <LinkRow
          icon={Car}
          title="Veículos e custos"
          detail={vehicle?.name ?? 'Nenhum veículo ativo'}
          href="/vehicles-costs"
        />
        <LinkRow
          icon={SlidersHorizontal}
          title="Regras de avaliação"
          detail={activeRules.map((r) => r.name).join(', ') || 'Nenhuma regra ativa'}
          href="/evaluation-rules"
        />
        <LinkRow
          icon={Target}
          title="Metas"
          detail={dailyGoal > 0 ? `Meta diária de ${formatCurrency(dailyGoal)}` : 'Sem meta'}
          href="/goals"
        />
      </View>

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
            <Button title="Sair" icon={LogOut} variant="secondary" onPress={handleSignOut} />
            <Button
              title="Excluir conta e dados"
              icon={Trash2}
              variant="danger"
              onPress={confirmDelete}
            />
          </>
        )}
      </Card>

      <Card>
        <AppText variant="label">Privacidade</AppText>
        <AppText muted>
          Quais dados o ValeApena usa, onde eles ficam e como pedir a exclusão.
        </AppText>
        <Button
          title="Política de privacidade"
          icon={ShieldCheck}
          variant="secondary"
          onPress={() => void Linking.openURL(PRIVACY_POLICY_URL)}
        />
      </Card>
    </Screen>
  );
}

function LinkRow({
  icon: Icon,
  title,
  detail,
  href,
}: {
  icon: LucideIcon;
  title: string;
  detail: string;
  href: Href;
}) {
  return (
    <Pressable style={styles.link} onPress={() => router.push(href)} accessibilityRole="button">
      <Icon size={24} color={colors.primary} />
      <View style={styles.flex}>
        <AppText variant="label">{title}</AppText>
        <AppText variant="caption" muted numberOfLines={1}>
          {detail}
        </AppText>
      </View>
      <ChevronRight size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  nameRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  links: { gap: spacing.sm },
  link: {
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
});
