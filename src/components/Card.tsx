import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, glow, radius, spacing } from '@/theme';

type Props = ViewProps & {
  /** Borda verde com brilho (cards de destaque do design). */
  highlight?: boolean;
  /** Cor da borda (ex.: cor do semáforo). Sobrepõe `highlight`. */
  accent?: string;
};

export function Card({ style, highlight, accent, ...rest }: Props) {
  return (
    <View
      style={[
        styles.card,
        highlight && styles.highlight,
        accent ? { borderColor: accent, boxShadow: `0 0 14px ${accent}55` } : null,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  highlight: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceAlt,
    boxShadow: glow.soft,
  },
});
