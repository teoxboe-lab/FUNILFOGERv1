import Script from 'next/script'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { createAdminClient } from '@/lib/supabase/server'
import { TrackingScript } from '@/components/landing/TrackingScript'
import VideoPlayer    from '@/components/landing/VideoPlayer'
import CtaButton      from '@/components/landing/CtaButton'

// ── Tipos ─────────────────────────────────────────────────────

interface CopyJson {
  headline_h1:     string
  subheadline_h2:  string
  texto_corpo:     string
  cta_botao:       string
  badge_urgencia?: string
  quebra_objecoes: string[]
  [key: string]:   unknown
}

interface FunilRow {
  id:           string
  slug:         string
  copy_json:    CopyJson
  checkout_url: string
  pixel_id:     string | null
  video_id:     string | null
  nicho:        string
  tipo_funil:   string
  estilo:       string
}

interface VideoRow {
  url_video:     string
  thumbnail_url: string | null
}

// ── Mapa de nichos ─────────────────────────────────────────────

const NICHE_LABELS: Record<string, { label: string; cor: string }> = {
  emagrecimento:  { label: 'Emagrecimento',   cor: '#FF6B35' },
  fitness:        { label: 'Fitness',          cor: '#4CAF50' },
  renda_extra:    { label: 'Renda Extra',      cor: '#2196F3' },
  beleza:         { label: 'Beleza',           cor: '#E91E63' },
  relacionamentos:{ label: 'Relacionamentos',  cor: '#9C27B0' },
  investimentos:  { label: 'Investimentos',    cor: '#FF9800' },
}

// ── Meta Pixel script (sanitizado) ───────────────────────────

function buildPixelScript(rawPixelId: string): string {
  // Permite apenas dígitos — remove qualquer outro caractere
  const pid = rawPixelId.replace(/\D/g, '')
  if (!pid) return ''
  return `
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(window, document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', '${pid}');
    fbq('track', 'PageView');
  `.trim()
}

// ── Helpers ────────────────────────────────────────────────────

function parseCopy(raw: unknown): CopyJson {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw as CopyJson
  return {
    headline_h1:     'OFERTA ESPECIAL',
    subheadline_h2:  'Conheça nossa solução exclusiva.',
    texto_corpo:     '',
    cta_botao:       'QUERO GARANTIR AGORA',
    badge_urgencia:  '',
    quebra_objecoes: [],
  }
}

function parseCorpo(texto: string): string[] {
  return texto.split(/\n\n+/).map(p => p.trim()).filter(Boolean)
}

// ── Metadados dinâmicos ────────────────────────────────────────

export async function generateMetadata(
  { params }: { params: { slug: string } }
): Promise<Metadata> {
  const admin = await createAdminClient()
  const { data } = await admin
    .from('funis_gerados')
    .select('copy_json, nicho')
    .eq('slug', params.slug)
    .single()

  if (!data) return { title: 'FunnelForge' }

  const copy = parseCopy(data.copy_json)
  return {
    title:       copy.headline_h1,
    description: copy.subheadline_h2,
    robots:      { index: false, follow: false },
  }
}

// ── Página ─────────────────────────────────────────────────────

