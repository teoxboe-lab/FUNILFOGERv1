import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

// Permite bodies grandes para upload de vídeo via FormData
export const config = {
  api: { bodyParser: false },
}

// Limite máximo: 500 MB (configurado também em next.config.js/vercel.json)
const MAX_SIZE = 500 * 1024 * 1024

const NICHOS_VALIDOS    = ['emagrecimento','fitness','renda_extra','beleza','relacionamentos','investimentos']
const TIPOS_VALIDOS     = ['vsl','venda_direta','webinar','lancamento']
const ESTILOS_VALIDOS   = ['agressivo','dor','autoridade','emocional','direto']
const MIME_VALIDOS      = ['video/mp4', 'video/quicktime', 'video/webm']

/**
 * POST /api/upload-video
 *
 * Aceita FormData com:
 *   - arquivo   : File (MP4/MOV/WebM, máx 500MB)
 *   - titulo    : string (obrigatório)
 *   - nicho     : string (obrigatório, enum)
 *   - tipo_funil: string (obrigatório, enum)
 *   - estilo    : string (obrigatório, enum)
 *
 * Fluxo:
 *  1. Verifica auth + role editor/admin + status ativo
 *  2. Valida campos e arquivo
 *  3. Upload do vídeo para Supabase Storage bucket 'videos'
 *  4. Tenta gerar thumbnail (bucket 'thumbnails') — falha silenciosa
 *  5. Insere registro em biblioteca_criativos com status=pendente
 *  6. Retorna o registro criado
 */
export async function POST(request: NextRequest) {
  try {
    // ── 1. Autenticação e autorização ───────────────────

    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', session.user.id)
      .single()

    if (!profile || !['editor', 'admin'].includes(profile.role)) {
      return NextResponse.json({ error: 'Acesso negado. Apenas editores.' }, { status: 403 })
    }

    if (profile.status !== 'ativo') {
      return NextResponse.json({ error: 'Conta bloqueada.' }, { status: 403 })
    }

    // ── 2. Lê FormData ──────────────────────────────────

    let formData: FormData
    try {
      formData = await request.formData()
    } catch {
      return NextResponse.json({ error: 'Corpo da requisição inválido. Envie FormData.' }, { status: 400 })
    }

    const arquivo    = formData.get('arquivo')    as File | null
    const titulo     = (formData.get('titulo')    as string | null)?.trim()
    const nicho      = formData.get('nicho')      as string | null
    const tipo_funil = formData.get('tipo_funil') as string | null
    const estilo     = formData.get('estilo')     as string | null

    // ── Valida campos ────────────────────────────────────

    if (!titulo)     return NextResponse.json({ error: 'Título obrigatório.' },        { status: 400 })
    if (!nicho)      return NextResponse.json({ error: 'Nicho obrigatório.' },         { status: 400 })
    if (!tipo_funil) return NextResponse.json({ error: 'Tipo de funil obrigatório.' }, { status: 400 })
    if (!estilo)     return NextResponse.json({ error: 'Estilo obrigatório.' },        { status: 400 })
    if (!arquivo)    return NextResponse.json({ error: 'Arquivo obrigatório.' },       { status: 400 })

    if (!NICHOS_VALIDOS.includes(nicho))       return NextResponse.json({ error: 'Nicho inválido.' },      { status: 400 })
    if (!TIPOS_VALIDOS.includes(tipo_funil))   return NextResponse.json({ error: 'Tipo inválido.' },       { status: 400 })
    if (!ESTILOS_VALIDOS.includes(estilo))     return NextResponse.json({ error: 'Estilo inválido.' },     { status: 400 })
    if (!MIME_VALIDOS.includes(arquivo.type))  return NextResponse.json({ error: 'Formato inválido. Use MP4, MOV ou WebM.' }, { status: 400 })
    if (arquivo.size > MAX_SIZE)               return NextResponse.json({ error: 'Arquivo muito grande. Máximo 500MB.' }, { status: 413 })

    // ── 3. Upload para Supabase Storage ─────────────────

    const admin = await createAdminClient()

    const ext      = arquivo.name.split('.').pop() ?? 'mp4'
    const filePath = `${session.user.id}/${Date.now()}-${slugify(titulo)}.${ext}`
    const buffer   = Buffer.from(await arquivo.arrayBuffer())

    const { error: uploadError } = await admin.storage
      .from('videos')
      .upload(filePath, buffer, {
        contentType:  arquivo.type,
        cacheControl: '3600',
        upsert:       false,
      })

    if (uploadError) {
      console.error('[upload-video] Storage error:', uploadError)
      return NextResponse.json({ error: 'Falha no upload do arquivo. Tente novamente.' }, { status: 500 })
    }

    const { data: publicData } = admin.storage.from('videos').getPublicUrl(filePath)
    const url_video = publicData.publicUrl

    // ── 4. Gera thumbnail (falha silenciosa) ─────────────

    let thumbnail_url: string | null = null

    try {
      thumbnail_url = await gerarThumbnail(admin, buffer, session.user.id, titulo)
    } catch {
      // Thumbnail é opcional — não bloqueia o upload
      console.warn('[upload-video] Thumbnail não gerado (normal em serverless).')
    }

    // ── 5. Insere registro no banco ──────────────────────

    const { data: criativo, error: dbError } = await admin
      .from('biblioteca_criativos')
      .insert({
        editor_id:    session.user.id,
        titulo,
        url_video,
        thumbnail_url,
        nicho,
        tipo_funil,
        estilo,
        status:       'pendente',
        total_usos:   0,
      })
      .select('*')
      .single()

    if (dbError || !criativo) {
      console.error('[upload-video] DB insert error:', dbError)
      // Limpa o arquivo do storage se o banco falhou
      await admin.storage.from('videos').remove([filePath]).catch(() => {})
      return NextResponse.json({ error: 'Erro ao salvar vídeo no banco.' }, { status: 500 })
    }

    return NextResponse.json(criativo, { status: 201 })

  } catch (err) {
    console.error('[upload-video] Unexpected error:', err)
    return NextResponse.json({ error: 'Erro interno do servidor.' }, { status: 500 })
  }
}

// ── Helpers ───────────────────────────────────────────────────

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
}

/**
 * Thumbnail generation em ambiente serverless é limitado.
 * Aqui tentamos extrair um frame via canvas em Node.js.
 *
 * RECOMENDAÇÃO PRODUÇÃO: usar Cloudflare Images ou AWS Lambda
 * com ffmpeg para gerar thumbnails de vídeo de forma confiável.
 *
 * Esta implementação salva um placeholder PNG por ora.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function gerarThumbnail(admin: any, _buffer: Buffer, userId: string, titulo: string): Promise<string | null> {
  // Em produção: chamar serviço externo com ffmpeg
  // Por ora retornamos null — thumbnails serão gerados externamente
  // ou via webhook de processamento de mídia
  return null
}
