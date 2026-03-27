import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createServerSupabaseClient } from '@/lib/supabase/server'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' })

/**
 * GET /api/admin/financeiro/stats
 * Retorna receita do mês atual e MRR via Stripe API.
 * Requer: role = admin
 */
export async function GET() {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

    const { data: perfil } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
    if (perfil?.role !== 'admin') return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })

    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json({
        receita_mes:    0,
        total_pagamentos: 0,
        ticket_medio:   0,
        modo:           'dev',
      })
    }

    const agora      = new Date()
    const inicioMes  = Math.floor(new Date(agora.getFullYear(), agora.getMonth(), 1).getTime() / 1000)

    const paymentIntents = await stripe.paymentIntents.list({
      created: { gte: inicioMes },
      limit:   100,
    })

    const pagos         = paymentIntents.data.filter(p => p.status === 'succeeded')
    const receitaCents  = pagos.reduce((acc, p) => acc + p.amount, 0)
    const receitaReais  = receitaCents / 100
    const ticketMedio   = pagos.length > 0 ? receitaReais / pagos.length : 0

    return NextResponse.json({
      receita_mes:      receitaReais,
      total_pagamentos: pagos.length,
      ticket_medio:     ticketMedio,
      moeda:            'BRL',
    })
  } catch (err) {
    console.error('[admin/financeiro/stats]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