export default async function LandingPage({ params }: { params: { slug: string } }) {
  const admin = await createAdminClient()

  const { data: funil } = await admin
    .from('funis_gerados')
    .select('id, slug, copy_json, checkout_url, pixel_id, video_id, nicho, tipo_funil, estilo')
    .eq('slug', params.slug)
    .single()

  if (!funil) notFound()

  const f    = funil as FunilRow
  const copy = parseCopy(f.copy_json)

  // Busca vídeo aprovado
  let video: VideoRow | null = null
  if (f.video_id) {
    const { data: v } = await admin
      .from('biblioteca_criativos')
      .select('url_video, thumbnail_url')
      .eq('id', f.video_id)
      .eq('status', 'aprovado')
      .single()
    video = v ?? null
  }

  const nicho        = NICHE_LABELS[f.nicho] ?? { label: f.nicho, cor: '#666' }
  const paragrafos   = parseCorpo(copy.texto_corpo)
  const pixelId      = f.pixel_id?.replace(/\D/g, '') || null
  const pixelScript  = pixelId ? buildPixelScript(pixelId) : null

  return (
    <>
      {/* ── Meta Pixel ────────────────────────────────────── */}
      {pixelScript && (
        <Script
          id="meta-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: pixelScript }}
        />
      )}

      {/* ── Tracking comportamental (invisível) ───────────── */}
      {/* pixelId omitido aqui — pixel já injetado acima via <Script id="meta-pixel"> */}
      <TrackingScript funilId={f.id} />

      <main
        style={{
          minHeight:  '100vh',
          background: '#F5F1E3',
          fontFamily: 'Arial, Helvetica, sans-serif',
        }}
      >
        {/* ── 1. Badge de urgência ──────────────────────── */}
        {copy.badge_urgencia && (
          <div
            style={{
              background:    '#C0392B',
              color:         '#fff',
              textAlign:     'center',
              padding:       '12px 16px',
              fontFamily:    '"Arial Black", Arial, sans-serif',
              fontWeight:    900,
              fontSize:      'clamp(13px, 3vw, 15px)',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              borderBottom:  '4px solid #000',
            }}
          >
            🔥 {copy.badge_urgencia}
          </div>
        )}

        {/* ── 2. Hero ───────────────────────────────────── */}
        <section
          style={{
            background:   '#000',
            padding:      '0',
            borderBottom: '6px solid #000',
          }}
        >
          <div
            style={{
              maxWidth: '860px',
              margin:   '0 auto',
              padding:  'clamp(40px, 8vw, 72px) 20px clamp(32px, 6vw, 56px)',
              textAlign:'center',
            }}
          >
            {/* Tag do nicho */}
            <span
              style={{
                display:       'inline-block',
                background:    nicho.cor,
                color:         '#fff',
                fontFamily:    '"Arial Black", Arial, sans-serif',
                fontWeight:    900,
                fontSize:      '12px',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                padding:       '5px 14px',
                border:        '2px solid #fff',
                marginBottom:  '20px',
              }}
            >
              {nicho.label}
            </span>

            {/* H1 — Headline */}
            <h1
              style={{
                fontFamily:    '"Arial Black", Arial, sans-serif',
                fontWeight:    900,
                fontSize:      'clamp(28px, 6vw, 54px)',
                lineHeight:    1.05,
                color:         '#FFE500',
                textTransform: 'uppercase',
                letterSpacing: '-0.01em',
                margin:        '0 0 clamp(16px, 3vw, 28px)',
              }}
            >
              {copy.headline_h1}
            </h1>

            {/* H2 — Subheadline */}
            <p
              style={{
                fontFamily: 'Arial, sans-serif',
                fontSize:   'clamp(17px, 3vw, 23px)',
                lineHeight: 1.5,
                color:      '#fff',
                maxWidth:   '640px',
                margin:     '0 auto clamp(28px, 5vw, 44px)',
              }}
            >
              {copy.subheadline_h2}
            </p>

            {/* CTA hero (acima do vídeo) */}
            <div style={{ maxWidth: '480px', margin: '0 auto' }}>
              <CtaButton href={f.checkout_url} label={copy.cta_botao} ctaId="hero" />
              <p
                style={{
                  color:      'rgba(255,255,255,0.45)',
                  fontSize:   '13px',
                  marginTop:  '12px',
                }}
              >
                🔒 Pagamento 100% seguro • Acesso imediato
              </p>
            </div>
          </div>
        </section>

        {/* ── 3. Player de vídeo ────────────────────────── */}
        {video && (
          <section
            style={{
              background:   '#111',
              padding:      'clamp(24px, 5vw, 48px) 20px',
              borderBottom: '6px solid #000',
            }}
          >
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
              <VideoPlayer
                src={video.url_video}
                poster={video.thumbnail_url}
                funilId={f.id}
              />
              <p
                style={{
                  color:      'rgba(255,255,255,0.4)',
                  textAlign:  'center',
                  fontSize:   '12px',
                  marginTop:  '10px',
                  fontFamily: 'Arial, sans-serif',
                }}
              >
                Assista ao vídeo completo antes de continuar
              </p>
            </div>
          </section>
        )}

        {/* ── 4. Corpo do texto ─────────────────────────── */}
        {paragrafos.length > 0 && (
          <section
            style={{ padding: 'clamp(40px, 8vw, 72px) 20px' }}
          >
            <div style={{ maxWidth: '700px', margin: '0 auto' }}>
              {paragrafos.map((p, i) => (
                <p
                  key={i}
                  style={{
                    fontFamily:   'Arial, sans-serif',
                    fontSize:     'clamp(17px, 2.5vw, 21px)',
                    lineHeight:   1.75,
                    color:        '#1a1a1a',
                    marginBottom: 'clamp(18px, 3vw, 28px)',
                    ...(i === 0
                      ? {
                          fontWeight:  700,
                          borderLeft:  '6px solid #000',
                          paddingLeft: '18px',
                        }
                      : {}),
                  }}
                >
                  {p}
                </p>
              ))}

              {/* CTA meio de página */}
              <div style={{ margin: 'clamp(32px, 6vw, 52px) 0' }}>
                <CtaButton href={f.checkout_url} label={copy.cta_botao} ctaId="corpo" />
              </div>
            </div>
          </section>
        )}

        {/* ── 5. Quebra de objeções ─────────────────────── */}
        {copy.quebra_objecoes?.length > 0 && (
          <section
            style={{
              background:   '#000',
              padding:      'clamp(48px, 8vw, 72px) 20px',
              borderTop:    '6px solid #000',
              borderBottom: '6px solid #000',
            }}
          >
            <div style={{ maxWidth: '700px', margin: '0 auto' }}>
              <h2
                style={{
                  fontFamily:    '"Arial Black", Arial, sans-serif',
                  fontWeight:    900,
                  fontSize:      'clamp(22px, 4vw, 36px)',
                  color:         '#FFE500',
                  textTransform: 'uppercase',
                  marginBottom:  'clamp(24px, 4vw, 40px)',
                  textAlign:     'center',
                }}
              >
                SUAS DÚVIDAS RESPONDIDAS
              </h2>

              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {copy.quebra_objecoes.map((obj, i) => (
                  <li
                    key={i}
                    style={{
                      background:    '#F5F1E3',
                      border:        '4px solid #FFE500',
                      boxShadow:     '6px 6px 0px 0px #FFE500',
                      padding:       'clamp(14px, 3vw, 22px) clamp(14px, 3vw, 24px)',
                      marginBottom:  '16px',
                      display:       'flex',
                      gap:           '14px',
                      alignItems:    'flex-start',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: '"Arial Black", Arial, sans-serif',
                        fontWeight: 900,
                        fontSize:   '22px',
                        color:      '#00C853',
                        flexShrink: 0,
                        marginTop:  '1px',
                        lineHeight: 1.2,
                      }}
                    >
                      ✓
                    </span>
                    <p
                      style={{
                        fontFamily: 'Arial, sans-serif',
                        fontSize:   'clamp(15px, 2.5vw, 18px)',
                        lineHeight: 1.6,
                        color:      '#000',
                        margin:     0,
                      }}
                    >
                      {obj}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* ── 6. CTA Final ──────────────────────────────── */}
        <section
          style={{
            background:  '#FFE500',
            padding:     'clamp(48px, 10vw, 80px) 20px',
            textAlign:   'center',
            borderTop:   '6px solid #000',
          }}
        >
          <div style={{ maxWidth: '640px', margin: '0 auto' }}>
            <h2
              style={{
                fontFamily:    '"Arial Black", Arial, sans-serif',
                fontWeight:    900,
                fontSize:      'clamp(24px, 5vw, 40px)',
                color:         '#000',
                textTransform: 'uppercase',
                lineHeight:    1.05,
                marginBottom:  'clamp(12px, 2vw, 20px)',
              }}
            >
              {copy.headline_h1}
            </h2>
            <p
              style={{
                fontFamily:   'Arial, sans-serif',
                fontSize:     'clamp(16px, 2.5vw, 20px)',
                color:        '#000',
                marginBottom: 'clamp(28px, 5vw, 44px)',
                lineHeight:   1.5,
              }}
            >
              {copy.subheadline_h2}
            </p>

            <CtaButton href={f.checkout_url} label={copy.cta_botao} ctaId="rodape" />

            <p
              style={{
                fontFamily: 'Arial, sans-serif',
                fontSize:   '13px',
                color:      'rgba(0,0,0,0.55)',
                marginTop:  '16px',
              }}
            >
              🔒 Compra segura • Garantia de satisfação
            </p>
          </div>
        </section>

        {/* ── Rodapé legal ──────────────────────────────── */}
        <footer
          style={{
            background:  '#000',
            color:       'rgba(255,255,255,0.35)',
            textAlign:   'center',
            padding:     '20px',
            fontSize:    '11px',
            fontFamily:  'Arial, sans-serif',
            borderTop:   '4px solid #333',
          }}
        >
          Esta página foi gerada por FunnelForge. Resultados podem variar individualmente.
        </footer>
      </main>
    </>
  )
}
