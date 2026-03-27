import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'
import { randomBytes } from 'crypto'

/**
 * GET  /api/admin/convites          — lista convites
 * POST /api/admin/convites          — cria novo convite de editor
 *
 * Requer: role = admin
 *
 * Tabela esperada: convites (id, code, email, role, usado, criado_em, usado_em)
 * Se a tabela não existir, retorna aviso.
 */

async function checkAdmin(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return false
  const { data: perfil } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
  return perfil?.role === 'admin'
}

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient()
    if (!await checkAdmin(supabase)) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const admin = await createAdminClient()
    const { data, error } = await admin
      .from('convites')
      .select('*')
      .order('criado_em', { ascending: false })

    if (error) {
      // Tabela pode não existir — retorna lista vazia com aviso
      if (error.code === '42P01') {
        return NextResponse.json({ convites: [], aviso: 'Tabela convites não encontrada. Execute a migration.' })
      }
      console.error('[admin/convites GET]', error)
      return NextResponse.json({ error: 'Erro ao buscar convites.' }, { status: 500 })
    }

    return NextResponse.json({ convites: data })
  } catch (err) {
    console.error('[admin/convites GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    if (!await checkAdmin(supabase)) return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    const body              = await request.json()
    const { email, role }   = body as { email?: string; role?: string }

    if (!email?.trim()) return NextResponse.json({ error: 'email obrigatório.' }, { status: 400 })

    const roleAlvo = role ?? 'editor'
    if (!['editor', 'admin'].includes(roleAlvo)) {
      return NextResponse.json({ error: 'role deve ser editor ou admin.' }, { status: 400 })
    }

    const code  = randomBytes(16).toString('hex')
    const admin = await createAdminClient()

    const { data, error } = await admin
      .from('convites')
      .insert({ code, email: email.trim().toLowerCase(), role: roleAlvo, usado: false })
      .select('*')
      .single()

    if (error) {
      if (error.code === '42P01') {
        return NextResponse.json({ error: 'Tabela convites não encontrada. Execute a migration complementar.' }, { status: 500 })
      }
      console.error('[admin/convites POST]', error)
      return NextResponse.json({ error: 'Erro ao criar convite.' }, { status: 500 })
    }

    const link = `${process.env.NEXT_PUBLIC_APP_URL}/cadastro?convite=${code}`

    return NextResponse.json({ convite: data, link }, { status: 201 })
  } catch (err) {
    console.error('[admin/convites POST]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
