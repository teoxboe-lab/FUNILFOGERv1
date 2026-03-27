import { createBrowserClient } from '@supabase/ssr'

/**
 * Cliente Supabase para uso em componentes client-side ('use client').
 * Usa apenas a ANON KEY — nunca a SERVICE_ROLE_KEY.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
