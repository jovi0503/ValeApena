import { Stack } from 'expo-router';

import { AppHeader } from '@/components';
import { colors } from '@/theme';

/** Pilha da aba Início: os atalhos abrem aqui para a barra de abas continuar visível. */
export default function HomeStackLayout() {
  return (
    <Stack
      screenOptions={{
        header: () => <AppHeader />,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
