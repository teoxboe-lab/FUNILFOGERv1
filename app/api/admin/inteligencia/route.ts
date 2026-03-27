import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET  /api/admin/inteligencia?nicho=emagrecimento&aprovado=true
 * POST /api/admin/inteligencia — cria entrada de inteligência de nicho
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

    const admin    = await createAdminClient()
    const nicho    = request.nextUrl.searchParams.get('nicho')
    const aprovado = request.nextUrl.searchParams.get('aprovado')

    let query = admin
      .from('inteligencia_nicho')
      .select('*')
      .order('created_at', { ascending: false })

    if (nicho)    query = query.eq('nicho', nicho)
    if (aprovado !== null) query = query.eq('aprovado', aprovado === 'true')

    const { data, error } = await query
    if (error) return NextResponse.json({ error: 'Erro ao buscar inteligência.' }, { status: 500 })

    return NextResponse.json({ inteligencia: data })
  } catch (err) {
    console.error('[admin/inteligencia GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    if (!await checkAdmin(supabase)) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const body = await request.json()
    const { nicho, tipo, conteudo, fonte } = body

    if (!nicho || !tipo || !conteudo) {
      return NextResponse.json({ error: 'nicho, tipo e conteudo são obrigatórios.' }, { status: 400 })
    }

    if (!['dor', 'objecao', 'gancho'].includes(tipo)) {
      return NextResponse.json({ error: 'tipo deve ser dor, objecao ou gancho.' }, { status: 400 })
    }

    const admin = await createAdminClient()
    const { data, error } = await admin
      .from('inteligencia_nicho')
      .insert({ nicho, tipo, conteudo, fonte: fonte ?? null, aprovado: true })
      .select('*')
      .single()

    if (error) {
      console.error('[admin/inteligencia POST]', error)
      return NextResponse.json({ error: 'Erro ao salvar.' }, { status: 500 })
    }

    return NextResponse.json({ entrada: data }, { status: 201 })
  } catch (err) {
    console.error('[admin/inteligencia POST]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
