import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme';

import { AppText } from './AppText';

type Props = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
  suffix?: string;
};

export function TextField({ label, error, hint, suffix, style, ...rest }: Props) {
  return (
    <View style={styles.wrapper}>
      <AppText variant="label" muted>
        {label}
      </AppText>
      <View style={[styles.inputBox, error ? styles.inputError : null]}>
        <TextInput
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          style={[styles.input, style]}
          accessibilityLabel={label}
          {...rest}
        />
        {suffix ? <AppText muted>{suffix}</AppText> : null}
      </View>
      <FieldMessage error={error} hint={hint} />
    </View>
  );
}

type RowProps = TextInputProps & {
  label: string;
  icon: LucideIcon;
  error?: string;
  warning?: string;
  hint?: string;
  suffix?: string;
};

export function FieldRow({
  label,
  icon: Icon,
  error,
  warning,
  hint,
  suffix,
  style,
  ...rest
}: RowProps) {
  return (
    <View>
      <View style={[styles.row, error ? styles.rowError : null]}>
        <Icon size={22} color={colors.primary} strokeWidth={2} />
        <AppText style={styles.rowLabel}>{label}</AppText>
        <View style={styles.rowInputBox}>
          <TextInput
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.primary}
            style={[styles.rowInput, style]}
            accessibilityLabel={label}
            textAlign="right"
            {...rest}
          />
          {suffix ? (
            <AppText variant="label" muted>
              {suffix}
            </AppText>
          ) : null}
        </View>
      </View>
      <FieldMessage error={error} warning={warning} hint={hint} />
    </View>
  );
}

export function RowShell({
  label,
  icon: Icon,
  children,
}: {
  label: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <View style={styles.row}>
      <Icon size={22} color={colors.primary} strokeWidth={2} />
      <AppText style={styles.rowLabel}>{label}</AppText>
      {children}
    </View>
  );
}

export function FieldMessage({
  error,
  warning,
  hint,
}: {
  error?: string;
  warning?: string;
  hint?: string;
}) {
  if (error) {
    return (
      <AppText variant="caption" color={colors.danger} style={styles.message}>
        {error}
      </AppText>
    );
  }
  if (warning) {
    return (
      <AppText variant="caption" color={colors.traffic.yellow} style={styles.message}>
        {warning}
      </AppText>
    );
  }
  if (hint) {
    return (
      <AppText variant="caption" muted style={styles.message}>
        {hint}
      </AppText>
    );
  }
  return null;
}

type Bind<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  numeric?: boolean;
};

export function FormTextField<T extends FieldValues>({
  control,
  name,
  numeric,
  ...rest
}: Bind<T> & Omit<Props, 'value' | 'onChangeText' | 'error'>) {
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

export function FormFieldRow<T extends FieldValues>({
  control,
  name,
  numeric,
  ...rest
}: Bind<T> & Omit<RowProps, 'value' | 'onChangeText' | 'error'>) {
  const { field, fieldState } = useController({ control, name });
  return (
    <FieldRow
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
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  inputError: { borderColor: colors.danger },
  input: { flex: 1, minHeight: 50, fontSize: 16, fontFamily: fonts.regular, color: colors.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: colors.edge,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
  },
  rowError: { borderColor: colors.danger },
  rowLabel: { flex: 1 },
  rowInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minWidth: 120,
    maxWidth: 160,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
  },
  rowInput: {
    flex: 1,
    minWidth: 40,
    minHeight: 42,
    fontSize: 16,
    fontFamily: fonts.medium,
    color: colors.text,
  },
  message: { marginTop: spacing.xs, marginLeft: spacing.xs },
});
