import { NextResponse } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET /api/admin/stats
 * Retorna contadores do dashboard admin: editores, vídeos, funis, receita.
 * Requer: role = admin
 */
export async function GET() {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

    const { data: perfil } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
    if (perfil?.role !== 'admin') return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const admin = await createAdminClient()

    const [editores, videos, funis] = await Promise.all([
      admin.from('profiles').select('id, status', { count: 'exact', head: false }).eq('role', 'editor'),
      admin.from('biblioteca_criativos').select('id, status', { count: 'exact', head: false }),
      admin.from('funis_gerados').select('id', { count: 'exact', head: false }),
    ])

    const totalEditores    = editores.data?.length ?? 0
    const editoresPendentes = editores.data?.filter(e => e.status === 'pendente').length ?? 0
    const totalVideos      = videos.data?.length ?? 0
    const videosPendentes  = videos.data?.filter(v => v.status === 'pendente').length ?? 0
    const totalFunis       = funis.data?.length ?? 0

    return NextResponse.json({
      editores:          totalEditores,
      editores_pendentes: editoresPendentes,
      videos:            totalVideos,
      videos_pendentes:  videosPendentes,
      funis:             totalFunis,
      receita_mes:       0, // calculado via Stripe API em /api/admin/financeiro/stats
    })
  } catch (err) {
    console.error('[admin/stats]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
