import { Check, ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';

export type SelectOption<T> = { value: T; label: string };

type Props<T> = {
  options: SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Título da lista de opções. */
  title: string;
  /** 'box' = caixa de formulário; 'chip' = filtro compacto (destacado quando ≠ neutral). */
  variant?: 'box' | 'chip';
  /** Valor considerado "sem filtro" no modo chip. */
  neutral?: T;
};

/** Seletor com lista em modal (dropdowns do design). */
export function Select<T extends string | null>({
  options,
  value,
  onChange,
  title,
  variant = 'box',
  neutral,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  const active = variant === 'chip' && value !== neutral;
  const fg = active ? colors.onPrimary : colors.text;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${current?.label ?? ''}`}
        onPress={() => setOpen(true)}
        style={[
          styles.trigger,
          variant === 'chip' ? styles.chip : styles.box,
          active && styles.active,
        ]}
      >
        <AppText variant="label" color={fg}>
          {current?.label ?? '—'}
        </AppText>
        <ChevronDown size={16} color={fg} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            <AppText variant="subtitle">{title}</AppText>
            {options.map((o) => {
              const selected = o.value === value;
              return (
                <Pressable
                  key={String(o.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  style={styles.option}
                  onPress={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                >
                  <AppText color={selected ? colors.primary : colors.text}>{o.label}</AppText>
                  {selected ? <Check size={20} color={colors.primary} /> : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  box: {
    justifyContent: 'space-between',
    minWidth: 120,
    minHeight: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.input,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm - 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  active: { backgroundColor: colors.primary, borderColor: colors.primary },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surfaceSolid,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: 1,
    borderColor: colors.primary,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.xs,
  },
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});
