import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET /api/admin/editores?status=pendente&page=1
 * Lista editores com filtro opcional por status.
 * Requer: role = admin
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

    const { data: perfil } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
    if (perfil?.role !== 'admin') return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const admin   = await createAdminClient()
    const params  = request.nextUrl.searchParams
    const status  = params.get('status')
    const page    = Math.max(1, parseInt(params.get('page') ?? '1'))
    const limit   = 20
    const offset  = (page - 1) * limit

    let query = admin
      .from('profiles')
      .select('id, email, role, status, created_at', { count: 'exact' })
      .in('role', ['editor', 'user'])
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (status) query = query.eq('status', status)

    const { data, count, error } = await query

    if (error) {
      console.error('[admin/editores GET]', error)
      return NextResponse.json({ error: 'Erro ao buscar editores.' }, { status: 500 })
    }

    return NextResponse.json({ editores: data, total: count, page, limit })
  } catch (err) {
    console.error('[admin/editores GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
