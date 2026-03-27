import { NextResponse, type NextRequest } from 'next/server'
import Stripe from 'stripe'
import { createServerSupabaseClient } from '@/lib/supabase/server'

// STRIPE_SECRET_KEY: NUNCA com NEXT_PUBLIC_ — somente servidor
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
})

const PRECO_FUNIL = parseInt(process.env.STRIPE_PRECO_FUNIL_CENTAVOS ?? '1990', 10) // R$ 19,90

/**
 * POST /api/stripe/checkout
 * Cria uma Stripe Checkout Session para geração de funil ou regeneração de copy.
 * Retorna a URL de redirecionamento para o Stripe.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const body   = await request.json()
    const origin = request.headers.get('origin') ?? process.env.NEXT_PUBLIC_APP_URL ?? ''

    const {
      nicho, tipo_funil, estilo,
      checkout_url, pixel_id, dominio,
      funil_id, modo,
    } = body

    // Metadados passados ao webhook e também à rota de retorno
    const metadata: Record<string, string> = {
      user_id:  session.user.id,
      modo:     modo ?? 'criar',
    }

    if (modo === 'regenerar' && funil_id) {
      metadata.funil_id = funil_id
    } else {
      if (nicho)        metadata.nicho        = nicho
      if (tipo_funil)   metadata.tipo_funil   = tipo_funil
      if (estilo)       metadata.estilo       = estilo
      if (checkout_url) metadata.checkout_url = checkout_url
      if (pixel_id)     metadata.pixel_id     = pixel_id
      if (dominio)      metadata.dominio      = dominio
    }

    const checkoutSession = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      payment_method_options: {
        // PIX e Boleto — disponíveis para contas Stripe Brasil
        // Descomente quando a conta Stripe estiver habilitada para BR:
        // boleto: { expires_after_days: 3 },
      },
      line_items: [
        {
          price_data: {
            currency:     'brl',
            unit_amount:  PRECO_FUNIL,
            product_data: {
              name:        modo === 'regenerar' ? 'FunnelForge — Regenerar Copy' : 'FunnelForge — Gerar Funil com IA',
              description: modo === 'regenerar'
                ? 'Regeneração de copy do seu funil com IA'
                : `Funil ${nicho ?? ''} / ${tipo_funil ?? ''} / ${estilo ?? ''} gerado por Claude`,
            },
          },
          quantity: 1,
        },
      ],
      mode:        'payment',
      metadata,
      customer_email: session.user.email ?? undefined,
      success_url: `${origin}/criar?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:  `${origin}/criar`,
      locale:      'pt-BR',
    })

    return NextResponse.json({ url: checkoutSession.url })

  } catch (err) {
    console.error('[stripe/checkout]', err)
    const msg = err instanceof Error ? err.message : 'Erro ao criar checkout.'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
