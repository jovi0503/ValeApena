// Tokens visuais provisórios. O design final substitui este arquivo
// (e os componentes em src/components); telas não devem usar cores/medidas soltas.
import type { Color } from '@/core/types';

export const colors = {
  background: '#F5F6F8',
  surface: '#FFFFFF',
  text: '#14171A',
  textMuted: '#5F6B76',
  border: '#D9DEE3',
  primary: '#1F6FEB',
  onPrimary: '#FFFFFF',
  danger: '#C62828',
  onDanger: '#FFFFFF',
  traffic: {
    green: '#2E7D32',
    yellow: '#F9A825',
    red: '#C62828',
  } satisfies Record<Color, string>,
  onTraffic: {
    green: '#FFFFFF',
    yellow: '#14171A',
    red: '#FFFFFF',
  } satisfies Record<Color, string>,
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 6, md: 10, lg: 16, pill: 999 } as const;

export const typography = {
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 16, fontWeight: '400' },
  label: { fontSize: 14, fontWeight: '600' },
  caption: { fontSize: 13, fontWeight: '400' },
  metric: { fontSize: 22, fontWeight: '700' },
} as const;

export const theme = { colors, spacing, radius, typography };
export type Theme = typeof theme;
