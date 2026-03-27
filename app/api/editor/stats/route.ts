import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET /api/editor/stats
 * Retorna stats pessoais do editor: total, aprovados, pendentes, usos.
 */
export async function GET() {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const editorId = session.user.id

    const { data: videos, error } = await supabase
      .from('biblioteca_criativos')
      .select('status, total_usos')
      .eq('editor_id', editorId)

    if (error) {
      return NextResponse.json({ error: 'Erro ao buscar stats.' }, { status: 500 })
    }

    const total     = videos.length
    const aprovados = videos.filter((v) => v.status === 'aprovado').length
    const pendentes = videos.filter((v) => v.status === 'pendente').length
    const usos      = videos.reduce((acc, v) => acc + (v.total_usos ?? 0), 0)

    return NextResponse.json({ total, aprovados, pendentes, usos })

  } catch (err) {
    console.error('[editor/stats]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
