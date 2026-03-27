import { NextResponse, type NextRequest } from 'next/server'
import Stripe from 'stripe'
import { createAdminClient } from '@/lib/supabase/server'
import { gerarFunil }        from '@/lib/funnel/gerar-core'

// STRIPE_SECRET_KEY e STRIPE_WEBHOOK_SECRET: NUNCA com NEXT_PUBLIC_
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' })

/**
 * POST /api/stripe/webhook
 *
 * Recebe eventos do Stripe e age em checkout.session.completed:
 *  1. Valida assinatura com STRIPE_WEBHOOK_SECRET
 *  2. Extrai metadados do funil
 *  3. Chama gerarFunil() internamente
 *
 * IMPORTANTE: precisa do raw body para verificação da assinatura.
 * O Next.js App Router fornece o body como ReadableStream — usamos request.text().
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text()
  const sig     = request.headers.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'Assinatura ausente.' }, { status: 400 })
  }

  // ── Valida assinatura ────────────────────────────────────

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!,
    )
  } catch (err) {
    console.error('[stripe/webhook] Assinatura inválida:', err)
    return NextResponse.json({ error: 'Assinatura inválida.' }, { status: 400 })
  }

  // ── Responde imediatamente para o Stripe ─────────────────
  // Stripe exige resposta em < 30s e reenvia se não receber 200.
  // O processamento pesado (Claude) é feito async via setImmediate.

  if (event.type === 'checkout.session.completed') {
    setImmediate(() => handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session))
  }

  // Outros eventos relevantes para log
  if (event.type === 'payment_intent.payment_failed') {
    const pi = event.data.object as Stripe.PaymentIntent
    console.warn('[stripe/webhook] Pagamento falhou:', pi.id, pi.last_payment_error?.message)
  }

  return NextResponse.json({ received: true })
}

// ── Handler assíncrono do checkout.session.completed ─────────

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  try {
    const meta = session.metadata ?? {}

    // Extrai dados obrigatórios do metadata
    const user_id      = meta.user_id
    const nicho        = meta.nicho        || 'emagrecimento'
    const tipo_funil   = meta.tipo_funil   || 'vsl'
    const estilo       = meta.estilo       || 'direto'
    const checkout_url = meta.checkout_url || ''
    const pixel_id     = meta.pixel_id     || null
    const modo         = meta.modo         || 'criar'
    const funil_id     = meta.funil_id     || null

    if (!user_id) {
      console.error('[webhook] user_id ausente no metadata da sessão:', session.id)
      return
    }

    if (!checkout_url && modo === 'criar') {
      console.error('[webhook] checkout_url ausente no metadata:', session.id)
      return
    }

    if (modo === 'regenerar' && funil_id) {
      // Regeneração de copy — atualiza funil existente
      await regenerarCopy({
        funil_id,
        user_id,
        nicho,
        tipo_funil,
        estilo,
        checkout_url,
        pixel_id,
        stripe_session_id: session.id,
      })
    } else {
      // Criação de novo funil
      const resultado = await gerarFunil({
        user_id,
        nicho,
        tipo_funil,
        estilo,
        checkout_url,
        pixel_id,
        stripe_payment_id: session.id,
      })
      console.info('[webhook] Funil gerado:', resultado.slug, '— user:', user_id)
    }

  } catch (err) {
    // Não propaga o erro — já respondemos 200 ao Stripe.
    // Stripe vai retentar o webhook se nosso endpoint falhar,
    // mas como já respondemos 200, precisamos logar e monitorar manualmente.
    console.error('[webhook] Erro ao gerar funil:', err)
  }
}

// ── Regeneração de copy de funil existente ────────────────────

async function regenerarCopy(opts: {
  funil_id:          string
  user_id:           string
  nicho:             string
  tipo_funil:        string
  estilo:            string
  checkout_url:      string
  pixel_id?:         string | null
  stripe_session_id: string
}) {
  const { gerarFunil: core } = await import('@/lib/funnel/gerar-core')
  const admin                = await createAdminClient()

  // Verifica que o funil pertence ao usuário
  const { data: funil } = await admin
    .from('funis_gerados')
    .select('id, user_id, nicho, tipo_funil, estilo, checkout_url')
    .eq('id', opts.funil_id)
    .single()

  if (!funil || funil.user_id !== opts.user_id) {
    console.error('[webhook/regen] Funil não encontrado ou acesso negado:', opts.funil_id)
    return
  }

  // Gera nova copy com os dados atuais do funil
  const novaCopy = await core({
    user_id:           opts.user_id,
    nicho:             funil.nicho        ?? opts.nicho,
    tipo_funil:        funil.tipo_funil   ?? opts.tipo_funil,
    estilo:            funil.estilo       ?? opts.estilo,
    checkout_url:      funil.checkout_url ?? opts.checkout_url,
    pixel_id:          opts.pixel_id,
    stripe_payment_id: opts.stripe_session_id,
    funil_id_regen:    opts.funil_id,
  })

  // Atualiza copy_json no funil existente (mantém o mesmo slug)
  await admin
    .from('funis_gerados')
    .update({
      copy_json:         novaCopy.copy,
      stripe_payment_id: opts.stripe_session_id,
    })
    .eq('id', opts.funil_id)

  console.info('[webhook] Copy regenerada para funil:', opts.funil_id)
}
