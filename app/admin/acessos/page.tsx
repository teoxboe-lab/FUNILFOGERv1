'use client'

import { useEffect, useState } from 'react'
import { NeoButton }      from '@/components/ui/NeoButton'
import { NeoInput }       from '@/components/ui/NeoInput'
import { NeoSelect }      from '@/components/ui/NeoSelect'
import { NeoTag }         from '@/components/ui/NeoTag'
import { LoadingState }   from '@/components/ui/LoadingState'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { useToast }       from '@/hooks/useToast'

interface Convite {
  id:         string
  email:      string
  role:       string
  usado:      boolean
  created_at: string
  expires_at: string
}

interface RegraAcesso {
  role:        string
  descricao:   string
  permissoes:  string[]
}

const REGRAS: RegraAcesso[] = [
  {
    role:      'admin',
    descricao: 'Acesso total ao sistema. Gerencia usuários, conteúdo e configurações.',
    permissoes: ['Todos os painéis', 'CRUD completo', 'Aprovar editores', 'Aprovar vídeos', 'Financeiro', 'Configurações'],
  },
  {
    role:      'editor',
    descricao: 'Cria e gerencia vídeos na biblioteca. Acesso ao painel /editor.',
    permissoes: ['Painel /editor', 'Upload de vídeos', 'Editar próprios vídeos', 'Ver estatísticas dos próprios criativos'],
  },
  {
    role:      'user',
    descricao: 'Usuário final. Cria funis e visualiza seus analytics.',
    permissoes: ['Painel /criar', 'Painel /meus-funis', 'Ver funis próprios', 'Analytics dos próprios funis'],
  },
]

const ROLE_COLORS: Record<string, string> = {
  admin:  '#BE123C',
  editor: '#7C3AED',
  user:   '#064E3B',
}

