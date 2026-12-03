import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

/** Ícone verde num quadrado escuro arredondado (padrão dos atalhos e títulos). */
export function IconBadge({
  icon: Icon,
  size = 40,
  color = colors.primary,
}: {
  icon: LucideIcon;
  size?: number;
  color?: string;
}) {
  return (
    <View style={[styles.badge, { width: size, height: size }]}>
      <Icon size={size * 0.55} color={color} strokeWidth={2.2} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: 'rgba(166, 255, 0, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
