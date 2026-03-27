'use client'

import { useEffect, useState } from 'react'
import { NeoButton }      from '@/components/ui/NeoButton'
import { NeoModal }       from '@/components/ui/NeoModal'
import { NeoInput }       from '@/components/ui/NeoInput'
import { NeoSelect }      from '@/components/ui/NeoSelect'
import { NeoTag }         from '@/components/ui/NeoTag'
import { ProgressBar }    from '@/components/ui/ProgressBar'
import { LoadingState }   from '@/components/ui/LoadingState'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { useToast }       from '@/hooks/useToast'

interface Modelo {
  id:              string
  nome:            string
  nicho:           string
  tipo_funil:      string
  estilo:          string
  score_conversao: number
  ativo:           boolean
  created_at:      string
}

const NICHOS  = ['emagrecimento','fitness','renda_extra','beleza','relacionamentos','investimentos']
const TIPOS   = ['vsl','venda_direta','webinar','lancamento']
const ESTILOS = ['agressivo','dor','autoridade','emocional','direto']

function opts(arr: string[]) {
  return arr.map((v) => ({ value: v, label: v.toUpperCase().replace('_', ' ') }))
}

export default function ModelosPage() {
  const { toasts, toast, removeToast } = useToast()

  const [modelos, setModelos]   = useState<Modelo[]>([])
  const [loading, setLoading]   = useState(true)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // Modal novo modelo
  const [modal, setModal]         = useState(false)
  const [salvando, setSalvando]   = useState(false)
  const [form, setForm] = useState({
    nome:            '',
    nicho:           NICHOS[0],
    tipo_funil:      TIPOS[0],
    estilo:          ESTILOS[0],
    score_conversao: '5.0',
    estrutura_json:  '{}',
  })
  const [jsonErro, setJsonErro] = useState('')

  useEffect(() => {
    fetch('/api/admin/modelos')
      .then((r) => r.ok ? r.json() : [])
      .then(setModelos)
      .catch(() => setModelos([]))
      .finally(() => setLoading(false))
  }, [])

  async function toggleAtivo(id: string, atual: boolean) {
    setTogglingId(id)
    try {
      const res = await fetch(`/api/admin/modelos/${id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ ativo: !atual }),
      })
      if (!res.ok) throw new Error()
      setModelos((p) => p.map((m) => m.id === id ? { ...m, ativo: !atual } : m))
      toast.success(!atual ? 'Modelo ativado.' : 'Modelo desativado.')
    } catch {
      toast.error('Erro ao atualizar modelo.')
    } finally {
      setTogglingId(null)
    }
  }

  async function salvarModelo() {
    setJsonErro('')
    try { JSON.parse(form.estrutura_json) } catch {
      setJsonErro('JSON inválido. Verifique a estrutura.')
      return
    }
    setSalvando(true)
    try {
      const res = await fetch('/api/admin/modelos', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          ...form,
          score_conversao: parseFloat(form.score_conversao),
          estrutura_json:  JSON.parse(form.estrutura_json),
        }),
      })
      if (!res.ok) throw new Error()
      const novo: Modelo = await res.json()
      setModelos((p) => [novo, ...p])
      toast.success('Modelo criado com sucesso.')
      setModal(false)
      setForm({ nome: '', nicho: NICHOS[0], tipo_funil: TIPOS[0], estilo: ESTILOS[0], score_conversao: '5.0', estrutura_json: '{}' })
    } catch {
      toast.error('Erro ao criar modelo.')
    } finally {
      setSalvando(false)
    }
  }

  function setF(key: string, val: string) {
    setForm((p) => ({ ...p, [key]: val }))
  }

  if (loading) return <LoadingState message="CARREGANDO MODELOS" />

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1
          className="text-2xl uppercase"
          style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#FACC15' }}
        >
          MODELOS LP
        </h1>
        <NeoButton variant="primary" size="sm" onClick={() => setModal(true)}>
          + NOVO MODELO
        </NeoButton>
      </div>

      {/* Tabela */}
      <div
        className="border-4 border-[#FACC15] overflow-hidden"
        style={{ boxShadow: '8px 8px 0px 0px rgba(250,204,21,0.4)' }}
      >
        {/* Head */}
        <div
          className="grid grid-cols-12 gap-3 px-5 py-3 border-b-4 border-[#FACC15]"
          style={{ backgroundColor: '#1a1a1a' }}
        >
          {['NOME', 'NICHO', 'TIPO', 'ESTILO', 'SCORE', 'STATUS', 'TOGGLE'].map((h, i) => (
            <p
              key={h}
              className={`text-xs font-black uppercase ${i === 0 ? 'col-span-3' : 'col-span-1'} ${i === 4 ? 'col-span-2' : ''} ${i === 6 ? 'text-right col-span-1' : ''}`}
              style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
            >
              {h}
            </p>
          ))}
        </div>

        {modelos.length === 0 ? (
          <p className="text-center py-10 text-xs font-bold uppercase"
             style={{ color: '#ffffff30', fontFamily: 'Arial, sans-serif', backgroundColor: '#0f0f0f' }}>
            Nenhum modelo cadastrado.
          </p>
        ) : (
          modelos.map((m, i) => (
            <div
              key={m.id}
              className="grid grid-cols-12 gap-3 px-5 py-4 items-center border-b border-white/10"
              style={{ backgroundColor: i % 2 === 0 ? '#0f0f0f' : '#111111' }}
            >
              <p className="col-span-3 text-sm font-bold text-white truncate"
                 style={{ fontFamily: 'Arial, sans-serif' }}>{m.nome}</p>
              <div className="col-span-1"><NeoTag text={m.nicho.slice(0,3).toUpperCase()} color="#064E3B" textColor="#fff" /></div>
              <div className="col-span-1"><NeoTag text={m.tipo_funil.slice(0,3).toUpperCase()} color="#1a1a1a" textColor="#FACC15" /></div>
              <div className="col-span-1"><NeoTag text={m.estilo.slice(0,3).toUpperCase()} color="#1a1400" textColor="#FACC15" /></div>
              <div className="col-span-2">
                <ProgressBar value={m.score_conversao} max={10} color="#FACC15" showLabel />
              </div>
              <div className="col-span-2">
                <span
                  className="text-xs font-black uppercase"
                  style={{
                    fontFamily: 'Arial Black, Arial, sans-serif',
                    color:      m.ativo ? '#4ade80' : '#ffffff40',
                  }}
                >
                  {m.ativo ? '● ATIVO' : '○ INATIVO'}
                </span>
              </div>
              <div className="col-span-1 flex justify-end">
                <button
                  onClick={() => toggleAtivo(m.id, m.ativo)}
                  disabled={togglingId === m.id}
                  className="w-12 h-6 border-2 border-[#FACC15] relative flex items-center transition-all duration-150 disabled:opacity-50"
                  style={{ backgroundColor: m.ativo ? '#FACC15' : '#1a1a1a' }}
                  aria-label={m.ativo ? 'Desativar modelo' : 'Ativar modelo'}
                >
                  <span
                    className="absolute w-4 h-4 border-2 border-black transition-all duration-150"
                    style={{
                      backgroundColor: m.ativo ? '#0A0A0A' : '#ffffff40',
                      left:            m.ativo ? 'calc(100% - 20px)' : '2px',
                    }}
                  />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal novo modelo */}
      <NeoModal isOpen={modal} onClose={() => setModal(false)} title="NOVO MODELO LP">
        <div className="space-y-4">
          <NeoInput label="NOME DO MODELO" value={form.nome} onChange={(v) => setF('nome', v)} placeholder="Ex: VSL Emagrecimento Agressivo" />
          <NeoSelect label="NICHO"     value={form.nicho}      onChange={(v) => setF('nicho', v)}      options={[{ value: '', label: 'SELECIONE' }, ...opts(NICHOS)]} />
          <NeoSelect label="TIPO"      value={form.tipo_funil} onChange={(v) => setF('tipo_funil', v)} options={[{ value: '', label: 'SELECIONE' }, ...opts(TIPOS)]}  />
          <NeoSelect label="ESTILO"    value={form.estilo}     onChange={(v) => setF('estilo', v)}     options={[{ value: '', label: 'SELECIONE' }, ...opts(ESTILOS)]}/>
          <NeoInput  label="SCORE DE CONVERSÃO (0–10)" type="number" value={form.score_conversao} onChange={(v) => setF('score_conversao', v)} placeholder="5.0" />
          <div className="flex flex-col gap-1">
            <label className="text-xs font-black uppercase" style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}>
              ESTRUTURA JSON
            </label>
            <textarea
              value={form.estrutura_json}
              onChange={(e) => setF('estrutura_json', e.target.value)}
              rows={6}
              className="w-full border-4 border-black px-4 py-3 text-xs font-bold bg-white focus:outline-none resize-y"
              style={{ fontFamily: 'monospace' }}
            />
            {jsonErro && (
              <span className="text-xs font-bold uppercase" style={{ color: '#BE123C', fontFamily: 'Arial, sans-serif' }}>{jsonErro}</span>
            )}
          </div>
          <NeoButton variant="success" fullWidth disabled={salvando || !form.nome} onClick={salvarModelo}>
            {salvando ? 'SALVANDO...' : 'CRIAR MODELO'}
          </NeoButton>
        </div>
      </NeoModal>
    </div>
  )
}
