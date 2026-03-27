'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { NeoButton }      from '@/components/ui/NeoButton'
import { NeoInput }       from '@/components/ui/NeoInput'
import { ProgressBar }    from '@/components/ui/ProgressBar'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { useToast }       from '@/hooks/useToast'

// ── Tipos ─────────────────────────────────────────────────────

interface WizardData {
  nicho:        string
  tipo_funil:   string
  estilo:       string
  checkout_url: string
  pixel_id:     string
  dominio:      string
}

const STORAGE_KEY = 'ff_wizard'

// ── Opcoes ────────────────────────────────────────────────────

const NICHOS = [
  { value: 'emagrecimento',   label: 'EMAGRECIMENTO',   icon: '🔥', color: '#EA580C' },
  { value: 'fitness',         label: 'FITNESS',          icon: '💪', color: '#064E3B' },
  { value: 'renda_extra',     label: 'RENDA EXTRA',      icon: '💰', color: '#FACC15' },
  { value: 'beleza',          label: 'BELEZA',           icon: '✨', color: '#DB2777' },
  { value: 'relacionamentos', label: 'RELACIONAMENTOS',  icon: '❤',  color: '#7C3AED' },
  { value: 'investimentos',   label: 'INVESTIMENTOS',    icon: '📈', color: '#0369A1' },
]

const TIPOS = [
  { value: 'vsl',          label: 'VSL',          sub: 'Video Sales Letter — melhor para produtos digitais'  },
  { value: 'venda_direta', label: 'VENDA DIRETA', sub: 'Para ofertas simples e conversões rápidas'           },
  { value: 'webinar',      label: 'WEBINAR',      sub: 'Para produtos de alto ticket com apresentação ao vivo'},
  { value: 'lancamento',   label: 'LANÇAMENTO',   sub: 'Para grandes lançamentos com lista aquecida'         },
]

const ESTILOS = [
  { value: 'agressivo',  label: 'AGRESSIVO / URGÊNCIA',  bg: '#FEE2E2', texto: '#991B1B' },
  { value: 'dor',        label: 'FOCADO NA DOR',          bg: '#DBEAFE', texto: '#1E3A8A' },
  { value: 'autoridade', label: 'AUTORIDADE / PROVA',     bg: '#FEF9C3', texto: '#713F12' },
  { value: 'emocional',  label: 'EMOCIONAL / STORY',      bg: '#FCE7F3', texto: '#831843' },
  { value: 'direto',     label: 'DIRETO AO PONTO',        bg: '#DCFCE7', texto: '#14532D' },
]

const ETAPA_LABELS = ['NICHO', 'FUNIL', 'TOM', 'INTEGRAÇÕES', 'GERANDO']

// ── Mensagens de progresso da IA ──────────────────────────────

const MSGS_IA = [
  'Buscando vídeo perfeito para seu nicho...',
  'Consultando dados reais do mercado...',
  'Claude gerando sua copy exclusiva...',
  'Montando sua landing page...',
  'Pronto! Seu funil está no ar!',
]

// ── Componente principal ──────────────────────────────────────

