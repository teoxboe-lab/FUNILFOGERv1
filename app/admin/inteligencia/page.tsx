'use client'

import { useEffect, useState } from 'react'
import { NeoButton }      from '@/components/ui/NeoButton'
import { NeoInput }       from '@/components/ui/NeoInput'
import { NeoSelect }      from '@/components/ui/NeoSelect'
import { NeoTag }         from '@/components/ui/NeoTag'
import { LoadingState }   from '@/components/ui/LoadingState'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { useToast }       from '@/hooks/useToast'

interface Inteligencia {
  id:             string
  nicho:          string
  tipo:           string
  conteudo:       string
  fonte:          string
  aprovado_admin: boolean
  data_coleta:    string
}

const NICHOS  = ['emagrecimento','fitness','renda_extra','beleza','relacionamentos','investimentos']
const TIPOS   = ['dor','objecao','gancho','trend']
const FONTES  = ['youtube','manual','meta_ads','google_trends']

function opts(arr: string[], all = false) {
  const base = arr.map((v) => ({ value: v, label: v.toUpperCase().replace('_', ' ') }))
  return all ? [{ value: 'todos', label: 'TODOS' }, ...base] : base
}

const TIPO_COLORS: Record<string, string> = {
  dor:      '#BE123C',
  objecao:  '#7C3AED',
  gancho:   '#064E3B',
  trend:    '#0EA5E9',
}

