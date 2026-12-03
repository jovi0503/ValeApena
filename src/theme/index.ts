// Tokens visuais — Documento de Design Visual v1.0 (tema escuro).
// Telas e componentes não devem usar cores/medidas soltas.
import type { Color, Platform } from '@/core/types';

export const palette = {
  graphite: '#0B0D0C', // Preto grafite
  lime: '#A6FF00', // Verde cana
  glow: '#C6FF4D', // Verde glow
  support: '#2A2E2B', // Cinza apoio
};

export const colors = {
  background: palette.graphite,
  surface: '#141716',
  surfaceAlt: '#1C201E',
  input: '#0F1211',
  border: palette.support,
  borderStrong: '#3A403C',
  text: '#F3F6F1',
  textMuted: '#9AA39C',
  primary: palette.lime,
  primaryGlow: palette.glow,
  onPrimary: palette.graphite,
  primarySoft: 'rgba(166, 255, 0, 0.12)',
  danger: '#FF5A52',
  onDanger: '#FFFFFF',
  /** Cor de destaque do semáforo (bordas, tags, texto). */
  traffic: {
    green: '#4CD964',
    yellow: '#F5C518',
    red: '#FF5A52',
  } satisfies Record<Color, string>,
  /** Fundo do selo de veredito ("VALE A PENA" etc.), em gradiente. */
  verdict: {
    green: ['#2FA52F', '#1D6E1D'],
    yellow: ['#B39B12', '#7A690A'],
    red: ['#D93A32', '#8F1D18'],
  } satisfies Record<Color, [string, string]>,
  platform: {
    uber: { bg: '#000000', fg: '#FFFFFF', border: '#3A403C' },
    '99': { bg: '#FFD21F', fg: '#111111', border: '#FFD21F' },
  } satisfies Record<Platform, { bg: string; fg: string; border: string }>,
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 18, pill: 999 } as const;

export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
  boldItalic: 'Poppins_700Bold_Italic',
} as const;

// Escala do design: Título 32 semibold · Subtítulo 20 medium · Corpo 16 regular.
export const typography = {
  display: { fontFamily: fonts.semibold, fontSize: 32, lineHeight: 40 },
  title: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 30 },
  subtitle: { fontFamily: fonts.medium, fontSize: 20, lineHeight: 28 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
  metric: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24 },
  verdict: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: 0.5 },
} as const;

/** Brilho verde dos elementos em destaque (boxShadow suportado no RN ≥ 0.76). */
export const glow = {
  soft: '0 0 12px rgba(166, 255, 0, 0.18)',
  strong: '0 0 18px rgba(166, 255, 0, 0.45)',
} as const;

export const theme = { palette, colors, spacing, radius, fonts, typography, glow };
export type Theme = typeof theme;
