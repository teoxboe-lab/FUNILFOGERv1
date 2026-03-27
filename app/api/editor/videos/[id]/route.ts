import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

interface Params { params: { id: string } }

/**
 * PATCH /api/editor/videos/[id]
 * Atualiza metadados do próprio vídeo.
 * Volta status para 'pendente' se estava 'aprovado'.
 */
export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    // Verifica propriedade do video
    const { data: video } = await supabase
      .from('biblioteca_criativos')
      .select('id, editor_id, status')
      .eq('id', params.id)
      .single()

    if (!video) {
      return NextResponse.json({ error: 'Vídeo não encontrado.' }, { status: 404 })
    }

    if (video.editor_id !== session.user.id) {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
    }

    const body = await request.json()
    const { titulo, nicho, tipo_funil, estilo } = body

    const nichos_validos  = ['emagrecimento','fitness','renda_extra','beleza','relacionamentos','investimentos']
    const tipos_validos   = ['vsl','venda_direta','webinar','lancamento']
    const estilos_validos = ['agressivo','dor','autoridade','emocional','direto']

    const updates: Record<string, unknown> = {}
    if (titulo?.trim())                     updates.titulo     = titulo.trim()
    if (nichos_validos.includes(nicho))     updates.nicho      = nicho
    if (tipos_validos.includes(tipo_funil)) updates.tipo_funil = tipo_funil
    if (estilos_validos.includes(estilo))   updates.estilo     = estilo

    // Se estava aprovado, volta para pendente ao editar
    if (video.status === 'aprovado' && Object.keys(updates).length > 0) {
      updates.status = 'pendente'
    }

    const admin = await createAdminClient()
    const { data, error } = await admin
      .from('biblioteca_criativos')
      .update(updates)
      .eq('id', params.id)
      .select('*')
      .single()

    if (error) {
      return NextResponse.json({ error: 'Erro ao atualizar vídeo.' }, { status: 500 })
    }

    return NextResponse.json(data)

  } catch (err) {
    console.error('[editor/videos PATCH]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

/**
 * DELETE /api/editor/videos/[id]
 * Remove o vídeo do storage e do banco.
 * Apenas o próprio editor pode remover.
 */
export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    // Verifica propriedade
    const { data: video } = await supabase
      .from('biblioteca_criativos')
      .select('id, editor_id, url_video')
      .eq('id', params.id)
      .single()

    if (!video) {
      return NextResponse.json({ error: 'Vídeo não encontrado.' }, { status: 404 })
    }

    if (video.editor_id !== session.user.id) {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
    }

    const admin = await createAdminClient()

    // Tenta remover do Storage (extrai path do URL)
    try {
      const url      = new URL(video.url_video)
      const pathPart = url.pathname.split('/object/public/videos/')[1]
      if (pathPart) {
        await admin.storage.from('videos').remove([pathPart])
      }
    } catch {
      // Se falhar no storage, continua para remover o registro
      console.warn('[editor/videos DELETE] Falha ao remover arquivo do storage.')
    }

    const { error } = await admin
      .from('biblioteca_criativos')
      .delete()
      .eq('id', params.id)

    if (error) {
      return NextResponse.json({ error: 'Erro ao remover vídeo.' }, { status: 500 })
    }

    return NextResponse.json({ ok: true })

  } catch (err) {
    console.error('[editor/videos DELETE]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
