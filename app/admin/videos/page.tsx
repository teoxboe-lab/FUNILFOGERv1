'use client'

import { useEffect, useState } from 'react'
import { NeoButton }      from '@/components/ui/NeoButton'
import { NeoModal }       from '@/components/ui/NeoModal'
import { NeoInput }       from '@/components/ui/NeoInput'
import { NeoSelect }      from '@/components/ui/NeoSelect'
import { NeoTag }         from '@/components/ui/NeoTag'
import { StatusBadge }    from '@/components/ui/StatusBadge'
import { LoadingState }   from '@/components/ui/LoadingState'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { useToast }       from '@/hooks/useToast'

type VideoStatus = 'pendente' | 'aprovado' | 'rejeitado'

interface Video {
  id:            string
  titulo:        string
  url_video:     string
  thumbnail_url: string | null
  nicho:         string
  tipo_funil:    string
  estilo:        string
  status:        VideoStatus
  editor_nome:   string
  editor_id:     string
  created_at:    string
}

const NICHO_COLORS: Record<string, string> = {
  emagrecimento: '#064E3B',
  fitness:       '#0EA5E9',
  renda_extra:   '#7C3AED',
  beleza:        '#BE123C',
  relacionamentos:'#EA580C',
  investimentos: '#0A0A0A',
}

const FILTRO_STATUS = [
  { value: 'todos',     label: 'TODOS'     },
  { value: 'pendente',  label: 'PENDENTES' },
  { value: 'aprovado',  label: 'APROVADOS' },
  { value: 'rejeitado', label: 'REJEITADOS'},
]

