/**
 * lib/funnel/gerar-core.ts
 * Lógica central de geração de funis — compartilhada entre:
 *   - POST /api/gerar-funil    (iniciada pelo cliente após retorno do Stripe)
 *   - POST /api/stripe/webhook  (iniciada pelo webhook checkout.session.completed)
 *
 * ANTHROPIC_API_KEY: exclusivo do servidor — nunca exposto ao cliente.
 */

import Anthropic from '@anthropic-ai/sdk'
import { createAdminClient } from '@/lib/supabase/server'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

// ── Tipos ─────────────────────────────────────────────────────

export interface FunilParams {
  user_id:           string
  nicho:             string
  tipo_funil:        string
  estilo:            string
  checkout_url:      string
  pixel_id?:         string | null
  dominio?:          string | null
  stripe_payment_id: string
  funil_id_regen?:   string   // preenchido na regeneração de copy
}

export interface CopyGerada {
  headline_h1:       string
  subheadline_h2:    string
  texto_corpo:       string
  cta_botao:         string
  badge_urgencia:    string
  quebra_objecoes:   string[]
  // campos extras que Claude pode retornar
  [key: string]: unknown
}

export interface ResultadoGeracao {
  slug:  string
  copy:  CopyGerada
  video: {
    id:            string | null
    url:           string | null
    thumbnail_url: string | null
  } | null
}

// ── Função principal ──────────────────────────────────────────

export async function gerarFunil(params: FunilParams): Promise<ResultadoGeracao> {
  const admin = await createAdminClient()

  // ── Idempotência: já gerado com este payment_id? ──────────
  const { data: existing } = await admin
    .from('funis_gerados')
    .select('slug, copy_json, video_id')
    .eq('stripe_payment_id', params.stripe_payment_id)
    .maybeSingle()

  if (existing) {
    const { data: vid } = existing.video_id
      ? await admin.from('biblioteca_criativos').select('url_video, thumbnail_url').eq('id', existing.video_id).single()
      : { data: null }

    return {
      slug:  existing.slug,
      copy:  existing.copy_json as CopyGerada,
      video: vid
        ? { id: existing.video_id, url: vid.url_video, thumbnail_url: vid.thumbnail_url }
        : null,
    }
  }

  // ── Busca dados em paralelo ───────────────────────────────

  const [modeloRes, inteligenciaRes, anunciosRes] = await Promise.all([
    // Modelo LP para o nicho+tipo+estilo com melhor score
    admin
      .from('modelos_lp')
      .select('nome, estrutura_json, score_conversao')
      .eq('nicho',      params.nicho)
      .eq('tipo_funil', params.tipo_funil)
      .eq('estilo',     params.estilo)
      .eq('ativo',      true)
      .order('score_conversao', { ascending: false })
      .limit(1),

    // Dores e objeções reais aprovadas pelo admin
    admin
      .from('inteligencia_nicho')
      .select('tipo, conteudo')
      .eq('nicho',    params.nicho)
      .in('tipo',     ['dor', 'objecao', 'gancho'])
      .eq('aprovado', true)
      .order('created_at', { ascending: false })
      .limit(5),

    // Anúncios em hype com mais dias rodando
    admin
      .from('anuncios_hype')
      .select('headline, copy_corpo, cta')
      .eq('nicho',  params.nicho)
      .eq('ativo',  true)
      .order('dias_rodando', { ascending: false })
      .limit(3),
  ])

  const modelo      = modeloRes.data?.[0]     ?? null
  const inteligencia = inteligenciaRes.data ?? []
  const anuncios    = anunciosRes.data        ?? []

  // ── Match de vídeo em cascata ────────────────────────────

  const video = await matchVideoCascata(admin, params.nicho, params.tipo_funil, params.estilo)

  // ── Monta prompt enriquecido para Claude ─────────────────

  const dores    = inteligencia.filter((i: { tipo: string; conteudo: string }) => i.tipo === 'dor').map((i: { tipo: string; conteudo: string }) => i.conteudo)
  const objecoes = inteligencia.filter((i: { tipo: string; conteudo: string }) => i.tipo === 'objecao').map((i: { tipo: string; conteudo: string }) => i.conteudo)
  const ganchos  = inteligencia.filter((i: { tipo: string; conteudo: string }) => i.tipo === 'gancho').map((i: { tipo: string; conteudo: string }) => i.conteudo)

  const systemPrompt = `Você é um Copywriter expert em funis de vendas digitais brasileiros com taxa de conversão acima da média de mercado.
Responda APENAS com JSON válido, sem markdown, sem blocos de código, sem texto antes ou depois.
O JSON deve ser parseable diretamente com JSON.parse().`

  const userPrompt = buildPrompt({
    nicho:        params.nicho,
    tipo_funil:   params.tipo_funil,
    estilo:       params.estilo,
    checkout_url: params.checkout_url,
    dores,
    objecoes,
    ganchos,
    anuncios,
    modelo_nome:      modelo?.nome ?? null,
    modelo_estrutura: modelo?.estrutura_json ?? null,
    video_titulo:     video?.titulo ?? null,
  })

  // ── Chama Claude Sonnet ──────────────────────────────────

  const completion = await anthropic.messages.create({
    model:      'claude-sonnet-4-20250514',
    max_tokens: 2048,
    system:     systemPrompt,
    messages:   [{ role: 'user', content: userPrompt }],
  })

  const rawText = completion.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim()

  // ── Parse JSON com fallback robusto ─────────────────────

  let copy_json: CopyGerada
  try {
    // Tenta parse direto
    copy_json = JSON.parse(rawText)
  } catch {
    // Fallback: extrai JSON de dentro de backticks se Claude ignorou a instrução
    const match = rawText.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (match) {
      try {
        copy_json = JSON.parse(match[1].trim())
      } catch {
        copy_json = buildFallbackCopy(params.nicho, params.tipo_funil)
      }
    } else {
      copy_json = buildFallbackCopy(params.nicho, params.tipo_funil)
    }
  }

  // ── Salva funil no banco ─────────────────────────────────

  const { data: funil, error } = await admin
    .from('funis_gerados')
    .insert({
      user_id:           params.user_id,
      video_id:          video?.id ?? null,
      copy_json,
      checkout_url:      params.checkout_url,
      pixel_id:          params.pixel_id   ?? null,
      nicho:             params.nicho,
      tipo_funil:        params.tipo_funil,
      estilo:            params.estilo,
      stripe_payment_id: params.stripe_payment_id,
    })
    .select('slug')
    .single()

  if (error || !funil) {
    throw new Error(`Erro ao salvar funil: ${error?.message ?? 'desconhecido'}`)
  }

  // ── Incrementa total_usos do vídeo ───────────────────────

  if (video?.id) {
    await admin.rpc('incrementar_usos_video', { vid: video.id }).catch(() => {
      // Fallback manual se RPC não existir
      admin
        .from('biblioteca_criativos')
        .update({ total_usos: (video.total_usos ?? 0) + 1 })
        .eq('id', video.id)
        .then(() => {})
    })
  }

  return {
    slug:  funil.slug,
    copy:  copy_json,
    video: video
      ? { id: video.id, url: video.url_video, thumbnail_url: video.thumbnail_url }
      : null,
  }
}

