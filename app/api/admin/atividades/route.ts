import { NextResponse } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET /api/admin/atividades
 * Retorna feed de atividades recentes (últimas 20 ações no sistema).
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

    // Últimas atividades: novos funis + novos vídeos + novos editores
    const [funis, videos, editores] = await Promise.all([
      admin
        .from('funis_gerados')
        .select('id, slug, nicho, created_at')
        .order('created_at', { ascending: false })
        .limit(7),
      admin
        .from('biblioteca_criativos')
        .select('id, titulo, status, created_at')
        .order('created_at', { ascending: false })
        .limit(7),
      admin
        .from('profiles')
        .select('id, email, role, status, created_at')
        .order('created_at', { ascending: false })
        .limit(6),
    ])

    // Monta feed unificado e ordena por data
    const feed = [
      ...(funis.data ?? []).map(f => ({
        tipo:      'funil_criado',
        descricao: `Funil "${f.slug}" criado (${f.nicho})`,
        data:      f.created_at,
        id:        f.id,
      })),
      ...(videos.data ?? []).map(v => ({
        tipo:      'video_enviado',
        descricao: `Vídeo "${v.titulo}" — status: ${v.status}`,
        data:      v.created_at,
        id:        v.id,
      })),
      ...(editores.data ?? []).map(e => ({
        tipo:      'editor_cadastrado',
        descricao: `${e.email} se cadastrou como ${e.role} (${e.status})`,
        data:      e.created_at,
        id:        e.id,
      })),
    ]
      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
      .slice(0, 20)

    return NextResponse.json({ atividades: feed })
  } catch (err) {
    console.error('[admin/atividades]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