export default function VideosPage() {
  const { toasts, toast, removeToast } = useToast()

  const [videos, setVideos]           = useState<Video[]>([])
  const [filtroStatus, setFiltroStatus] = useState('pendente')
  const [filtroNicho, setFiltroNicho] = useState('todos')
  const [loading, setLoading]         = useState(true)
  const [loadingId, setLoadingId]     = useState<string | null>(null)

  // Modal rejeicao
  const [modalRejeicao, setModalRejeicao] = useState<Video | null>(null)
  const [motivoRejeicao, setMotivoRejeicao] = useState('')

  useEffect(() => {
    fetch('/api/admin/videos')
      .then((r) => r.ok ? r.json() : [])
      .then(setVideos)
      .catch(() => setVideos([]))
      .finally(() => setLoading(false))
  }, [])

  const exibidos = videos.filter((v) => {
    const matchStatus = filtroStatus === 'todos' || v.status === filtroStatus
    const matchNicho  = filtroNicho  === 'todos' || v.nicho  === filtroNicho
    return matchStatus && matchNicho
  })

  async function aprovar(id: string) {
    setLoadingId(id)
    try {
      const res = await fetch(`/api/admin/videos/${id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ action: 'aprovar' }),
      })
      if (!res.ok) throw new Error()
      setVideos((p) => p.map((v) => v.id === id ? { ...v, status: 'aprovado' } : v))
      toast.success('Vídeo aprovado com sucesso.')
    } catch {
      toast.error('Erro ao aprovar vídeo.')
    } finally {
      setLoadingId(null)
    }
  }

  async function rejeitar() {
    if (!modalRejeicao) return
    setLoadingId(modalRejeicao.id)
    try {
      const res = await fetch(`/api/admin/videos/${modalRejeicao.id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ action: 'rejeitar', motivo: motivoRejeicao }),
      })
      if (!res.ok) throw new Error()
      setVideos((p) => p.map((v) => v.id === modalRejeicao.id ? { ...v, status: 'rejeitado' } : v))
      toast.warning(`Vídeo rejeitado.`)
      setModalRejeicao(null)
      setMotivoRejeicao('')
    } catch {
      toast.error('Erro ao rejeitar vídeo.')
    } finally {
      setLoadingId(null)
    }
  }

  if (loading) return <LoadingState message="CARREGANDO VÍDEOS" />

  const nichoOptions = [
    { value: 'todos',           label: 'TODOS OS NICHOS'  },
    { value: 'emagrecimento',   label: 'EMAGRECIMENTO'    },
    { value: 'fitness',         label: 'FITNESS'          },
    { value: 'renda_extra',     label: 'RENDA EXTRA'      },
    { value: 'beleza',          label: 'BELEZA'           },
    { value: 'relacionamentos', label: 'RELACIONAMENTOS'  },
    { value: 'investimentos',   label: 'INVESTIMENTOS'    },
  ]

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <h1
        className="text-2xl uppercase"
        style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#FACC15' }}
      >
        VÍDEOS DA BIBLIOTECA
      </h1>

      {/* Filtros */}
      <div className="flex flex-wrap gap-4 items-end">
        <div className="flex gap-2 flex-wrap">
          {FILTRO_STATUS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFiltroStatus(f.value)}
              className="border-4 border-[#FACC15] px-4 py-2 text-xs font-black uppercase transition-all duration-100"
              style={{
                fontFamily:      'Arial Black, Arial, sans-serif',
                backgroundColor: filtroStatus === f.value ? '#FACC15' : 'transparent',
                color:           filtroStatus === f.value ? '#0A0A0A' : '#FACC15',
                boxShadow:       filtroStatus === f.value ? '4px 4px 0px 0px rgba(250,204,21,0.5)' : 'none',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="w-48">
          <NeoSelect
            value={filtroNicho}
            onChange={setFiltroNicho}
            options={nichoOptions}
          />
        </div>
      </div>

      {/* Contador */}
      <p
        className="text-xs font-bold uppercase"
        style={{ color: '#ffffff40', fontFamily: 'Arial, sans-serif' }}
      >
        {exibidos.length} vídeo{exibidos.length !== 1 ? 's' : ''} encontrado{exibidos.length !== 1 ? 's' : ''}
      </p>

      {/* Grid de cards */}
      {exibidos.length === 0 ? (
        <div
          className="border-4 border-[#FACC15] py-16 text-center"
          style={{ backgroundColor: '#0f0f0f' }}
        >
          <p
            className="text-sm font-bold uppercase"
            style={{ color: '#ffffff30', fontFamily: 'Arial, sans-serif' }}
          >
            Nenhum vídeo encontrado com esses filtros.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {exibidos.map((v) => (
            <div
              key={v.id}
              className="border-4 border-[#FACC15] flex flex-col"
              style={{ backgroundColor: '#111111', boxShadow: '6px 6px 0px 0px rgba(250,204,21,0.3)' }}
            >
              {/* Thumbnail */}
              <div
                className="relative border-b-4 border-[#FACC15] overflow-hidden"
                style={{ aspectRatio: '16/9', backgroundColor: '#1a1a1a' }}
              >
                {v.thumbnail_url ? (
                  <img
                    src={v.thumbnail_url}
                    alt={v.titulo}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-4xl opacity-30" aria-hidden="true">▶</span>
                  </div>
                )}

                {/* Link para abrir video */}
                <a
                  href={v.url_video}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
                  style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
                  aria-label={`Assistir ${v.titulo}`}
                >
                  <span
                    className="border-4 border-[#FACC15] w-14 h-14 flex items-center justify-center text-xl"
                    style={{ backgroundColor: '#FACC15', color: '#0A0A0A' }}
                  >
                    ▶
                  </span>
                </a>

                {/* Badge status */}
                <div className="absolute top-2 right-2">
                  <StatusBadge status={v.status as 'aprovado' | 'pendente' | 'rejeitado'} />
                </div>
              </div>

              {/* Info */}
              <div className="p-4 flex-1 flex flex-col gap-3">
                <p
                  className="text-sm font-black text-white leading-tight"
                  style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
                >
                  {v.titulo}
                </p>

                <div className="flex flex-wrap gap-2">
                  <NeoTag
                    text={v.nicho}
                    color={NICHO_COLORS[v.nicho] ?? '#0A0A0A'}
                    textColor="#fff"
                  />
                  <NeoTag text={v.tipo_funil} color="#1a1a1a" textColor="#FACC15" />
                  <NeoTag text={v.estilo}     color="#1a1a1a" textColor="#ffffff" />
                </div>

                <p
                  className="text-xs font-bold"
                  style={{ color: '#ffffff50', fontFamily: 'Arial, sans-serif' }}
                >
                  Editor: {v.editor_nome}
                </p>

                {/* Ações */}
                {v.status === 'pendente' && (
                  <div className="flex gap-2 mt-auto pt-2 border-t border-white/10">
                    <NeoButton
                      variant="success"
                      size="sm"
                      fullWidth
                      disabled={loadingId === v.id}
                      onClick={() => aprovar(v.id)}
                    >
                      {loadingId === v.id ? '...' : '✓ APROVAR'}
                    </NeoButton>
                    <NeoButton
                      variant="danger"
                      size="sm"
                      fullWidth
                      disabled={loadingId === v.id}
                      onClick={() => { setModalRejeicao(v); setMotivoRejeicao('') }}
                    >
                      ✕ REJEITAR
                    </NeoButton>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal rejeição */}
      <NeoModal
        isOpen={!!modalRejeicao}
        onClose={() => setModalRejeicao(null)}
        title="REJEITAR VÍDEO"
      >
        <div className="space-y-4">
          <p className="text-sm font-bold" style={{ fontFamily: 'Arial, sans-serif' }}>
            Informe o motivo da rejeição. O editor será notificado.
          </p>
          <NeoInput
            label="MOTIVO DA REJEIÇÃO"
            value={motivoRejeicao}
            onChange={setMotivoRejeicao}
            placeholder="Ex: qualidade de audio insuficiente..."
            disabled={!!loadingId}
          />
          <div className="flex gap-3">
            <NeoButton variant="ghost" fullWidth onClick={() => setModalRejeicao(null)}>
              CANCELAR
            </NeoButton>
            <NeoButton
              variant="danger"
              fullWidth
              disabled={!!loadingId}
              onClick={rejeitar}
            >
              {loadingId ? 'REJEITANDO...' : 'CONFIRMAR REJEIÇÃO'}
            </NeoButton>
          </div>
        </div>
      </NeoModal>
    </div>
  )
}
