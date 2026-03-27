import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET  /api/admin/modelos        — lista todos os modelos
 * POST /api/admin/modelos        — cria novo modelo
 * Requer: role = admin
 */

async function checkAdmin(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return false
  const { data: perfil } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
  return perfil?.role === 'admin'
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    if (!await checkAdmin(supabase)) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const admin  = await createAdminClient()
    const ativo  = request.nextUrl.searchParams.get('ativo')

    let query = admin
      .from('modelos_lp')
      .select('*')
      .order('score_conversao', { ascending: false })

    if (ativo !== null) query = query.eq('ativo', ativo === 'true')

    const { data, error } = await query
    if (error) return NextResponse.json({ error: 'Erro ao buscar modelos.' }, { status: 500 })

    return NextResponse.json({ modelos: data })
  } catch (err) {
    console.error('[admin/modelos GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    if (!await checkAdmin(supabase)) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const body = await request.json()
    const { nome, nicho, tipo_funil, estrutura_json, score_conversao, ativo } = body

    if (!nome || !estrutura_json) {
      return NextResponse.json({ error: 'nome e estrutura_json são obrigatórios.' }, { status: 400 })
    }

    const admin = await createAdminClient()
    const { data, error } = await admin
      .from('modelos_lp')
      .insert({ nome, nicho, tipo_funil, estrutura_json, score_conversao: score_conversao ?? 0, ativo: ativo ?? true })
      .select('*')
      .single()

    if (error) {
      console.error('[admin/modelos POST]', error)
      return NextResponse.json({ error: 'Erro ao criar modelo.' }, { status: 500 })
    }

    return NextResponse.json({ modelo: data }, { status: 201 })
  } catch (err) {
    console.error('[admin/modelos POST]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
