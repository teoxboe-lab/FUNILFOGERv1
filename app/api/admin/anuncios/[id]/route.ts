import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * PATCH  /api/admin/anuncios/[id]
 * DELETE /api/admin/anuncios/[id]
 * Requer: role = admin
 */

async function checkAdmin(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return false
  const { data: perfil } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
  return perfil?.role === 'admin'
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const supabase = await createServerSupabaseClient()
    if (!await checkAdmin(supabase)) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const body  = await request.json()
    const admin = await createAdminClient()
    const { data, error } = await admin
      .from('anuncios_hype')
      .update(body)
      .eq('id', params.id)
      .select('*')
      .single()

    if (error) return NextResponse.json({ error: 'Erro ao atualizar.' }, { status: 500 })
    return NextResponse.json({ anuncio: data })
  } catch (err) {
    console.error('[admin/anuncios/[id] PATCH]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const supabase = await createServerSupabaseClient()
    if (!await checkAdmin(supabase)) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const admin = await createAdminClient()
    const { error } = await admin.from('anuncios_hype').delete().eq('id', params.id)
    if (error) return NextResponse.json({ error: 'Erro ao remover.' }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[admin/anuncios/[id] DELETE]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
