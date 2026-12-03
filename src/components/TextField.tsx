import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';

type Props = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
  /** Unidade mostrada à direita (ex.: "km", "R$/l"). */
  suffix?: string;
};

export function TextField({ label, error, hint, suffix, style, ...rest }: Props) {
  return (
    <View style={styles.wrapper}>
      <AppText variant="label">{label}</AppText>
      <View style={[styles.inputRow, error ? styles.inputError : null]}>
        <TextInput
          placeholderTextColor={colors.textMuted}
          style={[styles.input, style]}
          accessibilityLabel={label}
          {...rest}
        />
        {suffix ? <AppText muted>{suffix}</AppText> : null}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" muted>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

type FormProps<T extends FieldValues> = Omit<Props, 'value' | 'onChangeText' | 'error'> & {
  control: Control<T>;
  name: Path<T>;
  /** Teclado numérico com vírgula. */
  numeric?: boolean;
};

/** TextField ligado ao React Hook Form (valores sempre como string). */
export function FormTextField<T extends FieldValues>({
  control,
  name,
  numeric,
  ...rest
}: FormProps<T>) {
  const { field, fieldState } = useController({ control, name });
  return (
    <TextField
      value={field.value ?? ''}
      onChangeText={field.onChange}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
      keyboardType={numeric ? 'decimal-pad' : rest.keyboardType}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs, flex: 1 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  inputError: { borderColor: colors.danger },
  input: { flex: 1, minHeight: 48, fontSize: 16, color: colors.text },
});