export default function AcessosPage() {
  const { toasts, toast, removeToast } = useToast()

  const [convites, setConvites]   = useState<Convite[]>([])
  const [loading, setLoading]     = useState(true)
  const [enviando, setEnviando]   = useState(false)
  const [revogandoId, setRevogandoId] = useState<string | null>(null)

  const [form, setForm] = useState({ email: '', role: 'editor' })

  useEffect(() => {
    fetch('/api/admin/convites')
      .then((r) => r.ok ? r.json() : [])
      .then(setConvites)
      .catch(() => setConvites([]))
      .finally(() => setLoading(false))
  }, [])

  async function enviarConvite() {
    if (!form.email) { toast.warning('Informe o email.'); return }
    setEnviando(true)
    try {
      const res = await fetch('/api/admin/convites', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(form),
      })
      if (!res.ok) throw new Error()
      const novo: Convite = await res.json()
      setConvites((p) => [novo, ...p])
      toast.success(`Convite enviado para ${form.email}.`)
      setForm({ email: '', role: 'editor' })
    } catch {
      toast.error('Erro ao enviar convite.')
    } finally {
      setEnviando(false)
    }
  }

  async function revogar(id: string) {
    setRevogandoId(id)
    try {
      const res = await fetch(`/api/admin/convites/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      setConvites((p) => p.filter((c) => c.id !== id))
      toast.success('Convite revogado.')
    } catch {
      toast.error('Erro ao revogar convite.')
    } finally {
      setRevogandoId(null)
    }
  }

  if (loading) return <LoadingState message="CARREGANDO ACESSOS" />

  const pendentes = convites.filter((c) => !c.usado)
  const usados    = convites.filter((c) =>  c.usado)

  return (
    <div className="space-y-8">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <h1
        className="text-2xl uppercase"
        style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#FACC15' }}
      >
        CONTROLE DE ACESSOS
      </h1>

      {/* Formulario de convite */}
      <div
        className="border-4 border-[#FACC15] p-5 space-y-4"
        style={{ backgroundColor: '#111111', boxShadow: '6px 6px 0px 0px rgba(250,204,21,0.3)' }}
      >
        <h2
          className="text-sm font-black uppercase"
          style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
        >
          ✉ ENVIAR CONVITE
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <NeoInput
              label="EMAIL"
              type="email"
              value={form.email}
              onChange={(v) => setForm((p) => ({ ...p, email: v }))}
              placeholder="usuario@email.com"
              disabled={enviando}
            />
          </div>
          <NeoSelect
            label="ROLE"
            value={form.role}
            onChange={(v) => setForm((p) => ({ ...p, role: v }))}
            options={[
              { value: 'editor', label: 'EDITOR' },
              { value: 'admin',  label: 'ADMIN'  },
              { value: 'user',   label: 'USUÁRIO' },
            ]}
          />
        </div>
        <NeoButton variant="primary" disabled={enviando || !form.email} onClick={enviarConvite}>
          {enviando ? 'ENVIANDO...' : '✉ ENVIAR CONVITE'}
        </NeoButton>
      </div>

      {/* Convites pendentes */}
      <div>
        <div className="flex items-center gap-3 mb-4">
          <h2
            className="text-sm font-black uppercase"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
          >
            CONVITES PENDENTES
          </h2>
          <span
            className="border-2 border-[#FACC15] px-2 py-0.5 text-xs font-black"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
          >
            {pendentes.length}
          </span>
        </div>

        {pendentes.length === 0 ? (
          <p className="text-xs font-bold uppercase" style={{ color: '#ffffff30', fontFamily: 'Arial, sans-serif' }}>
            Nenhum convite pendente.
          </p>
        ) : (
          <div className="space-y-2">
            {pendentes.map((c) => (
              <div
                key={c.id}
                className="border-2 border-[#FACC15]/40 px-4 py-3 flex items-center gap-4"
                style={{ backgroundColor: '#111111' }}
              >
                <NeoTag
                  text={c.role.toUpperCase()}
                  color={ROLE_COLORS[c.role] ?? '#1a1a1a'}
                  textColor="#fff"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate" style={{ fontFamily: 'Arial, sans-serif' }}>
                    {c.email}
                  </p>
                  <p className="text-xs font-bold mt-0.5" style={{ color: '#ffffff40', fontFamily: 'Arial, sans-serif' }}>
                    Enviado: {new Date(c.created_at).toLocaleDateString('pt-BR')} ·
                    Expira: {new Date(c.expires_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                <NeoButton
                  variant="danger"
                  size="sm"
                  disabled={revogandoId === c.id}
                  onClick={() => revogar(c.id)}
                >
                  {revogandoId === c.id ? '...' : 'REVOGAR'}
                </NeoButton>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Convites usados */}
      {usados.length > 0 && (
        <div>
          <h2
            className="text-sm font-black uppercase mb-4"
            style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#ffffff40' }}
          >
            CONVITES UTILIZADOS ({usados.length})
          </h2>
          <div className="space-y-2">
            {usados.map((c) => (
              <div
                key={c.id}
                className="border border-white/10 px-4 py-3 flex items-center gap-4 opacity-50"
                style={{ backgroundColor: '#0a0a0a' }}
              >
                <NeoTag
                  text={c.role.toUpperCase()}
                  color="#1a1a1a"
                  textColor="#ffffff60"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white/60 truncate" style={{ fontFamily: 'Arial, sans-serif' }}>
                    {c.email}
                  </p>
                  <p className="text-xs font-bold mt-0.5" style={{ color: '#ffffff30', fontFamily: 'Arial, sans-serif' }}>
                    Usado em {new Date(c.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
                <span
                  className="text-xs font-black uppercase"
                  style={{ color: '#4ade80', fontFamily: 'Arial Black, Arial, sans-serif' }}
                >
                  ✓ USADO
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabela de regras de acesso por role */}
      <div>
        <h2
          className="text-sm font-black uppercase mb-4"
          style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#FACC15' }}
        >
          REGRAS DE ACESSO POR ROLE
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {REGRAS.map((r) => (
            <div
              key={r.role}
              className="border-4 border-[#FACC15] overflow-hidden"
              style={{ boxShadow: '6px 6px 0px 0px rgba(250,204,21,0.3)' }}
            >
              {/* Header */}
              <div
                className="px-4 py-3 border-b-4 border-[#FACC15]"
                style={{ backgroundColor: ROLE_COLORS[r.role] }}
              >
                <p
                  className="text-base font-black uppercase"
                  style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#fff' }}
                >
                  {r.role.toUpperCase()}
                </p>
              </div>

              {/* Body */}
              <div className="px-4 py-4 space-y-3" style={{ backgroundColor: '#111111' }}>
                <p
                  className="text-xs font-bold leading-relaxed"
                  style={{ color: '#ffffff70', fontFamily: 'Arial, sans-serif' }}
                >
                  {r.descricao}
                </p>
                <div className="space-y-1">
                  {r.permissoes.map((p) => (
                    <div key={p} className="flex items-center gap-2">
                      <span className="text-xs" style={{ color: '#FACC15' }} aria-hidden="true">▸</span>
                      <span
                        className="text-xs font-bold"
                        style={{ color: '#ffffff80', fontFamily: 'Arial, sans-serif' }}
                      >
                        {p}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
