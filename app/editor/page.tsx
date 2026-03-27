'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type ChangeEvent,
} from 'react'
import { NeoButton }      from '@/components/ui/NeoButton'
import { NeoInput }       from '@/components/ui/NeoInput'
import { NeoSelect }      from '@/components/ui/NeoSelect'
import { NeoModal }       from '@/components/ui/NeoModal'
import { NeoTag }         from '@/components/ui/NeoTag'
import { StatusBadge }    from '@/components/ui/StatusBadge'
import { ProgressBar }    from '@/components/ui/ProgressBar'
import { LoadingState }   from '@/components/ui/LoadingState'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { useToast }       from '@/hooks/useToast'
import { useUser }        from '@/components/ui/AuthProvider'
import { createClient }   from '@/lib/supabase/client'

// ── Tipos ────────────────────────────────────────────────────

type VideoStatus = 'pendente' | 'aprovado' | 'rejeitado'

interface MeuVideo {
  id:            string
  titulo:        string
  url_video:     string
  thumbnail_url: string | null
  nicho:         string
  tipo_funil:    string
  estilo:        string
  status:        VideoStatus
  motivo_rejeicao?: string
  total_usos:    number
  created_at:    string
}

interface Stats {
  total:     number
  aprovados: number
  pendentes: number
  usos:      number
}

// ── Opcoes dos selects ───────────────────────────────────────

const NICHOS = [
  { value: '',               label: 'SELECIONE O NICHO'    },
  { value: 'emagrecimento',  label: 'EMAGRECIMENTO'        },
  { value: 'fitness',        label: 'FITNESS'              },
  { value: 'renda_extra',    label: 'RENDA EXTRA'          },
  { value: 'beleza',         label: 'BELEZA'               },
  { value: 'relacionamentos',label: 'RELACIONAMENTOS'      },
  { value: 'investimentos',  label: 'INVESTIMENTOS'        },
]

const TIPOS = [
  { value: '',             label: 'SELECIONE O TIPO'      },
  { value: 'vsl',          label: 'VSL'                   },
  { value: 'venda_direta', label: 'VENDA DIRETA'          },
  { value: 'webinar',      label: 'WEBINAR'               },
  { value: 'lancamento',   label: 'LANÇAMENTO'            },
]

const ESTILOS = [
  { value: '',           label: 'SELECIONE O ESTILO'        },
  { value: 'agressivo',  label: 'AGRESSIVO / URGÊNCIA'      },
  { value: 'dor',        label: 'FOCADO NA DOR'             },
  { value: 'autoridade', label: 'AUTORIDADE / PROVA'        },
  { value: 'emocional',  label: 'EMOCIONAL / STORY'         },
  { value: 'direto',     label: 'DIRETO AO PONTO'           },
]

const NICHO_COLORS: Record<string, string> = {
  emagrecimento:  '#064E3B',
  fitness:        '#0EA5E9',
  renda_extra:    '#7C3AED',
  beleza:         '#BE123C',
  relacionamentos:'#EA580C',
  investimentos:  '#0A0A0A',
}

const MAX_SIZE_BYTES = 500 * 1024 * 1024  // 500 MB

// ── Componente principal ─────────────────────────────────────

