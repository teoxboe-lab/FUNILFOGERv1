import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET /api/admin/funis?nicho=emagrecimento&page=1
 * Lista todos os funis gerados com filtros.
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
    const nicho  = params.get('nicho')
    const busca  = params.get('q')
    const page   = Math.max(1, parseInt(params.get('page') ?? '1'))
    const limit  = 20
    const offset = (page - 1) * limit

    let query = admin
      .from('funis_gerados')
      .select('id, slug, nicho, tipo_funil, estilo, dominio, user_id, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (nicho)  query = query.eq('nicho', nicho)
    if (busca)  query = query.ilike('slug', `%${busca}%`)

    const { data, count, error } = await query

    if (error) {
      console.error('[admin/funis GET]', error)
      return NextResponse.json({ error: 'Erro ao buscar funis.' }, { status: 500 })
    }

    return NextResponse.json({ funis: data, total: count, page, limit })
  } catch (err) {
    console.error('[admin/funis GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
