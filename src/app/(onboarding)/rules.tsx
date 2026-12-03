import { AppText, RulesFormView, Screen } from '@/components';
import { DEFAULT_RULES } from '@/core/rules';
import { rulesToForm } from '@/forms/schemas';
import { selectActiveVehicle, useConfigStore } from '@/stores/config';

export default function OnboardingRules() {
  const vehicle = useConfigStore(selectActiveVehicle);
  const saveRuleSet = useConfigStore((s) => s.saveRuleSet);
  const type = vehicle?.type ?? 'car';

  return (
    <Screen>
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
