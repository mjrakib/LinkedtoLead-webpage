import { create } from 'zustand';
import { supabase, authAPI } from '../utils/supabase';

export const useAuth = create((set, get) => ({
  user: null,
  session: null,
  loading: true,

  init: async () => {
    const { data } = await authAPI.session();
    set({ session: data.session, user: data.session?.user ?? null, loading: false });
    supabase.auth.onAuthStateChange((_e, session) => {
      set({ session, user: session?.user ?? null });
    });
  },

  login: async (email, password) => {
    const { data, error } = await authAPI.login(email, password);
    if (error) throw error;
    set({ session: data.session, user: data.user });
    return data;
  },

  register: async (email, password, name) => {
    const { data, error } = await authAPI.register(email, password, name);
    if (error) throw error;
    return data;
  },

  logout: async () => {
    await authAPI.logout();
    set({ user: null, session: null });
  },
}));

export const useToast = create((set) => ({
  toast: null,
  show: (message, type = 'success') => {
    set({ toast: { message, type } });
    setTimeout(() => set({ toast: null }), 3000);
  },
}));
