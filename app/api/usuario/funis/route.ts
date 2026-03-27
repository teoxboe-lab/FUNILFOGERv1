import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET /api/usuario/funis
 * Lista todos os funis do usuário autenticado.
 */
export async function GET() {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const { data, error } = await supabase
      .from('funis_gerados')
      .select('id, slug, nicho, tipo_funil, estilo, checkout_url, pixel_id, stripe_payment_id, created_at')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: 'Erro ao buscar funis.' }, { status: 500 })
    }

    return NextResponse.json(data ?? [])

  } catch (err) {
    console.error('[usuario/funis GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
