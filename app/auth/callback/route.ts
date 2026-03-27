import { NextResponse, type NextRequest } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * Rota de callback OAuth (Google, Apple) e confirmacao de email.
 * O Supabase redireciona para ca apos autenticacao externa.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code  = searchParams.get('code')
  const next  = searchParams.get('next') ?? '/criar'
  const error = searchParams.get('error')

  // Erro retornado pelo provider OAuth
  if (error) {
    return NextResponse.redirect(
      `${origin}/login?erro=${encodeURIComponent('Autenticacao cancelada ou negada.')}`
    )
  }

  if (code) {
    const supabase = await createServerSupabaseClient()
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

    if (!exchangeError) {
      // Redireciona para a rota de destino apos login bem-sucedido
      const redirectUrl = next.startsWith('/')
        ? `${origin}${next}`
        : `${origin}/criar`

      return NextResponse.redirect(redirectUrl)
    }
  }

  // Falha no exchange — redireciona para login com mensagem de erro
  return NextResponse.redirect(
    `${origin}/login?erro=${encodeURIComponent('Erro ao finalizar autenticacao. Tente novamente.')}`
  )
}
