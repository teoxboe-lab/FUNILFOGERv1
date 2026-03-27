'use client'

import { useEffect, useState } from 'react'
import { NeoSelect }    from '@/components/ui/NeoSelect'
import { NeoTag }       from '@/components/ui/NeoTag'
import { LoadingState } from '@/components/ui/LoadingState'

interface Criativo {
  id:            string
  titulo:        string
  url_video:     string
  thumbnail_url: string | null
  nicho:         string
  tipo_funil:    string
  estilo:        string
  total_usos:    number
}

const NICHO_COLORS: Record<string, string> = {
  emagrecimento:  '#EA580C',
  fitness:        '#064E3B',
  renda_extra:    '#FACC15',
  beleza:         '#DB2777',
  relacionamentos:'#7C3AED',
  investimentos:  '#0369A1',
}

const NICHO_TEXT: Record<string, string> = {
  renda_extra: '#0A0A0A',
}

function makeOpts(label: string, arr: string[]) {
  return [
    { value: 'todos', label },
    ...arr.map((v) => ({ value: v, label: v.toUpperCase().replace('_', ' ') })),
  ]
}

const NICHOS  = ['emagrecimento','fitness','renda_extra','beleza','relacionamentos','investimentos']
const TIPOS   = ['vsl','venda_direta','webinar','lancamento']
const ESTILOS = ['agressivo','dor','autoridade','emocional','direto']

export interface BibliotecaViewerProps {
  nichoSelecionado?: string  // pré-filtra pelo nicho do wizard
}

