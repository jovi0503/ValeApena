import { useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { formatCurrency } from '@/core/format';
import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';

/**
 * Linha de tendência (lucro acumulado). Série única: sem legenda, o título do card a nomeia.
 * Decorativa — o valor está no número ao lado —, por isso escondida dos leitores de tela.
 */
export function Sparkline({
  data,
  width = 120,
  height = 56,
}: {
  data: number[];
  width?: number;
  height?: number;
}) {
  if (data.length < 2) return <View style={{ width, height }} />;
  const pad = 5;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const x = (i: number) => pad + (i / (data.length - 1)) * (width - pad * 2);
  const y = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2);
  const line = data
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join(' ');
  const area = `${line} L${x(data.length - 1).toFixed(1)},${height} L${x(0).toFixed(1)},${height} Z`;
  const last = data[data.length - 1]!;

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={0.35} />
            <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={area} fill="url(#spark)" />
        <Path d={line} stroke={colors.primary} strokeWidth={2} fill="none" strokeLinejoin="round" />
        <Circle
          cx={x(data.length - 1)}
          cy={y(last)}
          r={4}
          fill={colors.primaryGlow}
          stroke={colors.surface}
          strokeWidth={2}
        />
      </Svg>
    </View>
  );
}

export type BarGroup = { label: string; values: number[] };
export type BarSeries = { name: string; color: string; total?: string };

/**
 * Barras agrupadas (ex.: lucro/hora por faixa de horário, Uber × 99). Um eixo, base zero,
 * legenda sempre visível; toque numa barra mostra o valor (equivalente ao hover).
 */
export function GroupedBarChart({
  groups,
  series,
  height = 170,
  format = formatCurrency,
}: {
  groups: BarGroup[];
  series: BarSeries[];
  height?: number;
  format?: (v: number) => string;
}) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<{ g: number; s: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const axisW = 34;
  const labelH = 20;
  const plotH = height - labelH;
  const max = Math.max(1, ...groups.flatMap((g) => g.values));
  const niceMax = niceCeil(max);
  const ticks = [0, niceMax / 2, niceMax];
  const plotW = Math.max(0, width - axisW);
  const groupW = groups.length > 0 ? plotW / groups.length : 0;
  const gap = 2;
  const barW = Math.max(
    4,
    Math.min(22, (groupW * 0.7 - gap * (series.length - 1)) / series.length),
  );
  const y = (v: number) => plotH - (Math.max(0, v) / niceMax) * (plotH - 6);

  const sel = selected ? groups[selected.g] : undefined;

  return (
    <View style={styles.chart}>
      <View style={styles.legend}>
        {series.map((s) => (
          <View key={s.name} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: s.color }]} />
            <AppText variant="caption" muted>
              {s.name}
            </AppText>
            {s.total ? <AppText variant="caption">{s.total}</AppText> : null}
          </View>
        ))}
      </View>

      <View onLayout={onLayout} style={{ height }}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            {ticks.map((t) => (
              <Line
                key={t}
                x1={axisW}
                x2={width}
                y1={y(t)}
                y2={y(t)}
                stroke={colors.border}
                strokeWidth={1}
              />
            ))}
            {groups.map((g, gi) =>
              g.values.map((v, si) => {
                const x =
                  axisW +
                  gi * groupW +
                  (groupW - (barW * series.length + gap * (series.length - 1))) / 2 +
                  si * (barW + gap);
                const top = y(v);
                const h = plotH - top;
                const dim = selected !== null && !(selected.g === gi && selected.s === si);
                return (
                  <Path
                    key={`${gi}-${si}`}
                    d={roundedTopBar(x, top, barW, h, Math.min(4, barW / 2))}
                    fill={series[si]!.color}
                    opacity={dim ? 0.45 : 1}
                  />
                );
              }),
            )}
          </Svg>
        ) : null}

        {/* Eixo e rótulos em texto (tokens de texto, nunca a cor da série). */}
        {ticks.map((t) => (
          <AppText key={t} variant="caption" muted style={[styles.tick, { top: y(t) - 8 }]}>
            {Math.round(t)}
          </AppText>
        ))}
        <View style={[styles.labels, { left: axisW }]}>
          {groups.map((g) => (
            <AppText
              key={g.label}
              variant="caption"
              muted
              style={styles.groupLabel}
              numberOfLines={1}
            >
              {g.label}
            </AppText>
          ))}
        </View>

        {/* Alvos de toque maiores que a barra: a coluna inteira de cada série. */}
        <View style={[StyleSheet.absoluteFill, styles.hit, { left: axisW, bottom: labelH }]}>
          {groups.map((g, gi) => (
            <View key={g.label} style={styles.hitGroup}>
              {series.map((s, si) => (
                <Pressable
                  key={s.name}
                  style={styles.hitBar}
                  accessibilityRole="button"
                  accessibilityLabel={`${g.label}, ${s.name}: ${format(g.values[si] ?? 0)}`}
                  onPress={() =>
                    setSelected((cur) =>
                      cur && cur.g === gi && cur.s === si ? null : { g: gi, s: si },
                    )
                  }
                />
              ))}
            </View>
          ))}
        </View>
      </View>

      <AppText variant="caption" muted style={styles.readout}>
        {sel && selected
          ? `${sel.label} · ${series[selected.s]!.name}: ${format(sel.values[selected.s] ?? 0)}`
          : 'Toque numa barra para ver o valor.'}
      </AppText>
    </View>
  );
}

function niceCeil(v: number): number {
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / exp;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return nice * exp;
}

/** Barra com cantos arredondados só no topo, ancorada na base. */
function roundedTopBar(x: number, y: number, w: number, h: number, r: number): string {
  if (h <= 0) return '';
  const rr = Math.min(r, h);
  return `M${x},${y + h} L${x},${y + rr} Q${x},${y} ${x + rr},${y} L${x + w - rr},${y} Q${x + w},${y} ${x + w},${y + rr} L${x + w},${y + h} Z`;
}

export function ProgressBar({ ratio }: { ratio: number }) {
  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
    >
      <View style={[styles.fill, { width: `${Math.round(ratio * 100)}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { gap: spacing.sm },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  swatch: { width: 10, height: 10, borderRadius: 2 },
  tick: { position: 'absolute', left: 0, width: 28, textAlign: 'right' },
  labels: { position: 'absolute', right: 0, bottom: 0, flexDirection: 'row' },
  groupLabel: { flex: 1, textAlign: 'center' },
  hit: { flexDirection: 'row' },
  hitGroup: { flex: 1, flexDirection: 'row' },
  hitBar: { flex: 1 },
  readout: { textAlign: 'center' },
  track: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.borderStrong,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.primary },
});
