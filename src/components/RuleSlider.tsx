import Slider from '@react-native-community/slider';
import type { LucideIcon } from 'lucide-react-native';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { StyleSheet, TextInput, View } from 'react-native';

import { formatNumber, parseDecimal } from '@/core/format';
import { colors, fonts, radius, spacing } from '@/theme';

import { AppText } from './AppText';

type Props<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label: string;
  icon: LucideIcon;
  min: number;
  max: number;
  step: number;
  decimals: number;
  prefix?: string;
  suffix?: string;
};

/**
 * Regra com slider + caixa editável (página 5 do design). O valor do formulário continua
 * string; arrastar o slider reescreve o texto e digitar move o slider.
 */
export function RuleSlider<T extends FieldValues>({
  control,
  name,
  label,
  icon: Icon,
  min,
  max,
  step,
  decimals,
  prefix,
  suffix,
}: Props<T>) {
  const { field, fieldState } = useController({ control, name });
  const parsed = parseDecimal(String(field.value ?? ''));
  const sliderValue = Number.isNaN(parsed) ? min : Math.min(max, Math.max(min, parsed));

  return (
    <View style={[styles.card, fieldState.error ? styles.cardError : null]}>
      <View style={styles.top}>
        <Icon size={22} color={colors.primary} strokeWidth={2} />
        <AppText variant="label" style={styles.label}>
          {label}
        </AppText>
        <View style={styles.valueBox}>
          {prefix ? (
            <AppText variant="label" muted>
              {prefix}
            </AppText>
          ) : null}
          <TextInput
            value={field.value ?? ''}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            keyboardType="decimal-pad"
            selectionColor={colors.primary}
            placeholder="—"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={label}
            style={styles.valueInput}
            textAlign="right"
          />
          {suffix ? (
            <AppText variant="label" muted>
              {suffix}
            </AppText>
          ) : null}
        </View>
      </View>
      <Slider
        style={styles.slider}
        minimumValue={min}
        maximumValue={max}
        step={step}
        value={sliderValue}
        onValueChange={(v) => field.onChange(formatNumber(v, decimals).replace(/\./g, ''))}
        minimumTrackTintColor={colors.primary}
        maximumTrackTintColor={colors.borderStrong}
        thumbTintColor={colors.primary}
        accessibilityLabel={`${label} (controle deslizante)`}
      />
      {fieldState.error ? (
        <AppText variant="caption" color={colors.danger}>
          {fieldState.error.message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: colors.edge,
    borderRadius: radius.md,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
  },
  cardError: { borderColor: colors.danger },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  label: { flex: 1 },
  valueBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minWidth: 96,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    backgroundColor: colors.input,
  },
  valueInput: {
    flex: 1,
    minHeight: 36,
    fontSize: 15,
    fontFamily: fonts.semibold,
    color: colors.text,
  },
  slider: { marginHorizontal: -spacing.sm, height: 36 },
});
