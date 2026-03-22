import { create } from 'zustand';

import { authService } from '../services/authService';

interface User {
  id: string;
  full_name: string;
  phone: string;
  email: string;
}

interface AuthState {
  user: User | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  error: string | null;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoggedIn: false,
  isLoading: false,
  error: null,

  login: async (phone, password) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.login({ phone, password });
      set({
        user: { id: res.userId, full_name: res.username, phone, email: res.email },
        isLoggedIn: true,
      });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ??
        err?.response?.data?.error ??
        'Sai số điện thoại hoặc mật khẩu';
      set({ error: msg });
      throw err;
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    await authService.logout();
    set({ user: null, isLoggedIn: false, error: null });
  },
}));
