import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

/**
 * POST /api/track
 * Rota pública — recebe eventos do TrackingScript.
 * Usa service role para bypassar RLS (sessões são anônimas).
 * Retorna rapidamente para não bloquear o visitante.
 */
export async function POST(request: NextRequest) {
  // Responde imediatamente — processamento é fire-and-forget
  const responsePromise = NextResponse.json({ ok: true })

  setImmediate(async () => {
    try {
      let body: {
        session_id: string
        funil_id:   string
        events?:    { tipo: string; valor?: string; ts: number }[]
        meta?: {
          tempo_total_segundos?: number
          scroll_maximo?:        number
          video_assistido?:      number
          clicou_cta?:           boolean
        }
      }

      try {
        body = await request.json()
      } catch {
        return
      }

      const { session_id, funil_id, events = [], meta = {} } = body

      if (!session_id || !funil_id) return

      const admin = await createAdminClient()

      // ── Upsert na tabela sessoes_funil ────────────────

      // Extrai page_view para campos da sessão
      const pageViewEvent = events.find((e) => e.tipo === 'page_view')
      let pageViewData: Record<string, string> = {}
      if (pageViewEvent?.valor) {
        try { pageViewData = JSON.parse(pageViewEvent.valor) } catch {}
      }

      // Extrai UTMs do page_view
      const utmSource   = pageViewData.utm_source   ?? null
      const utmCampaign = pageViewData.utm_campaign ?? null
      const dispositivo = pageViewData.dispositivo  ?? null
      const navegador   = pageViewData.navegador    ?? null

      // Hash simples do IP (header X-Forwarded-For)
      const ipRaw  = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? ''
      const ipHash = ipRaw
        ? Buffer.from(ipRaw).toString('base64').slice(0, 16)
        : null

      const upsertData: Record<string, unknown> = {
        session_id,
        funil_id,
        ip_hash:   ipHash,
        dispositivo,
        navegador,
        utm_source:   utmSource,
        utm_campaign: utmCampaign,
        pais:        'BR',
      }

      // Campos de resumo — só atualiza se o novo valor for maior/diferente
      if (typeof meta.tempo_total_segundos === 'number') {
        upsertData.tempo_total_segundos = meta.tempo_total_segundos
      }
      if (typeof meta.scroll_maximo === 'number') {
        upsertData.scroll_maximo = meta.scroll_maximo
      }
      if (typeof meta.video_assistido === 'number') {
        upsertData.video_assistido = meta.video_assistido
      }
      if (meta.clicou_cta === true) {
        upsertData.clicou_cta = true
      }

      const { data: sessao, error: upsertError } = await admin
        .from('sessoes_funil')
        .upsert(upsertData, { onConflict: 'session_id', ignoreDuplicates: false })
        .select('id')
        .single()

      if (upsertError || !sessao) {
        console.error('[track] upsert sessao error:', upsertError)
        return
      }

      // ── Insere eventos em lote ────────────────────────

      if (events.length === 0) return

      const eventRows = events.map((e) => ({
        sessao_id: sessao.id,
        funil_id,
        tipo:      e.tipo,
        valor:     e.valor ?? null,
        // created_at usa DEFAULT NOW() do banco
      }))

      const { error: eventsError } = await admin
        .from('eventos_funil')
        .insert(eventRows)

      if (eventsError) {
        console.error('[track] insert events error:', eventsError)
      }

    } catch (err) {
      console.error('[track] unexpected error:', err)
    }
  })

  return responsePromise
}

// GET para suportar sendBeacon de navegadores que usam GET em alguns casos
export async function GET() {
  return NextResponse.json({ ok: true })
}
