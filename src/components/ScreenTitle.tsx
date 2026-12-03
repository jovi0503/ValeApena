import { router } from 'expo-router';
import { ArrowLeft, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';

import { AppText } from './AppText';

type Props = {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  back?: boolean;
  /** Elemento à direita (ex.: seletor de período). */
  right?: ReactNode;
};

/** Título de tela do design: ícone verde (ou voltar) + título + subtítulo. */
export function ScreenTitle({ title, subtitle, icon: Icon, back, right }: Props) {
  return (
    <View style={styles.row}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          hitSlop={12}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
      ) : Icon ? (
        <Icon size={30} color={colors.primary} strokeWidth={2} />
      ) : null}
      <View style={styles.texts}>
        <AppText variant="title">{title}</AppText>
        {subtitle ? <AppText muted>{subtitle}</AppText> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  texts: { flex: 1 },
});