export default function EditorPage() {
  const { user }                    = useUser()
  const { toasts, toast, removeToast } = useToast()
  const supabase                    = createClient()

  // Stats
  const [stats, setStats]           = useState<Stats>({ total: 0, aprovados: 0, pendentes: 0, usos: 0 })
  const [videos, setVideos]         = useState<MeuVideo[]>([])
  const [loadingPage, setLoadingPage] = useState(true)

  // Upload form
  const [arquivo, setArquivo]       = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [titulo, setTitulo]         = useState('')
  const [nicho, setNicho]           = useState('')
  const [tipoFunil, setTipoFunil]   = useState('')
  const [estilo, setEstilo]         = useState('')
  const [progresso, setProgresso]   = useState(0)
  const [uploading, setUploading]   = useState(false)
  const fileRef                     = useRef<HTMLInputElement>(null)

  // Edicao de metadados
  const [editando, setEditando]     = useState<MeuVideo | null>(null)
  const [editTitulo, setEditTitulo] = useState('')
  const [editNicho, setEditNicho]   = useState('')
  const [editTipo, setEditTipo]     = useState('')
  const [editEstilo, setEditEstilo] = useState('')
  const [salvandoEdit, setSalvandoEdit] = useState(false)

  // Remocao
  const [removendoId, setRemovendoId] = useState<string | null>(null)

  // ── Carrega dados ─────────────────────────────────────────

  useEffect(() => {
    if (!user) return
    Promise.all([
      fetch('/api/editor/stats').then((r) => r.ok ? r.json() : null),
      fetch('/api/editor/videos').then((r) => r.ok ? r.json() : []),
    ])
      .then(([s, v]) => {
        if (s) setStats(s)
        setVideos(v)
      })
      .catch(() => toast.error('Erro ao carregar dados.'))
      .finally(() => setLoadingPage(false))
  }, [user])

  // ── Dropzone ──────────────────────────────────────────────

  function validarArquivo(file: File): string | null {
    const tipos = ['video/mp4', 'video/quicktime']
    if (!tipos.includes(file.type)) return 'Formato inválido. Use MP4 ou MOV.'
    if (file.size > MAX_SIZE_BYTES)  return 'Arquivo muito grande. Máximo: 500 MB.'
    return null
  }

  function aplicarArquivo(file: File) {
    const erro = validarArquivo(file)
    if (erro) { toast.error(erro); return }
    setArquivo(file)
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
  }

  const onDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) aplicarArquivo(file)
  }, [])

  const onDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const onDragLeave = useCallback(() => setIsDragging(false), [])

  function onFileInput(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) aplicarArquivo(file)
    e.target.value = ''
  }

  // ── Upload real para Supabase Storage ────────────────────

  async function handleUpload() {
    if (!arquivo || !titulo || !nicho || !tipoFunil || !estilo || !user) return

    setUploading(true)
    setProgresso(0)

    try {
      // 1. Upload para o Supabase Storage com progresso via XHR
      const ext      = arquivo.name.split('.').pop()
      const filePath = `videos/${user.id}/${Date.now()}.${ext}`

      const uploadedUrl = await uploadComProgresso(arquivo, filePath, (pct) => {
        setProgresso(pct)
      })

      if (!uploadedUrl) throw new Error('Falha no upload do arquivo.')

      setProgresso(100)

      // 2. Salva metadados via API Route
      const res = await fetch('/api/upload-video', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          titulo,
          url_video:     uploadedUrl,
          thumbnail_url: null,
          nicho,
          tipo_funil:    tipoFunil,
          estilo,
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? 'Erro ao salvar metadados.')
      }

      const novoVideo: MeuVideo = await res.json()
      setVideos((p) => [novoVideo, ...p])
      setStats((p) => ({ ...p, total: p.total + 1, pendentes: p.pendentes + 1 }))

      toast.success('Vídeo enviado para moderação com sucesso!')
      resetForm()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao enviar vídeo.'
      toast.error(msg)
    } finally {
      setUploading(false)
      setProgresso(0)
    }
  }

  async function uploadComProgresso(
    file:     File,
    path:     string,
    onPct:    (pct: number) => void,
  ): Promise<string | null> {
    return new Promise((resolve, reject) => {
      const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!
      const supabaseKey  = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      const uploadUrl    = `${supabaseUrl}/storage/v1/object/videos/${path}`

      // Recupera o token JWT atual
      supabase.auth.getSession().then(({ data: { session } }) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', uploadUrl)
        xhr.setRequestHeader('Authorization', `Bearer ${session?.access_token ?? supabaseKey}`)
        xhr.setRequestHeader('x-upsert', 'false')
        // Content-Type e definido automaticamente pelo browser para FormData ou blob

        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            onPct(Math.round((ev.loaded / ev.total) * 95))
          }
        }

        xhr.onload = () => {
          if (xhr.status === 200) {
            const publicUrl = `${supabaseUrl}/storage/v1/object/public/videos/${path}`
            resolve(publicUrl)
          } else {
            reject(new Error(`Upload falhou: ${xhr.status}`))
          }
        }

        xhr.onerror = () => reject(new Error('Erro de rede no upload.'))

        const formData = new FormData()
        formData.append('', file)
        xhr.send(formData)
      }).catch(reject)
    })
  }

  function resetForm() {
    setArquivo(null)
    setPreviewUrl(null)
    setTitulo('')
    setNicho('')
    setTipoFunil('')
    setEstilo('')
  }

  // ── Editar metadados ─────────────────────────────────────

  function abrirEdicao(v: MeuVideo) {
    setEditando(v)
    setEditTitulo(v.titulo)
    setEditNicho(v.nicho)
    setEditTipo(v.tipo_funil)
    setEditEstilo(v.estilo)
  }

  async function salvarEdicao() {
    if (!editando) return
    setSalvandoEdit(true)
    try {
      const res = await fetch(`/api/editor/videos/${editando.id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          titulo:     editTitulo,
          nicho:      editNicho,
          tipo_funil: editTipo,
          estilo:     editEstilo,
        }),
      })
      if (!res.ok) throw new Error()
      setVideos((p) =>
        p.map((v) =>
          v.id === editando.id
            ? { ...v, titulo: editTitulo, nicho: editNicho, tipo_funil: editTipo, estilo: editEstilo }
            : v
        )
      )
      toast.success('Metadados atualizados.')
      setEditando(null)
    } catch {
      toast.error('Erro ao atualizar metadados.')
    } finally {
      setSalvandoEdit(false)
    }
  }

  // ── Remover video ────────────────────────────────────────

  async function removerVideo(id: string) {
    if (!window.confirm('Tem certeza que deseja remover este vídeo?')) return
    setRemovendoId(id)
    try {
      const res = await fetch(`/api/editor/videos/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      setVideos((p) => p.filter((v) => v.id !== id))
      setStats((p) => ({ ...p, total: Math.max(0, p.total - 1) }))
      toast.success('Vídeo removido.')
    } catch {
      toast.error('Erro ao remover vídeo.')
    } finally {
      setRemovendoId(null)
    }
  }

  // ── Derivados ────────────────────────────────────────────

  const formValido =
    !!arquivo && titulo.trim() !== '' && !!nicho && !!tipoFunil && !!estilo && !uploading

  if (loadingPage) return <LoadingState message="CARREGANDO PAINEL" />

  // ── Render ───────────────────────────────────────────────

  return (
    <div className="space-y-10">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* ── STATS ──────────────────────────────────────── */}
      <section>
        <h1
          className="text-2xl uppercase mb-5"
          style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#0A0A0A' }}
        >
          MEU PAINEL
        </h1>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'TOTAL ENVIADOS', value: stats.total,     color: '#0A0A0A', tc: '#FACC15' },
            { label: 'APROVADOS',      value: stats.aprovados, color: '#064E3B', tc: '#fff'    },
            { label: 'EM MODERAÇÃO',   value: stats.pendentes, color: '#FACC15', tc: '#0A0A0A' },
            { label: 'FUNIS QUE USAM', value: stats.usos,      color: '#BE123C', tc: '#fff'    },
          ].map((c) => (
            <div
              key={c.label}
              className="border-4 border-black p-5"
              style={{ backgroundColor: c.color, boxShadow: '8px 8px 0px 0px rgba(0,0,0,1)' }}
            >
              <p
                className="text-xs font-black uppercase mb-2 opacity-70"
                style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: c.tc }}
              >
                {c.label}
              </p>
              <p
                className="text-4xl font-black"
                style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: c.tc }}
              >
                {c.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── UPLOAD ─────────────────────────────────────── */}
      <section>
        <h2
          className="text-xl uppercase mb-5"
          style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#0A0A0A' }}
        >
          ENVIAR NOVO VÍDEO
        </h2>

        {/* Aviso moderacao */}
        <div
          className="border-4 border-black p-4 mb-6 flex items-start gap-3"
          style={{ backgroundColor: '#FACC15', boxShadow: '6px 6px 0px 0px rgba(0,0,0,1)' }}
        >
          <span className="text-xl flex-shrink-0" aria-hidden="true">⚠</span>
          <p
            className="text-sm font-bold uppercase"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#0A0A0A' }}
          >
            Seu vídeo será revisado pelo administrador antes de aparecer na biblioteca.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Dropzone + preview */}
          <div className="space-y-4">
            {/* Dropzone */}
            <div
              onDrop={onDrop}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onClick={() => !arquivo && fileRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !arquivo) fileRef.current?.click() }}
              aria-label="Área de upload de vídeo"
              className="border-4 border-black flex flex-col items-center justify-center gap-3 transition-all duration-100 cursor-pointer select-none"
              style={{
                borderStyle:     'dashed',
                minHeight:       '200px',
                backgroundColor: isDragging ? '#FACC1520' : '#fff',
                boxShadow:       isDragging ? 'none' : '6px 6px 0px 0px rgba(0,0,0,1)',
                transform:       isDragging ? 'translate(2px,2px)' : undefined,
              }}
            >
              <input
                ref={fileRef}
                type="file"
                accept="video/mp4,video/quicktime"
                className="hidden"
                onChange={onFileInput}
              />

              {arquivo ? (
                <>
                  <span className="text-3xl" aria-hidden="true">✓</span>
                  <p
                    className="text-sm font-black uppercase text-center px-4"
                    style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#064E3B' }}
                  >
                    {arquivo.name}
                  </p>
                  <p
                    className="text-xs font-bold"
                    style={{ color: '#0A0A0A60', fontFamily: 'Arial, sans-serif' }}
                  >
                    {(arquivo.size / (1024 * 1024)).toFixed(1)} MB
                  </p>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); resetForm() }}
                    className="border-2 border-black px-3 py-1 text-xs font-black uppercase hover:bg-black hover:text-white transition-colors"
                    style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
                  >
                    TROCAR ARQUIVO
                  </button>
                </>
              ) : (
                <>
                  <span
                    className="text-5xl font-black"
                    style={{ color: isDragging ? '#064E3B' : '#0A0A0A40' }}
                    aria-hidden="true"
                  >
                    ▲
                  </span>
                  <p
                    className="text-sm font-black uppercase text-center px-6"
                    style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#0A0A0A' }}
                  >
                    {isDragging ? 'SOLTE O ARQUIVO AQUI' : 'ARRASTE OU CLIQUE PARA SELECIONAR'}
                  </p>
                  <p
                    className="text-xs font-bold"
                    style={{ color: '#0A0A0A50', fontFamily: 'Arial, sans-serif' }}
                  >
                    MP4 ou MOV · Máximo 500 MB
                  </p>
                </>
              )}
            </div>

            {/* Preview do video */}
            {previewUrl && (
              <div
                className="border-4 border-black overflow-hidden"
                style={{ boxShadow: '6px 6px 0px 0px rgba(0,0,0,1)' }}
              >
                <div
                  className="border-b-4 border-black px-3 py-2"
                  style={{ backgroundColor: '#0A0A0A' }}
                >
                  <p
                    className="text-xs font-black uppercase"
                    style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
                  >
                    PREVIEW
                  </p>
                </div>
                <video
                  src={previewUrl}
                  controls
                  className="w-full"
                  style={{ maxHeight: '240px', backgroundColor: '#000' }}
                >
                  Seu browser não suporta preview de vídeo.
                </video>
              </div>
            )}

            {/* Barra de progresso do upload */}
            {uploading && (
              <div className="space-y-2">
                <ProgressBar
                  value={progresso}
                  max={100}
                  color={progresso === 100 ? '#064E3B' : '#FACC15'}
                  showLabel
                />
                <p
                  className="text-xs font-bold uppercase text-center"
                  style={{ fontFamily: 'Arial, sans-serif', color: '#0A0A0A60' }}
                >
                  {progresso < 95
                    ? `ENVIANDO... ${progresso}%`
                    : progresso < 100
                    ? 'FINALIZANDO...'
                    : 'CONCLUÍDO!'}
                </p>
              </div>
            )}
          </div>

          {/* Campos do formulario */}
          <div className="space-y-4">
            <NeoInput
              label="TÍTULO DO VÍDEO *"
              value={titulo}
              onChange={setTitulo}
              placeholder="Ex: VSL Emagrecimento 2025 - Versão Agressiva"
              disabled={uploading}
            />
            <NeoSelect
              label="NICHO *"
              value={nicho}
              onChange={setNicho}
              options={NICHOS}
              disabled={uploading}
            />
            <NeoSelect
              label="TIPO DE FUNIL *"
              value={tipoFunil}
              onChange={setTipoFunil}
              options={TIPOS}
              disabled={uploading}
            />
            <NeoSelect
              label="ESTILO DA COPY *"
              value={estilo}
              onChange={setEstilo}
              options={ESTILOS}
              disabled={uploading}
            />

            <NeoButton
              variant="primary"
              size="xl"
              fullWidth
              disabled={!formValido}
              onClick={handleUpload}
            >
              {uploading
                ? `ENVIANDO ${progresso}%...`
                : 'ENVIAR PARA MODERAÇÃO'}
            </NeoButton>

            {!formValido && !uploading && (
              <p
                className="text-xs font-bold uppercase text-center"
                style={{ fontFamily: 'Arial, sans-serif', color: '#0A0A0A50' }}
              >
                Preencha todos os campos e selecione um arquivo.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ── MEUS VIDEOS ────────────────────────────────── */}
      <section>
        <div className="flex items-center gap-4 mb-5">
          <h2
            className="text-xl uppercase"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#0A0A0A' }}
          >
            MEUS VÍDEOS
          </h2>
          <span
            className="border-2 border-black px-2 py-0.5 text-xs font-black"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', backgroundColor: '#0A0A0A', color: '#FACC15' }}
          >
            {videos.length}
          </span>
        </div>

        {videos.length === 0 ? (
          <div
            className="border-4 border-black py-16 text-center"
            style={{ backgroundColor: '#fff', boxShadow: '6px 6px 0px 0px rgba(0,0,0,1)' }}
          >
            <p
              className="text-sm font-bold uppercase"
              style={{ fontFamily: 'Arial, sans-serif', color: '#0A0A0A40' }}
            >
              Você ainda não enviou nenhum vídeo. Faça seu primeiro upload acima!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {videos.map((v) => (
              <VideoCard
                key={v.id}
                video={v}
                onEdit={abrirEdicao}
                onRemove={removerVideo}
                removendo={removendoId === v.id}
              />
            ))}
          </div>
        )}
      </section>

      {/* ── MODAL EDICAO ──────────────────────────────── */}
      <NeoModal
        isOpen={!!editando}
        onClose={() => setEditando(null)}
        title="EDITAR METADADOS"
      >
        <div className="space-y-4">
          <NeoInput   label="TÍTULO"  value={editTitulo} onChange={setEditTitulo} disabled={salvandoEdit} />
          <NeoSelect  label="NICHO"   value={editNicho}  onChange={setEditNicho}  options={NICHOS.slice(1)}   disabled={salvandoEdit} />
          <NeoSelect  label="TIPO"    value={editTipo}   onChange={setEditTipo}   options={TIPOS.slice(1)}    disabled={salvandoEdit} />
          <NeoSelect  label="ESTILO"  value={editEstilo} onChange={setEditEstilo} options={ESTILOS.slice(1)}  disabled={salvandoEdit} />
          <p
            className="text-xs font-bold uppercase"
            style={{ fontFamily: 'Arial, sans-serif', color: '#BE123C' }}
          >
            ⚠ Editar metadados volta o vídeo para moderação se estiver aprovado.
          </p>
          <div className="flex gap-3">
            <NeoButton variant="ghost"   fullWidth onClick={() => setEditando(null)}>CANCELAR</NeoButton>
            <NeoButton variant="success" fullWidth disabled={salvandoEdit} onClick={salvarEdicao}>
              {salvandoEdit ? 'SALVANDO...' : 'SALVAR'}
            </NeoButton>
          </div>
        </div>
      </NeoModal>
    </div>
  )
}

