import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * POST /api/admin/aprovar-editor
 *
 * Body: { editor_id: string, action: 'aprovar' | 'bloquear' }
 *
 * Requer: role = admin
 * Atualiza o status do editor em profiles.
 * Se aprovado: status = 'ativo'
 * Se bloqueado: status = 'bloqueado'
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    // ── Verifica role admin ──────────────────────────────

    const { data: perfil } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    if (perfil?.role !== 'admin') {
      return NextResponse.json({ error: 'Acesso negado. Apenas administradores.' }, { status: 403 })
    }

    // ── Valida body ──────────────────────────────────────

    const body                       = await request.json()
    const { editor_id, action }      = body as { editor_id?: string; action?: string }

    if (!editor_id) {
      return NextResponse.json({ error: 'editor_id obrigatório.' }, { status: 400 })
    }

    if (!['aprovar', 'bloquear'].includes(action ?? '')) {
      return NextResponse.json({ error: 'action deve ser "aprovar" ou "bloquear".' }, { status: 400 })
    }

    // ── Verifica que o alvo existe e é editor ────────────

    const admin = await createAdminClient()
    const { data: editor } = await admin
      .from('profiles')
      .select('id, role, status, email')
      .eq('id', editor_id)
      .single()

    if (!editor) {
      return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 })
    }

    if (!['editor', 'user'].includes(editor.role)) {
      return NextResponse.json({ error: 'Este usuário não é um editor.' }, { status: 422 })
    }

    const novoStatus = action === 'aprovar' ? 'ativo' : 'bloqueado'
    const novoRole   = action === 'aprovar' && editor.role === 'user' ? 'editor' : editor.role

    // ── Atualiza status ──────────────────────────────────

    const { data: atualizado, error } = await admin
      .from('profiles')
      .update({ status: novoStatus, role: novoRole })
      .eq('id', editor_id)
      .select('id, email, role, status')
      .single()

    if (error) {
      console.error('[aprovar-editor] DB error:', error)
      return NextResponse.json({ error: 'Erro ao atualizar editor.' }, { status: 500 })
    }

    return NextResponse.json({
      ok:      true,
      editor:  atualizado,
      message: action === 'aprovar'
        ? `Editor ${editor.email} aprovado com sucesso.`
        : `Editor ${editor.email} bloqueado.`,
    })

  } catch (err) {
    console.error('[aprovar-editor]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

/**
 * PATCH /api/admin/aprovar-editor
 * Alias RESTful — mesma lógica do POST.
 */
export { POST as PATCH }
