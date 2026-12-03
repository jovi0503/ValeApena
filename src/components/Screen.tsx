import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { useChromeInsets } from './GlassChrome';

type Props = {
  children: ReactNode;
  scroll?: boolean;
};

/**
 * Tela transparente sobre o AppBackground. Reserva o espaço das barras de vidro
 * (cabeçalho e abas), que ficam por cima para o conteúdo rolar por baixo delas.
 */
export function Screen({ children, scroll = true }: Props) {
  const { top, bottom } = useChromeInsets();
  const padding = { paddingTop: top + spacing.sm, paddingBottom: bottom + spacing.xl };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior="height">
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, padding]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill, padding]}>{children}</View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, gap: spacing.lg },
});
