import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

interface Params { params: { funilId: string } }

/**
 * GET /api/analytics/[funilId]
 * Retorna dados analíticos pré-computados para o dashboard.
 * Só o dono do funil pode acessar.
 */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const admin = await createAdminClient()

    // Verifica propriedade do funil
    const { data: funil } = await admin
      .from('funis_gerados')
      .select('id, user_id, nicho, tipo_funil, pixel_id')
      .eq('id', params.funilId)
      .single()

    if (!funil) {
      return NextResponse.json({ error: 'Funil não encontrado.' }, { status: 404 })
    }

    if (funil.user_id !== session.user.id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single()
      if (profile?.role !== 'admin') {
        return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
      }
    }

    // ── Busca sessões ─────────────────────────────────────

    const { data: sessoes } = await admin
      .from('sessoes_funil')
      .select('*')
      .eq('funil_id', params.funilId)
      .order('created_at', { ascending: false })

    const todas = sessoes ?? []

    // ── Stats principais ──────────────────────────────────

    const visitas   = todas.length
    const checkouts = todas.filter((s) => s.clicou_cta).length
    const ctr       = visitas > 0 ? Math.round((checkouts / visitas) * 100) : 0

    const tempoMedio = visitas > 0
      ? Math.round(todas.reduce((acc, s) => acc + (s.tempo_total_segundos ?? 0), 0) / visitas)
      : 0

    const videoMedio = visitas > 0
      ? Math.round(todas.reduce((acc, s) => acc + (s.video_assistido ?? 0), 0) / visitas)
      : 0

    // ── Periodo anterior (7 dias atrás vs 7 dias antes disso) ──

    const agora     = Date.now()
    const _7dias    = 7 * 24 * 60 * 60 * 1000
    const periodoA  = new Date(agora - _7dias).toISOString()
    const periodoB  = new Date(agora - 2 * _7dias).toISOString()

    const sessoesAtual    = todas.filter((s) => s.created_at >= periodoA)
    const sessoesAnterior = todas.filter((s) => s.created_at >= periodoB && s.created_at < periodoA)

    function trend(atual: number, anterior: number): number {
      if (anterior === 0) return atual > 0 ? 100 : 0
      return Math.round(((atual - anterior) / anterior) * 100)
    }

    const trends = {
      visitas:   trend(sessoesAtual.length, sessoesAnterior.length),
      checkouts: trend(
        sessoesAtual.filter((s) => s.clicou_cta).length,
        sessoesAnterior.filter((s) => s.clicou_cta).length,
      ),
    }

    // ── Visitas por hora (últimas 24h) ────────────────────

    const h24ago     = new Date(agora - 24 * 60 * 60 * 1000)
    const recentes   = todas.filter((s) => new Date(s.created_at) >= h24ago)
    const porHora    = Array.from({ length: 24 }, (_, i) => {
      const hora  = new Date(agora - (23 - i) * 60 * 60 * 1000)
      const prox  = new Date(hora.getTime() + 60 * 60 * 1000)
      const count = recentes.filter((s) => {
        const t = new Date(s.created_at)
        return t >= hora && t < prox
      }).length
      return { hora: hora.getHours(), count }
    })

    // ── Funil de conversão ────────────────────────────────

    const funilConversao = [
      { etapa: 'VISITOU',         count: visitas },
      { etapa: 'SCROLL 25%',      count: todas.filter((s) => (s.scroll_maximo ?? 0) >= 25).length },
      { etapa: 'ASSISTIU VÍDEO',  count: todas.filter((s) => (s.video_assistido ?? 0) > 0).length },
      { etapa: 'SCROLL 75%',      count: todas.filter((s) => (s.scroll_maximo ?? 0) >= 75).length },
      { etapa: 'CLICOU CTA',      count: checkouts },
    ].map((e, i, arr) => ({
      ...e,
      pct:   visitas > 0 ? Math.round((e.count / visitas) * 100) : 0,
      queda: i > 0 && arr[i - 1].count > 0
        ? Math.round(((arr[i - 1].count - e.count) / arr[i - 1].count) * 100)
        : 0,
    }))

    // ── Fontes de tráfego ─────────────────────────────────

    const fontesMap: Record<string, number> = {}
    for (const s of todas) {
      const fonte = s.utm_source || 'Direto'
      fontesMap[fonte] = (fontesMap[fonte] ?? 0) + 1
    }
    const fontes = Object.entries(fontesMap)
      .map(([fonte, count]) => ({ fonte, count, pct: Math.round((count / Math.max(visitas, 1)) * 100) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)

    // ── Dispositivos ──────────────────────────────────────

    const dispositivos = {
      mobile:  todas.filter((s) => s.dispositivo === 'mobile').length,
      desktop: todas.filter((s) => s.dispositivo === 'desktop').length,
      tablet:  todas.filter((s) => s.dispositivo === 'tablet').length,
    }

    // ── Scroll heatmap ────────────────────────────────────

    const scrollHeatmap = [
      { secao: '0–25%',   pct: visitas > 0 ? 100 : 0 },
      { secao: '25–50%',  pct: visitas > 0 ? Math.round(todas.filter((s) => (s.scroll_maximo ?? 0) >= 50).length / visitas * 100) : 0 },
      { secao: '50–75%',  pct: visitas > 0 ? Math.round(todas.filter((s) => (s.scroll_maximo ?? 0) >= 75).length / visitas * 100) : 0 },
      { secao: '75–100%', pct: visitas > 0 ? Math.round(todas.filter((s) => (s.scroll_maximo ?? 0) >= 100).length / visitas * 100) : 0 },
    ]

    // ── Segmento de ouro (pixel) ──────────────────────────

    const hoje      = new Date()
    hoje.setHours(0, 0, 0, 0)
    const ouroHoje  = todas.filter((s) => {
      const d = new Date(s.created_at)
      return d >= hoje && (s.video_assistido ?? 0) >= 75 && !s.clicou_cta
    }).length

    // ── Resposta ──────────────────────────────────────────

    return NextResponse.json({
      funil:          { id: funil.id, nicho: funil.nicho, tipo_funil: funil.tipo_funil, pixel_id: funil.pixel_id },
      stats:          { visitas, checkouts, ctr, tempo_medio: tempoMedio, video_medio: videoMedio, conversao: ctr },
      trends,
      por_hora:       porHora,
      funil_conversao: funilConversao,
      fontes,
      dispositivos,
      scroll_heatmap: scrollHeatmap,
      sessoes:        todas.slice(0, 200),    // máx 200 sessões para o painel
      ouro_hoje:      ouroHoje,
    })

  } catch (err) {
    console.error('[analytics GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
