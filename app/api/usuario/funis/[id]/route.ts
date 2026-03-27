import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

interface Params { params: { id: string } }

/**
 * GET /api/usuario/funis/[id]
 * Retorna dados de um funil do próprio usuário.
 */
export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const admin = await createAdminClient()
    const { data: funil, error } = await admin
      .from('funis_gerados')
      .select('id, slug, nicho, tipo_funil, estilo, dominio, pixel_id, checkout_url, copy_json, created_at')
      .eq('id', params.id)
      .eq('user_id', session.user.id)
      .single()

    if (error || !funil) {
      return NextResponse.json({ error: 'Funil não encontrado.' }, { status: 404 })
    }

    return NextResponse.json({ funil })
  } catch (err) {
    console.error('[usuario/funis GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

/**
 * PATCH /api/usuario/funis/[id]
 * Atualiza configurações do funil (domínio, pixel, checkout_url).
 * Apenas o próprio usuário pode atualizar.
 */
export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    // Verifica propriedade
    const { data: funil } = await supabase
      .from('funis_gerados')
      .select('id, user_id')
      .eq('id', params.id)
      .single()

    if (!funil) {
      return NextResponse.json({ error: 'Funil não encontrado.' }, { status: 404 })
    }

    if (funil.user_id !== session.user.id) {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
    }

    const body = await request.json()
    const updates: Record<string, unknown> = {}

    // Apenas campos permitidos para atualização pelo usuário
    if (typeof body.dominio      === 'string') updates.dominio      = body.dominio.trim() || null
    if (typeof body.pixel_id     === 'string') updates.pixel_id     = body.pixel_id.trim() || null
    if (typeof body.checkout_url === 'string') updates.checkout_url = body.checkout_url.trim()

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'Nenhum campo para atualizar.' }, { status: 400 })
    }

    const admin = await createAdminClient()
    const { data, error } = await admin
      .from('funis_gerados')
      .update(updates)
      .eq('id', params.id)
      .select('id, slug')
      .single()

    if (error) {
      return NextResponse.json({ error: 'Erro ao atualizar funil.' }, { status: 500 })
    }

    return NextResponse.json(data)

  } catch (err) {
    console.error('[usuario/funis PATCH]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
