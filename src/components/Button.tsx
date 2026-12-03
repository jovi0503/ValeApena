import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { colors, glow, radius, spacing } from '@/theme';

import { AppText } from './AppText';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

type Props = Omit<PressableProps, 'children'> & {
  title: string;
  variant?: Variant;
  loading?: boolean;
  icon?: LucideIcon;
};

const fg: Record<Variant, string> = {
  primary: colors.onPrimary,
  secondary: colors.text,
  danger: colors.onDanger,
  ghost: colors.primary,
};

export function Button({
  title,
  variant = 'primary',
  loading,
  disabled,
  icon: Icon,
  style,
  ...rest
}: Props) {
  const isDisabled = disabled || loading;
  const color = fg[variant];

  const content = loading ? (
    <ActivityIndicator color={color} />
  ) : (
    <View style={styles.content}>
      {Icon ? <Icon size={20} color={color} strokeWidth={2.4} /> : null}
      <AppText variant={variant === 'primary' ? 'metric' : 'label'} color={color}>
        {title}
      </AppText>
    </View>
  );

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      style={(state) => [
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'danger' && styles.danger,
        { opacity: isDisabled ? 0.45 : state.pressed ? 0.85 : 1 },
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      {variant === 'primary' ? (
        <LinearGradient
          colors={[colors.primaryGlow, colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[StyleSheet.absoluteFill, styles.gradient]}
        />
      ) : null}
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  primary: { boxShadow: glow.strong },
  secondary: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  danger: { backgroundColor: colors.danger },
  gradient: { borderRadius: radius.md },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
