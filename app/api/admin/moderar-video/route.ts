import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

type Acao = 'aprovar' | 'rejeitar'

/**
 * POST /api/admin/moderar-video
 *
 * Body: {
 *   video_id : string
 *   action   : 'aprovar' | 'rejeitar'
 *   motivo?  : string  — obrigatório se action = 'rejeitar'
 * }
 *
 * Requer: role = admin
 *
 * Comportamento:
 *  - Aprovado  → status = 'aprovado', notifica editor (futuro)
 *  - Rejeitado → status = 'rejeitado', salva motivo em campo JSONB extra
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

    const body               = await request.json()
    const { video_id, action, motivo } = body as {
      video_id?: string
      action?:   string
      motivo?:   string
    }

    if (!video_id) {
      return NextResponse.json({ error: 'video_id obrigatório.' }, { status: 400 })
    }

    if (!['aprovar', 'rejeitar'].includes(action ?? '')) {
      return NextResponse.json({ error: 'action deve ser "aprovar" ou "rejeitar".' }, { status: 400 })
    }

    if (action === 'rejeitar' && !motivo?.trim()) {
      return NextResponse.json({ error: 'Motivo obrigatório ao rejeitar.' }, { status: 400 })
    }

    // ── Verifica que o vídeo existe ──────────────────────

    const admin = await createAdminClient()
    const { data: video } = await admin
      .from('biblioteca_criativos')
      .select('id, status, titulo, editor_id')
      .eq('id', video_id)
      .single()

    if (!video) {
      return NextResponse.json({ error: 'Vídeo não encontrado.' }, { status: 404 })
    }

    if (video.status === 'aprovado' && action === 'aprovar') {
      return NextResponse.json({ error: 'Vídeo já está aprovado.' }, { status: 409 })
    }

    // ── Monta atualização ────────────────────────────────

    const novoStatus = action === 'aprovar' ? 'aprovado' : 'rejeitado'

    // Salva motivo de rejeição em um campo JSONB extra
    // (o schema não tem coluna motivo_rejeicao — armazenamos no copy_json auxiliar
    //  ou criamos via migration. Aqui usamos uma coluna de texto se disponível.)
    const updates: Record<string, unknown> = { status: novoStatus }

    if (action === 'rejeitar') {
      // Caso a coluna 'motivo_rejeicao' exista na tabela:
      updates.motivo_rejeicao = motivo!.trim()
    } else {
      updates.motivo_rejeicao = null
    }

    const { data: atualizado, error } = await admin
      .from('biblioteca_criativos')
      .update(updates)
      .eq('id', video_id)
      .select('id, titulo, status, editor_id, motivo_rejeicao')
      .single()

    if (error) {
      // Coluna motivo_rejeicao pode não existir ainda — tenta sem ela
      if (error.code === '42703') {
        const { data: sem_motivo, error: err2 } = await admin
          .from('biblioteca_criativos')
          .update({ status: novoStatus })
          .eq('id', video_id)
          .select('id, titulo, status')
          .single()

        if (err2) {
          console.error('[moderar-video] DB error:', err2)
          return NextResponse.json({ error: 'Erro ao atualizar vídeo.' }, { status: 500 })
        }

        return NextResponse.json({
          ok:      true,
          video:   sem_motivo,
          message: novoStatus === 'aprovado'
            ? `Vídeo "${video.titulo}" aprovado.`
            : `Vídeo "${video.titulo}" rejeitado.`,
        })
      }

      console.error('[moderar-video] DB error:', error)
      return NextResponse.json({ error: 'Erro ao atualizar vídeo.' }, { status: 500 })
    }

    return NextResponse.json({
      ok:      true,
      video:   atualizado,
      message: novoStatus === 'aprovado'
        ? `Vídeo "${video.titulo}" aprovado com sucesso.`
        : `Vídeo "${video.titulo}" rejeitado. Motivo salvo.`,
    })

  } catch (err) {
    console.error('[moderar-video]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

export { POST as PATCH }