// ── Match de vídeo em cascata ─────────────────────────────────

async function matchVideoCascata(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  admin: any,
  nicho: string,
  tipo_funil: string,
  estilo: string,
): Promise<{
  id: string; url_video: string; thumbnail_url: string | null; titulo: string; total_usos: number
} | null> {
  const base = admin
    .from('biblioteca_criativos')
    .select('id, url_video, thumbnail_url, titulo, total_usos')
    .eq('status', 'aprovado')
    .order('total_usos', { ascending: false })
    .limit(1)

  const tentativas = [
    // 1. Match exato: nicho + tipo + estilo
    base.eq('nicho', nicho).eq('tipo_funil', tipo_funil).eq('estilo', estilo),
    // 2. Fallback: nicho + tipo
    base.eq('nicho', nicho).eq('tipo_funil', tipo_funil),
    // 3. Fallback: somente nicho
    base.eq('nicho', nicho),
    // 4. Fallback final: qualquer aprovado
    base,
  ]

  for (const query of tentativas) {
    const { data } = await query
    if (data?.[0]) return data[0]
  }

  return null
}

// ── Builder do prompt para Claude ─────────────────────────────

function buildPrompt(ctx: {
  nicho:             string
  tipo_funil:        string
  estilo:            string
  checkout_url:      string
  dores:             string[]
  objecoes:          string[]
  ganchos:           string[]
  anuncios:          { headline: string; copy_corpo: string; cta: string }[]
  modelo_nome:       string | null
  modelo_estrutura:  unknown
  video_titulo:      string | null
}): string {
  const linhas: string[] = [
    `NICHO: ${ctx.nicho.replace('_', ' ')}`,
    `TIPO DE FUNIL: ${ctx.tipo_funil.replace('_', ' ')}`,
    `ESTILO DE COPY: ${ctx.estilo}`,
    `URL DE CHECKOUT: ${ctx.checkout_url}`,
    '',
  ]

  if (ctx.video_titulo) {
    linhas.push(`VÍDEO DE REFERÊNCIA: ${ctx.video_titulo}`, '')
  }

  if (ctx.dores.length > 0) {
    linhas.push('DORES REAIS DO PÚBLICO (use diretamente na copy):')
    ctx.dores.forEach((d, i) => linhas.push(`  ${i + 1}. ${d}`))
    linhas.push('')
  }

  if (ctx.objecoes.length > 0) {
    linhas.push('OBJEÇÕES REAIS QUE PRECISAM SER QUEBRADAS:')
    ctx.objecoes.forEach((o, i) => linhas.push(`  ${i + 1}. ${o}`))
    linhas.push('')
  }

  if (ctx.ganchos.length > 0) {
    linhas.push('GANCHOS QUE CONVERTEM NESTE NICHO:')
    ctx.ganchos.forEach((g, i) => linhas.push(`  ${i + 1}. ${g}`))
    linhas.push('')
  }

  if (ctx.anuncios.length > 0) {
    linhas.push('ANÚNCIOS EM HYPE (referência de tom e linguagem):')
    ctx.anuncios.forEach((a, i) =>
      linhas.push(`  ${i + 1}. Headline: "${a.headline}" | CTA: "${a.cta}"`)
    )
    linhas.push('')
  }

  if (ctx.modelo_nome) {
    linhas.push(`MODELO LP BASE: ${ctx.modelo_nome}`)
    if (ctx.modelo_estrutura) {
      linhas.push(`ESTRUTURA DO MODELO: ${JSON.stringify(ctx.modelo_estrutura)}`)
    }
    linhas.push('')
  }

  linhas.push(
    'TAREFA: Crie a copy de uma landing page de alta conversão para o nicho acima.',
    'Use linguagem brasileira coloquial e direta. Seja específico — evite frases genéricas.',
    'Use números reais, resultados concretos e emoções reais das dores listadas.',
    '',
    'Retorne EXATAMENTE este JSON (sem markdown, sem comentários, parseable com JSON.parse):',
    '{',
    '  "headline_h1": "Headline principal em até 12 palavras, MAIÚSCULAS, impactante",',
    '  "subheadline_h2": "Subtítulo de 1-2 frases que expande a promessa da headline",',
    '  "texto_corpo": "Corpo principal da LP: gancho, problema, agitação, solução, oferta (4-6 parágrafos)",',
    '  "cta_botao": "Texto do botão CTA (máximo 6 palavras, imperativo, MAIÚSCULAS)",',
    '  "badge_urgencia": "Texto do badge de urgência/escassez (curto, 4-8 palavras)",',
    '  "quebra_objecoes": [',
    '    "Resposta para objeção 1",',
    '    "Resposta para objeção 2",',
    '    "Resposta para objeção 3"',
    '  ]',
    '}',
  )

  return linhas.join('\n')
}

// ── Fallback de copy se Claude falhar no parse ────────────────

function buildFallbackCopy(nicho: string, _tipo_funil: string): CopyGerada {
  return {
    headline_h1:     `A SOLUÇÃO DEFINITIVA PARA ${nicho.replace('_', ' ').toUpperCase()}`,
    subheadline_h2:  `Descubra o método comprovado que já transformou milhares de vidas no Brasil`,
    texto_corpo:     `Você está cansado de tentar sem resultados? Chegou a hora de mudar. Nosso método exclusivo combina ciência e praticidade para entregar resultados reais, rápidos e duradouros. Junte-se a quem já transformou sua vida.`,
    cta_botao:       'QUERO COMEÇAR AGORA',
    badge_urgencia:  'VAGAS LIMITADAS — GARANTA A SUA',
    quebra_objecoes: [
      'Não importa quantas vezes você já tentou — este método é diferente.',
      'Você não precisa de experiência prévia para começar hoje.',
      'Garantia total: se não funcionar, devolvemos seu investimento.',
    ],
  }
}
