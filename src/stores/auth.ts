import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

import { isSupabaseConfigured, supabase } from '@/services/supabase';

type AuthState = {
  initialized: boolean;
  session: Session | null;
  /** true quando o Supabase não está configurado: o app funciona só com dados locais. */
  localMode: boolean;
  init: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, name: string) => Promise<string | null>;
  resetPassword: (email: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<string | null>;
};

// Mensagens do Supabase em português para os casos mais comuns.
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
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
    return error ? translateError(error.message) : null;
  },

  resetPassword: async (email) => {
    if (!supabase) return 'Supabase não configurado.';
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    return error ? translateError(error.message) : null;
  },

  signOut: async () => {
    await supabase?.auth.signOut();
  },

  // RF03: apaga a conta no servidor (Edge Function delete-account) e encerra a sessão.
  // Os dados locais são apagados pela tela de configurações.
  deleteAccount: async () => {
    if (!supabase) return 'Supabase não configurado.';
    const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
    if (error) return translateError(error.message);
    await supabase.auth.signOut();
    return null;
  },
}));
