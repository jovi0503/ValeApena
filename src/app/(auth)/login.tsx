import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, FormTextField, Logo, Screen, Segmented } from '@/components';
import { loginSchema, type LoginForm } from '@/forms/schemas';
import { useAuthStore } from '@/stores/auth';
import { colors, spacing } from '@/theme';

type Mode = 'signIn' | 'signUp';

/** RF01 (e-mail/senha; Google entra depois). */
export default function LoginScreen() {
  const { signIn, signUp, resetPassword } = useAuthStore();
  const [mode, setMode] = useState<Mode>('signIn');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const { control, handleSubmit, getValues, trigger } = useForm<LoginForm>({
    defaultValues: { name: '', email: '', password: '' },
    resolver: zodResolver(loginSchema),
  });

  const submit = handleSubmit(async ({ name, email, password }) => {
    setBusy(true);
    setMessage(null);
    const error =
      mode === 'signIn' ? await signIn(email, password) : await signUp(email, password, name);
    setBusy(false);
    if (error) setMessage({ text: error, error: true });
    else if (mode === 'signUp') {
      setMessage({
        text: 'Conta criada. Se pedir confirmação, verifique seu e-mail.',
        error: false,
      });
    }
  });

  const forgot = async () => {
    if (!(await trigger('email'))) return;
    const error = await resetPassword(getValues('email'));
    setMessage(
      error
        ? { text: error, error: true }
        : { text: 'Enviamos um link de redefinição para o seu e-mail.', error: false },
    );
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Logo size={34} />
        <AppText variant="subtitle">Avaliador inteligente de corridas</AppText>
        <AppText muted style={styles.center}>
          Saiba na hora se a corrida vale a pena e acompanhe seus ganhos.
        </AppText>
      </View>

      <Segmented
        options={[
          { value: 'signIn', label: 'Entrar' },
          { value: 'signUp', label: 'Criar conta' },
        ]}
        value={mode}
        onChange={(m) => {
          setMode(m);
          setMessage(null);
        }}
      />

      {mode === 'signUp' ? (
        <FormTextField control={control} name="name" label="Nome" autoComplete="name" />
      ) : null}
      <FormTextField
        control={control}
        name="email"
        label="E-mail"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <FormTextField
        control={control}
        name="password"
        label="Senha"
        secureTextEntry
        autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
      />

      {message ? (
        <AppText color={message.error ? colors.danger : colors.text}>{message.text}</AppText>
      ) : null}

      <Button
        title={mode === 'signIn' ? 'Entrar' : 'Criar conta'}
        onPress={() => void submit()}
        loading={busy}
      />
      {mode === 'signIn' ? (
        <Button title="Esqueci a senha" variant="ghost" onPress={forgot} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.sm,
    alignItems: 'center',
    marginTop: spacing.xxl,
    marginBottom: spacing.lg,
  },
  center: { textAlign: 'center' },
});
