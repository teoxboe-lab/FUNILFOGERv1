'use client'

import { useEffect, useState } from 'react'
import { NeoCard } from '@/components/ui/NeoCard'
import { LoadingState } from '@/components/ui/LoadingState'

interface Stats {
  editores_ativos:    number
  videos_aprovados:   number
  funis_hoje:         number
  receita_mes:        number
}

interface Atividade {
  id:        string
  tipo:      'video' | 'funil' | 'editor' | 'pagamento'
  descricao: string
  tempo:     string
}

interface Alerta {
  id:      string
  texto:   string
  urgente: boolean
}

const ICON_MAP: Record<string, string> = {
  video:    '▶',
  funil:    '◈',
  editor:   '👤',
  pagamento:'₿',
}

export default function AdminOverviewPage() {
  const [stats, setStats]         = useState<Stats | null>(null)
  const [atividades, setAtividades] = useState<Atividade[]>([])
  const [alertas, setAlertas]     = useState<Alerta[]>([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [sRes, aRes, alRes] = await Promise.all([
          fetch('/api/admin/stats'),
          fetch('/api/admin/atividades'),
          fetch('/api/admin/alertas'),
        ])
        if (sRes.ok)  setStats(await sRes.json())
        if (aRes.ok)  setAtividades(await aRes.json())
        if (alRes.ok) setAlertas(await alRes.json())
      } catch {
        // fallback visual — API routes ainda nao implementadas
        setStats({ editores_ativos: 0, videos_aprovados: 0, funis_hoje: 0, receita_mes: 0 })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <LoadingState message="CARREGANDO OVERVIEW" />

  const STAT_CARDS = [
    { label: 'EDITORES ATIVOS',    value: stats?.editores_ativos   ?? 0, color: '#064E3B', prefix: '',  suffix: ''  },
    { label: 'VÍDEOS APROVADOS',   value: stats?.videos_aprovados  ?? 0, color: '#FACC15', prefix: '',  suffix: ''  },
    { label: 'FUNIS HOJE',         value: stats?.funis_hoje        ?? 0, color: '#0A0A0A', prefix: '',  suffix: ''  },
    { label: 'RECEITA DO MÊS',     value: stats?.receita_mes       ?? 0, color: '#BE123C', prefix: 'R$',suffix: ''  },
  ]

  return (
    <div className="space-y-6">
      {/* Titulo */}
      <h1
        className="text-2xl uppercase"
        style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#FACC15' }}
      >
        OVERVIEW
      </h1>

      {/* Alertas urgentes */}
      {alertas.filter((a) => a.urgente).map((a) => (
        <div
          key={a.id}
          className="border-4 border-[#FACC15] px-5 py-3 flex items-center gap-3"
          style={{ backgroundColor: '#1a1400', boxShadow: '6px 6px 0px 0px rgba(250,204,21,0.4)' }}
        >
          <span className="text-lg" aria-hidden="true">⚠</span>
          <p
            className="text-sm font-bold uppercase"
            style={{ fontFamily: 'Arial, sans-serif', color: '#FACC15' }}
          >
            {a.texto}
          </p>
        </div>
      ))}

      {/* Stat cards — 4 colunas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STAT_CARDS.map((card) => (
          <div
            key={card.label}
            className="border-4 border-[#FACC15] p-5"
            style={{
              backgroundColor: card.color,
              boxShadow:        '8px 8px 0px 0px rgba(250,204,21,0.5)',
            }}
          >
            <p
              className="text-xs font-black uppercase mb-3"
              style={{
                fontFamily: 'Arial Black, Arial, sans-serif',
                color:      card.color === '#FACC15' ? '#0A0A0A' : '#ffffff80',
              }}
            >
              {card.label}
            </p>
            <p
              className="text-3xl font-black"
              style={{
                fontFamily: 'Arial Black, Arial, sans-serif',
                color:      card.color === '#FACC15' ? '#0A0A0A' : '#fff',
              }}
            >
              {card.prefix}
              {typeof card.value === 'number' && card.label.includes('RECEITA')
                ? card.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })
                : card.value}
              {card.suffix}
            </p>
          </div>
        ))}
      </div>

      {/* Grid: atividade + alertas nao urgentes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Feed de atividade — 2/3 */}
        <div className="lg:col-span-2">
          <NeoCard color="#111111" padding="none" style={{ border: '4px solid #FACC15' }}>
            <div
              className="px-5 py-4 border-b-4 border-[#FACC15]"
              style={{ backgroundColor: '#1a1a1a' }}
            >
              <h2
                className="text-sm font-black uppercase"
                style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
              >
                ATIVIDADE RECENTE
              </h2>
            </div>

            <div className="divide-y divide-white/10">
              {atividades.length === 0 ? (
                <p
                  className="px-5 py-8 text-center text-xs font-bold uppercase"
                  style={{ color: '#ffffff40', fontFamily: 'Arial, sans-serif' }}
                >
                  Nenhuma atividade registrada.
                </p>
              ) : (
                atividades.map((a) => (
                  <div key={a.id} className="flex items-start gap-4 px-5 py-3">
                    <span
                      className="flex-shrink-0 w-8 h-8 border-2 border-[#FACC15] flex items-center justify-center text-xs"
                      style={{ backgroundColor: '#1a1400' }}
                      aria-hidden="true"
                    >
                      {ICON_MAP[a.tipo] ?? '●'}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-sm font-bold text-white leading-snug"
                        style={{ fontFamily: 'Arial, sans-serif' }}
                      >
                        {a.descricao}
                      </p>
                    </div>
                    <span
                      className="flex-shrink-0 text-xs font-bold"
                      style={{ color: '#ffffff40', fontFamily: 'Arial, sans-serif' }}
                    >
                      {a.tempo}
                    </span>
                  </div>
                ))
              )}
            </div>
          </NeoCard>
        </div>

        {/* Alertas — 1/3 */}
        <div>
          <NeoCard color="#111111" padding="none" style={{ border: '4px solid #FACC15' }}>
            <div
              className="px-5 py-4 border-b-4 border-[#FACC15]"
              style={{ backgroundColor: '#1a1a1a' }}
            >
              <h2
                className="text-sm font-black uppercase"
                style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
              >
                ALERTAS
              </h2>
            </div>

            <div className="p-4 space-y-3">
              {alertas.length === 0 ? (
                <p
                  className="text-xs font-bold uppercase text-center py-4"
                  style={{ color: '#ffffff40', fontFamily: 'Arial, sans-serif' }}
                >
                  Sem alertas ativos.
                </p>
              ) : (
                alertas.map((a) => (
                  <div
                    key={a.id}
                    className="border-2 px-3 py-2"
                    style={{
                      borderColor:     a.urgente ? '#BE123C' : '#FACC15',
                      backgroundColor: a.urgente ? '#1a0008' : '#1a1400',
                    }}
                  >
                    <p
                      className="text-xs font-bold"
                      style={{
                        color:      a.urgente ? '#fca5a5' : '#FACC15',
                        fontFamily: 'Arial, sans-serif',
                      }}
                    >
                      {a.texto}
                    </p>
                  </div>
                ))
              )}
            </div>
          </NeoCard>
        </div>
      </div>
    </div>
  )
}