export default function CriarPage() {
  const router       = useRouter()
  const searchParams = useSearchParams()
  const { toasts, toast, removeToast } = useToast()

  const [etapa, setEtapa]     = useState(1)
  const [data, setData]       = useState<WizardData>({
    nicho: '', tipo_funil: '', estilo: '',
    checkout_url: '', pixel_id: '', dominio: '',
  })

  // Etapa 5 — geração IA
  const [gerandoStep, setGerandoStep] = useState(0)  // 0–4
  const [slugGerado, setSlugGerado]   = useState<string | null>(null)
  const [erroGeracao, setErroGeracao] = useState('')
  const [gerando, setGerando]         = useState(false)
  const [loadingCheckout, setLoadingCheckout] = useState(false)

  // Ao retornar do Stripe com session_id
  useEffect(() => {
    const sessionId = searchParams.get('session_id')
    if (sessionId) {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as WizardData
          setData(parsed)
        } catch { /* ignore */ }
      }
      setEtapa(5)
      iniciarGeracao(sessionId)
    }
  }, [searchParams])

  function set<K extends keyof WizardData>(key: K, value: WizardData[K]) {
    setData((p) => ({ ...p, [key]: value }))
  }

  // ── Navegacao ─────────────────────────────────────────────

  function avancar() { setEtapa((e) => Math.min(5, e + 1)) }
  function voltar()  { setEtapa((e) => Math.max(1, e - 1)) }

  // ── Checkout Stripe ───────────────────────────────────────

  async function irParaCheckout() {
    if (!data.checkout_url.trim()) {
      toast.error('URL de checkout obrigatória.')
      return
    }
    setLoadingCheckout(true)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
      const res = await fetch('/api/stripe/checkout', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          nicho:        data.nicho,
          tipo_funil:   data.tipo_funil,
          estilo:       data.estilo,
          checkout_url: data.checkout_url,
          pixel_id:     data.pixel_id,
          dominio:      data.dominio,
        }),
      })
      if (!res.ok) throw new Error((await res.json()).error ?? 'Erro ao criar checkout.')
      const { url } = await res.json()
      window.location.href = url
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao iniciar pagamento.'
      toast.error(msg)
      setLoadingCheckout(false)
    }
  }

  // ── Gerar funil (etapa 5) ─────────────────────────────────

  async function iniciarGeracao(sessionId: string) {
    setGerando(true)
    setGerandoStep(0)

    // Simula progresso visual enquanto a API trabalha
    const interval = setInterval(() => {
      setGerandoStep((s) => {
        if (s >= MSGS_IA.length - 2) { clearInterval(interval); return s }
        return s + 1
      })
    }, 2200)

    try {
      const res = await fetch('/api/gerar-funil', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ stripe_session_id: sessionId }),
      })
      clearInterval(interval)
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? 'Erro ao gerar funil.')
      }
      const { slug } = await res.json()
      setGerandoStep(4)
      setSlugGerado(slug)
      localStorage.removeItem(STORAGE_KEY)
    } catch (err: unknown) {
      clearInterval(interval)
      const msg = err instanceof Error ? err.message : 'Erro inesperado.'
      setErroGeracao(msg)
    } finally {
      setGerando(false)
    }
  }

  // ── Helpers de validacao por etapa ────────────────────────

  const podeAvancar = [
    !!data.nicho,
    !!data.tipo_funil,
    !!data.estilo,
    !!data.checkout_url.trim(),
  ][etapa - 1] ?? false

  // ── Render ────────────────────────────────────────────────

  return (
    <main
      className="min-h-screen py-10 px-4"
      style={{ backgroundColor: '#F5F1E3' }}
    >
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div className="max-w-3xl mx-auto space-y-8">

        {/* Cabeçalho */}
        <div className="text-center">
          <h1
            className="text-3xl uppercase"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#0A0A0A' }}
          >
            CRIAR FUNIL <span style={{ color: '#FACC15' }}>COM IA</span>
          </h1>
        </div>

        {/* Barra de progresso das etapas */}
        {etapa < 5 && (
          <div
            className="border-4 border-black p-4"
            style={{ backgroundColor: '#fff', boxShadow: '8px 8px 0px 0px rgba(0,0,0,1)' }}
          >
            <div className="flex items-center justify-between mb-3">
              {ETAPA_LABELS.map((lbl, i) => {
                const num     = i + 1
                const ativa   = num === etapa
                const passada = num < etapa
                return (
                  <div key={lbl} className="flex items-center gap-2">
                    <div
                      className="w-7 h-7 border-2 border-black flex items-center justify-center text-xs font-black"
                      style={{
                        fontFamily:      'Arial Black, Arial, sans-serif',
                        backgroundColor: passada ? '#064E3B' : ativa ? '#FACC15' : '#fff',
                        color:           passada ? '#fff' : '#0A0A0A',
                      }}
                    >
                      {passada ? '✓' : num}
                    </div>
                    <span
                      className="text-[10px] font-black uppercase hidden sm:block"
                      style={{
                        fontFamily: 'Arial Black, Arial, sans-serif',
                        color:      ativa ? '#0A0A0A' : '#0A0A0A50',
                      }}
                    >
                      {lbl}
                    </span>
                    {i < ETAPA_LABELS.length - 1 && (
                      <div
                        className="w-6 h-0.5 mx-1"
                        style={{ backgroundColor: passada ? '#064E3B' : '#0A0A0A20' }}
                      />
                    )}
                  </div>
                )
              })}
            </div>
            <ProgressBar value={(etapa - 1) * 25} max={100} color="#FACC15" showLabel={false} />
          </div>
        )}

        {/* ── ETAPA 1: Nicho ────────────────────────────── */}
        {etapa === 1 && (
          <StepCard titulo="ESCOLHA SEU NICHO">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {NICHOS.map((n) => {
                const sel = data.nicho === n.value
                return (
                  <button
                    key={n.value}
                    onClick={() => set('nicho', n.value)}
                    className="border-4 border-black flex flex-col items-center justify-center gap-2 p-4 transition-all duration-100 focus:outline-none hover:translate-x-1 hover:translate-y-1 hover:shadow-none"
                    style={{
                      minHeight:       '120px',
                      backgroundColor: sel ? '#0A0A0A' : n.color,
                      color:           sel ? '#FACC15' : '#fff',
                      boxShadow:       sel ? 'none' : '8px 8px 0px 0px rgba(0,0,0,1)',
                      transform:       sel ? 'translate(8px,8px)' : undefined,
                    }}
                    aria-pressed={sel}
                  >
                    <span className="text-3xl" aria-hidden="true">{n.icon}</span>
                    <span
                      className="text-sm font-black uppercase text-center leading-tight"
                      style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
                    >
                      {n.label}
                    </span>
                  </button>
                )
              })}
            </div>
            <NavButtons etapa={etapa} voltar={voltar} avancar={avancar} podeAvancar={podeAvancar} />
          </StepCard>
        )}

        {/* ── ETAPA 2: Tipo de Funil ────────────────────── */}
        {etapa === 2 && (
          <StepCard titulo="TIPO DE FUNIL">
            <div className="space-y-3">
              {TIPOS.map((t) => {
                const sel = data.tipo_funil === t.value
                return (
                  <button
                    key={t.value}
                    onClick={() => set('tipo_funil', t.value)}
                    className="w-full border-4 border-black px-5 py-4 text-left transition-all duration-100 focus:outline-none hover:translate-x-1 hover:translate-y-1 hover:shadow-none"
                    style={{
                      backgroundColor: sel ? '#0A0A0A' : '#fff',
                      boxShadow:       sel ? 'none' : '8px 8px 0px 0px rgba(0,0,0,1)',
                      transform:       sel ? 'translate(8px,8px)' : undefined,
                    }}
                    aria-pressed={sel}
                  >
                    <p
                      className="text-base font-black uppercase"
                      style={{
                        fontFamily: 'Arial Black, Arial, sans-serif',
                        color:      sel ? '#FACC15' : '#0A0A0A',
                      }}
                    >
                      {t.label}
                    </p>
                    <p
                      className="text-sm font-bold mt-1"
                      style={{
                        fontFamily: 'Arial, sans-serif',
                        color:      sel ? '#ffffff80' : '#0A0A0A60',
                      }}
                    >
                      {t.sub}
                    </p>
                  </button>
                )
              })}
            </div>
            <NavButtons etapa={etapa} voltar={voltar} avancar={avancar} podeAvancar={podeAvancar} />
          </StepCard>
        )}

        {/* ── ETAPA 3: Tom ──────────────────────────────── */}
        {etapa === 3 && (
          <StepCard titulo="TOM DA COMUNICAÇÃO">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ESTILOS.map((e) => {
                const sel = data.estilo === e.value
                return (
                  <button
                    key={e.value}
                    onClick={() => set('estilo', e.value)}
                    className="border-4 border-black px-5 py-5 text-left transition-all duration-100 focus:outline-none hover:translate-x-1 hover:translate-y-1 hover:shadow-none"
                    style={{
                      backgroundColor: sel ? '#0A0A0A' : e.bg,
                      boxShadow:       sel ? 'none' : '8px 8px 0px 0px rgba(0,0,0,1)',
                      transform:       sel ? 'translate(8px,8px)' : undefined,
                    }}
                    aria-pressed={sel}
                  >
                    <p
                      className="text-sm font-black uppercase"
                      style={{
                        fontFamily: 'Arial Black, Arial, sans-serif',
                        color:      sel ? '#fff' : e.texto,
                      }}
                    >
                      {e.label}
                    </p>
                  </button>
                )
              })}
            </div>
            <NavButtons etapa={etapa} voltar={voltar} avancar={avancar} podeAvancar={podeAvancar} />
          </StepCard>
        )}

        {/* ── ETAPA 4: Integracoes ──────────────────────── */}
        {etapa === 4 && (
          <StepCard titulo="INTEGRAÇÕES">
            <div className="space-y-5">
              {/* Card informativo */}
              <div
                className="border-4 border-black px-5 py-4 flex items-start gap-3"
                style={{ backgroundColor: '#064E3B', boxShadow: '8px 8px 0px 0px rgba(0,0,0,1)' }}
              >
                <span className="text-2xl flex-shrink-0" aria-hidden="true">✓</span>
                <div>
                  <p
                    className="text-sm font-black uppercase text-white"
                    style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
                  >
                    COMPATÍVEL COM OS PRINCIPAIS GATEWAYS
                  </p>
                  <p
                    className="text-xs font-bold text-white/70 mt-1"
                    style={{ fontFamily: 'Arial, sans-serif' }}
                  >
                    Kiwify · Hotmart · Eduzz · Monetizze · Lastlink · Perfectpay
                  </p>
                </div>
              </div>

              <NeoInput
                label="URL DE CHECKOUT *"
                value={data.checkout_url}
                onChange={(v) => set('checkout_url', v)}
                placeholder="https://pay.kiwify.com.br/..."
                type="url"
              />
              <NeoInput
                label="PIXEL ID META (opcional)"
                value={data.pixel_id}
                onChange={(v) => set('pixel_id', v)}
                placeholder="1234567890"
              />
              <NeoInput
                label="DOMÍNIO CUSTOMIZADO (opcional)"
                value={data.dominio}
                onChange={(v) => set('dominio', v)}
                placeholder="meusite.com.br"
              />

              {/* Botão GERAR FUNIL */}
              <NeoButton
                variant="success"
                size="xl"
                fullWidth
                disabled={!data.checkout_url.trim() || loadingCheckout}
                onClick={irParaCheckout}
                icon={<span aria-hidden="true">⚡</span>}
              >
                {loadingCheckout ? 'REDIRECIONANDO...' : 'GERAR FUNIL COM IA'}
              </NeoButton>

              <div className="flex justify-start">
                <NeoButton variant="ghost" size="sm" onClick={voltar}>
                  ← VOLTAR
                </NeoButton>
              </div>
            </div>
          </StepCard>
        )}

        {/* ── ETAPA 5: Gerando ──────────────────────────── */}
        {etapa === 5 && (
          <div
            className="border-4 border-black p-10 text-center space-y-8"
            style={{ backgroundColor: '#fff', boxShadow: '8px 8px 0px 0px rgba(0,0,0,1)' }}
          >
            {erroGeracao ? (
              <div className="space-y-5">
                <div
                  className="border-4 border-black p-5"
                  style={{ backgroundColor: '#BE123C' }}
                >
                  <p
                    className="text-base font-black uppercase text-white"
                    style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
                  >
                    ERRO NA GERAÇÃO
                  </p>
                  <p className="text-white/80 text-sm font-bold mt-2" style={{ fontFamily: 'Arial, sans-serif' }}>
                    {erroGeracao}
                  </p>
                </div>
                <NeoButton variant="primary" onClick={() => router.push('/meus-funis')}>
                  VER MEUS FUNIS
                </NeoButton>
              </div>
            ) : slugGerado ? (
              <div className="space-y-6">
                <div className="text-6xl" aria-hidden="true">🎉</div>
                <h2
                  className="text-3xl uppercase"
                  style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#064E3B' }}
                >
                  SEU FUNIL ESTÁ NO AR!
                </h2>
                <p className="text-sm font-bold" style={{ fontFamily: 'Arial, sans-serif', color: '#0A0A0A60' }}>
                  Sua landing page foi gerada com sucesso pela IA.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <NeoButton
                    variant="success"
                    size="lg"
                    onClick={() => router.push(`/funil/${slugGerado}`)}
                    icon={<span aria-hidden="true">⚡</span>}
                  >
                    VER MEU FUNIL
                  </NeoButton>
                  <NeoButton
                    variant="primary"
                    size="lg"
                    onClick={() => router.push('/meus-funis')}
                  >
                    MEUS FUNIS
                  </NeoButton>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Raio animado */}
                <div className="flex justify-center">
                  <div
                    className="w-24 h-24 border-4 border-black flex items-center justify-center"
                    style={{
                      backgroundColor: '#FACC15',
                      boxShadow:        '8px 8px 0px 0px rgba(0,0,0,1)',
                      animation:        'pulse 1s ease-in-out infinite',
                    }}
                  >
                    <span className="text-5xl" aria-hidden="true">⚡</span>
                  </div>
                </div>

                <div>
                  <ProgressBar
                    value={gerandoStep + 1}
                    max={MSGS_IA.length}
                    color="#FACC15"
                    showLabel={false}
                  />
                </div>

                <div className="space-y-2">
                  {MSGS_IA.map((msg, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 px-4 py-2 transition-all duration-300"
                      style={{
                        opacity: i <= gerandoStep ? 1 : 0.25,
                      }}
                    >
                      <span
                        className="flex-shrink-0 w-5 h-5 border-2 border-black flex items-center justify-center text-[10px] font-black"
                        style={{
                          fontFamily:      'Arial Black, Arial, sans-serif',
                          backgroundColor: i < gerandoStep ? '#064E3B' : i === gerandoStep ? '#FACC15' : '#fff',
                          color:           i < gerandoStep ? '#fff' : '#0A0A0A',
                        }}
                        aria-hidden="true"
                      >
                        {i < gerandoStep ? '✓' : i + 1}
                      </span>
                      <p
                        className="text-sm font-bold"
                        style={{
                          fontFamily: 'Arial, sans-serif',
                          color:      i === gerandoStep ? '#0A0A0A' : '#0A0A0A50',
                          fontWeight: i === gerandoStep ? 900 : undefined,
                        }}
                      >
                        {msg}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50%       { transform: scale(1.08); }
        }
      `}</style>
    </main>
  )
}

// ── Sub-componentes ───────────────────────────────────────────

function StepCard({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div
      className="border-4 border-black p-6 md:p-8 space-y-6"
      style={{ backgroundColor: '#fff', boxShadow: '8px 8px 0px 0px rgba(0,0,0,1)' }}
    >
      <h2
        className="text-xl uppercase border-b-4 border-black pb-4"
        style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#0A0A0A' }}
      >
        {titulo}
      </h2>
      {children}
    </div>
  )
}

function NavButtons({
  etapa, voltar, avancar, podeAvancar,
}: {
  etapa: number
  voltar: () => void
  avancar: () => void
  podeAvancar: boolean
}) {
  return (
    <div className="flex items-center justify-between pt-2">
      {etapa > 1 ? (
        <NeoButton variant="ghost" size="sm" onClick={voltar}>← VOLTAR</NeoButton>
      ) : (
        <div />
      )}
      <NeoButton
        variant="primary"
        size="md"
        disabled={!podeAvancar}
        onClick={avancar}
      >
        CONTINUAR →
      </NeoButton>
    </div>
  )
}
