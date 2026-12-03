import { Text, type TextProps } from 'react-native';

import { colors, typography } from '@/theme';

type Props = TextProps & {
  variant?: keyof typeof typography;
  muted?: boolean;
  color?: string;
};

export function AppText({ variant = 'body', muted, color, style, ...rest }: Props) {
  return (
    <Text
      style={[
        typography[variant],
        { color: color ?? (muted ? colors.textMuted : colors.text) },
        style,
      ]}
      {...rest}
    />
  );
}
