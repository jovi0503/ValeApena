import { AppText, RulesFormView, Screen, ScreenTitle } from '@/components';
import { SlidersHorizontal } from 'lucide-react-native';
import { DEFAULT_RULES } from '@/core/rules';
import { rulesToForm } from '@/forms/schemas';
import { selectActiveVehicle, useConfigStore } from '@/stores/config';

export default function OnboardingRules() {
  const vehicle = useConfigStore(selectActiveVehicle);
  const saveRuleSet = useConfigStore((s) => s.saveRuleSet);
  const type = vehicle?.type ?? 'car';

  return (
    <Screen>
      <ScreenTitle icon={SlidersHorizontal} title="Suas regras" subtitle="Passo 2 de 2" />
      <AppText muted>
        Sugestão inicial para {type === 'moto' ? 'moto' : 'carro'}. Ajuste ao seu jeito — dá para
        mudar depois e criar perfis diferentes (ex.: noite, só Uber).
      </AppText>
      <RulesFormView
        initial={rulesToForm({ ...DEFAULT_RULES[type], name: 'Padrão', platform: null })}
        submitLabel="Começar"
        onSubmit={async (input) => {
          await saveRuleSet(input);
        }}
      />
    </Screen>
  );
}
