import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET  /api/admin/anuncios?nicho=emagrecimento&ativo=true
 * POST /api/admin/anuncios — cria anúncio de referência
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

    const admin = await createAdminClient()
    const nicho = request.nextUrl.searchParams.get('nicho')
    const ativo = request.nextUrl.searchParams.get('ativo')

    let query = admin
      .from('anuncios_hype')
      .select('*')
      .order('created_at', { ascending: false })

    if (nicho) query = query.eq('nicho', nicho)
    if (ativo !== null) query = query.eq('ativo', ativo === 'true')

    const { data, error } = await query
    if (error) return NextResponse.json({ error: 'Erro ao buscar anúncios.' }, { status: 500 })

    return NextResponse.json({ anuncios: data })
  } catch (err) {
    console.error('[admin/anuncios GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    if (!await checkAdmin(supabase)) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const body = await request.json()
    const { nicho, headline, cta, plataforma, engajamento, url_referencia } = body

    if (!nicho || !headline || !cta) {
      return NextResponse.json({ error: 'nicho, headline e cta são obrigatórios.' }, { status: 400 })
    }

    const admin = await createAdminClient()
    const { data, error } = await admin
      .from('anuncios_hype')
      .insert({ nicho, headline, cta, plataforma: plataforma ?? null, engajamento: engajamento ?? 0, url_referencia: url_referencia ?? null, ativo: true })
      .select('*')
      .single()

    if (error) {
      console.error('[admin/anuncios POST]', error)
      return NextResponse.json({ error: 'Erro ao criar anúncio.' }, { status: 500 })
    }

    return NextResponse.json({ anuncio: data }, { status: 201 })
  } catch (err) {
    console.error('[admin/anuncios POST]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
