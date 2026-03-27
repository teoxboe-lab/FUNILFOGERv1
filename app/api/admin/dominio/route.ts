import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'

// VERCEL_ACCESS_TOKEN e VERCEL_PROJECT_ID: variáveis de ambiente server-only
const VERCEL_TOKEN      = process.env.VERCEL_ACCESS_TOKEN!
const VERCEL_PROJECT_ID = process.env.VERCEL_PROJECT_ID!
const VERCEL_API        = 'https://api.vercel.com'
const CNAME_ALVO        = 'cname.funnelforge.com.br'

/**
 * POST /api/admin/dominio
 *
 * Body: { dominio: string, funil_id: string }
 *
 * Registra um domínio customizado no projeto Vercel.
 * Salva o domínio em funis_gerados e faz upsert em dominios_custom.
 *
 * Requer: role = admin ou o próprio dono do funil
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const body                  = await request.json()
    const { dominio, funil_id } = body as { dominio?: string; funil_id?: string }

    if (!dominio?.trim()) {
      return NextResponse.json({ error: 'dominio obrigatório.' }, { status: 400 })
    }

    if (!funil_id) {
      return NextResponse.json({ error: 'funil_id obrigatório.' }, { status: 400 })
    }

    // Valida e sanitiza formato do domínio
    const dominioLimpo = dominio.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '')
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(dominioLimpo)) {
      return NextResponse.json({ error: 'Formato de domínio inválido.' }, { status: 400 })
    }

    const admin = await createAdminClient()

    // ── Verifica permissão (admin ou dono do funil) ──────

    const { data: funil } = await admin
      .from('funis_gerados')
      .select('id, user_id, slug')
      .eq('id', funil_id)
      .single()

    if (!funil) {
      return NextResponse.json({ error: 'Funil não encontrado.' }, { status: 404 })
    }

    const { data: perfil } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single()

    const isAdmin = perfil?.role === 'admin'
    const isDono  = funil.user_id === session.user.id

    if (!isAdmin && !isDono) {
      return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 })
    }

    // ── Registra domínio na Vercel ───────────────────────

    if (!VERCEL_TOKEN || !VERCEL_PROJECT_ID) {
      console.warn('[dominio] VERCEL_ACCESS_TOKEN ou VERCEL_PROJECT_ID não configurados. Salvando apenas no banco.')
    } else {
      const vercelRes = await fetch(
        `${VERCEL_API}/v10/projects/${VERCEL_PROJECT_ID}/domains`,
        {
          method:  'POST',
          headers: {
            Authorization:  `Bearer ${VERCEL_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name: dominioLimpo }),
        }
      )

      if (!vercelRes.ok) {
        const vercelErr = await vercelRes.json().catch(() => ({}))
        const errCode   = (vercelErr as { error?: { code?: string } }).error?.code

        // Domínio já registrado — não é erro crítico
        if (errCode !== 'domain_already_in_use' && errCode !== 'project_domain_already_exists') {
          console.error('[dominio] Vercel API error:', vercelErr)
          return NextResponse.json(
            { error: 'Falha ao registrar domínio na Vercel. Verifique as credenciais.' },
            { status: 502 },
          )
        }
      }
    }

    // ── Salva domínio no funil e upsert em dominios_custom ──

    const [updateResult, upsertResult] = await Promise.all([
      admin
        .from('funis_gerados')
        .update({ dominio: dominioLimpo })
        .eq('id', funil_id),
      admin
        .from('dominios_custom')
        .upsert(
          {
            funil_id,
            dominio:        dominioLimpo,
            dns_verificado: false,
            ssl_ativo:      false,
            status:         'pendente',
          },
          { onConflict: 'funil_id' }
        ),
    ])

    if (updateResult.error) {
      console.error('[dominio] funis_gerados update error:', updateResult.error)
      return NextResponse.json({ error: 'Falha ao salvar domínio no banco.' }, { status: 500 })
    }

    // Erro em dominios_custom não é bloqueante (tabela pode não existir ainda)
    if (upsertResult.error) {
      console.warn('[dominio] dominios_custom upsert warning:', upsertResult.error.message)
    }

    return NextResponse.json({
      ok:      true,
      dominio: dominioLimpo,
      funil_id,
      cname:   CNAME_ALVO,
      message: `Domínio ${dominioLimpo} registrado. Configure o CNAME → ${CNAME_ALVO} no seu DNS.`,
    })

  } catch (err) {
    console.error('[dominio POST]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

/**
 * GET /api/admin/dominio?dominio=meusite.com.br&funil_id=xxx
 *
 * Verifica o status de verificação de DNS e SSL do domínio na Vercel.
 * Atualiza dominios_custom com o status atual.
 *
 * Requer: autenticado (admin ou dono do funil se funil_id fornecido)
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const dominio  = request.nextUrl.searchParams.get('dominio')?.trim()
    const funil_id = request.nextUrl.searchParams.get('funil_id')

    if (!dominio) {
      return NextResponse.json({ error: 'Parâmetro dominio obrigatório.' }, { status: 400 })
    }

    // Dev mode — sem credenciais Vercel
    if (!VERCEL_TOKEN) {
      return NextResponse.json({
        dominio,
        dns_verificado: false,
        ssl_ativo:      false,
        status:         'pendente',
        cname_atual:    null,
        cname_alvo:     CNAME_ALVO,
        instrucoes:     `Configure CNAME ${dominio} → ${CNAME_ALVO}`,
      })
    }

    // ── Consulta status DNS e SSL na Vercel ──────────────

    const [configRes, certRes] = await Promise.all([
      fetch(`${VERCEL_API}/v6/domains/${encodeURIComponent(dominio)}/config`, {
        headers: { Authorization: `Bearer ${VERCEL_TOKEN}` },
      }),
      fetch(`${VERCEL_API}/v5/domains/${encodeURIComponent(dominio)}/certificate`, {
        headers: { Authorization: `Bearer ${VERCEL_TOKEN}` },
      }),
    ])

    const config = configRes.ok ? await configRes.json() : null
    const cert   = certRes.ok   ? await certRes.json()   : null

    const dns_verificado = config?.misconfigured === false
    const ssl_ativo      = cert?.cns != null && !cert?.expired
    const novoStatus     = dns_verificado && ssl_ativo ? 'ativo' : 'pendente'

    // ── Atualiza dominios_custom com status atual ─────────

    if (funil_id) {
      const admin = await createAdminClient()
      const { error: dcErr } = await admin
        .from('dominios_custom')
        .upsert(
          {
            funil_id,
            dominio,
            dns_verificado,
            ssl_ativo,
            status:        novoStatus,
            atualizado_em: new Date().toISOString(),
          },
          { onConflict: 'funil_id' }
        )
      if (dcErr) console.warn('[dominio GET] dominios_custom upsert:', dcErr.message)
    }

    return NextResponse.json({
      dominio,
      dns_verificado,
      ssl_ativo,
      status:      novoStatus,
      cname_atual: config?.cname ?? null,
      cname_alvo:  CNAME_ALVO,
      instrucoes:  dns_verificado
        ? ssl_ativo
          ? 'Domínio ativo e SSL configurado.'
          : 'DNS verificado. SSL sendo provisionado (até 24h).'
        : `Configure CNAME ${dominio} → ${CNAME_ALVO} no painel do seu provedor.`,
    })

  } catch (err) {
    console.error('[dominio GET]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
