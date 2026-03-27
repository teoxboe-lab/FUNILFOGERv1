'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { NeoTag }         from '@/components/ui/NeoTag'
import { NeoSelect }      from '@/components/ui/NeoSelect'
import { LoadingState }   from '@/components/ui/LoadingState'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { useToast }       from '@/hooks/useToast'

interface Funil {
  id:         string
  slug:       string
  nicho:      string
  tipo_funil: string
  estilo:     string
  user_email: string
  created_at: string
  stripe_payment_id: string | null
}

const NICHOS = ['emagrecimento','fitness','renda_extra','beleza','relacionamentos','investimentos']

function opts(arr: string[]) {
  return [
    { value: 'todos', label: 'TODOS' },
    ...arr.map((v) => ({ value: v, label: v.toUpperCase().replace('_', ' ') })),
  ]
}

export default function FunisPage() {
  const { toasts, toast, removeToast } = useToast()

  const [funis, setFunis]       = useState<Funil[]>([])
  const [loading, setLoading]   = useState(true)
  const [filtroNicho, setFiltroNicho] = useState('todos')
  const [busca, setBusca]       = useState('')

  useEffect(() => {
    fetch('/api/admin/funis')
      .then((r) => r.ok ? r.json() : [])
      .then(setFunis)
      .catch(() => { setFunis([]); toast.error('Erro ao carregar funis.') })
      .finally(() => setLoading(false))
  }, [])

  const exibidos = funis.filter((f) => {
    const okNicho = filtroNicho === 'todos' || f.nicho === filtroNicho
    const okBusca = !busca || f.slug.includes(busca) || f.user_email.toLowerCase().includes(busca.toLowerCase())
    return okNicho && okBusca
  })

  if (loading) return <LoadingState message="CARREGANDO FUNIS" />

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1
          className="text-2xl uppercase"
          style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#FACC15' }}
        >
          TODOS OS FUNIS
        </h1>
        <span
          className="border-2 border-[#FACC15] px-3 py-1 text-xs font-black uppercase"
          style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
        >
          {funis.length} TOTAL
        </span>
      </div>

      {/* Filtros */}
      <div className="flex gap-4 flex-wrap items-end">
        <div className="w-52">
          <NeoSelect label="NICHO" value={filtroNicho} onChange={setFiltroNicho} options={opts(NICHOS)} />
        </div>
        <div className="flex-1 min-w-[200px]">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-black uppercase" style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}>
              BUSCAR
            </label>
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Slug ou email do usuário..."
              className="border-4 border-[#FACC15] bg-transparent px-4 py-3 text-sm font-bold text-white focus:outline-none w-full placeholder:text-white/30"
              style={{ fontFamily: 'Arial, sans-serif' }}
            />
          </div>
        </div>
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
          {['SLUG', 'USUÁRIO', 'NICHO', 'TIPO', 'ESTILO', 'PAGO', 'DATA', 'AÇÕES'].map((h, i) => (
            <p
              key={h}
              className={`text-xs font-black uppercase ${i === 0 ? 'col-span-3' : i === 1 ? 'col-span-2' : 'col-span-1'}`}
              style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
            >
              {h}
            </p>
          ))}
        </div>

        {exibidos.length === 0 ? (
          <div className="py-12 text-center" style={{ backgroundColor: '#0f0f0f' }}>
            <p className="text-xs font-bold uppercase" style={{ color: '#ffffff30', fontFamily: 'Arial, sans-serif' }}>
              Nenhum funil encontrado.
            </p>
          </div>
        ) : (
          exibidos.map((f, i) => (
            <div
              key={f.id}
              className="grid grid-cols-12 gap-3 px-5 py-4 items-center border-b border-white/10"
              style={{ backgroundColor: i % 2 === 0 ? '#0f0f0f' : '#111111' }}
            >
              {/* Slug */}
              <p
                className="col-span-3 text-xs font-bold truncate"
                style={{ color: '#FACC15', fontFamily: 'monospace' }}
              >
                {f.slug.slice(0, 24)}…
              </p>

              {/* Email */}
              <p
                className="col-span-2 text-xs font-bold truncate"
                style={{ color: '#ffffff60', fontFamily: 'Arial, sans-serif' }}
              >
                {f.user_email}
              </p>

              {/* Nicho */}
              <div className="col-span-1">
                <NeoTag text={f.nicho.slice(0, 3).toUpperCase()} color="#064E3B" textColor="#fff" />
              </div>

              {/* Tipo */}
              <div className="col-span-1">
                <NeoTag text={f.tipo_funil.slice(0, 3).toUpperCase()} color="#1a1a1a" textColor="#FACC15" />
              </div>

              {/* Estilo */}
              <div className="col-span-1">
                <NeoTag text={f.estilo.slice(0, 3).toUpperCase()} color="#1a1400" textColor="#FACC15" />
              </div>

              {/* Pago */}
              <div className="col-span-1">
                <span
                  className="text-xs font-black"
                  style={{
                    fontFamily: 'Arial Black, Arial, sans-serif',
                    color:      f.stripe_payment_id ? '#4ade80' : '#ffffff30',
                  }}
                >
                  {f.stripe_payment_id ? '✓' : '—'}
                </span>
              </div>

              {/* Data */}
              <p
                className="col-span-1 text-xs font-bold"
                style={{ color: '#ffffff40', fontFamily: 'Arial, sans-serif' }}
              >
                {new Date(f.created_at).toLocaleDateString('pt-BR')}
              </p>

              {/* Ações */}
              <div className="col-span-1 flex gap-2 justify-end">
                <Link
                  href={`/funil/${f.slug}`}
                  target="_blank"
                  className="border-2 border-[#FACC15] px-2 py-1 text-[10px] font-black uppercase text-[#FACC15] hover:bg-[#FACC15] hover:text-black transition-colors"
                  style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
                >
                  ▶ VER
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