// ── Sub-componente: card de video ────────────────────────────

interface VideoCardProps {
  video:    MeuVideo
  onEdit:   (v: MeuVideo) => void
  onRemove: (id: string) => void
  removendo: boolean
}

function VideoCard({ video: v, onEdit, onRemove, removendo }: VideoCardProps) {
  const [showPlayer, setShowPlayer] = useState(false)

  return (
    <div
      className="border-4 border-black flex flex-col"
      style={{ backgroundColor: '#fff', boxShadow: '6px 6px 0px 0px rgba(0,0,0,1)' }}
    >
      {/* Thumbnail / player */}
      <div
        className="relative border-b-4 border-black overflow-hidden bg-black"
        style={{ aspectRatio: '16/9' }}
      >
        {showPlayer ? (
          <video
            src={v.url_video}
            controls
            autoPlay
            className="w-full h-full object-contain"
          />
        ) : (
          <>
            {v.thumbnail_url ? (
              <img src={v.thumbnail_url} alt={v.titulo} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-5xl opacity-20 text-white" aria-hidden="true">▶</span>
              </div>
            )}
            {/* Botao play */}
            <button
              onClick={() => setShowPlayer(true)}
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
            </button>
          </>
        )}

        {/* Badge status no canto */}
        <div className="absolute top-2 left-2">
          <StatusBadge status={v.status as 'aprovado' | 'pendente' | 'rejeitado'} />
        </div>

        {/* Total usos */}
        {v.total_usos > 0 && (
          <div
            className="absolute top-2 right-2 border-2 border-black px-2 py-0.5"
            style={{ backgroundColor: '#FACC15' }}
          >
            <span
              className="text-[10px] font-black"
              style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#0A0A0A' }}
            >
              {v.total_usos}× usado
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
          {v.titulo}
        </p>

        <div className="flex flex-wrap gap-1.5">
          <NeoTag text={v.nicho.replace('_', ' ')} color={NICHO_COLORS[v.nicho] ?? '#0A0A0A'} textColor="#fff" />
          <NeoTag text={v.tipo_funil.replace('_', ' ')} color="#0A0A0A" textColor="#FACC15" />
          <NeoTag text={v.estilo} color="#F5F1E3" textColor="#0A0A0A" />
        </div>

        {/* Motivo de rejeicao */}
        {v.status === 'rejeitado' && v.motivo_rejeicao && (
          <div
            className="border-2 border-[#BE123C] px-3 py-2"
            style={{ backgroundColor: '#fff0f3' }}
          >
            <p
              className="text-xs font-black uppercase mb-1"
              style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#BE123C' }}
            >
              MOTIVO DA REJEIÇÃO:
            </p>
            <p
              className="text-xs font-bold leading-relaxed"
              style={{ fontFamily: 'Arial, sans-serif', color: '#BE123C' }}
            >
              {v.motivo_rejeicao}
            </p>
          </div>
        )}

        {/* Data */}
        <p
          className="text-xs font-bold"
          style={{ color: '#0A0A0A40', fontFamily: 'Arial, sans-serif' }}
        >
          Enviado em {new Date(v.created_at).toLocaleDateString('pt-BR')}
        </p>

        {/* Ações */}
        <div className="flex gap-2 mt-auto pt-2 border-t-2 border-black/10">
          <NeoButton
            variant="ghost"
            size="sm"
            fullWidth
            onClick={() => onEdit(v)}
          >
            ✎ EDITAR
          </NeoButton>
          <NeoButton
            variant="danger"
            size="sm"
            fullWidth
            disabled={removendo}
            onClick={() => onRemove(v.id)}
          >
            {removendo ? '...' : '✕ REMOVER'}
          </NeoButton>
        </div>
      </div>
    </div>
  )
}
