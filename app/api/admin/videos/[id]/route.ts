import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET  /api/admin/videos/[id]  — detalhes do vídeo
 * DELETE /api/admin/videos/[id] — remove vídeo do Storage + banco
 * Requer: role = admin
 */

async function checkAdmin(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return false
  const { data: perfil } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
  return perfil?.role === 'admin'
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const supabase = await createServerSupabaseClient()
    if (!await checkAdmin(supabase)) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const admin = await createAdminClient()
    const { data: video, error } = await admin
      .from('biblioteca_criativos')
      .select('*')
      .eq('id', params.id)
      .single()

    if (error || !video) return NextResponse.json({ error: 'Vídeo não encontrado.' }, { status: 404 })

    return NextResponse.json({ video })
  } catch (err) {
    console.error('[admin/videos/[id] GET]', err)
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

    // Busca o caminho do arquivo para remover do Storage
    const { data: video } = await admin
      .from('biblioteca_criativos')
      .select('url_video, thumbnail_url')
      .eq('id', params.id)
      .single()

    if (!video) return NextResponse.json({ error: 'Vídeo não encontrado.' }, { status: 404 })

    // Remove do banco primeiro
    const { error: dbError } = await admin
      .from('biblioteca_criativos')
      .delete()
      .eq('id', params.id)

    if (dbError) {
      console.error('[admin/videos/[id] DELETE] DB:', dbError)
      return NextResponse.json({ error: 'Erro ao remover vídeo.' }, { status: 500 })
    }

    // Tenta remover do Storage (falha silenciosa se URL não for do Supabase Storage)
    try {
      const url = video.url_video
      const match = url?.match(/\/object\/public\/videos\/(.+)$/)
      if (match) {
        await admin.storage.from('videos').remove([decodeURIComponent(match[1])])
      }
    } catch {
      console.warn('[admin/videos/[id] DELETE] Falha ao remover do Storage (ignorado)')
    }

    return NextResponse.json({ ok: true, message: 'Vídeo removido.' })
  } catch (err) {
    console.error('[admin/videos/[id] DELETE]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
