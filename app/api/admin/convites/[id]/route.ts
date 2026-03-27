import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * DELETE /api/admin/convites/[id]
 * Remove um convite não utilizado.
 * Requer: role = admin
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

    const { data: perfil } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
    if (perfil?.role !== 'admin') return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const admin = await createAdminClient()

    // Verifica que o convite não foi usado
    const { data: convite } = await admin
      .from('convites')
      .select('id, usado')
      .eq('id', params.id)
      .single()

    if (!convite) return NextResponse.json({ error: 'Convite não encontrado.' }, { status: 404 })
    if (convite.usado) return NextResponse.json({ error: 'Convite já utilizado — não pode ser removido.' }, { status: 409 })

    const { error } = await admin.from('convites').delete().eq('id', params.id)
    if (error) return NextResponse.json({ error: 'Erro ao remover convite.' }, { status: 500 })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[admin/convites/[id] DELETE]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
