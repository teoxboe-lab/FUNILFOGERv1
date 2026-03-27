'use client'

import React, { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

// ── Tipos ──────────────────────────────────────────────────────

interface FunilInfo {
  id:      string
  slug:    string
  dominio: string | null
}

type Estado = 'sem_dominio' | 'configurando' | 'verificando' | 'ativo'

interface StatusDominio {
  dns_verificado: boolean
  ssl_ativo:      boolean
  cname_atual:    string | null
  status:         string
  instrucoes:     string
}

// ── Constantes ─────────────────────────────────────────────────

const CNAME_ALVO      = 'cname.funnelforge.com.br'
const APP_BASE        = process.env.NEXT_PUBLIC_APP_URL ?? 'https://funnelforge.com.br'

// ── Componente ─────────────────────────────────────────────────

export default function DominioPagina() {
  const params = useParams()
  const router = useRouter()
  const funilId = params.id as string

  const [funil,      setFunil]      = useState<FunilInfo | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [estado,     setEstado]     = useState<Estado>('sem_dominio')
  const [input,      setInput]      = useState('')
  const [salvando,   setSalvando]   = useState(false)
  const [verificando,setVerificando]= useState(false)
  const [statusDns,  setStatusDns]  = useState<StatusDominio | null>(null)
  const [erro,       setErro]       = useState('')
  const [copiado,    setCopiado]    = useState(false)

  // ── Carrega dados do funil ─────────────────────────────────

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/usuario/funis/${funilId}`)
        if (res.status === 401) { router.replace('/login'); return }
        if (!res.ok)            { router.replace('/meus-funis'); return }
        const data = await res.json()
        const f    = data.funil as FunilInfo
        setFunil(f)
        if (f.dominio) {
          setInput(f.dominio)
          // Verifica status atual
          await verificarStatus(f.dominio)
        }
      } catch {
        setErro('Erro ao carregar dados do funil.')
      } finally {
        setCarregando(false)
      }
    }
    load()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [funilId])

  // ── Verificação de status DNS/SSL ──────────────────────────

  const verificarStatus = useCallback(async (dominio: string) => {
    setVerificando(true)
    setErro('')
    try {
      const qs   = new URLSearchParams({ dominio, funil_id: funilId })
      const res  = await fetch(`/api/admin/dominio?${qs}`)
      const data = await res.json() as StatusDominio & { error?: string }

      if (data.error) {
        setErro(data.error)
        return
      }

      setStatusDns(data)

      if (data.dns_verificado && data.ssl_ativo) {
        setEstado('ativo')
      } else if (data.dns_verificado || data.status !== 'pendente') {
        setEstado('verificando')
      } else {
        setEstado('configurando')
      }
    } catch {
      setErro('Erro ao verificar status do domínio.')
    } finally {
      setVerificando(false)
    }
  }, [])

  // ── Configura domínio ──────────────────────────────────────

  const handleConfigurar = async () => {
    if (!input.trim()) return
    setErro('')
    setSalvando(true)
    try {
      const res  = await fetch('/api/admin/dominio', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ dominio: input.trim(), funil_id: funilId }),
      })
      const data = await res.json()

      if (!res.ok) {
        setErro(data.error ?? 'Erro ao configurar domínio.')
        return
      }

      setFunil(prev => prev ? { ...prev, dominio: data.dominio } : prev)
      setInput(data.dominio)
      setEstado('configurando')
    } catch {
      setErro('Erro de conexão. Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  // ── Copia link para clipboard ──────────────────────────────

  const copiarLink = (url: string) => {
    navigator.clipboard.writeText(url).then(() => {
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    })
  }

  // ── Link público atual ─────────────────────────────────────

  const linkPublico = funil
    ? estado === 'ativo' && funil.dominio
      ? `https://${funil.dominio}`
      : `${APP_BASE}/funil/${funil.slug}`
    : ''

  // ── Loading ─────────────────────────────────────────────────

  if (carregando) {
    return (
      <div style={styles.page}>
        <div style={styles.container}>
          <p style={{ fontFamily: 'Arial', color: '#555' }}>Carregando...</p>
        </div>
      </div>
    )
  }

  if (!funil) return null

  // ── Render ──────────────────────────────────────────────────

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <Link
            href="/meus-funis"
            style={{ color: '#000', fontFamily: 'Arial', fontSize: '14px', textDecoration: 'none' }}
          >
            ← Meus Funis
          </Link>
          <h1 style={styles.h1}>DOMÍNIO CUSTOMIZADO</h1>
          <p style={styles.slug}>Funil: <strong>/{funil.slug}</strong></p>
        </div>

        {/* Erro global */}
        {erro && (
          <div style={styles.erroBox}>
            ⚠ {erro}
          </div>
        )}

        {/* ── ESTADO 1: Sem domínio / seção de link padrão ─── */}
        <div style={styles.card}>
          <p style={styles.label}>LINK ATUAL DO FUNIL</p>
          <div style={styles.linkRow}>
            <span style={styles.linkText}>{linkPublico}</span>
            <button
              onClick={() => copiarLink(linkPublico)}
              style={styles.btnCopiar}
            >
              {copiado ? '✓ COPIADO' : 'COPIAR'}
            </button>
          </div>
        </div>

        {estado === 'sem_dominio' && (
          <>
            <div style={{ ...styles.card, marginTop: '24px' }}>
              <p style={styles.label}>ADICIONAR DOMÍNIO PRÓPRIO</p>
              <p style={{ fontFamily: 'Arial', fontSize: '14px', color: '#555', marginBottom: '16px' }}>
                Use um domínio que você já possui (ex: <strong>meuproduto.com.br</strong>).
              </p>

              <input
                type="text"
                placeholder="meuproduto.com.br"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !salvando && handleConfigurar()}
                style={styles.input}
              />

              <button
                onClick={handleConfigurar}
                disabled={salvando || !input.trim()}
                style={{
                  ...styles.btnPrimario,
                  ...(salvando || !input.trim() ? { opacity: 0.5, cursor: 'not-allowed' } : {}),
                }}
              >
                {salvando ? 'CONFIGURANDO...' : 'CONFIGURAR DOMÍNIO'}
              </button>
            </div>
          </>
        )}

        {/* ── ESTADO 2: Configurando / aguardando DNS ────────── */}
        {(estado === 'configurando' || estado === 'verificando') && (
          <div style={{ marginTop: '24px' }}>
            <div style={styles.cardAmarelo}>
              <p style={styles.labelDentro}>📋 INSTRUÇÕES DE CONFIGURAÇÃO DNS</p>

              <ol style={styles.instrucoesList}>
                <li style={styles.instrucaoItem}>
                  <span style={styles.instrucaoNum}>1</span>
                  <span>Acesse o painel do seu provedor de domínio (Registro.br, GoDaddy, Cloudflare, etc.)</span>
                </li>
                <li style={styles.instrucaoItem}>
                  <span style={styles.instrucaoNum}>2</span>
                  <div>
                    <span>Crie um registro <strong>CNAME</strong> com as configurações:</span>
                    <div style={styles.codeBlock}>
                      <div style={styles.codeLine}>
                        <span style={styles.codeLabel}>NOME/HOST:</span>
                        <code style={styles.codeValue}>{input.split('.').length > 2 ? input.split('.')[0] : '@'}</code>
                      </div>
                      <div style={styles.codeLine}>
                        <span style={styles.codeLabel}>TIPO:</span>
                        <code style={styles.codeValue}>CNAME</code>
                      </div>
                      <div style={styles.codeLine}>
                        <span style={styles.codeLabel}>VALOR/APONTA PARA:</span>
                        <code style={styles.codeValue}>{CNAME_ALVO}</code>
                      </div>
                      <div style={styles.codeLine}>
                        <span style={styles.codeLabel}>TTL:</span>
                        <code style={styles.codeValue}>3600 (ou automático)</code>
                      </div>
                    </div>
                  </div>
                </li>
                <li style={styles.instrucaoItem}>
                  <span style={styles.instrucaoNum}>3</span>
                  <span>Aguarde a propagação DNS (pode levar até <strong>1 hora</strong>)</span>
                </li>
                <li style={styles.instrucaoItem}>
                  <span style={styles.instrucaoNum}>4</span>
                  <span>Clique em <strong>VERIFICAR DOMÍNIO</strong> abaixo</span>
                </li>
              </ol>
            </div>

            {/* Status atual */}
            {statusDns && (
              <div style={{ ...styles.card, marginTop: '16px' }}>
                <p style={styles.label}>STATUS DA VERIFICAÇÃO</p>
                <div style={styles.statusRow}>
                  <StatusItem
                    ok={statusDns.dns_verificado}
                    label="Propagação DNS"
                    pendente="Aguardando propagação..."
                    ativo="DNS verificado"
                  />
                  <StatusItem
                    ok={statusDns.ssl_ativo}
                    label="Certificado SSL/HTTPS"
                    pendente="Sendo provisionado..."
                    ativo="HTTPS ativo"
                  />
                </div>
                {statusDns.cname_atual && (
                  <p style={{ fontFamily: 'Arial', fontSize: '12px', color: '#666', marginTop: '8px' }}>
                    CNAME atual: <code>{statusDns.cname_atual}</code>
                  </p>
                )}
              </div>
            )}

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px', flexWrap: 'wrap' }}>
              <button
                onClick={() => verificarStatus(funil.dominio ?? input)}
                disabled={verificando}
                style={{
                  ...styles.btnPrimario,
                  flex: 1,
                  minWidth: '200px',
                  ...(verificando ? { opacity: 0.6, cursor: 'not-allowed' } : {}),
                }}
              >
                {verificando ? 'VERIFICANDO...' : '🔄 VERIFICAR DOMÍNIO'}
              </button>

              <button
                onClick={() => {
                  setFunil(prev => prev ? { ...prev, dominio: null } : prev)
                  setInput('')
                  setEstado('sem_dominio')
                  setStatusDns(null)
                }}
                style={styles.btnSecundario}
              >
                TROCAR DOMÍNIO
              </button>
            </div>

            <p style={{ fontFamily: 'Arial', fontSize: '13px', color: '#777', marginTop: '12px' }}>
              ⏱ Status: <strong>{statusDns?.instrucoes ?? 'Aguardando verificação...'}</strong>
            </p>
          </div>
        )}

        {/* ── ESTADO 3: Domínio ativo ───────────────────────── */}
        {estado === 'ativo' && funil.dominio && (
          <div style={{ marginTop: '24px' }}>
            <div style={styles.cardVerde}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <span style={{ fontSize: '28px' }}>✅</span>
                <div>
                  <p style={{ fontFamily: '"Arial Black", Arial', fontWeight: 900, fontSize: '16px', margin: 0, color: '#000' }}>
                    DOMÍNIO VERIFICADO COM SUCESSO
                  </p>
                  <p style={{ fontFamily: 'Arial', fontSize: '13px', color: '#333', margin: '4px 0 0' }}>
                    Seu funil está acessível com HTTPS
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                <span style={styles.badgeVerde}>✓ DNS Propagado</span>
                <span style={styles.badgeVerde}>✓ SSL Ativo</span>
                <span style={styles.badgeVerde}>✓ HTTPS Seguro</span>
              </div>
            </div>

            <div style={{ ...styles.card, marginTop: '16px' }}>
              <p style={styles.label}>SEU LINK COM DOMÍNIO PRÓPRIO</p>
              <div style={styles.linkRow}>
                <span style={{ ...styles.linkText, color: '#00C853' }}>
                  https://{funil.dominio}
                </span>
                <button
                  onClick={() => copiarLink(`https://${funil.dominio}`)}
                  style={styles.btnCopiar}
                >
                  {copiado ? '✓ COPIADO' : 'COPIAR'}
                </button>
              </div>
              <a
                href={`https://${funil.dominio}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontFamily: 'Arial', fontSize: '13px', color: '#0066cc', marginTop: '8px', display: 'block' }}
              >
                Abrir funil →
              </a>
            </div>

            <button
              onClick={() => verificarStatus(funil.dominio!)}
              disabled={verificando}
              style={{ ...styles.btnSecundario, marginTop: '12px' }}
            >
              {verificando ? 'VERIFICANDO...' : '🔄 ATUALIZAR STATUS'}
            </button>
          </div>
        )}

      </div>
    </div>
  )
}

// ── Subcomponente de status ────────────────────────────────────

function StatusItem({
  ok, label, pendente, ativo,
}: {
  ok: boolean; label: string; pendente: string; ativo: string
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      <span
        style={{
          width:      '22px',
          height:     '22px',
          background: ok ? '#00C853' : '#ccc',
          border:     '2px solid #000',
          display:    'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize:   '13px',
          color:      ok ? '#fff' : '#666',
          flexShrink: 0,
        }}
      >
        {ok ? '✓' : '○'}
      </span>
      <div>
        <p style={{ fontFamily: '"Arial Black", Arial', fontSize: '12px', fontWeight: 900, margin: 0 }}>
          {label}
        </p>
        <p style={{ fontFamily: 'Arial', fontSize: '12px', color: '#666', margin: 0 }}>
          {ok ? ativo : pendente}
        </p>
      </div>
    </div>
  )
}

// ── Estilos ────────────────────────────────────────────────────

const styles = {
  page: {
    minHeight:  '100vh',
    background: '#F5F1E3',
    padding:    '32px 16px 64px',
  } as React.CSSProperties,

  container: {
    maxWidth: '640px',
    margin:   '0 auto',
  } as React.CSSProperties,

  h1: {
    fontFamily:    '"Arial Black", Arial, sans-serif',
    fontWeight:    900,
    fontSize:      'clamp(22px, 5vw, 32px)',
    color:         '#000',
    textTransform: 'uppercase' as const,
    margin:        '12px 0 4px',
  } as React.CSSProperties,

  slug: {
    fontFamily: 'Arial, sans-serif',
    fontSize:   '14px',
    color:      '#555',
    margin:     0,
  } as React.CSSProperties,

  card: {
    background: '#fff',
    border:     '4px solid #000',
    boxShadow:  '6px 6px 0px 0px #000',
    padding:    '20px 24px',
  } as React.CSSProperties,

  cardAmarelo: {
    background: '#FFE500',
    border:     '4px solid #000',
    boxShadow:  '6px 6px 0px 0px #000',
    padding:    '20px 24px',
  } as React.CSSProperties,

  cardVerde: {
    background: '#E8F5E9',
    border:     '4px solid #00C853',
    boxShadow:  '6px 6px 0px 0px #00C853',
    padding:    '20px 24px',
  } as React.CSSProperties,

  label: {
    fontFamily:    '"Arial Black", Arial, sans-serif',
    fontWeight:    900,
    fontSize:      '11px',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.08em',
    color:         '#000',
    margin:        '0 0 10px',
  } as React.CSSProperties,

  labelDentro: {
    fontFamily:    '"Arial Black", Arial, sans-serif',
    fontWeight:    900,
    fontSize:      '13px',
    textTransform: 'uppercase' as const,
    color:         '#000',
    margin:        '0 0 16px',
  } as React.CSSProperties,

  linkRow: {
    display:    'flex',
    alignItems: 'center',
    gap:        '8px',
    flexWrap:   'wrap' as const,
  } as React.CSSProperties,

  linkText: {
    fontFamily:  '"Courier New", Courier, monospace',
    fontSize:    '14px',
    color:       '#000',
    wordBreak:   'break-all' as const,
    flex:        1,
    minWidth:    0,
  } as React.CSSProperties,

  input: {
    width:         '100%',
    padding:       '12px 14px',
    fontFamily:    'Arial, sans-serif',
    fontSize:      '16px',
    border:        '4px solid #000',
    boxShadow:     '4px 4px 0px 0px #000',
    background:    '#fff',
    outline:       'none',
    marginBottom:  '14px',
    boxSizing:     'border-box' as const,
  } as React.CSSProperties,

  btnPrimario: {
    display:       'block',
    width:         '100%',
    background:    '#000',
    color:         '#FFE500',
    fontFamily:    '"Arial Black", Arial, sans-serif',
    fontWeight:    900,
    fontSize:      '16px',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
    padding:       '14px 24px',
    border:        '4px solid #000',
    boxShadow:     '6px 6px 0px 0px rgba(0,0,0,0.3)',
    cursor:        'pointer',
  } as React.CSSProperties,

  btnSecundario: {
    display:       'inline-block',
    background:    '#F5F1E3',
    color:         '#000',
    fontFamily:    '"Arial Black", Arial, sans-serif',
    fontWeight:    900,
    fontSize:      '14px',
    textTransform: 'uppercase' as const,
    padding:       '12px 20px',
    border:        '4px solid #000',
    boxShadow:     '4px 4px 0px 0px #000',
    cursor:        'pointer',
  } as React.CSSProperties,

  btnCopiar: {
    background:    '#FFE500',
    color:         '#000',
    fontFamily:    '"Arial Black", Arial, sans-serif',
    fontWeight:    900,
    fontSize:      '12px',
    textTransform: 'uppercase' as const,
    padding:       '8px 14px',
    border:        '3px solid #000',
    boxShadow:     '3px 3px 0px 0px #000',
    cursor:        'pointer',
    flexShrink:    0,
    whiteSpace:    'nowrap' as const,
  } as React.CSSProperties,

  erroBox: {
    background:   '#FFF0F0',
    border:       '4px solid #C0392B',
    padding:      '12px 16px',
    fontFamily:   'Arial, sans-serif',
    fontSize:     '14px',
    color:        '#C0392B',
    marginBottom: '16px',
  } as React.CSSProperties,

  instrucoesList: {
    listStyle: 'none',
    padding:   0,
    margin:    0,
    display:   'flex',
    flexDirection: 'column' as const,
    gap:       '14px',
  } as React.CSSProperties,

  instrucaoItem: {
    display:    'flex',
    gap:        '12px',
    alignItems: 'flex-start',
    fontFamily: 'Arial, sans-serif',
    fontSize:   '14px',
    color:      '#000',
    lineHeight: 1.5,
  } as React.CSSProperties,

  instrucaoNum: {
    background:     '#000',
    color:          '#FFE500',
    fontFamily:     '"Arial Black", Arial',
    fontWeight:     900,
    fontSize:       '13px',
    width:          '24px',
    height:         '24px',
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    flexShrink:     0,
  } as React.CSSProperties,

  codeBlock: {
    background:   '#000',
    border:       '2px solid #FFE500',
    padding:      '12px',
    marginTop:    '8px',
    display:      'flex',
    flexDirection:'column' as const,
    gap:          '6px',
  } as React.CSSProperties,

  codeLine: {
    display:    'flex',
    gap:        '8px',
    flexWrap:   'wrap' as const,
    alignItems: 'center',
  } as React.CSSProperties,

  codeLabel: {
    fontFamily:    '"Arial Black", Arial',
    fontWeight:    900,
    fontSize:      '11px',
    color:         '#aaa',
    textTransform: 'uppercase' as const,
    minWidth:      '130px',
  } as React.CSSProperties,

  codeValue: {
    fontFamily: '"Courier New", Courier, monospace',
    fontSize:   '13px',
    color:      '#FFE500',
    background: 'transparent',
    wordBreak:  'break-all' as const,
  } as React.CSSProperties,

  statusRow: {
    display:       'flex',
    flexDirection: 'column' as const,
    gap:           '12px',
  } as React.CSSProperties,

  badgeVerde: {
    background:    '#00C853',
    color:         '#fff',
    fontFamily:    '"Arial Black", Arial',
    fontWeight:    900,
    fontSize:      '12px',
    padding:       '4px 10px',
    border:        '2px solid #000',
    display:       'inline-block',
  } as React.CSSProperties,
} satisfies Record<string, React.CSSProperties>
