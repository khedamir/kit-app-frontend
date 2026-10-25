import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, RegisterCredentials } from '@/types'
import { authApi } from '@/api'
import { clearAuthSession } from '@/lib/auth-session'
import { queryClient } from '@/lib/query-client'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  
  // Actions
  login: (email: string, password: string) => Promise<void>
  register: (payload: RegisterCredentials) => Promise<void>
  logout: () => void
  checkAuth: () => Promise<void>
  setUser: (user: User | null) => void
  deleteAccountLocally: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true,

      login: async (email: string, password: string) => {
        const response = await authApi.login({ email, password })
        
        queryClient.clear()
        localStorage.setItem('access_token', response.access_token)
        localStorage.setItem('refresh_token', response.refresh_token)
        
        set({
          user: response.user,
          isAuthenticated: true,
          isLoading: false,
        })
      },

      register: async (payload: RegisterCredentials) => {
        const response = await authApi.register(payload)

        if (response.user.role !== 'student') {
          throw new Error('Регистрация доступна только для студентов')
        }

        queryClient.clear()
        localStorage.setItem('access_token', response.access_token)
        localStorage.setItem('refresh_token', response.refresh_token)

        set({
          user: response.user,
          isAuthenticated: true,
          isLoading: false,
        })
      },

      logout: () => {
        clearAuthSession()
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        })
      },

      checkAuth: async () => {
        const token = localStorage.getItem('access_token')
        
        if (!token) {
          set({ isLoading: false, isAuthenticated: false, user: null })
          return
        }

        try {
          const user = await authApi.me()
          set({ user, isAuthenticated: true, isLoading: false })
        } catch {
          // Token invalid
          get().logout()
        }
      },

      setUser: (user) => {
        set({ user, isAuthenticated: !!user })
      },

      deleteAccountLocally: () => {
        clearAuthSession()
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        })
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)

