import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET /api/biblioteca
 * Retorna vídeos com status=aprovado da biblioteca de criativos.
 * Usado pelo BibliotecaViewer (usuário logado).
 */
export async function GET() {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const { data, error } = await supabase
      .from('biblioteca_criativos')
      .select('id, titulo, url_video, thumbnail_url, nicho, tipo_funil, estilo, total_usos')
      .eq('status', 'aprovado')
      .order('total_usos', { ascending: false })

    if (error) {
      return NextResponse.json({ error: 'Erro ao buscar criativos.' }, { status: 500 })
    }

    return NextResponse.json(data ?? [])

  } catch (err) {
    console.error('[biblioteca GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