export function BibliotecaViewer({ nichoSelecionado }: BibliotecaViewerProps) {
  const [criativos, setCriativos] = useState<Criativo[]>([])
  const [loading, setLoading]     = useState(true)
  const [playingId, setPlayingId] = useState<string | null>(null)

  const [filtroNicho,  setFiltroNicho]  = useState(nichoSelecionado ?? 'todos')
  const [filtroTipo,   setFiltroTipo]   = useState('todos')
  const [filtroEstilo, setFiltroEstilo] = useState('todos')

  useEffect(() => {
    fetch('/api/biblioteca')
      .then((r) => r.ok ? r.json() : [])
      .then(setCriativos)
      .catch(() => setCriativos([]))
      .finally(() => setLoading(false))
  }, [])

  const exibidos = criativos.filter((c) => {
    const okNicho  = filtroNicho  === 'todos' || c.nicho      === filtroNicho
    const okTipo   = filtroTipo   === 'todos' || c.tipo_funil === filtroTipo
    const okEstilo = filtroEstilo === 'todos' || c.estilo      === filtroEstilo
    return okNicho && okTipo && okEstilo
  })

  if (loading) return <LoadingState message="CARREGANDO BIBLIOTECA" />

  return (
    <div className="space-y-5">

      {/* Aviso da IA */}
      <div
        className="border-4 border-black px-5 py-4 flex items-start gap-3"
        style={{
          backgroundColor: '#FACC15',
          boxShadow:        '6px 6px 0px 0px rgba(0,0,0,1)',
        }}
      >
        <span className="text-xl flex-shrink-0" aria-hidden="true">🤖</span>
        <div>
          <p
            className="text-sm font-black uppercase"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#0A0A0A' }}
          >
            A IA ESCOLHE O MELHOR VÍDEO AUTOMATICAMENTE
          </p>
          <p
            className="text-xs font-bold mt-0.5"
            style={{ fontFamily: 'Arial, sans-serif', color: '#0A0A0A70' }}
          >
            O Claude analisa o nicho, tipo e estilo para selecionar o criativo com maior potencial de conversão.
            Você pode explorar a biblioteca abaixo para referência.
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <NeoSelect
          label="NICHO"
          value={filtroNicho}
          onChange={setFiltroNicho}
          options={makeOpts('TODOS OS NICHOS', NICHOS)}
        />
        <NeoSelect
          label="TIPO"
          value={filtroTipo}
          onChange={setFiltroTipo}
          options={makeOpts('TODOS OS TIPOS', TIPOS)}
        />
        <NeoSelect
          label="ESTILO"
          value={filtroEstilo}
          onChange={setFiltroEstilo}
          options={makeOpts('TODOS OS ESTILOS', ESTILOS)}
        />
      </div>

      {/* Contador */}
      <p
        className="text-xs font-bold uppercase"
        style={{ color: '#0A0A0A50', fontFamily: 'Arial, sans-serif' }}
      >
        {exibidos.length} vídeo{exibidos.length !== 1 ? 's' : ''} disponíve{exibidos.length !== 1 ? 'is' : 'l'}
      </p>

      {/* Grid */}
      {exibidos.length === 0 ? (
        <div
          className="border-4 border-black py-14 text-center"
          style={{ backgroundColor: '#fff', boxShadow: '6px 6px 0px 0px rgba(0,0,0,1)' }}
        >
          <p
            className="text-sm font-bold uppercase"
            style={{ color: '#0A0A0A40', fontFamily: 'Arial, sans-serif' }}
          >
            Nenhum vídeo encontrado com esses filtros.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {exibidos.map((c) => {
            const nc  = NICHO_COLORS[c.nicho] ?? '#0A0A0A'
            const ntc = NICHO_TEXT[c.nicho]   ?? '#fff'
            const playing = playingId === c.id

            return (
              <div
                key={c.id}
                className="border-4 border-black flex flex-col"
                style={{ backgroundColor: '#fff', boxShadow: '6px 6px 0px 0px rgba(0,0,0,1)' }}
              >
                {/* Thumbnail / player */}
                <div
                  className="relative border-b-4 border-black bg-black overflow-hidden"
                  style={{ aspectRatio: '16/9' }}
                >
                  {playing ? (
                    /* controlsList="nodownload" impede o botao de download nativo */
                    <video
                      src={c.url_video}
                      controls
                      autoPlay
                      controlsList="nodownload"
                      onContextMenu={(e) => e.preventDefault()}
                      className="w-full h-full object-contain"
                      aria-label={`Assistir: ${c.titulo}`}
                    />
                  ) : (
                    <>
                      {c.thumbnail_url ? (
                        <img
                          src={c.thumbnail_url}
                          alt={c.titulo}
                          className="w-full h-full object-cover"
                          draggable={false}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="text-5xl opacity-20 text-white" aria-hidden="true">▶</span>
                        </div>
                      )}

                      {/* Botão play */}
                      <button
                        onClick={() => setPlayingId(c.id)}
                        className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
                        style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}
                        aria-label={`Assistir: ${c.titulo}`}
                      >
                        <span
                          className="border-4 border-[#FACC15] w-14 h-14 flex items-center justify-center text-xl"
                          style={{ backgroundColor: '#FACC15', color: '#0A0A0A' }}
                          aria-hidden="true"
                        >
                          ▶
                        </span>
                      </button>
                    </>
                  )}

                  {/* Fechar player */}
                  {playing && (
                    <button
                      onClick={() => setPlayingId(null)}
                      className="absolute top-2 right-2 border-2 border-[#FACC15] w-7 h-7 flex items-center justify-center text-xs font-black z-10"
                      style={{ backgroundColor: '#0A0A0A', color: '#FACC15', fontFamily: 'Arial Black, Arial, sans-serif' }}
                      aria-label="Fechar player"
                    >
                      ✕
                    </button>
                  )}

                  {/* Badge de usos */}
                  {c.total_usos > 0 && (
                    <div
                      className="absolute bottom-2 right-2 border-2 border-black px-2 py-0.5"
                      style={{ backgroundColor: '#FACC15' }}
                      aria-label={`Usado em ${c.total_usos} funis`}
                    >
                      <span
                        className="text-[10px] font-black"
                        style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#0A0A0A' }}
                      >
                        {c.total_usos}× usado
                      </span>
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <p
                    className="text-sm font-black leading-tight"
                    style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#0A0A0A' }}
                  >
                    {c.titulo}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-auto">
                    <NeoTag text={c.nicho.replace('_', ' ')} color={nc} textColor={ntc} />
                    <NeoTag text={c.tipo_funil.replace('_', ' ')} color="#0A0A0A" textColor="#FACC15" />
                    <NeoTag text={c.estilo} color="#F5F1E3" textColor="#0A0A0A" />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
