'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

// ── Tokens do dark industrial theme ──────────────────────────

const T = {
  bg:      '#080B0F',
  surface: '#0E1318',
  border:  '#1C2430',
  cyan:    '#00D4FF',
  green:   '#00FF88',
  yellow:  '#FFD700',
  red:     '#FF4466',
  muted:   '#4A6070',
  text:    '#C8D8E8',
}

// ── Tipos ─────────────────────────────────────────────────────

interface Sessao {
  id:                   string
  session_id:           string
  dispositivo:          string | null
  navegador:            string | null
  cidade:               string | null
  utm_source:           string | null
  utm_campaign:         string | null
  tempo_total_segundos: number
  scroll_maximo:        number
  video_assistido:      number
  clicou_cta:           boolean
  created_at:           string
}

interface AnalyticsData {
  funil:           { id: string; nicho: string; tipo_funil: string; pixel_id: string | null }
  stats:           { visitas: number; checkouts: number; ctr: number; tempo_medio: number; video_medio: number; conversao: number }
  trends:          { visitas: number; checkouts: number }
  por_hora:        { hora: number; count: number }[]
  funil_conversao: { etapa: string; count: number; pct: number; queda: number }[]
  fontes:          { fonte: string; count: number; pct: number }[]
  dispositivos:    { mobile: number; desktop: number; tablet: number }
  scroll_heatmap:  { secao: string; pct: number }[]
  sessoes:         Sessao[]
  ouro_hoje:       number
}

// ── Helpers ───────────────────────────────────────────────────

