import { Stack } from 'expo-router';

/** Pilha da aba Início: os atalhos abrem aqui para a barra de abas continuar visível. */
export default function HomeStackLayout() {
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}
    />
  );
}
