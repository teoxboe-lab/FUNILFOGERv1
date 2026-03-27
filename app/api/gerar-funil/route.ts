import { NextResponse, type NextRequest } from 'next/server'
import Stripe from 'stripe'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { gerarFunil }                 from '@/lib/funnel/gerar-core'

// STRIPE_SECRET_KEY: NUNCA com NEXT_PUBLIC_ — somente servidor
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' })

/**
 * POST /api/gerar-funil
 *
 * Fluxo:
 *  a) Verifica sessão do usuário
 *  b) Verifica pagamento Stripe (stripe_session_id)
 *  c) Extrai metadados do checkout
 *  d) Delega geração para lib/funnel/gerar-core (busca dados, Claude, salva)
 *  e) Retorna { slug, copy, video }
 */
export async function POST(request: NextRequest) {
  try {
    // ── a) Autenticação ──────────────────────────────────

    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const body = await request.json()
    const { stripe_session_id } = body

    if (!stripe_session_id) {
      return NextResponse.json({ error: 'stripe_session_id obrigatório.' }, { status: 400 })
    }

    // ── b) Valida pagamento Stripe ───────────────────────

    let stripeSession: Stripe.Checkout.Session
    try {
      stripeSession = await stripe.checkout.sessions.retrieve(stripe_session_id, {
        expand: ['payment_intent'],
      })
    } catch {
      return NextResponse.json({ error: 'Sessão Stripe inválida.' }, { status: 400 })
    }

    if (stripeSession.payment_status !== 'paid') {
      return NextResponse.json(
        { error: 'Pagamento ainda não confirmado. Aguarde alguns segundos e tente novamente.' },
        { status: 402 },
      )
    }

    // ── c) Extrai metadados do checkout ──────────────────

    const meta = stripeSession.metadata ?? {}

    // Garante que o usuário da sessão bate com o metadata do pagamento
    if (meta.user_id && meta.user_id !== session.user.id) {
      return NextResponse.json({ error: 'Pagamento não pertence a este usuário.' }, { status: 403 })
    }

    const nicho        = meta.nicho        || 'emagrecimento'
    const tipo_funil   = meta.tipo_funil   || 'vsl'
    const estilo       = meta.estilo       || 'direto'
    const checkout_url = meta.checkout_url || ''
    const pixel_id     = meta.pixel_id     || null

    if (!checkout_url) {
      return NextResponse.json({ error: 'checkout_url não encontrado nos metadados.' }, { status: 422 })
    }

    // ── d) Gera funil via core ───────────────────────────

    const resultado = await gerarFunil({
      user_id:           session.user.id,
      nicho,
      tipo_funil,
      estilo,
      checkout_url,
      pixel_id,
      stripe_payment_id: stripe_session_id,
    })

    // ── e) Retorna resultado ─────────────────────────────

    return NextResponse.json(resultado, { status: 201 })

  } catch (err) {
    console.error('[gerar-funil POST]', err)
    const msg = err instanceof Error ? err.message : 'Erro interno do servidor.'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
