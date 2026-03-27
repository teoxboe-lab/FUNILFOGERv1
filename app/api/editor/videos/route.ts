import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET /api/editor/videos
 * Lista todos os vídeos do editor autenticado.
 */
export async function GET() {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const { data, error } = await supabase
      .from('biblioteca_criativos')
      .select('*')
      .eq('editor_id', session.user.id)
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: 'Erro ao buscar vídeos.' }, { status: 500 })
    }

    return NextResponse.json(data ?? [])

  } catch (err) {
    console.error('[editor/videos GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
