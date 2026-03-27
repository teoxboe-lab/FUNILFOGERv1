import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

interface Params { params: { funilId: string; sessaoId: string } }

/**
 * GET /api/analytics/[funilId]/sessao/[sessaoId]
 * Retorna a timeline de eventos de uma sessão específica.
 * Verifica que o funil pertence ao usuário autenticado.
 */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const admin = await createAdminClient()

    // Verifica propriedade do funil
    const { data: funil } = await admin
      .from('funis_gerados')
      .select('user_id')
      .eq('id', params.funilId)
      .single()

    if (!funil) {
      return NextResponse.json({ error: 'Funil não encontrado.' }, { status: 404 })
    }

    if (funil.user_id !== session.user.id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single()
      if (profile?.role !== 'admin') {
        return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
      }
    }

    // Busca a sessão para obter o ID interno
    const { data: sessao } = await admin
      .from('sessoes_funil')
      .select('id')
      .eq('id', params.sessaoId)
      .eq('funil_id', params.funilId)
      .single()

    if (!sessao) {
      return NextResponse.json({ error: 'Sessão não encontrada.' }, { status: 404 })
    }

    // Busca eventos ordenados por created_at
    const { data: eventos, error } = await admin
      .from('eventos_funil')
      .select('id, tipo, valor, created_at')
      .eq('sessao_id', sessao.id)
      .order('created_at', { ascending: true })

    if (error) {
      return NextResponse.json({ error: 'Erro ao buscar eventos.' }, { status: 500 })
    }

    return NextResponse.json(eventos ?? [])

  } catch (err) {
    console.error('[analytics/sessao GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
