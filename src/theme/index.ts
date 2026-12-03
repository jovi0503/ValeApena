// Tokens visuais — Documento de Design Visual v1.0 (tema escuro).
// Telas e componentes não devem usar cores/medidas soltas.
import type { Color, Platform } from '@/core/types';

export const palette = {
  graphite: '#0B0D0C', // Preto grafite
  lime: '#A6FF00', // Verde cana
  glow: '#C6FF4D', // Verde glow
  support: '#2A2E2B', // Cinza apoio
};

// Superfícies de "vidro": translúcidas sobre o fundo com faixas de luz (src/components/AppBackground).
export const colors = {
  background: palette.graphite,
  surface: 'rgba(26, 30, 28, 0.58)',
  surfaceAlt: 'rgba(34, 40, 36, 0.66)',
  /** Superfície opaca para o que fica sobre um fundo escurecido (folhas de seleção, modais). */
  surfaceSolid: '#141716',
  input: 'rgba(0, 0, 0, 0.35)',
  border: 'rgba(255, 255, 255, 0.10)',
  borderStrong: 'rgba(255, 255, 255, 0.18)',
  /** Reflexo de luz na borda de cima do vidro. */
  edge: 'rgba(255, 255, 255, 0.24)',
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

/** Vidro: gradiente de reflexo (topo → base) e véu escuro sobre o desfoque nativo. */
export const glass = {
  highlight: ['rgba(255, 255, 255, 0.10)', 'rgba(255, 255, 255, 0.0)'] as [string, string],
  limeHighlight: ['rgba(198, 255, 77, 0.14)', 'rgba(166, 255, 0, 0.02)'] as [string, string],
  /** Véu sobre o BlurView (garante leitura também quando não há desfoque, Android < 12). */
  veil: 'rgba(11, 13, 12, 0.55)',
  blurIntensity: 40,
  /** Altura das barras de vidro (sem a safe area). */
  headerHeight: 56,
  tabBarHeight: 66,
} as const;

export const theme = { palette, colors, spacing, radius, fonts, typography, glow, glass };
export type Theme = typeof theme;
