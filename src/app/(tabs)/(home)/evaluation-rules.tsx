import { router } from 'expo-router';
import { Plus, SlidersHorizontal } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Button, RulesFormView, Screen, ScreenTitle, Segmented } from '@/components';
import { rulesToForm } from '@/forms/schemas';
import { platformLabel } from '@/i18n/labels';
import { useConfigStore } from '@/stores/config';
import { colors, spacing } from '@/theme';

/** M3 — perfis de regras (RF14) e edição com sliders. */
export default function EvaluationRulesScreen() {
  const { ruleSets, saveRuleSet, setActiveRuleSet } = useConfigStore();
  const [selectedId, setSelectedId] = useState<string | undefined>(
    () => ruleSets.find((r) => r.isActive)?.id,
  );
  const [saved, setSaved] = useState(false);
  const selected = ruleSets.find((r) => r.id === selectedId) ?? ruleSets[0];

  return (
    <Screen edges={[]}>
      <ScreenTitle
        icon={SlidersHorizontal}
        title="Regras de avaliação"
        subtitle="Defina os critérios que o app usa para avaliar se a corrida vale a pena."
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.profiles}>
          <Segmented
            options={ruleSets.map((r) => ({ value: r.id, label: r.name }))}
            value={selected?.id ?? ''}
            onChange={(id) => {
              setSelectedId(id);
              setSaved(false);
            }}
          />
          <Button
            title="Novo"
            icon={Plus}
            variant="ghost"
            onPress={() => router.push('/rule-sets/new')}
          />
        </View>
      </ScrollView>

      {selected ? (
        <>
          <View style={styles.status}>
            <AppText variant="caption" muted style={styles.flex}>
              {selected.platform ? `Só ${platformLabel[selected.platform]}` : 'Uber e 99'}
            </AppText>
            {selected.isActive ? (
              <AppText variant="label" color={colors.primary}>
                Em uso
              </AppText>
            ) : (
              <Button
                title="Usar este perfil"
                variant="secondary"
                onPress={() => setActiveRuleSet(selected.id)}
              />
            )}
          </View>
          <RulesFormView
            key={`${selected.id}-${selected.updatedAt}`}
            initial={rulesToForm(selected)}
            submitLabel={saved ? 'Salvo ✓' : 'Salvar regras'}
            onSubmit={async (input) => {
              await saveRuleSet(input, selected.id);
              setSaved(true);
            }}
          />
          <Button
            title="Excluir ou gerenciar perfil"
            variant="ghost"
            onPress={() => router.push(`/rule-sets/${selected.id}`)}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  profiles: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
});
