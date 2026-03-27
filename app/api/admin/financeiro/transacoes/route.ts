import { NextResponse, type NextRequest } from 'next/server'
import Stripe from 'stripe'
import { createServerSupabaseClient } from '@/lib/supabase/server'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' })

/**
 * GET /api/admin/financeiro/transacoes?limit=20&starting_after=pi_xxx
 * Lista transações do Stripe com paginação por cursor.
 * Requer: role = admin
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

    const { data: perfil } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
    if (perfil?.role !== 'admin') return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json({ transacoes: [], has_more: false, modo: 'dev' })
    }

    const params            = request.nextUrl.searchParams
    const limit             = Math.min(100, parseInt(params.get('limit') ?? '20'))
    const starting_after    = params.get('starting_after') ?? undefined

    const listParams: Stripe.PaymentIntentListParams = { limit }
    if (starting_after) listParams.starting_after = starting_after

    const result = await stripe.paymentIntents.list(listParams)

    const transacoes = result.data.map(p => ({
      id:         p.id,
      valor:      p.amount / 100,
      moeda:      p.currency.toUpperCase(),
      status:     p.status,
      criado_em:  new Date(p.created * 1000).toISOString(),
      descricao:  p.description,
      metadata:   p.metadata,
    }))

    return NextResponse.json({ transacoes, has_more: result.has_more })
  } catch (err) {
    console.error('[admin/financeiro/transacoes]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
