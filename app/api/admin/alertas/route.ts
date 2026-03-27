import { NextResponse } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET /api/admin/alertas
 * Retorna alertas que requerem ação do admin.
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

    const [videosPendentes, editoresPendentes] = await Promise.all([
      admin
        .from('biblioteca_criativos')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pendente'),
      admin
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'user')
        .eq('status', 'pendente'),
    ])

    const alertas: { tipo: string; mensagem: string; quantidade: number }[] = []

    if ((videosPendentes.count ?? 0) > 0) {
      alertas.push({
        tipo:       'videos_pendentes',
        mensagem:   `${videosPendentes.count} vídeo(s) aguardando moderação`,
        quantidade: videosPendentes.count ?? 0,
      })
    }

    if ((editoresPendentes.count ?? 0) > 0) {
      alertas.push({
        tipo:       'editores_pendentes',
        mensagem:   `${editoresPendentes.count} editor(es) aguardando aprovação`,
        quantidade: editoresPendentes.count ?? 0,
      })
    }

    return NextResponse.json({ alertas })
  } catch (err) {
    console.error('[admin/alertas]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
