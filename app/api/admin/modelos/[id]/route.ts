import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * PATCH  /api/admin/modelos/[id] — atualiza modelo (inclui toggle ativo)
 * DELETE /api/admin/modelos/[id] — remove modelo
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
      .from('modelos_lp')
      .update(body)
      .eq('id', params.id)
      .select('*')
      .single()

    if (error) {
      console.error('[admin/modelos/[id] PATCH]', error)
      return NextResponse.json({ error: 'Erro ao atualizar modelo.' }, { status: 500 })
    }

    return NextResponse.json({ modelo: data })
  } catch (err) {
    console.error('[admin/modelos/[id] PATCH]', err)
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
    const { error } = await admin.from('modelos_lp').delete().eq('id', params.id)

    if (error) {
      console.error('[admin/modelos/[id] DELETE]', error)
      return NextResponse.json({ error: 'Erro ao remover modelo.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[admin/modelos/[id] DELETE]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
