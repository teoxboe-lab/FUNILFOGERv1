'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

// ── Tipos ────────────────────────────────────────────────────

export type UserRole   = 'admin' | 'editor' | 'user'
export type UserStatus = 'ativo' | 'bloqueado'

export interface UserProfile {
  id:         string
  email:      string
  role:       UserRole
  status:     UserStatus
  creditos:   number
  created_at: string
}

interface AuthContextValue {
  user:          User | null
  profile:       UserProfile | null
  session:       Session | null
  loading:       boolean
  isAdmin:       boolean
  isEditor:      boolean
  isAtivo:       boolean
  signOut:       () => Promise<void>
  refreshProfile: () => Promise<void>
}

// ── Contexto ─────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null)

// ── Provider ─────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = createClient()

  const [user, setUser]       = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = useCallback(
    async (userId: string) => {
      const { data } = await supabase
        .from('profiles')
        .select('id, email, role, status, creditos, created_at')
        .eq('id', userId)
        .single()

      setProfile(data ?? null)
    },
    [supabase]
  )

  const refreshProfile = useCallback(async () => {
    if (user) await fetchProfile(user.id)
  }, [user, fetchProfile])

  useEffect(() => {
    // Inicializa session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s)
      setUser(s?.user ?? null)
      if (s?.user) {
        fetchProfile(s.user.id).finally(() => setLoading(false))
      } else {
        setLoading(false)
      }
    })

    // Escuta mudancas de auth (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, s) => {
        setSession(s)
        setUser(s?.user ?? null)

        if (s?.user) {
          await fetchProfile(s.user.id)
        } else {
          setProfile(null)
        }
        setLoading(false)
      }
    )

    return () => subscription.unsubscribe()
  }, [supabase, fetchProfile])

  async function signOut() {
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
    setSession(null)
  }

  const isAdmin  = profile?.role === 'admin'
  const isEditor = profile?.role === 'editor' || profile?.role === 'admin'
  const isAtivo  = profile?.status === 'ativo'

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        loading,
        isAdmin,
        isEditor,
        isAtivo,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// ── Hook ─────────────────────────────────────────────────────

/**
 * Hook principal de autenticacao.
 * Retorna o usuario logado, profile (com role e status) e helpers.
 *
 * @example
 * const { user, profile, isAdmin, signOut } = useUser()
 */
export function useUser(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useUser deve ser usado dentro de <AuthProvider>')
  }
  return ctx
}
