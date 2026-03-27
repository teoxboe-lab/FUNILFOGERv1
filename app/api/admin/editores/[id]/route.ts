import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET /api/admin/editores/[id]
 * Retorna perfil completo de um editor.
 *
 * DELETE /api/admin/editores/[id]
 * Remove editor do sistema (hard delete — use com cautela).
 *
 * Requer: role = admin
 */

async function checkAdmin(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return null
  const { data: perfil } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
  return perfil?.role === 'admin' ? session : null
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const supabase = await createServerSupabaseClient()
    if (!await checkAdmin(supabase)) {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
    }

    const admin = await createAdminClient()
    const { data: editor, error } = await admin
      .from('profiles')
      .select('id, email, role, status, created_at')
      .eq('id', params.id)
      .single()

    if (error || !editor) return NextResponse.json({ error: 'Editor não encontrado.' }, { status: 404 })

    // Conta vídeos do editor
    const { count: totalVideos } = await admin
      .from('biblioteca_criativos')
      .select('id', { count: 'exact', head: true })
      .eq('editor_id', params.id)

    return NextResponse.json({ editor: { ...editor, total_videos: totalVideos ?? 0 } })
  } catch (err) {
    console.error('[admin/editores/[id] GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const supabase = await createServerSupabaseClient()
    if (!await checkAdmin(supabase)) {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
    }

    const admin = await createAdminClient()

    // Bloqueia em vez de deletar (mais seguro)
    const { error } = await admin
      .from('profiles')
      .update({ status: 'bloqueado' })
      .eq('id', params.id)

    if (error) {
      console.error('[admin/editores/[id] DELETE]', error)
      return NextResponse.json({ error: 'Erro ao bloquear editor.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true, message: 'Editor bloqueado com sucesso.' })
  } catch (err) {
    console.error('[admin/editores/[id] DELETE]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
