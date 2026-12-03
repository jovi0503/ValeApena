import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, glass, glow, radius, spacing } from '@/theme';

type Props = ViewProps & {
  highlight?: boolean;
  accent?: string;
};

export function Card({ style, highlight, accent, children, ...rest }: Props) {
  return (
    <View
      style={[
        styles.card,
        highlight && styles.highlight,
        accent ? { borderColor: accent, boxShadow: `0 0 14px ${accent}55` } : null,
        style,
      ]}
      {...rest}
    >
      <LinearGradient
        colors={highlight ? glass.limeHighlight : glass.highlight}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.6 }}
        style={styles.sheen}
        pointerEvents="none"
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: colors.edge,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.lg - 1,
  },
  highlight: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceAlt,
    boxShadow: glow.soft,
  },
});
