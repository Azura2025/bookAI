import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi, handleApiError } from '../api';

interface User {
  id: number;
  username: string;
  email: string;
  full_name?: string;
  is_active: boolean;
  created_at: string;
}

interface UserStore {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  register: (userData: { username: string; email: string; password: string; full_name?: string }) => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (username: string, password: string) => {
        set({ isLoading: true });
        try {
          const response = await authApi.login(username, password);
          set({
            user: response.user,
            token: response.token,
            isAuthenticated: true
          });
        } catch (error) {
          const errorMessage = handleApiError(error);
          throw new Error(errorMessage);
        } finally {
          set({ isLoading: false });
        }
      },

      logout: () => {
        authApi.logout();
        set({ user: null, token: null, isAuthenticated: false });
      },

      register: async (userData) => {
        set({ isLoading: true });
        try {
          const response = await authApi.register(userData);
          set({
            user: response.user,
            token: response.token,
            isAuthenticated: true
          });
        } catch (error) {
          const errorMessage = handleApiError(error);
          throw new Error(errorMessage);
        } finally {
          set({ isLoading: false });
        }
      },

      checkAuth: async () => {
        const token = localStorage.getItem('docassist-token');
        if (!token) {
          set({ user: null, token: null, isAuthenticated: false });
          return;
        }

        set({ isLoading: true });
        try {
          const user = await authApi.getCurrentUser();
          set({ user, token, isAuthenticated: true });
        } catch (error) {
          // Token invalid, clear it
          authApi.logout();
          set({ user: null, token: null, isAuthenticated: false });
        } finally {
          set({ isLoading: false });
        }
      },
    }),
    {
      name: 'docassist-user-store',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
