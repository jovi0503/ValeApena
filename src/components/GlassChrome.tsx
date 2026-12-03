import { BlurView } from 'expo-blur';
import { router, useSegments, type Href } from 'expo-router';
import { ChartColumn, History, House, Settings, type LucideIcon } from 'lucide-react-native';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, glass, glow, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { Logo } from './Logo';

export type BlurTarget = RefObject<ComponentRef<typeof View> | null>;

/** Quais barras de vidro aparecem na rota atual. */
function useChromeVisibility() {
  const segments = useSegments() as string[];
  const group = segments[0];
  return { header: group !== '(auth)', tabBar: group === '(tabs)', tab: segments[1] };
}

/**
 * Espaço que o conteúdo precisa reservar em cima e embaixo: as barras ficam por cima
 * (para o conteúdo rolar por baixo do vidro).
 */
export function useChromeInsets() {
  const insets = useSafeAreaInsets();
  const { header, tabBar } = useChromeVisibility();
  return {
    top: insets.top + (header ? glass.headerHeight : spacing.sm),
    bottom: insets.bottom + (tabBar ? glass.tabBarHeight : 0),
  };
}

/** Vidro com desfoque nativo (Android 12+); em versões antigas fica só o véu translúcido. */
function GlassBar({
  target,
  edge,
  style,
  children,
}: {
  target: BlurTarget;
  edge: 'top' | 'bottom';
  style: object;
  children: ReactNode;
}) {
  return (
    <View style={[styles.bar, style]}>
      <BlurView
        blurTarget={target}
        blurMethod="dimezisBlurViewSdk31Plus"
        intensity={glass.blurIntensity}
        tint="dark"
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: glass.veil }]} />
      <View style={[styles.edge, edge === 'top' ? styles.edgeTop : styles.edgeBottom]} />
      {children}
    </View>
  );
}

export function GlassHeader({ target }: { target: BlurTarget }) {
  const insets = useSafeAreaInsets();
  const { header } = useChromeVisibility();
  if (!header) return null;
  return (
    <GlassBar
      target={target}
      edge="bottom"
      style={[styles.header, { paddingTop: insets.top, height: insets.top + glass.headerHeight }]}
    >
      <Logo />
    </GlassBar>
  );
}

const TABS: { key: string; label: string; icon: LucideIcon; href: Href }[] = [
  { key: '(home)', label: 'Início', icon: House, href: '/' },
  { key: 'history', label: 'Histórico', icon: History, href: '/history' },
  { key: 'reports', label: 'Relatórios', icon: ChartColumn, href: '/reports' },
  { key: 'settings', label: 'Configurações', icon: Settings, href: '/settings' },
];

/** Barra de abas de vidro (substitui a do navegador, que fica oculta). */
export function GlassTabBar({ target }: { target: BlurTarget }) {
  const insets = useSafeAreaInsets();
  const { tabBar, tab } = useChromeVisibility();
  if (!tabBar) return null;
  return (
    <GlassBar
      target={target}
      edge="top"
      style={[
        styles.tabBar,
        { paddingBottom: insets.bottom, height: insets.bottom + glass.tabBarHeight },
      ]}
    >
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map(({ key, label, icon: Icon, href }) => {
          const active = tab === key || (key === '(home)' && tab === undefined);
          const color = active ? colors.primary : colors.textMuted;
          return (
            <Pressable
              key={key}
              style={styles.tab}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={label}
              onPress={() => router.navigate(href)}
            >
              <View style={[styles.iconWrap, active && styles.iconActive]}>
                <Icon size={22} color={color} strokeWidth={2} />
              </View>
              <AppText variant="caption" color={color} numberOfLines={1}>
                {label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </GlassBar>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, overflow: 'hidden' },
  header: { top: 0, alignItems: 'center', justifyContent: 'center' },
  tabBar: { bottom: 0 },
  edge: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth * 2 },
  edgeTop: { top: 0, backgroundColor: colors.edge },
  edgeBottom: { bottom: 0, backgroundColor: colors.border },
  tabs: { flex: 1, flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  iconWrap: {
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  iconActive: { backgroundColor: colors.primarySoft, boxShadow: glow.soft },
});
