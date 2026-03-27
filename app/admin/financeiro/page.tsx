'use client'

import { useEffect, useState } from 'react'
import { LoadingState }   from '@/components/ui/LoadingState'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { NeoTag }         from '@/components/ui/NeoTag'
import { useToast }       from '@/hooks/useToast'

interface FinanceiroStats {
  receita_dia:   number
  receita_semana: number
  receita_mes:   number
  total_transacoes: number
}

interface Transacao {
  id:         string
  valor:      number
  status:     'succeeded' | 'pending' | 'failed' | 'refunded'
  descricao:  string
  email:      string
  created_at: string
  payment_method: string
}

const STATUS_TRANSACAO = {
  succeeded: { label: 'APROVADO',   color: '#064E3B', textColor: '#fff'    },
  pending:   { label: 'PENDENTE',   color: '#FACC15', textColor: '#0A0A0A' },
  failed:    { label: 'FALHOU',     color: '#BE123C', textColor: '#fff'    },
  refunded:  { label: 'ESTORNADO',  color: '#1a1a1a', textColor: '#fff'    },
}

export default function FinanceiroPage() {
  const { toasts, toast, removeToast } = useToast()

  const [stats, setStats]           = useState<FinanceiroStats | null>(null)
  const [transacoes, setTransacoes] = useState<Transacao[]>([])
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/financeiro/stats').then((r) => r.ok ? r.json() : null),
      fetch('/api/admin/financeiro/transacoes').then((r) => r.ok ? r.json() : []),
    ])
      .then(([s, t]) => {
        setStats(s)
        setTransacoes(t)
      })
      .catch(() => toast.error('Erro ao carregar dados financeiros.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingState message="CARREGANDO FINANCEIRO" />

  const STAT_BLOCKS = [
    { label: 'HOJE',     valor: stats?.receita_dia     ?? 0, color: '#111111' },
    { label: 'SEMANA',   valor: stats?.receita_semana  ?? 0, color: '#064E3B' },
    { label: 'MÊS',      valor: stats?.receita_mes     ?? 0, color: '#FACC15' },
    { label: 'TRANSAÇÕES',valor: stats?.total_transacoes ?? 0, color: '#BE123C', isCount: true },
  ]

  function fmt(v: number) {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  }

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1
          className="text-2xl uppercase"
          style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#FACC15' }}
        >
          FINANCEIRO
        </h1>
        <div
          className="border-2 border-[#FACC15] px-3 py-1 flex items-center gap-2"
          style={{ backgroundColor: '#1a1400' }}
        >
          <span className="text-xs font-black uppercase" style={{ color: '#FACC15', fontFamily: 'Arial Black, Arial, sans-serif' }}>
            ₿ STRIPE CONECTADO
          </span>
        </div>
      </div>

      {/* Stat blocks */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STAT_BLOCKS.map((b) => {
          const isYellow = b.color === '#FACC15'
          return (
            <div
              key={b.label}
              className="border-4 border-[#FACC15] p-5"
              style={{ backgroundColor: b.color, boxShadow: '8px 8px 0px 0px rgba(250,204,21,0.4)' }}
            >
              <p
                className="text-xs font-black uppercase mb-2"
                style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: isYellow ? '#0A0A0A80' : '#ffffff60' }}
              >
                {b.label}
              </p>
              <p
                className="text-2xl font-black leading-none"
                style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: isYellow ? '#0A0A0A' : '#fff' }}
              >
                {b.isCount ? b.valor : fmt(b.valor)}
              </p>
            </div>
          )
        })}
      </div>

      {/* Tabela de transacoes */}
      <div
        className="border-4 border-[#FACC15] overflow-hidden"
        style={{ boxShadow: '8px 8px 0px 0px rgba(250,204,21,0.4)' }}
      >
        <div
          className="px-5 py-3 border-b-4 border-[#FACC15]"
          style={{ backgroundColor: '#1a1a1a' }}
        >
          <h2
            className="text-sm font-black uppercase"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
          >
            TRANSAÇÕES RECENTES
          </h2>
        </div>

        {/* Head */}
        <div
          className="grid grid-cols-12 gap-3 px-5 py-3 border-b-2 border-white/10"
          style={{ backgroundColor: '#111111' }}
        >
          {['ID STRIPE', 'USUÁRIO', 'DESCRIÇÃO', 'MÉTODO', 'VALOR', 'STATUS', 'DATA'].map((h, i) => (
            <p
              key={h}
              className={`text-xs font-black uppercase ${i === 0 ? 'col-span-2' : i === 1 || i === 2 ? 'col-span-2' : 'col-span-1'} ${i === 4 ? 'text-right' : ''}`}
              style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#ffffff60' }}
            >
              {h}
            </p>
          ))}
        </div>

        {transacoes.length === 0 ? (
          <div className="py-12 text-center" style={{ backgroundColor: '#0f0f0f' }}>
            <p className="text-xs font-bold uppercase" style={{ color: '#ffffff30', fontFamily: 'Arial, sans-serif' }}>
              Nenhuma transação encontrada.
            </p>
          </div>
        ) : (
          transacoes.map((t, i) => {
            const sc = STATUS_TRANSACAO[t.status] ?? STATUS_TRANSACAO.pending
            return (
              <div
                key={t.id}
                className="grid grid-cols-12 gap-3 px-5 py-4 items-center border-b border-white/10"
                style={{ backgroundColor: i % 2 === 0 ? '#0f0f0f' : '#111111' }}
              >
                <p
                  className="col-span-2 text-xs font-bold truncate"
                  style={{ color: '#ffffff40', fontFamily: 'monospace' }}
                >
                  {t.id.slice(0, 12)}…
                </p>
                <p className="col-span-2 text-xs font-bold truncate" style={{ color: '#ffffff60', fontFamily: 'Arial, sans-serif' }}>
                  {t.email}
                </p>
                <p className="col-span-2 text-xs font-bold truncate text-white" style={{ fontFamily: 'Arial, sans-serif' }}>
                  {t.descricao}
                </p>
                <div className="col-span-1">
                  <NeoTag text={t.payment_method.toUpperCase()} color="#1a1a1a" textColor="#FACC15" />
                </div>
                <p
                  className="col-span-1 text-sm font-black text-right"
                  style={{
                    fontFamily: 'Arial Black, Arial, sans-serif',
                    color:      t.status === 'succeeded' ? '#4ade80' : t.status === 'failed' ? '#f87171' : '#fff',
                  }}
                >
                  {fmt(t.valor)}
                </p>
                <div className="col-span-2">
                  <span
                    className="text-xs font-black uppercase border-2 px-2 py-0.5"
                    style={{
                      fontFamily:      'Arial Black, Arial, sans-serif',
                      backgroundColor: sc.color,
                      color:           sc.textColor,
                      borderColor:     '#0A0A0A',
                    }}
                  >
                    {sc.label}
                  </span>
                </div>
                <p
                  className="col-span-1 text-xs font-bold"
                  style={{ color: '#ffffff40', fontFamily: 'Arial, sans-serif' }}
                >
                  {new Date(t.created_at).toLocaleDateString('pt-BR')}
                </p>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