export default function InteligenciaPage() {
  const { toasts, toast, removeToast } = useToast()

  const [dados, setDados]         = useState<Inteligencia[]>([])
  const [loading, setLoading]     = useState(true)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [salvando, setSalvando]   = useState(false)

  const [filtroNicho, setFiltroNicho] = useState('todos')
  const [filtroTipo,  setFiltroTipo]  = useState('todos')

  const [form, setForm] = useState({
    nicho:    NICHOS[0],
    tipo:     TIPOS[0],
    conteudo: '',
    fonte:    FONTES[0],
  })

  useEffect(() => {
    fetch('/api/admin/inteligencia')
      .then((r) => r.ok ? r.json() : [])
      .then(setDados)
      .catch(() => setDados([]))
      .finally(() => setLoading(false))
  }, [])

  const exibidos = dados.filter((d) => {
    const okNicho = filtroNicho === 'todos' || d.nicho === filtroNicho
    const okTipo  = filtroTipo  === 'todos' || d.tipo  === filtroTipo
    return okNicho && okTipo
  })

  // Contador por nicho
  const porNicho = NICHOS.reduce<Record<string, number>>((acc, n) => {
    acc[n] = dados.filter((d) => d.nicho === n && d.aprovado_admin).length
    return acc
  }, {})

  async function aprovar(id: string, aprovar: boolean) {
    setLoadingId(id)
    try {
      const res = await fetch(`/api/admin/inteligencia/${id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ aprovado_admin: aprovar }),
      })
      if (!res.ok) throw new Error()
      setDados((p) => p.map((d) => d.id === id ? { ...d, aprovado_admin: aprovar } : d))
      toast.success(aprovar ? 'Dado aprovado.' : 'Dado reprovado.')
    } catch {
      toast.error('Erro ao atualizar dado.')
    } finally {
      setLoadingId(null)
    }
  }

  async function adicionar() {
    if (!form.conteudo.trim()) { toast.warning('Informe o conteúdo.'); return }
    setSalvando(true)
    try {
      const res = await fetch('/api/admin/inteligencia', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(form),
      })
      if (!res.ok) throw new Error()
      const novo: Inteligencia = await res.json()
      setDados((p) => [novo, ...p])
      toast.success('Dado adicionado com sucesso.')
      setForm((f) => ({ ...f, conteudo: '' }))
    } catch {
      toast.error('Erro ao adicionar dado.')
    } finally {
      setSalvando(false)
    }
  }

  function setF(k: string, v: string) { setForm((p) => ({ ...p, [k]: v })) }

  if (loading) return <LoadingState message="CARREGANDO INTELIGÊNCIA" />

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <h1
        className="text-2xl uppercase"
        style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#FACC15' }}
      >
        INTELIGÊNCIA DE NICHO
      </h1>

      {/* Contadores por nicho */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {NICHOS.map((n) => (
          <div
            key={n}
            className="border-2 border-[#FACC15] px-3 py-3 text-center cursor-pointer transition-all duration-100 hover:border-4"
            style={{ backgroundColor: filtroNicho === n ? '#FACC15' : '#111111' }}
            onClick={() => setFiltroNicho(filtroNicho === n ? 'todos' : n)}
          >
            <p
              className="text-xl font-black"
              style={{
                fontFamily: 'Arial Black, Arial, sans-serif',
                color:      filtroNicho === n ? '#0A0A0A' : '#FACC15',
              }}
            >
              {porNicho[n]}
            </p>
            <p
              className="text-[9px] font-black uppercase mt-1"
              style={{
                fontFamily: 'Arial Black, Arial, sans-serif',
                color:      filtroNicho === n ? '#0A0A0A' : '#ffffff60',
              }}
            >
              {n.replace('_', ' ')}
            </p>
          </div>
        ))}
      </div>

      {/* Formulario de adicao rapida */}
      <div
        className="border-4 border-[#FACC15] p-5 space-y-4"
        style={{ backgroundColor: '#111111', boxShadow: '6px 6px 0px 0px rgba(250,204,21,0.3)' }}
      >
        <h2
          className="text-sm font-black uppercase"
          style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
        >
          + ADICIONAR DADO RÁPIDO
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <NeoSelect label="NICHO"  value={form.nicho}  onChange={(v) => setF('nicho', v)}  options={opts(NICHOS)} />
          <NeoSelect label="TIPO"   value={form.tipo}   onChange={(v) => setF('tipo', v)}   options={opts(TIPOS)}  />
          <NeoSelect label="FONTE"  value={form.fonte}  onChange={(v) => setF('fonte', v)}  options={opts(FONTES)} />
        </div>
        <NeoInput
          label="CONTEÚDO"
          value={form.conteudo}
          onChange={(v) => setF('conteudo', v)}
          placeholder="Descreva a dor, objeção, gancho ou trend..."
          disabled={salvando}
        />
        <NeoButton variant="primary" disabled={salvando || !form.conteudo.trim()} onClick={adicionar}>
          {salvando ? 'SALVANDO...' : '+ ADICIONAR'}
        </NeoButton>
      </div>

      {/* Filtros de listagem */}
      <div className="flex gap-3 flex-wrap items-end">
        <div className="w-48">
          <NeoSelect label="FILTRAR TIPO" value={filtroTipo} onChange={setFiltroTipo} options={opts(TIPOS, true)} />
        </div>
        <p className="text-xs font-bold uppercase pb-1" style={{ color: '#ffffff40', fontFamily: 'Arial, sans-serif' }}>
          {exibidos.length} registro{exibidos.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {exibidos.length === 0 ? (
          <div className="border-4 border-[#FACC15] py-12 text-center" style={{ backgroundColor: '#0f0f0f' }}>
            <p className="text-xs font-bold uppercase" style={{ color: '#ffffff30', fontFamily: 'Arial, sans-serif' }}>
              Nenhum dado encontrado.
            </p>
          </div>
        ) : (
          exibidos.map((d) => (
            <div
              key={d.id}
              className="border-2 border-[#FACC15]/40 p-4 flex items-start gap-4"
              style={{ backgroundColor: d.aprovado_admin ? '#0d1a0d' : '#1a0a0a' }}
            >
              <div className="flex-shrink-0 flex flex-col gap-2 items-center">
                <NeoTag
                  text={d.tipo}
                  color={TIPO_COLORS[d.tipo] ?? '#0A0A0A'}
                  textColor="#fff"
                />
                <NeoTag text={d.nicho.slice(0,3).toUpperCase()} color="#1a1a1a" textColor="#FACC15" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white leading-relaxed"
                   style={{ fontFamily: 'Arial, sans-serif' }}>
                  {d.conteudo}
                </p>
                <p className="text-xs font-bold mt-1" style={{ color: '#ffffff40', fontFamily: 'Arial, sans-serif' }}>
                  {d.fonte.toUpperCase()} · {new Date(d.data_coleta).toLocaleDateString('pt-BR')}
                </p>
              </div>
              <div className="flex-shrink-0 flex gap-2">
                {!d.aprovado_admin ? (
                  <NeoButton variant="success" size="sm" disabled={loadingId === d.id} onClick={() => aprovar(d.id, true)}>
                    {loadingId === d.id ? '...' : '✓'}
                  </NeoButton>
                ) : (
                  <NeoButton variant="danger" size="sm" disabled={loadingId === d.id} onClick={() => aprovar(d.id, false)}>
                    {loadingId === d.id ? '...' : '✕'}
                  </NeoButton>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
