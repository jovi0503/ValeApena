import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

import { AppText, Button, RulesFormView, Screen, ScreenTitle } from '@/components';
import { DEFAULT_RULES } from '@/core/rules';
import { rulesToForm } from '@/forms/schemas';
import { selectActiveVehicle, useConfigStore } from '@/stores/config';

/** Cria (id = "new") ou edita um conjunto de regras. */
export default function RuleSetEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ruleSets, saveRuleSet, deleteRuleSet } = useConfigStore();
  const vehicle = useConfigStore(selectActiveVehicle);
  const isNew = id === 'new';
  const ruleSet = ruleSets.find((r) => r.id === id);

  if (!isNew && !ruleSet) {
    return (
      <Screen>
        <AppText>Regra não encontrada.</AppText>
      </Screen>
    );
  }

  const remove = () => {
    if (!ruleSet) return;
    // Sem regra geral ativa o app sai das abas; exige ativar outra antes.
    if (ruleSet.isActive && ruleSets.filter((r) => r.isActive).length === 1) {
      Alert.alert('Regra em uso', 'Ative outra regra antes de excluir esta.');
      return;
    }
    Alert.alert('Excluir regra?', ruleSet.name, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          await deleteRuleSet(ruleSet.id);
          router.back();
        },
      },
    ]);
  };

  const initial = ruleSet
    ? rulesToForm(ruleSet)
    : rulesToForm({ ...DEFAULT_RULES[vehicle?.type ?? 'car'], name: '', platform: null });

  return (
    <Screen>
      <ScreenTitle back title={ruleSet ? 'Editar perfil de regras' : 'Novo perfil de regras'} />
      <RulesFormView
        initial={initial}
        submitLabel="Salvar"
        onSubmit={async (input) => {
          await saveRuleSet(input, ruleSet?.id);
          router.back();
        }}
      />
      {ruleSet ? <Button title="Excluir regra" variant="ghost" onPress={remove} /> : null}
    </Screen>
  );
}
