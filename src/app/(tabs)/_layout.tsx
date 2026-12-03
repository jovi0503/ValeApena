import { Tabs } from 'expo-router';
import { ChartColumn, History, House, Settings, type LucideIcon } from 'lucide-react-native';
import type { ColorValue } from 'react-native';

import { AppHeader } from '@/components';
import { colors, fonts } from '@/theme';

function icon(Icon: LucideIcon) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return (
      <Icon
        size={24}
        color={typeof color === 'string' ? color : colors.textMuted}
        strokeWidth={2}
      />
    );
  };
}

/** Abas do design: Início · Histórico · Relatórios · Configurações. */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        header: () => <AppHeader />,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12 },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64,
          paddingTop: 6,
        },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="(home)"
        options={{ title: 'Início', headerShown: false, tabBarIcon: icon(House) }}
      />
      <Tabs.Screen name="history" options={{ title: 'Histórico', tabBarIcon: icon(History) }} />
      <Tabs.Screen
        name="reports"
        options={{ title: 'Relatórios', tabBarIcon: icon(ChartColumn) }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Configurações', tabBarIcon: icon(Settings) }}
      />
    </Tabs>
  );
}
