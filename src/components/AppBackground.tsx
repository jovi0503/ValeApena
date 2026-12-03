import { StyleSheet, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { palette } from '@/theme';

// Curvas de luz no estilo do documento de design. Cada uma é desenhada em camadas
// (larga e fraca → fina e forte) para imitar brilho sem filtro de desfoque.
const STREAKS = [
  'M-60 760 C 80 640, 220 700, 300 560 S 420 360, 470 330',
  'M-80 860 C 120 780, 260 820, 360 700 S 460 560, 500 540',
  'M-40 120 C 60 60, 180 40, 300 -20',
];

const LAYERS = [
  { width: 70, opacity: 0.035 },
  { width: 26, opacity: 0.07 },
  { width: 8, opacity: 0.16 },
  { width: 2.2, opacity: 0.75 },
];

/** Fundo fixo atrás de todo o app; é o que aparece através das superfícies de vidro. */
export function AppBackground() {
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height="100%" viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="glowBottom" cx="10%" cy="92%" r="70%">
            <Stop offset="0" stopColor={palette.lime} stopOpacity={0.16} />
            <Stop offset="1" stopColor={palette.lime} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="glowTop" cx="95%" cy="5%" r="55%">
            <Stop offset="0" stopColor={palette.glow} stopOpacity={0.1} />
            <Stop offset="1" stopColor={palette.glow} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="streak" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor={palette.lime} stopOpacity={0} />
            <Stop offset="0.35" stopColor={palette.glow} stopOpacity={1} />
            <Stop offset="0.75" stopColor={palette.lime} stopOpacity={0.8} />
            <Stop offset="1" stopColor={palette.lime} stopOpacity={0} />
          </LinearGradient>
        </Defs>

        <Rect width="400" height="860" fill={palette.graphite} />
        <Rect width="400" height="860" fill="url(#glowBottom)" />
        <Rect width="400" height="860" fill="url(#glowTop)" />

        {STREAKS.map((d, i) => (
          <G key={d} opacity={i === 0 ? 1 : i === 1 ? 0.55 : 0.35}>
            {LAYERS.map((l) => (
              <Path
                key={l.width}
                d={d}
                fill="none"
                stroke="url(#streak)"
                strokeWidth={l.width}
                strokeOpacity={l.opacity}
                strokeLinecap="round"
              />
            ))}
          </G>
        ))}
      </Svg>
    </View>
  );
}