function fmtTempo(s: number) {
  if (s < 60)  return `${s}s`
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`
}

function TrendBadge({ v }: { v: number }) {
  const up    = v >= 0
  const color = up ? T.green : T.red
  return (
    <span style={{ fontFamily: 'Courier New, monospace', color, fontSize: 11, fontWeight: 700 }}>
      {up ? '▲' : '▼'} {Math.abs(v)}%
    </span>
  )
}

// ── Componente principal ──────────────────────────────────────

export default function AnalyticsPage() {
  const params  = useParams<{ id: string }>()
  const [data, setData]   = useState<AnalyticsData | null>(null)
  const [aba, setAba]     = useState<'overview' | 'sessoes' | 'pixel'>('overview')
  const [loading, setLoading] = useState(true)
  const [erro, setErro]   = useState('')

  // Filtros das sessões
  const [filtFonte,    setFiltFonte]    = useState('todos')
  const [filtDevice,   setFiltDevice]   = useState('todos')
  const [filtCta,      setFiltCta]      = useState('todos')
  const [sessaoAtiva,  setSessaoAtiva]  = useState<Sessao | null>(null)

  useEffect(() => {
    fetch(`/api/analytics/${params.id}`)
      .then((r) => r.ok ? r.json() : Promise.reject(r))
      .then(setData)
      .catch(() => setErro('Não foi possível carregar os dados analíticos.'))
      .finally(() => setLoading(false))
  }, [params.id])

  if (loading) return (
    <div style={{ minHeight: '100vh', backgroundColor: T.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ fontFamily: 'Courier New, monospace', color: T.cyan, fontSize: 14, letterSpacing: 4 }}>
        CARREGANDO ANALYTICS...
      </p>
    </div>
  )

  if (erro || !data) return (
    <div style={{ minHeight: '100vh', backgroundColor: T.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ fontFamily: 'Courier New, monospace', color: T.red, fontSize: 14 }}>{erro || 'Erro desconhecido.'}</p>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', backgroundColor: T.bg, color: T.text, fontFamily: 'Courier New, monospace' }}>

      {/* ── TOPBAR ──────────────────────────────────────── */}
      <header style={{ backgroundColor: T.surface, borderBottom: `2px solid ${T.border}`, padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Link href="/meus-funis" style={{ color: T.muted, fontSize: 12, textDecoration: 'none' }}>
            ← MEUS FUNIS
          </Link>
          <span style={{ color: T.border }}>|</span>
          <span style={{ color: T.cyan, fontSize: 13, fontWeight: 700, letterSpacing: 2 }}>
            ANALYTICS — {data.funil.nicho.toUpperCase().replace('_', ' ')} / {data.funil.tipo_funil.toUpperCase()}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: T.green, display: 'inline-block' }} />
          <span style={{ fontSize: 11, color: T.green }}>AO VIVO</span>
        </div>
      </header>

      {/* ── ABAS ────────────────────────────────────────── */}
      <div style={{ backgroundColor: T.surface, borderBottom: `2px solid ${T.border}`, display: 'flex', gap: 0 }}>
        {([
          { key: 'overview', label: 'OVERVIEW'   },
          { key: 'sessoes',  label: 'SESSÕES'    },
          { key: 'pixel',    label: 'META PIXEL' },
        ] as const).map((a) => (
          <button
            key={a.key}
            onClick={() => setAba(a.key)}
            style={{
              padding:         '12px 24px',
              fontSize:        12,
              fontFamily:      'Courier New, monospace',
              fontWeight:      700,
              letterSpacing:   2,
              border:          'none',
              borderBottom:    aba === a.key ? `3px solid ${T.cyan}` : '3px solid transparent',
              backgroundColor: 'transparent',
              color:           aba === a.key ? T.cyan : T.muted,
              cursor:          'pointer',
              transition:      'color 0.1s',
            }}
          >
            {a.label}
          </button>
        ))}
      </div>

      <div style={{ padding: '24px', maxWidth: 1280, margin: '0 auto' }}>

        {/* ══════════════════════════════════════════════
            ABA 1 — OVERVIEW
        ══════════════════════════════════════════════ */}
        {aba === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* 6 Stat cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 12 }}>
              {[
                { label: 'VISITAS',       value: data.stats.visitas,       suf: '',   trend: data.trends.visitas,   color: T.cyan  },
                { label: 'CTR',           value: data.stats.ctr,           suf: '%',  trend: data.trends.checkouts, color: T.green },
                { label: 'TEMPO MÉDIO',   value: fmtTempo(data.stats.tempo_medio), suf: '', trend: 0, color: T.yellow },
                { label: 'VÍDEO MÉDIO',   value: data.stats.video_medio,   suf: '%',  trend: 0,                     color: T.cyan  },
                { label: 'CHECKOUTS',     value: data.stats.checkouts,     suf: '',   trend: data.trends.checkouts, color: T.green },
                { label: 'CONVERSÃO',     value: data.stats.conversao,     suf: '%',  trend: data.trends.checkouts, color: T.yellow},
              ].map((c) => (
                <StatCard key={c.label} {...c} />
              ))}
            </div>

            {/* Grid 2 colunas */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

              {/* Gráfico de barras: visitas/hora */}
              <DarkCard title="VISITAS — ÚLTIMAS 24H">
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 120, paddingTop: 8 }}>
                  {data.por_hora.map((h) => {
                    const max = Math.max(...data.por_hora.map((x) => x.count), 1)
                    const hPct = (h.count / max) * 100
                    return (
                      <div
                        key={h.hora}
                        title={`${h.hora}h — ${h.count} visita${h.count !== 1 ? 's' : ''}`}
                        style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}
                      >
                        <div
                          style={{
                            width:           '100%',
                            height:          `${Math.max(hPct, 4)}%`,
                            backgroundColor: h.count > 0 ? T.cyan : T.border,
                            transition:      'height 0.3s',
                          }}
                        />
                        <span style={{ fontSize: 9, color: T.muted }}>{h.hora}</span>
                      </div>
                    )
                  })}
                </div>
              </DarkCard>

              {/* Donut de dispositivos */}
              <DarkCard title="DISPOSITIVOS">
                <DeviceDonut data={data.dispositivos} />
              </DarkCard>
            </div>

            {/* Grid 2 colunas */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>

              {/* Funil de conversão */}
              <DarkCard title="FUNIL DE CONVERSÃO">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 8 }}>
                  {data.funil_conversao.map((f, i) => (
                    <div key={f.etapa}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 11, color: T.muted, letterSpacing: 1 }}>{f.etapa}</span>
                        <div style={{ display: 'flex', gap: 12 }}>
                          <span style={{ fontSize: 12, color: T.cyan, fontWeight: 700 }}>{f.count}</span>
                          {i > 0 && f.queda > 0 && (
                            <span style={{ fontSize: 11, color: T.red }}>-{f.queda}%</span>
                          )}
                        </div>
                      </div>
                      <div style={{ backgroundColor: T.border, height: 12, width: '100%' }}>
                        <div
                          style={{
                            height:          '100%',
                            width:           `${f.pct}%`,
                            backgroundColor: i === data.funil_conversao.length - 1 ? T.green : T.cyan,
                            transition:      'width 0.5s',
                          }}
                        />
                      </div>
                      <span style={{ fontSize: 10, color: T.muted }}>{f.pct}%</span>
                    </div>
                  ))}
                </div>
              </DarkCard>

              {/* Fontes de tráfego */}
              <DarkCard title="FONTES DE TRÁFEGO">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 8 }}>
                  {data.fontes.length === 0 ? (
                    <p style={{ fontSize: 12, color: T.muted }}>Sem dados ainda.</p>
                  ) : data.fontes.map((f) => {
                    const fonteColor: Record<string, string> = {
                      facebook: '#1877F2', instagram: '#E1306C', google: '#EA4335',
                      youtube: '#FF0000',  tiktok: '#00F7EF',    whatsapp: '#25D366',
                    }
                    const cor = fonteColor[f.fonte.toLowerCase()] ?? T.cyan
                    return (
                      <div key={f.fonte}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                          <span style={{ fontSize: 11, color: T.text }}>{f.fonte}</span>
                          <span style={{ fontSize: 11, color: cor, fontWeight: 700 }}>{f.pct}%</span>
                        </div>
                        <div style={{ backgroundColor: T.border, height: 8 }}>
                          <div style={{ height: '100%', width: `${f.pct}%`, backgroundColor: cor }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </DarkCard>
            </div>

            {/* Scroll heatmap */}
            <DarkCard title="MAPA DE SCROLL — ATENÇÃO POR SEÇÃO">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, paddingTop: 8 }}>
                {data.scroll_heatmap.map((s) => {
                  const intense = s.pct > 70 ? T.green : s.pct > 40 ? T.yellow : T.red
                  return (
                    <div key={s.secao}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 11, color: T.muted }}>{s.secao}</span>
                        <span style={{ fontSize: 13, color: intense, fontWeight: 700 }}>{s.pct}%</span>
                      </div>
                      <div style={{ backgroundColor: T.border, height: 20 }}>
                        <div style={{ height: '100%', width: `${s.pct}%`, backgroundColor: intense, opacity: 0.8 }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </DarkCard>
          </div>
        )}

        {/* ══════════════════════════════════════════════
            ABA 2 — SESSÕES
        ══════════════════════════════════════════════ */}
        {aba === 'sessoes' && (
          <div style={{ display: 'flex', gap: 16, minHeight: 600 }}>

            {/* Painel principal de sessões */}
            <div style={{ flex: 1, minWidth: 0 }}>

              {/* Filtros */}
              <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
                {[
                  { label: 'FONTE', val: filtFonte, setVal: setFiltFonte, opts: ['todos', ...Array.from(new Set(data.sessoes.map((s) => s.utm_source ?? 'Direto')))] },
                  { label: 'DEVICE', val: filtDevice, setVal: setFiltDevice, opts: ['todos', 'mobile', 'desktop', 'tablet'] },
                  { label: 'CTA', val: filtCta, setVal: setFiltCta, opts: ['todos', 'clicou', 'nao_clicou'] },
                ].map((f) => (
                  <div key={f.label} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <span style={{ fontSize: 10, color: T.muted, letterSpacing: 2 }}>{f.label}</span>
                    <select
                      value={f.val}
                      onChange={(e) => f.setVal(e.target.value)}
                      style={{
                        backgroundColor: T.surface,
                        border:          `2px solid ${T.border}`,
                        color:           T.cyan,
                        padding:         '6px 10px',
                        fontSize:        11,
                        fontFamily:      'Courier New, monospace',
                        cursor:          'pointer',
                        outline:         'none',
                      }}
                    >
                      {f.opts.map((o) => <option key={o} value={o}>{o.toUpperCase()}</option>)}
                    </select>
                  </div>
                ))}
              </div>

              {/* Tabela */}
              <div style={{ backgroundColor: T.surface, border: `2px solid ${T.border}`, overflow: 'auto' }}>
                {/* Head */}
                <div style={{ display: 'grid', gridTemplateColumns: '80px 90px 100px 100px 70px 60px 60px 50px', backgroundColor: '#0A1018', borderBottom: `2px solid ${T.border}`, padding: '8px 12px' }}>
                  {['HORA', 'DEVICE', 'CIDADE', 'FONTE', 'TEMPO', 'SCROLL', 'VÍDEO', 'CTA'].map((h) => (
                    <span key={h} style={{ fontSize: 10, color: T.muted, fontWeight: 700, letterSpacing: 1 }}>{h}</span>
                  ))}
                </div>

                {/* Rows */}
                {data.sessoes
                  .filter((s) => {
                    const okFonte  = filtFonte  === 'todos' || (s.utm_source ?? 'Direto') === filtFonte
                    const okDevice = filtDevice === 'todos' || s.dispositivo === filtDevice
                    const okCta    = filtCta    === 'todos' || (filtCta === 'clicou' ? s.clicou_cta : !s.clicou_cta)
                    return okFonte && okDevice && okCta
                  })
                  .slice(0, 100)
                  .map((s, i) => (
                    <div
                      key={s.id}
                      onClick={() => setSessaoAtiva(sessaoAtiva?.id === s.id ? null : s)}
                      style={{
                        display:         'grid',
                        gridTemplateColumns: '80px 90px 100px 100px 70px 60px 60px 50px',
                        padding:         '8px 12px',
                        borderBottom:    `1px solid ${T.border}`,
                        backgroundColor: sessaoAtiva?.id === s.id ? '#0A1A2A' : i % 2 === 0 ? T.surface : '#0B1016',
                        cursor:          'pointer',
                        transition:      'background 0.1s',
                      }}
                    >
                      <span style={{ fontSize: 11, color: T.muted }}>
                        {new Date(s.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span style={{ fontSize: 11, color: T.text }}>
                        {s.dispositivo ?? '?'}
                      </span>
                      <span style={{ fontSize: 11, color: T.text }}>{s.cidade ?? '—'}</span>
                      <span style={{ fontSize: 11, color: T.cyan }}>{s.utm_source ?? 'Direto'}</span>
                      <span style={{ fontSize: 11, color: T.yellow }}>{fmtTempo(s.tempo_total_segundos ?? 0)}</span>
                      <ScrollBar val={s.scroll_maximo ?? 0} />
                      <ScrollBar val={s.video_assistido ?? 0} color={T.green} />
                      <span style={{ fontSize: 13, color: s.clicou_cta ? T.green : T.border, textAlign: 'center' }}>
                        {s.clicou_cta ? '✓' : '—'}
                      </span>
                    </div>
                  ))
                }
              </div>
            </div>

            {/* Painel lateral — timeline da sessão */}
            {sessaoAtiva && (
              <div
                style={{
                  width:           320,
                  flexShrink:      0,
                  backgroundColor: T.surface,
                  border:          `2px solid ${T.cyan}`,
                  display:         'flex',
                  flexDirection:   'column',
                  maxHeight:       680,
                  overflow:        'hidden',
                }}
              >
                {/* Header */}
                <div style={{ padding: '12px 16px', borderBottom: `2px solid ${T.border}`, backgroundColor: '#0A1A2A' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, color: T.cyan, letterSpacing: 2, fontWeight: 700 }}>SESSÃO</span>
                    <button
                      onClick={() => setSessaoAtiva(null)}
                      style={{ background: 'none', border: 'none', color: T.muted, cursor: 'pointer', fontSize: 16 }}
                    >
                      ✕
                    </button>
                  </div>
                  <p style={{ fontSize: 10, color: T.muted, marginTop: 4, fontFamily: 'Courier New, monospace' }}>
                    {sessaoAtiva.session_id.slice(0, 20)}...
                  </p>
                </div>

                {/* 3 mini-cards */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 0, borderBottom: `2px solid ${T.border}` }}>
                  {[
                    { label: 'SCROLL', value: `${sessaoAtiva.scroll_maximo ?? 0}%`,          color: T.cyan   },
                    { label: 'VÍDEO',  value: `${sessaoAtiva.video_assistido ?? 0}%`,         color: T.green  },
                    { label: 'TEMPO',  value: fmtTempo(sessaoAtiva.tempo_total_segundos ?? 0), color: T.yellow },
                  ].map((m) => (
                    <div key={m.label} style={{ padding: '10px 12px', borderRight: `1px solid ${T.border}` }}>
                      <p style={{ fontSize: 9, color: T.muted, letterSpacing: 1 }}>{m.label}</p>
                      <p style={{ fontSize: 16, color: m.color, fontWeight: 700, marginTop: 2 }}>{m.value}</p>
                    </div>
                  ))}
                </div>

                {/* Timeline dos eventos */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
                  <p style={{ fontSize: 10, color: T.muted, letterSpacing: 2, marginBottom: 12 }}>TIMELINE DE EVENTOS</p>
                  <EventTimeline sessaoId={sessaoAtiva.id} funilId={params.id} />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════
            ABA 3 — META PIXEL
        ══════════════════════════════════════════════ */}
        {aba === 'pixel' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 800 }}>

            {/* Status do pixel */}
            <DarkCard title="STATUS DO PIXEL">
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 0' }}>
                <div
                  style={{
                    width:           40,
                    height:          40,
                    border:          `3px solid ${data.funil.pixel_id ? T.green : T.red}`,
                    display:         'flex',
                    alignItems:      'center',
                    justifyContent:  'center',
                    backgroundColor: data.funil.pixel_id ? '#001A0A' : '#1A0008',
                  }}
                >
                  <span style={{ fontSize: 20 }}>{data.funil.pixel_id ? '●' : '○'}</span>
                </div>
                <div>
                  <p style={{ fontSize: 14, color: data.funil.pixel_id ? T.green : T.red, fontWeight: 700 }}>
                    {data.funil.pixel_id ? 'PIXEL ATIVO' : 'PIXEL NÃO CONFIGURADO'}
                  </p>
                  <p style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>
                    {data.funil.pixel_id ? `ID: ${data.funil.pixel_id}` : 'Configure o Pixel ID nas integrações do funil.'}
                  </p>
                </div>
              </div>
            </DarkCard>

            {/* Log de eventos */}
            <DarkCard title="LOG DE EVENTOS DISPARADOS">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 8 }}>
                {[
                  { evento: 'PageView',         count: data.stats.visitas,   cor: T.cyan  },
                  { evento: 'ViewContent',       count: data.sessoes.filter((s) => (s.scroll_maximo ?? 0) >= 25).length, cor: T.text  },
                  { evento: 'InitiateCheckout',  count: data.stats.checkouts, cor: T.green },
                ].map((e) => (
                  <div
                    key={e.evento}
                    style={{
                      display:         'flex',
                      justifyContent:  'space-between',
                      alignItems:      'center',
                      padding:         '8px 12px',
                      backgroundColor: T.bg,
                      border:          `1px solid ${T.border}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ width: 6, height: 6, backgroundColor: e.cor, display: 'inline-block' }} />
                      <span style={{ fontSize: 12, color: T.text }}>{e.evento}</span>
                    </div>
                    <span style={{ fontSize: 14, color: e.cor, fontWeight: 700 }}>{e.count}</span>
                  </div>
                ))}
              </div>
            </DarkCard>

            {/* Segmento de ouro */}
            <div
              style={{
                border:          `3px solid ${T.yellow}`,
                backgroundColor: '#1A1400',
                padding:         '20px 24px',
                display:         'flex',
                alignItems:      'center',
                gap:             20,
                boxShadow:       `0 0 20px rgba(255,215,0,0.15)`,
              }}
            >
              <span style={{ fontSize: 40 }} aria-hidden="true">🏆</span>
              <div>
                <p style={{ fontSize: 11, color: T.yellow, letterSpacing: 3, fontWeight: 700 }}>SEGMENTO DE OURO — HOJE</p>
                <p style={{ fontSize: 42, color: T.yellow, fontWeight: 700, lineHeight: 1.1, marginTop: 4 }}>{data.ouro_hoje}</p>
                <p style={{ fontSize: 11, color: T.muted, marginTop: 4 }}>
                  Visitantes que assistiram 75%+ do vídeo mas NÃO clicaram no CTA.
                  Use no Meta Ads como audiência personalizada.
                </p>
              </div>
            </div>

            {/* Guia de 4 passos */}
            <DarkCard title="COMO USAR NO META ADS — 4 PASSOS">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 12 }}>
                {[
                  { n: 1, titulo: 'CRIE A AUDIÊNCIA',        desc: 'No Meta Ads, vá em Públicos → Criar público personalizado → Pixel → Pessoas que visitaram páginas específicas.'   },
                  { n: 2, titulo: 'FILTRE POR ENGAJAMENTO',  desc: 'Use o segmento de ouro: visitantes que viram 75%+ do vídeo. Esse público já conhece sua oferta.' },
                  { n: 3, titulo: 'CRIE O ANÚNCIO DE RETARGETING', desc: 'Use uma abordagem de objeção. "Você viu mas não comprou. Aqui está o que te travou..."' },
                  { n: 4, titulo: 'MONITORE O ROAS',         desc: 'Compare o CPM desse público vs tráfego frio. Retargeting bem feito deve ter ROAS 3–5x superior.' },
                ].map((p) => (
                  <div
                    key={p.n}
                    style={{
                      display:         'flex',
                      gap:             16,
                      padding:         '12px 16px',
                      backgroundColor: T.bg,
                      border:          `1px solid ${T.border}`,
                    }}
                  >
                    <div
                      style={{
                        flexShrink:      0,
                        width:           32,
                        height:          32,
                        border:          `2px solid ${T.cyan}`,
                        display:         'flex',
                        alignItems:      'center',
                        justifyContent:  'center',
                        fontSize:        14,
                        color:           T.cyan,
                        fontWeight:      700,
                        backgroundColor: '#001A24',
                      }}
                    >
                      {p.n}
                    </div>
                    <div>
                      <p style={{ fontSize: 11, color: T.cyan, fontWeight: 700, letterSpacing: 1, marginBottom: 4 }}>{p.titulo}</p>
                      <p style={{ fontSize: 11, color: T.muted, lineHeight: 1.6 }}>{p.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </DarkCard>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Sub-componentes ───────────────────────────────────────────

function StatCard({ label, value, suf = '', trend, color }: {
  label: string; value: string | number; suf?: string; trend: number; color: string
}) {
  return (
    <div
      style={{
        backgroundColor: T.surface,
        border:          `2px solid ${T.border}`,
        padding:         '16px',
        display:         'flex',
        flexDirection:   'column',
        gap:             8,
      }}
    >
      <p style={{ fontSize: 9, color: T.muted, letterSpacing: 3, fontWeight: 700 }}>{label}</p>
      <p style={{ fontSize: 28, color, fontWeight: 700, lineHeight: 1 }}>
        {value}{suf}
      </p>
      <TrendBadge v={trend} />
    </div>
  )
}

function DarkCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ backgroundColor: T.surface, border: `2px solid ${T.border}` }}>
      <div style={{ padding: '10px 16px', borderBottom: `2px solid ${T.border}`, backgroundColor: '#0A1018' }}>
        <span style={{ fontSize: 10, color: T.cyan, fontWeight: 700, letterSpacing: 3 }}>{title}</span>
      </div>
      <div style={{ padding: 16 }}>{children}</div>
    </div>
  )
}

