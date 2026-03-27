'use client'

import { useEffect, useState } from 'react'
import { NeoButton }     from '@/components/ui/NeoButton'
import { NeoModal }      from '@/components/ui/NeoModal'
import { NeoInput }      from '@/components/ui/NeoInput'
import { NeoSelect }     from '@/components/ui/NeoSelect'
import { StatusBadge }   from '@/components/ui/StatusBadge'
import { LoadingState }  from '@/components/ui/LoadingState'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { useToast }      from '@/hooks/useToast'

type EditorStatus = 'ativo' | 'bloqueado' | 'pendente'

interface Editor {
  id:           string
  email:        string
  nome:         string
  status:       EditorStatus
  total_videos: number
  created_at:   string
}

const FILTRO_OPTIONS = [
  { value: 'todos',     label: 'TODOS'     },
  { value: 'ativo',     label: 'ATIVOS'    },
  { value: 'pendente',  label: 'PENDENTES' },
  { value: 'bloqueado', label: 'BLOQUEADOS'},
]

function statusParaBadge(s: EditorStatus): 'aprovado' | 'pendente' | 'bloqueado' {
  if (s === 'ativo')     return 'aprovado'
  if (s === 'bloqueado') return 'bloqueado'
  return 'pendente'
}

export default function EditoresPage() {
  const { toasts, toast, removeToast } = useToast()

  const [editores, setEditores] = useState<Editor[]>([])
  const [filtro, setFiltro]     = useState('todos')
  const [loading, setLoading]   = useState(true)
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const [modalConvite, setModalConvite] = useState(false)
  const [emailConvite, setEmailConvite] = useState('')
  const [enviando, setEnviando]         = useState(false)

  useEffect(() => {
    fetch('/api/admin/editores')
      .then((r) => r.ok ? r.json() : [])
      .then(setEditores)
      .catch(() => setEditores([]))
      .finally(() => setLoading(false))
  }, [])

  const exibidos = editores.filter((e) =>
    filtro === 'todos' ? true : e.status === filtro
  )

  const pendentes = editores.filter((e) => e.status === 'pendente').length

  async function acao(id: string, tipo: 'aprovar' | 'bloquear') {
    setLoadingId(id)
    try {
      const res = await fetch(`/api/admin/editores/${id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ action: tipo }),
      })
      if (!res.ok) throw new Error()
      setEditores((prev) =>
        prev.map((e) =>
          e.id === id
            ? { ...e, status: tipo === 'aprovar' ? 'ativo' : 'bloqueado' }
            : e
        )
      )
      toast.success(tipo === 'aprovar' ? 'Editor aprovado com sucesso.' : 'Editor bloqueado.')
    } catch {
      toast.error('Erro ao atualizar editor. Tente novamente.')
    } finally {
      setLoadingId(null)
    }
  }

  async function enviarConvite() {
    if (!emailConvite) return
    setEnviando(true)
    try {
      const res = await fetch('/api/admin/convites', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: emailConvite, role: 'editor' }),
      })
      if (!res.ok) throw new Error()
      toast.success(`Convite enviado para ${emailConvite}`)
      setEmailConvite('')
      setModalConvite(false)
    } catch {
      toast.error('Erro ao enviar convite.')
    } finally {
      setEnviando(false)
    }
  }

  if (loading) return <LoadingState message="CARREGANDO EDITORES" />

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1
          className="text-2xl uppercase"
          style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#FACC15' }}
        >
          EDITORES
        </h1>
        <NeoButton variant="primary" onClick={() => setModalConvite(true)} size="sm">
          + CONVIDAR EDITOR
        </NeoButton>
      </div>

      {/* Alerta pendentes */}
      {pendentes > 0 && (
        <div
          className="border-4 border-[#FACC15] px-5 py-3 flex items-center gap-3"
          style={{ backgroundColor: '#1a1400', boxShadow: '6px 6px 0px 0px rgba(250,204,21,0.4)' }}
        >
          <span className="text-lg" aria-hidden="true">⚠</span>
          <p
            className="text-sm font-bold uppercase"
            style={{ fontFamily: 'Arial, sans-serif', color: '#FACC15' }}
          >
            {pendentes} solicitaç{pendentes === 1 ? 'ão pendente' : 'ões pendentes'} aguardando aprovação.
          </p>
        </div>
      )}

      {/* Filtros */}
      <div className="flex gap-2 flex-wrap">
        {FILTRO_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setFiltro(opt.value)}
            className="border-4 border-[#FACC15] px-4 py-2 text-xs font-black uppercase transition-all duration-100"
            style={{
              fontFamily:      'Arial Black, Arial, sans-serif',
              backgroundColor: filtro === opt.value ? '#FACC15' : 'transparent',
              color:           filtro === opt.value ? '#0A0A0A' : '#FACC15',
              boxShadow:       filtro === opt.value ? '4px 4px 0px 0px rgba(250,204,21,0.5)' : 'none',
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Tabela de editores */}
      <div
        className="border-4 border-[#FACC15] overflow-hidden"
        style={{ boxShadow: '8px 8px 0px 0px rgba(250,204,21,0.4)' }}
      >
        {/* Head */}
        <div
          className="grid grid-cols-12 gap-4 px-5 py-3 border-b-4 border-[#FACC15]"
          style={{ backgroundColor: '#1a1a1a' }}
        >
          {['EDITOR', 'EMAIL', 'VÍDEOS', 'CADASTRO', 'STATUS', 'AÇÕES'].map((h) => (
            <p
              key={h}
              className={`text-xs font-black uppercase col-span-2 ${h === 'EDITOR' ? 'col-span-3' : ''} ${h === 'AÇÕES' ? 'col-span-2 text-right' : ''}`}
              style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
            >
              {h}
            </p>
          ))}
        </div>

        {/* Rows */}
        {exibidos.length === 0 ? (
          <p
            className="text-center py-10 text-xs font-bold uppercase"
            style={{ color: '#ffffff30', fontFamily: 'Arial, sans-serif', backgroundColor: '#0f0f0f' }}
          >
            Nenhum editor encontrado.
          </p>
        ) : (
          exibidos.map((ed, i) => (
            <div
              key={ed.id}
              className="grid grid-cols-12 gap-4 px-5 py-4 items-center border-b border-white/10"
              style={{ backgroundColor: i % 2 === 0 ? '#0f0f0f' : '#111111' }}
            >
              {/* Avatar + nome */}
              <div className="col-span-3 flex items-center gap-3 min-w-0">
                <div
                  className="flex-shrink-0 w-9 h-9 border-2 border-[#FACC15] flex items-center justify-center text-sm font-black"
                  style={{ backgroundColor: '#FACC15', color: '#0A0A0A', fontFamily: 'Arial Black, Arial, sans-serif' }}
                >
                  {ed.nome?.[0]?.toUpperCase() ?? 'E'}
                </div>
                <span
                  className="text-sm font-bold text-white truncate"
                  style={{ fontFamily: 'Arial, sans-serif' }}
                >
                  {ed.nome || '—'}
                </span>
              </div>

              {/* Email */}
              <p
                className="col-span-2 text-xs font-bold truncate"
                style={{ color: '#ffffff60', fontFamily: 'Arial, sans-serif' }}
              >
                {ed.email}
              </p>

              {/* Videos */}
              <p
                className="col-span-2 text-sm font-black text-white text-center"
                style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
              >
                {ed.total_videos}
              </p>

              {/* Data */}
              <p
                className="col-span-1 text-xs font-bold"
                style={{ color: '#ffffff60', fontFamily: 'Arial, sans-serif' }}
              >
                {new Date(ed.created_at).toLocaleDateString('pt-BR')}
              </p>

              {/* Status */}
              <div className="col-span-2 flex items-center">
                <StatusBadge status={statusParaBadge(ed.status)} />
              </div>

              {/* Ações */}
              <div className="col-span-2 flex items-center justify-end gap-2">
                {ed.status !== 'ativo' && (
                  <NeoButton
                    variant="success"
                    size="sm"
                    disabled={loadingId === ed.id}
                    onClick={() => acao(ed.id, 'aprovar')}
                  >
                    {loadingId === ed.id ? '...' : '✓'}
                  </NeoButton>
                )}
                {ed.status !== 'bloqueado' && (
                  <NeoButton
                    variant="danger"
                    size="sm"
                    disabled={loadingId === ed.id}
                    onClick={() => acao(ed.id, 'bloquear')}
                  >
                    {loadingId === ed.id ? '...' : '✕'}
                  </NeoButton>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal convite */}
      <NeoModal isOpen={modalConvite} onClose={() => setModalConvite(false)} title="CONVIDAR EDITOR">
        <div className="space-y-4">
          <p
            className="text-sm font-bold"
            style={{ fontFamily: 'Arial, sans-serif', color: '#0A0A0A' }}
          >
            Informe o email do novo editor. Ele receberá um convite por email.
          </p>
          <NeoInput
            label="EMAIL DO EDITOR"
            type="email"
            value={emailConvite}
            onChange={setEmailConvite}
            placeholder="editor@email.com"
            disabled={enviando}
          />
          <NeoButton
            variant="success"
            fullWidth
            disabled={enviando || !emailConvite}
            onClick={enviarConvite}
          >
            {enviando ? 'ENVIANDO...' : 'ENVIAR CONVITE'}
          </NeoButton>
        </div>
      </NeoModal>
    </div>
  )
}
