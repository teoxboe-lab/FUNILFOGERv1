import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET /api/admin/videos?status=pendente&nicho=emagrecimento&page=1
 * Lista vídeos da biblioteca com filtros.
 * Requer: role = admin
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

    const { data: perfil } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
    if (perfil?.role !== 'admin') return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const admin  = await createAdminClient()
    const params = request.nextUrl.searchParams
    const status = params.get('status')
    const nicho  = params.get('nicho')
    const page   = Math.max(1, parseInt(params.get('page') ?? '1'))
    const limit  = 20
    const offset = (page - 1) * limit

    let query = admin
      .from('biblioteca_criativos')
      .select(
        'id, titulo, url_video, thumbnail_url, nicho, tipo_funil, estilo, status, motivo_rejeicao, total_usos, created_at, editor_id',
        { count: 'exact' }
      )
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (status) query = query.eq('status', status)
    if (nicho)  query = query.eq('nicho', nicho)

    const { data, count, error } = await query

    if (error) {
      console.error('[admin/videos GET]', error)
      return NextResponse.json({ error: 'Erro ao buscar vídeos.' }, { status: 500 })
    }

    return NextResponse.json({ videos: data, total: count, page, limit })
  } catch (err) {
    console.error('[admin/videos GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