function ScrollBar({ val, color = T.cyan }: { val: number; color?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      <div style={{ flex: 1, height: 6, backgroundColor: T.border }}>
        <div style={{ height: '100%', width: `${val}%`, backgroundColor: color }} />
      </div>
      <span style={{ fontSize: 10, color, minWidth: 28 }}>{val}%</span>
    </div>
  )
}

function DeviceDonut({ data }: { data: { mobile: number; desktop: number; tablet: number } }) {
  const total   = data.mobile + data.desktop + data.tablet || 1
  const items   = [
    { label: 'MOBILE',  count: data.mobile,  color: T.cyan,   icon: '📱' },
    { label: 'DESKTOP', count: data.desktop, color: T.green,  icon: '🖥' },
    { label: 'TABLET',  count: data.tablet,  color: T.yellow, icon: '📲' },
  ]

  // SVG donut com stroke-dasharray
  const r = 50, c = 2 * Math.PI * r
  let offset = 0
  const segments = items.map((item) => {
    const pct  = item.count / total
    const dash = pct * c
    const seg  = { ...item, pct: Math.round(pct * 100), dash, offset }
    offset    += dash
    return seg
  })

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24, paddingTop: 8 }}>
      <svg width={130} height={130} viewBox="0 0 130 130" aria-hidden="true">
        <circle cx={65} cy={65} r={r} fill="none" stroke={T.border} strokeWidth={18} />
        {segments.map((s) => (
          <circle
            key={s.label}
            cx={65}
            cy={65}
            r={r}
            fill="none"
            stroke={s.color}
            strokeWidth={18}
            strokeDasharray={`${s.dash} ${c - s.dash}`}
            strokeDashoffset={c / 4 - s.offset}
            style={{ transform: 'rotate(-90deg)', transformOrigin: '65px 65px' }}
          />
        ))}
        <text x={65} y={69} textAnchor="middle" fontSize={11} fill={T.cyan} fontFamily="Courier New" fontWeight={700}>
          {total}
        </text>
        <text x={65} y={80} textAnchor="middle" fontSize={8} fill={T.muted} fontFamily="Courier New">
          TOTAL
        </text>
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {segments.map((s) => (
          <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 14 }} aria-hidden="true">{s.icon}</span>
            <div>
              <p style={{ fontSize: 10, color: T.muted }}>{s.label}</p>
              <p style={{ fontSize: 14, color: s.color, fontWeight: 700 }}>{s.count} <span style={{ fontSize: 10, color: T.muted }}>({s.pct}%)</span></p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Timeline de eventos de uma sessão
function EventTimeline({ sessaoId, funilId }: { sessaoId: string; funilId: string }) {
  const [eventos, setEventos] = useState<{ id: string; tipo: string; valor: string | null; created_at: string }[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/analytics/${funilId}/sessao/${sessaoId}`)
      .then((r) => r.ok ? r.json() : [])
      .then(setEventos)
      .catch(() => setEventos([]))
      .finally(() => setLoading(false))
  }, [sessaoId, funilId])

  const ICONS: Record<string, string> = {
    page_view:      '👁',
    scroll_25:      '↓',
    scroll_50:      '↓↓',
    scroll_75:      '↓↓↓',
    scroll_100:     '↓↓↓↓',
    video_play:     '▶',
    video_complete: '✓',
    cta_click:      '🎯',
    exit_intent:    '↑',
    page_leave:     '🚪',
  }

  if (loading) return <p style={{ fontSize: 11, color: T.muted }}>Carregando...</p>
  if (eventos.length === 0) return <p style={{ fontSize: 11, color: T.muted }}>Sem eventos registrados.</p>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {eventos.map((e, i) => {
        const isKey = ['cta_click', 'video_complete', 'exit_intent'].includes(e.tipo)
        return (
          <div
            key={e.id}
            style={{
              display:         'flex',
              alignItems:      'flex-start',
              gap:             10,
              padding:         '6px 8px',
              backgroundColor: isKey ? '#001A14' : 'transparent',
              border:          isKey ? `1px solid ${T.green}` : 'none',
            }}
          >
            <span style={{ fontSize: 14, flexShrink: 0 }} aria-hidden="true">
              {ICONS[e.tipo] ?? '●'}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 11, color: isKey ? T.green : T.text, fontWeight: isKey ? 700 : 400 }}>
                {e.tipo.replace(/_/g, ' ').toUpperCase()}
              </p>
              {e.valor && (
                <p style={{ fontSize: 10, color: T.muted, marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {e.valor.length > 40 ? e.valor.slice(0, 40) + '…' : e.valor}
                </p>
              )}
            </div>
            <span style={{ fontSize: 10, color: T.muted, flexShrink: 0 }}>
              {new Date(e.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>
        )
      })}
    </div>
  )
}
