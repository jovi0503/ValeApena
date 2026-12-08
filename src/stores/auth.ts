import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

import { EMAIL_CONFIRMED_URL, RESET_PASSWORD_URL } from '@/core/links';
import { isSupabaseConfigured, supabase } from '@/services/supabase';
import { clearLocalData, syncNow } from '@/services/sync';
import { useConfigStore } from '@/stores/config';

type AuthState = {
  initialized: boolean;
  session: Session | null;
  localMode: boolean;
  init: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, name: string) => Promise<string | null>;
  resetPassword: (email: string) => Promise<string | null>;
  signOut: () => Promise<string | null>;
  deleteAccount: () => Promise<string | null>;
};

function translateError(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'E-mail ou senha incorretos.';
  if (/already registered/i.test(message)) return 'Este e-mail já tem cadastro.';
  if (/email not confirmed/i.test(message)) return 'Confirme seu e-mail antes de entrar.';
  if (/password should be at least/i.test(message))
    return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/network|fetch/i.test(message)) return 'Sem conexão. Tente de novo.';
  return message;
}

export const useAuthStore = create<AuthState>((set) => ({
  initialized: false,
  session: null,
  localMode: !isSupabaseConfigured,

  init: async () => {
    if (!supabase) {
      set({ initialized: true });
      return;
    }
    const { data } = await supabase.auth.getSession();
    set({ session: data.session, initialized: true });
    supabase.auth.onAuthStateChange((_event, session) => set({ session }));
  },

  signIn: async (email, password) => {
    if (!supabase) return 'Supabase não configurado.';
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? translateError(error.message) : null;
  },

  signUp: async (email, password, name) => {
    if (!supabase) return 'Supabase não configurado.';
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name }, emailRedirectTo: EMAIL_CONFIRMED_URL },
    });
    return error ? translateError(error.message) : null;
  },

  resetPassword: async (email) => {
    if (!supabase) return 'Supabase não configurado.';
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: RESET_PASSWORD_URL,
    });
    return error ? translateError(error.message) : null;
  },

  signOut: async () => {
    if (!(await syncNow())) {
      return 'Não deu para enviar seus dados ao servidor. Verifique a conexão e tente de novo.';
    }
    await supabase?.auth.signOut();
    await clearAndReload();
    return null;
  },

  deleteAccount: async () => {
    if (!supabase) return 'Supabase não configurado.';
    const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
    if (error) return translateError(error.message);
    await supabase.auth.signOut();
    await clearAndReload();
    return null;
  },
}));

async function clearAndReload() {
  await clearLocalData();
  await useConfigStore.getState().load();
}
