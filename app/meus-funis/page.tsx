'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { NeoButton }      from '@/components/ui/NeoButton'
import { NeoModal }       from '@/components/ui/NeoModal'
import { NeoTag }         from '@/components/ui/NeoTag'
import { LoadingState }   from '@/components/ui/LoadingState'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { useToast }       from '@/hooks/useToast'

interface Funil {
  id:           string
  slug:         string
  nicho:        string
  tipo_funil:   string
  estilo:       string
  checkout_url: string
  pixel_id:     string | null
  created_at:   string
  stripe_payment_id: string | null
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

function nicoLabel(n: string) {
  return n.replace('_', ' ').toUpperCase()
}

export default function MeusFunisPage() {
  const { toasts, toast, removeToast } = useToast()

  const [funis, setFunis]       = useState<Funil[]>([])
  const [loading, setLoading]   = useState(true)

  // Modal configurar dominio
  const [modalDominio, setModalDominio] = useState<Funil | null>(null)
  const [dominio, setDominio]           = useState('')
  const [salvandoDominio, setSalvandoDominio] = useState(false)

  // Modal regenerar copy
  const [modalRegen, setModalRegen]   = useState<Funil | null>(null)
  const [regenLoading, setRegenLoading] = useState(false)

  useEffect(() => {
    fetch('/api/usuario/funis')
      .then((r) => r.ok ? r.json() : [])
      .then(setFunis)
      .catch(() => toast.error('Erro ao carregar funis.'))
      .finally(() => setLoading(false))
  }, [])

  // ── Copiar link ────────────────────────────────────────────

  function copiarLink(slug: string) {
    const url = `${window.location.origin}/funil/${slug}`
    navigator.clipboard.writeText(url)
      .then(() => toast.success('Link copiado para a área de transferência!'))
      .catch(() => toast.error('Não foi possível copiar o link.'))
  }

  // ── Salvar domínio ─────────────────────────────────────────

  async function salvarDominio() {
    if (!modalDominio || !dominio.trim()) return
    setSalvandoDominio(true)
    try {
      const res = await fetch(`/api/usuario/funis/${modalDominio.id}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ dominio: dominio.trim() }),
      })
      if (!res.ok) throw new Error()
      toast.success('Domínio configurado com sucesso.')
      setModalDominio(null)
    } catch {
      toast.error('Erro ao salvar domínio.')
    } finally {
      setSalvandoDominio(false)
    }
  }

  // ── Regenerar copy ─────────────────────────────────────────

  async function regenerarCopy() {
    if (!modalRegen) return
    setRegenLoading(true)
    try {
      // Inicia novo checkout Stripe para regeneração
      const res = await fetch('/api/stripe/checkout', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ funil_id: modalRegen.id, modo: 'regenerar' }),
      })
      if (!res.ok) throw new Error()
      const { url } = await res.json()
      window.location.href = url
    } catch {
      toast.error('Erro ao iniciar pagamento para regeneração.')
    } finally {
      setRegenLoading(false)
    }
  }

  if (loading) return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5F1E3' }}>
      <LoadingState message="CARREGANDO FUNIS" />
    </div>
  )

  return (
    <main
      className="min-h-screen py-10 px-4"
      style={{ backgroundColor: '#F5F1E3' }}
    >
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div className="max-w-5xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1
              className="text-3xl uppercase"
              style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: '#0A0A0A' }}
            >
              MEUS FUNIS
            </h1>
            <p
              className="text-sm font-bold mt-1"
              style={{ fontFamily: 'Arial, sans-serif', color: '#0A0A0A60' }}
            >
              {funis.length} funil{funis.length !== 1 ? 's' : ''} gerado{funis.length !== 1 ? 's' : ''}
            </p>
          </div>
          <Link href="/criar">
            <NeoButton variant="primary" icon={<span aria-hidden="true">⚡</span>}>
              + NOVO FUNIL
            </NeoButton>
          </Link>
        </div>

        {/* Lista de funis */}
        {funis.length === 0 ? (
          <div
            className="border-4 border-black py-20 text-center"
            style={{ backgroundColor: '#fff', boxShadow: '8px 8px 0px 0px rgba(0,0,0,1)' }}
          >
            <p
              className="text-5xl mb-4"
              aria-hidden="true"
            >
              ⚡
            </p>
            <p
              className="text-base font-black uppercase mb-6"
              style={{ fontFamily: 'Arial Black, Arial, sans-serif', color: '#0A0A0A40' }}
            >
              Você ainda não criou nenhum funil.
            </p>
            <Link href="/criar">
              <NeoButton variant="primary" size="lg">
                CRIAR MEU PRIMEIRO FUNIL
              </NeoButton>
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {funis.map((f) => {
              const slugUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/funil/${f.slug}`
              const nc      = NICHO_COLORS[f.nicho] ?? '#0A0A0A'
              const ntc     = NICHO_TEXT[f.nicho]   ?? '#fff'

              return (
                <div
                  key={f.id}
                  className="border-4 border-black"
                  style={{ backgroundColor: '#fff', boxShadow: '8px 8px 0px 0px rgba(0,0,0,1)' }}
                >
                  {/* Faixa de cor do nicho */}
                  <div
                    className="h-2 border-b-4 border-black"
                    style={{ backgroundColor: nc }}
                  />

                  <div className="p-5 space-y-4">
                    {/* Linha 1: tags + data */}
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <NeoTag
                          text={nicoLabel(f.nicho)}
                          color={nc}
                          textColor={ntc}
                        />
                        <NeoTag text={f.tipo_funil.replace('_', ' ').toUpperCase()} color="#0A0A0A" textColor="#FACC15" />
                        <NeoTag text={f.estilo.toUpperCase()} color="#F5F1E3" textColor="#0A0A0A" />
                      </div>
                      <p
                        className="text-xs font-bold"
                        style={{ color: '#0A0A0A50', fontFamily: 'Arial, sans-serif' }}
                      >
                        {new Date(f.created_at).toLocaleDateString('pt-BR', {
                          day: '2-digit', month: '2-digit', year: 'numeric',
                        })}
                      </p>
                    </div>

                    {/* Link copiável */}
                    <div
                      className="border-2 border-black px-3 py-2 flex items-center justify-between gap-3"
                      style={{ backgroundColor: '#F5F1E3' }}
                    >
                      <p
                        className="text-xs font-bold truncate flex-1"
                        style={{ fontFamily: 'monospace', color: '#0A0A0A80' }}
                      >
                        {slugUrl}
                      </p>
                      <button
                        onClick={() => copiarLink(f.slug)}
                        className="flex-shrink-0 border-2 border-black px-3 py-1 text-[10px] font-black uppercase
                                   hover:bg-black hover:text-white transition-colors duration-100"
                        style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}
                      >
                        COPIAR
                      </button>
                    </div>

                    {/* Ações */}
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/funil/${f.slug}`} target="_blank">
                        <NeoButton variant="primary" size="sm">
                          ▶ VER FUNIL
                        </NeoButton>
                      </Link>

                      <Link href={`/meus-funis/${f.id}/analytics`}>
                        <NeoButton variant="ghost" size="sm">
                          📊 ANALYTICS
                        </NeoButton>
                      </Link>

                      <NeoButton
                        variant="ghost"
                        size="sm"
                        onClick={() => { setModalDominio(f); setDominio('') }}
                      >
                        🌐 DOMÍNIO
                      </NeoButton>

                      <NeoButton
                        variant="danger"
                        size="sm"
                        onClick={() => setModalRegen(f)}
                      >
                        ⚡ REGENERAR COPY
                      </NeoButton>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal: configurar domínio */}
      <NeoModal
        isOpen={!!modalDominio}
        onClose={() => setModalDominio(null)}
        title="CONFIGURAR DOMÍNIO"
      >
        <div className="space-y-4">
          <p className="text-sm font-bold" style={{ fontFamily: 'Arial, sans-serif' }}>
            Aponte um domínio personalizado para seu funil. Configure o DNS antes de salvar.
          </p>
          <div
            className="border-4 border-black p-4"
            style={{ backgroundColor: '#F5F1E3' }}
          >
            <p className="text-xs font-black uppercase mb-2" style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}>
              CONFIGURAÇÃO DE DNS NECESSÁRIA
            </p>
            <p className="text-xs font-bold font-mono" style={{ fontFamily: 'monospace' }}>
              CNAME → cname.funnelforge.com.br
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-black uppercase" style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}>
              DOMÍNIO
            </label>
            <input
              type="text"
              value={dominio}
              onChange={(e) => setDominio(e.target.value)}
              placeholder="meusite.com.br"
              disabled={salvandoDominio}
              className="border-4 border-black px-4 py-3 text-sm font-bold bg-white focus:outline-none disabled:opacity-60"
              style={{ fontFamily: 'Arial, sans-serif' }}
            />
          </div>
          <div className="flex gap-3">
            <NeoButton variant="ghost" fullWidth onClick={() => setModalDominio(null)}>CANCELAR</NeoButton>
            <NeoButton variant="success" fullWidth disabled={salvandoDominio || !dominio.trim()} onClick={salvarDominio}>
              {salvandoDominio ? 'SALVANDO...' : 'SALVAR'}
            </NeoButton>
          </div>
        </div>
      </NeoModal>

      {/* Modal: regenerar copy */}
      <NeoModal
        isOpen={!!modalRegen}
        onClose={() => setModalRegen(null)}
        title="REGENERAR COPY"
      >
        <div className="space-y-5">
          <div
            className="border-4 border-black p-4"
            style={{ backgroundColor: '#FEF9C3' }}
          >
            <p className="text-sm font-black uppercase mb-1" style={{ fontFamily: 'Arial Black, Arial, sans-serif' }}>
              ⚠ ATENÇÃO
            </p>
            <p className="text-sm font-bold" style={{ fontFamily: 'Arial, sans-serif' }}>
              Regenerar a copy do seu funil substitui todo o conteúdo atual e gera uma nova versão com IA.
              Esta ação requer um novo pagamento.
            </p>
          </div>
          <p className="text-sm font-bold" style={{ fontFamily: 'Arial, sans-serif', color: '#0A0A0A70' }}>
            Funil: <strong className="text-black">{modalRegen?.nicho} / {modalRegen?.tipo_funil}</strong>
          </p>
          <div className="flex gap-3">
            <NeoButton variant="ghost" fullWidth onClick={() => setModalRegen(null)}>CANCELAR</NeoButton>
            <NeoButton
              variant="success"
              fullWidth
              disabled={regenLoading}
              onClick={regenerarCopy}
              icon={<span aria-hidden="true">⚡</span>}
            >
              {regenLoading ? 'AGUARDE...' : 'CONFIRMAR E PAGAR'}
            </NeoButton>
          </div>
        </div>
      </NeoModal>
    </main>
  )
}
