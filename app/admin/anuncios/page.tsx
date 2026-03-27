'use client'

import { useEffect, useState } from 'react'
import { NeoButton }      from '@/components/ui/NeoButton'
import { NeoInput }       from '@/components/ui/NeoInput'
import { NeoSelect }      from '@/components/ui/NeoSelect'
import { NeoTag }         from '@/components/ui/NeoTag'
import { LoadingState }   from '@/components/ui/LoadingState'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { useToast }       from '@/hooks/useToast'

interface Anuncio {
  id:             string
  nicho:          string
  headline:       string
  copy_corpo:     string
  cta:            string
  dias_rodando:   number
  fonte:          string
  aprovado_admin: boolean
  data_coleta:    string
}

const NICHOS = ['emagrecimento','fitness','renda_extra','beleza','relacionamentos','investimentos']
function opts(arr: string[], all = false) {
  const base = arr.map((v) => ({ value: v, label: v.toUpperCase().replace('_', ' ') }))
  return all ? [{ value: 'todos', label: 'TODOS' }, ...base] : base
}

export default function AnunciosPage() {
  const { toasts, toast, removeToast } = useToast()

  const [anuncios, setAnuncios]   = useState<Anuncio[]>([])
  const [loading, setLoading]     = useState(true)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [salvando, setSalvando]   = useState(false)

  const [filtroNicho, setFiltroNicho] = useState('todos')
  const [expandido, setExpandido]     = useState<string | null>(null)

  const [form, setForm] = useState({
    nicho:      NICHOS[0],
    headline:   '',
    copy_corpo: '',
    cta:        '',
    dias_rodando: '0',
    fonte:      'manual',
  })

  useEffect(() => {
    fetch('/api/admin/anuncios')
      .then((r) => r.ok ? r.json() : [])
      .then(setAnuncios)
      .catch(() => setAnuncios([]))
      .finally(() => setLoading(false))
  }, [])

  const exibidos = anuncios.filter((a) =>
    filtroNicho === 'todos' || a.nicho === filtroNicho
  )

  async function aprovar(id: string) {
    setLoadingId(id)
    try {
      const res = await fetch(`/api/admin/anuncios/${id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ aprovado_admin: true }),
      })
      if (!res.ok) throw new Error()
      setAnuncios((p) => p.map((a) => a.id === id ? { ...a, aprovado_admin: true } : a))
      toast.success('Anúncio aprovado.')
    } catch {
      toast.error('Erro ao aprovar anúncio.')
    } finally {
      setLoadingId(null)
    }
  }

  async function adicionar() {
    if (!form.headline.trim() || !form.copy_corpo.trim() || !form.cta.trim()) {
      toast.warning('Preencha headline, copy e CTA.')
      return
    }
    setSalvando(true)
    try {
      const res = await fetch('/api/admin/anuncios', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ ...form, dias_rodando: parseInt(form.dias_rodando) || 0 }),
      })
      if (!res.ok) throw new Error()
      const novo: Anuncio = await res.json()
      setAnuncios((p) => [novo, ...p])
      toast.success('Anúncio adicionado.')
      setForm({ nicho: NICHOS[0], headline: '', copy_corpo: '', cta: '', dias_rodando: '0', fonte: 'manual' })
    } catch {
      toast.error('Erro ao adicionar anúncio.')
    } finally {
      setSalvando(false)
    }
  }

  function setF(k: string, v: string) { setForm((p) => ({ ...p, [k]: v })) }

  if (loading) return <LoadingState message="CARREGANDO ANÚNCIOS" />

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <h1
        className="text-2xl uppercase"
        style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#FACC15' }}
      >
        ANÚNCIOS EM HYPE
      </h1>

      {/* Formulario de adicao */}
      <div
        className="border-4 border-[#FACC15] p-5 space-y-4"
        style={{ backgroundColor: '#111111', boxShadow: '6px 6px 0px 0px rgba(250,204,21,0.3)' }}
      >
        <h2
          className="text-sm font-black uppercase"
          style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
        >
          + ADICIONAR ANÚNCIO
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <NeoSelect label="NICHO"          value={form.nicho}        onChange={(v) => setF('nicho', v)}        options={opts(NICHOS)}                                                               />
          <NeoInput  label="DIAS RODANDO"   type="number" value={form.dias_rodando} onChange={(v) => setF('dias_rodando', v)} placeholder="0" />
          <NeoInput  label="FONTE"          value={form.fonte}        onChange={(v) => setF('fonte', v)}        placeholder="manual / spy tool..."                                                   />
        </div>
        <NeoInput label="HEADLINE" value={form.headline} onChange={(v) => setF('headline', v)} placeholder="Headline do anúncio em hype..." disabled={salvando} />
        <div className="flex flex-col gap-1">
          <label className="text-xs font-black uppercase" style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#0A0A0A' }}>
            COPY DO CORPO
          </label>
          <textarea
            value={form.copy_corpo}
            onChange={(e) => setF('copy_corpo', e.target.value)}
            rows={4}
            disabled={salvando}
            placeholder="Corpo do anúncio..."
            className="w-full border-4 border-black px-4 py-3 text-sm font-bold bg-white focus:outline-none resize-y disabled:opacity-60"
            style={{ fontFamily: 'Arial, sans-serif' }}
          />
        </div>
        <NeoInput label="CTA" value={form.cta} onChange={(v) => setF('cta', v)} placeholder="Ex: CLIQUE AQUI E DESCUBRA..." disabled={salvando} />
        <NeoButton variant="primary" disabled={salvando} onClick={adicionar}>
          {salvando ? 'SALVANDO...' : '+ ADICIONAR ANÚNCIO'}
        </NeoButton>
      </div>

      {/* Filtro de nicho */}
      <div className="flex gap-2 flex-wrap">
        {[{ value: 'todos', label: 'TODOS' }, ...opts(NICHOS)].map((f) => (
          <button
            key={f.value}
            onClick={() => setFiltroNicho(f.value)}
            className="border-4 border-[#FACC15] px-3 py-2 text-xs font-black uppercase transition-all duration-100"
            style={{
              fontFamily:      'Arial Black, Arial, sans-serif',
              backgroundColor: filtroNicho === f.value ? '#FACC15' : 'transparent',
              color:           filtroNicho === f.value ? '#0A0A0A' : '#FACC15',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Lista de anuncios */}
      <div className="space-y-3">
        {exibidos.length === 0 ? (
          <div className="border-4 border-[#FACC15] py-12 text-center" style={{ backgroundColor: '#0f0f0f' }}>
            <p className="text-xs font-bold uppercase" style={{ color: '#ffffff30', fontFamily: 'Arial, sans-serif' }}>
              Nenhum anúncio encontrado.
            </p>
          </div>
        ) : (
          exibidos.map((a) => (
            <div
              key={a.id}
              className="border-2 border-[#FACC15]/40 overflow-hidden"
              style={{ backgroundColor: a.aprovado_admin ? '#0d1a0d' : '#111111' }}
            >
              {/* Header do card */}
              <div
                className="flex items-center gap-4 px-4 py-3 cursor-pointer hover:bg-white/5 transition-colors"
                onClick={() => setExpandido(expandido === a.id ? null : a.id)}
              >
                <div className="flex-1 min-w-0">
                  <p
                    className="text-sm font-black text-white truncate"
                    style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
                  >
                    {a.headline}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <NeoTag text={a.nicho.replace('_', ' ')} color="#1a1a1a" textColor="#FACC15" />
                    <span className="text-xs font-bold" style={{ color: '#ffffff40', fontFamily: 'Arial, sans-serif' }}>
                      {a.dias_rodando}d rodando · {a.fonte}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  {a.aprovado_admin ? (
                    <span className="text-xs font-black uppercase" style={{ color: '#4ade80', fontFamily: 'Arial Black, Arial, sans-serif' }}>
                      ✓ APROVADO
                    </span>
                  ) : (
                    <NeoButton
                      variant="success"
                      size="sm"
                      disabled={loadingId === a.id}
                      onClick={(e) => { e?.stopPropagation?.(); aprovar(a.id) }}
                    >
                      {loadingId === a.id ? '...' : '✓ APROVAR'}
                    </NeoButton>
                  )}
                  <span
                    className="text-[#FACC15] text-xs font-black"
                    style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
                  >
                    {expandido === a.id ? '▲' : '▼'}
                  </span>
                </div>
              </div>

              {/* Corpo expandido */}
              {expandido === a.id && (
                <div className="border-t border-[#FACC15]/30 px-4 py-3 space-y-3">
                  <div>
                    <p className="text-xs font-black uppercase mb-1" style={{ color: '#FACC15', fontFamily: 'Arial Black, Arial, sans-serif' }}>COPY</p>
                    <p className="text-sm font-bold text-white/80 leading-relaxed" style={{ fontFamily: 'Arial, sans-serif' }}>{a.copy_corpo}</p>
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase mb-1" style={{ color: '#FACC15', fontFamily: 'Arial Black, Arial, sans-serif' }}>CTA</p>
                    <p className="text-sm font-bold text-white" style={{ fontFamily: 'Arial, sans-serif' }}>{a.cta}</p>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
