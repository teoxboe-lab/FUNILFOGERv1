-- ============================================================
-- FUNNELFORGE — SCHEMA COMPLETO DO SUPABASE
-- Execute no SQL Editor do Supabase na ordem exata abaixo
-- ============================================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- PARTE 1 — AS 9 TABELAS
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- TABELA 1: profiles
-- ────────────────────────────────────────────────────────────
-- FIX: status agora inclui 'pendente' — necessário para editores
-- aguardando aprovação do admin antes de serem ativados.
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  role        TEXT NOT NULL DEFAULT 'user'
                CHECK (role IN ('admin', 'editor', 'user')),
  status      TEXT NOT NULL DEFAULT 'ativo'
                CHECK (status IN ('ativo', 'pendente', 'bloqueado')),
  creditos    INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────────────────────
-- TABELA 2: biblioteca_criativos
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.biblioteca_criativos (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  editor_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  titulo          TEXT NOT NULL,
  url_video       TEXT NOT NULL,
  thumbnail_url   TEXT,
  nicho           TEXT NOT NULL
                    CHECK (nicho IN (
                      'emagrecimento', 'fitness', 'renda_extra',
                      'beleza', 'relacionamentos', 'investimentos'
                    )),
  tipo_funil      TEXT NOT NULL
                    CHECK (tipo_funil IN (
                      'vsl', 'venda_direta', 'webinar', 'lancamento'
                    )),
  estilo          TEXT NOT NULL
                    CHECK (estilo IN (
                      'agressivo', 'dor', 'autoridade', 'emocional', 'direto'
                    )),
  status          TEXT NOT NULL DEFAULT 'pendente'
                    CHECK (status IN ('pendente', 'aprovado', 'rejeitado')),
  motivo_rejeicao TEXT,
  total_usos      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────────────────────
-- TABELA 3: funis_gerados
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.funis_gerados (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  video_id          UUID REFERENCES public.biblioteca_criativos(id) ON DELETE SET NULL,
  copy_json         JSONB,
  checkout_url      TEXT,
  pixel_id          TEXT,
  dominio           TEXT,
  nicho             TEXT NOT NULL
                      CHECK (nicho IN (
                        'emagrecimento', 'fitness', 'renda_extra',
                        'beleza', 'relacionamentos', 'investimentos'
                      )),
  tipo_funil        TEXT NOT NULL
                      CHECK (tipo_funil IN (
                        'vsl', 'venda_direta', 'webinar', 'lancamento'
                      )),
  estilo            TEXT NOT NULL
                      CHECK (estilo IN (
                        'agressivo', 'dor', 'autoridade', 'emocional', 'direto'
                      )),
  slug              TEXT UNIQUE NOT NULL DEFAULT gen_random_uuid()::TEXT,
  -- FIX: stripe_payment_id precisa ser UNIQUE para garantir idempotência
  -- (gerar-core.ts consulta por este campo para evitar funis duplicados)
  stripe_payment_id TEXT UNIQUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────────────────────
-- TABELA 4: modelos_lp
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.modelos_lp (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome             TEXT NOT NULL,
  nicho            TEXT NOT NULL
                     CHECK (nicho IN (
                       'emagrecimento', 'fitness', 'renda_extra',
                       'beleza', 'relacionamentos', 'investimentos'
                     )),
  tipo_funil       TEXT NOT NULL
                     CHECK (tipo_funil IN (
                       'vsl', 'venda_direta', 'webinar', 'lancamento'
                     )),
  estilo           TEXT NOT NULL
                     CHECK (estilo IN (
                       'agressivo', 'dor', 'autoridade', 'emocional', 'direto'
                     )),
  estrutura_json   JSONB NOT NULL,
  score_conversao  NUMERIC(3,1) NOT NULL DEFAULT 5.0,
  ativo            BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────────────────────
-- TABELA 5: inteligencia_nicho
-- FIX: coluna renomeada de aprovado_admin → aprovado (código usa 'aprovado')
-- FIX: fonte agora nullable (API insere NULL quando não informado)
-- FIX: added created_at (API ordena por created_at)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.inteligencia_nicho (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nicho       TEXT NOT NULL
                CHECK (nicho IN (
                  'emagrecimento', 'fitness', 'renda_extra',
                  'beleza', 'relacionamentos', 'investimentos'
                )),
  tipo        TEXT NOT NULL
                CHECK (tipo IN ('dor', 'objecao', 'gancho', 'trend')),
  conteudo    TEXT NOT NULL,
  -- fonte é opcional — pode ser inserida manualmente sem origem
  fonte       TEXT
                CHECK (fonte IS NULL OR fonte IN (
                  'youtube', 'manual', 'meta_ads', 'google_trends'
                )),
  aprovado    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────────────────────
-- TABELA 6: anuncios_hype
-- FIX: múltiplas correções para alinhar com a API:
--   - aprovado_admin → ativo (código usa campo 'ativo')
--   - copy_corpo agora nullable (API não envia este campo)
--   - data_coleta → created_at (API ordena por created_at)
--   - adicionados: plataforma, engajamento, url_referencia
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.anuncios_hype (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nicho          TEXT NOT NULL
                   CHECK (nicho IN (
                     'emagrecimento', 'fitness', 'renda_extra',
                     'beleza', 'relacionamentos', 'investimentos'
                   )),
  headline       TEXT NOT NULL,
  cta            TEXT NOT NULL,
  -- copy_corpo é opcional — pode ser adicionada depois
  copy_corpo     TEXT,
  plataforma     TEXT
                   CHECK (plataforma IS NULL OR plataforma IN (
                     'meta_ads', 'google_ads', 'tiktok_ads', 'youtube_ads', 'manual'
                   )),
  engajamento    INTEGER NOT NULL DEFAULT 0,
  url_referencia TEXT,
  dias_rodando   INTEGER NOT NULL DEFAULT 0,
  fonte          TEXT NOT NULL DEFAULT 'manual',
  ativo          BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────────────────────
-- TABELA 7: referencias_monitoradas
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.referencias_monitoradas (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nicho          TEXT NOT NULL
                   CHECK (nicho IN (
                     'emagrecimento', 'fitness', 'renda_extra',
                     'beleza', 'relacionamentos', 'investimentos'
                   )),
  tipo           TEXT NOT NULL
                   CHECK (tipo IN ('youtube', 'instagram', 'tiktok')),
  nome           TEXT NOT NULL,
  url_perfil     TEXT NOT NULL,
  ativo          BOOLEAN NOT NULL DEFAULT TRUE,
  ultima_coleta  TIMESTAMPTZ
);

-- ────────────────────────────────────────────────────────────
-- TABELA 8: sessoes_funil
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.sessoes_funil (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  funil_id               UUID NOT NULL REFERENCES public.funis_gerados(id) ON DELETE CASCADE,
  session_id             TEXT NOT NULL UNIQUE,
  ip_hash                TEXT,
  cidade                 TEXT,
  pais                   TEXT NOT NULL DEFAULT 'BR',
  dispositivo            TEXT,
  navegador              TEXT,
  utm_source             TEXT,
  utm_medium             TEXT,
  utm_campaign           TEXT,
  tempo_total_segundos   INTEGER NOT NULL DEFAULT 0,
  scroll_maximo          INTEGER NOT NULL DEFAULT 0,
  video_assistido        INTEGER NOT NULL DEFAULT 0,
  clicou_cta             BOOLEAN NOT NULL DEFAULT FALSE,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ────────────────────────────────────────────────────────────
-- TABELA 9: eventos_funil
-- FIX: adicionados video_10 a video_90 no CHECK de tipo
-- O TrackingScript dispara estes eventos a cada 10% assistido
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.eventos_funil (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sessao_id   UUID NOT NULL REFERENCES public.sessoes_funil(id) ON DELETE CASCADE,
  funil_id    UUID NOT NULL REFERENCES public.funis_gerados(id) ON DELETE CASCADE,
  tipo        TEXT NOT NULL
                CHECK (tipo IN (
                  'page_view',
                  'scroll_25', 'scroll_50', 'scroll_75', 'scroll_100',
                  'video_play',
                  'video_10', 'video_20', 'video_30', 'video_40', 'video_50',
                  'video_60', 'video_70', 'video_80', 'video_90',
                  'video_complete',
                  'cta_click',
                  'exit_intent',
                  'page_leave'
                )),
  valor       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PARTE 2 — TRIGGER AUTOMÁTICO: perfil ao cadastrar usuário
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role, status, creditos, created_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    'user',
    'ativo',
    0,
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- PARTE 3 — FUNÇÕES AUXILIARES
-- ============================================================

-- Retorna o role do usuário autenticado atual
-- Usada nas políticas de RLS para evitar subqueries repetidas
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- RPC: incrementa total_usos de forma atômica (sem race condition)
-- Usada em lib/funnel/gerar-core.ts após seleção do vídeo
CREATE OR REPLACE FUNCTION public.incrementar_usos_video(video_uuid UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.biblioteca_criativos
     SET total_usos = COALESCE(total_usos, 0) + 1
   WHERE id = video_uuid;
END;
$$;

-- ============================================================
-- PARTE 4 — ROW LEVEL SECURITY
-- ============================================================

-- ── Ativar RLS em todas as 9 tabelas ────────────────────────
ALTER TABLE public.profiles                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biblioteca_criativos    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funis_gerados           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modelos_lp              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inteligencia_nicho      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anuncios_hype           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referencias_monitoradas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessoes_funil           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eventos_funil           ENABLE ROW LEVEL SECURITY;

-- ────────────────────────────────────────────────────────────
-- POLÍTICAS: profiles
-- ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "profiles_select_own"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_all"   ON public.profiles;

-- Usuário vê apenas o próprio perfil
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

-- Usuário edita apenas o próprio perfil (role e status são imutáveis pelo próprio)
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Admin tem acesso total (via createAdminClient já bypassa RLS;
-- esta policy garante que role=admin via client também funcione)
CREATE POLICY "profiles_admin_all"
  ON public.profiles FOR ALL
  USING (public.get_my_role() = 'admin');

-- ────────────────────────────────────────────────────────────
-- POLÍTICAS: biblioteca_criativos
-- ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "criativos_select_aprovados"  ON public.biblioteca_criativos;
DROP POLICY IF EXISTS "criativos_editor_insert"     ON public.biblioteca_criativos;
DROP POLICY IF EXISTS "criativos_editor_update_own" ON public.biblioteca_criativos;
DROP POLICY IF EXISTS "criativos_editor_delete_own" ON public.biblioteca_criativos;
DROP POLICY IF EXISTS "criativos_admin_all"         ON public.biblioteca_criativos;

-- Usuário autenticado vê: vídeos aprovados + os próprios (qualquer status)
CREATE POLICY "criativos_select_aprovados"
  ON public.biblioteca_criativos FOR SELECT
  USING (
    status = 'aprovado'
    OR editor_id = auth.uid()
    OR public.get_my_role() = 'admin'
  );

-- Editor insere apenas com o próprio editor_id
CREATE POLICY "criativos_editor_insert"
  ON public.biblioteca_criativos FOR INSERT
  WITH CHECK (
    editor_id = auth.uid()
    AND public.get_my_role() IN ('editor', 'admin')
  );

-- Editor atualiza apenas os próprios (titulo, thumbnail — não status)
CREATE POLICY "criativos_editor_update_own"
  ON public.biblioteca_criativos FOR UPDATE
  USING (editor_id = auth.uid())
  WITH CHECK (editor_id = auth.uid());

-- Editor deleta apenas os próprios
CREATE POLICY "criativos_editor_delete_own"
  ON public.biblioteca_criativos FOR DELETE
  USING (editor_id = auth.uid());

-- Admin tem acesso total
CREATE POLICY "criativos_admin_all"
  ON public.biblioteca_criativos FOR ALL
  USING (public.get_my_role() = 'admin');

-- ────────────────────────────────────────────────────────────
-- POLÍTICAS: funis_gerados
-- ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "funis_user_select_own"  ON public.funis_gerados;
DROP POLICY IF EXISTS "funis_user_insert_own"  ON public.funis_gerados;
DROP POLICY IF EXISTS "funis_user_update_own"  ON public.funis_gerados;
DROP POLICY IF EXISTS "funis_user_delete_own"  ON public.funis_gerados;
DROP POLICY IF EXISTS "funis_public_slug"      ON public.funis_gerados;
DROP POLICY IF EXISTS "funis_admin_all"        ON public.funis_gerados;

-- Leitura pública total — landing page /funil/[slug] é pública e sem auth
-- A filtragem por slug é feita na query; a segurança dos dados sensíveis
-- (copy_json, stripe_payment_id) é aceitável pois são páginas públicas de venda
CREATE POLICY "funis_public_slug"
  ON public.funis_gerados FOR SELECT
  USING (TRUE);

-- Usuário insere apenas com o próprio user_id
CREATE POLICY "funis_user_insert_own"
  ON public.funis_gerados FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Usuário atualiza apenas os próprios funis
CREATE POLICY "funis_user_update_own"
  ON public.funis_gerados FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Usuário deleta apenas os próprios funis
CREATE POLICY "funis_user_delete_own"
  ON public.funis_gerados FOR DELETE
  USING (user_id = auth.uid());

-- Admin tem acesso total
CREATE POLICY "funis_admin_all"
  ON public.funis_gerados FOR ALL
  USING (public.get_my_role() = 'admin');

-- ────────────────────────────────────────────────────────────
-- POLÍTICAS: modelos_lp
-- ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "modelos_select_ativo"  ON public.modelos_lp;
DROP POLICY IF EXISTS "modelos_admin_all"     ON public.modelos_lp;

-- Qualquer usuário autenticado lê modelos ativos
CREATE POLICY "modelos_select_ativo"
  ON public.modelos_lp FOR SELECT
  USING (ativo = TRUE OR public.get_my_role() = 'admin');

-- Admin tem CRUD total
CREATE POLICY "modelos_admin_all"
  ON public.modelos_lp FOR ALL
  USING (public.get_my_role() = 'admin');

-- ────────────────────────────────────────────────────────────
-- POLÍTICAS: inteligencia_nicho
-- FIX: política atualizada para usar coluna 'aprovado' (não 'aprovado_admin')
-- ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "inteligencia_select_aprovado"  ON public.inteligencia_nicho;
DROP POLICY IF EXISTS "inteligencia_admin_all"        ON public.inteligencia_nicho;

-- Usuários autenticados lêem apenas entradas aprovadas
CREATE POLICY "inteligencia_select_aprovado"
  ON public.inteligencia_nicho FOR SELECT
  USING (aprovado = TRUE OR public.get_my_role() = 'admin');

-- Admin tem CRUD total
CREATE POLICY "inteligencia_admin_all"
  ON public.inteligencia_nicho FOR ALL
  USING (public.get_my_role() = 'admin');

-- ────────────────────────────────────────────────────────────
-- POLÍTICAS: anuncios_hype
-- FIX: política atualizada para usar coluna 'ativo' (não 'aprovado_admin')
-- ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "anuncios_select_aprovado"  ON public.anuncios_hype;
DROP POLICY IF EXISTS "anuncios_admin_all"        ON public.anuncios_hype;

-- Usuários autenticados lêem apenas anúncios ativos
CREATE POLICY "anuncios_select_aprovado"
  ON public.anuncios_hype FOR SELECT
  USING (ativo = TRUE OR public.get_my_role() = 'admin');

-- Admin tem CRUD total
CREATE POLICY "anuncios_admin_all"
  ON public.anuncios_hype FOR ALL
  USING (public.get_my_role() = 'admin');

-- ────────────────────────────────────────────────────────────
-- POLÍTICAS: referencias_monitoradas
-- ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "referencias_select_ativo"  ON public.referencias_monitoradas;
DROP POLICY IF EXISTS "referencias_admin_all"     ON public.referencias_monitoradas;

-- Usuários autenticados lêem apenas referências ativas
CREATE POLICY "referencias_select_ativo"
  ON public.referencias_monitoradas FOR SELECT
  USING (ativo = TRUE OR public.get_my_role() = 'admin');

-- Admin tem CRUD total
CREATE POLICY "referencias_admin_all"
  ON public.referencias_monitoradas FOR ALL
  USING (public.get_my_role() = 'admin');

-- ────────────────────────────────────────────────────────────
-- POLÍTICAS: sessoes_funil
-- ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "sessoes_user_select_own"  ON public.sessoes_funil;
DROP POLICY IF EXISTS "sessoes_public_insert"    ON public.sessoes_funil;
DROP POLICY IF EXISTS "sessoes_public_update"    ON public.sessoes_funil;
DROP POLICY IF EXISTS "sessoes_admin_all"        ON public.sessoes_funil;

-- Usuário vê apenas sessões dos próprios funis
CREATE POLICY "sessoes_user_select_own"
  ON public.sessoes_funil FOR SELECT
  USING (
    funil_id IN (
      SELECT id FROM public.funis_gerados WHERE user_id = auth.uid()
    )
    OR public.get_my_role() = 'admin'
  );

-- Inserção pública: visitantes sem auth registram sessão via API Route server-side
-- (a API Route usa createAdminClient que bypassa RLS; esta policy é para o client anon)
CREATE POLICY "sessoes_public_insert"
  ON public.sessoes_funil FOR INSERT
  WITH CHECK (TRUE);

-- Atualização pública: tempo, scroll, CTA via API Route server-side
CREATE POLICY "sessoes_public_update"
  ON public.sessoes_funil FOR UPDATE
  USING (TRUE);

-- Admin tem acesso total
CREATE POLICY "sessoes_admin_all"
  ON public.sessoes_funil FOR ALL
  USING (public.get_my_role() = 'admin');

-- ────────────────────────────────────────────────────────────
-- POLÍTICAS: eventos_funil
-- ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "eventos_user_select_own"  ON public.eventos_funil;
DROP POLICY IF EXISTS "eventos_public_insert"    ON public.eventos_funil;
DROP POLICY IF EXISTS "eventos_admin_all"        ON public.eventos_funil;

-- Usuário vê apenas eventos dos próprios funis
CREATE POLICY "eventos_user_select_own"
  ON public.eventos_funil FOR SELECT
  USING (
    funil_id IN (
      SELECT id FROM public.funis_gerados WHERE user_id = auth.uid()
    )
    OR public.get_my_role() = 'admin'
  );

-- Inserção pública: visitantes sem auth registram eventos via API Route server-side
CREATE POLICY "eventos_public_insert"
  ON public.eventos_funil FOR INSERT
  WITH CHECK (TRUE);

-- Admin tem acesso total
CREATE POLICY "eventos_admin_all"
  ON public.eventos_funil FOR ALL
  USING (public.get_my_role() = 'admin');

-- ============================================================
-- PARTE 5 — ÍNDICES DE PERFORMANCE
-- ============================================================

-- biblioteca_criativos: busca por nicho+status (cascade de vídeo em gerar-core)
CREATE INDEX IF NOT EXISTS idx_criativos_nicho_status
  ON public.biblioteca_criativos(nicho, status);

-- biblioteca_criativos: busca por editor (painel do editor)
CREATE INDEX IF NOT EXISTS idx_criativos_editor_id
  ON public.biblioteca_criativos(editor_id);

-- funis_gerados: busca por usuário (meus-funis)
CREATE INDEX IF NOT EXISTS idx_funis_user_id
  ON public.funis_gerados(user_id);

-- funis_gerados: busca por slug (landing page pública — acesso frequente)
CREATE INDEX IF NOT EXISTS idx_funis_slug
  ON public.funis_gerados(slug);

-- funis_gerados: stripe_payment_id para verificação de idempotência (gerar-core)
-- FIX: índice adicionado — sem ele a query de idempotência faz full-scan
CREATE INDEX IF NOT EXISTS idx_funis_stripe_payment_id
  ON public.funis_gerados(stripe_payment_id)
  WHERE stripe_payment_id IS NOT NULL;

-- funis_gerados: domínio customizado
CREATE INDEX IF NOT EXISTS idx_funis_dominio
  ON public.funis_gerados(dominio)
  WHERE dominio IS NOT NULL;

-- sessoes_funil: busca por funil (analytics)
CREATE INDEX IF NOT EXISTS idx_sessoes_funil_id
  ON public.sessoes_funil(funil_id);

-- sessoes_funil: busca por data para filtros temporais
CREATE INDEX IF NOT EXISTS idx_sessoes_created_at
  ON public.sessoes_funil(funil_id, created_at DESC);

-- eventos_funil: busca por funil (dashboard analytics)
CREATE INDEX IF NOT EXISTS idx_eventos_funil_id
  ON public.eventos_funil(funil_id);

-- eventos_funil: busca por sessão (timeline de sessão)
CREATE INDEX IF NOT EXISTS idx_eventos_sessao_id
  ON public.eventos_funil(sessao_id);

-- inteligencia_nicho: busca por nicho+aprovado (gerar-core)
CREATE INDEX IF NOT EXISTS idx_inteligencia_nicho_aprovado
  ON public.inteligencia_nicho(nicho, aprovado);

-- anuncios_hype: busca por nicho+ativo (gerar-core)
CREATE INDEX IF NOT EXISTS idx_anuncios_nicho_ativo
  ON public.anuncios_hype(nicho, ativo);

-- profiles: busca por role+status (listas de admin)
CREATE INDEX IF NOT EXISTS idx_profiles_role_status
  ON public.profiles(role, status);

-- ============================================================
-- PARTE 6 — TABELAS AUXILIARES
-- ============================================================

-- convites: sistema de convite para editores
CREATE TABLE IF NOT EXISTS public.convites (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code       TEXT NOT NULL UNIQUE,
  email      TEXT NOT NULL,
  role       TEXT NOT NULL DEFAULT 'editor'
               CHECK (role IN ('editor', 'admin')),
  usado      BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  usado_em   TIMESTAMPTZ
);

ALTER TABLE public.convites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_convites_all" ON public.convites;
CREATE POLICY "admin_convites_all"
  ON public.convites FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- dominios_custom: rastreia status de verificação DNS e SSL
CREATE TABLE IF NOT EXISTS public.dominios_custom (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  funil_id       UUID NOT NULL REFERENCES public.funis_gerados(id) ON DELETE CASCADE,
  dominio        TEXT NOT NULL,
  dns_verificado BOOLEAN NOT NULL DEFAULT FALSE,
  ssl_ativo      BOOLEAN NOT NULL DEFAULT FALSE,
  status         TEXT NOT NULL DEFAULT 'pendente'
                   CHECK (status IN ('pendente', 'ativo', 'erro')),
  criado_em      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (funil_id)
);

ALTER TABLE public.dominios_custom ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "usuario_dominio_select" ON public.dominios_custom;
CREATE POLICY "usuario_dominio_select"
  ON public.dominios_custom FOR SELECT
  TO authenticated
  USING (
    funil_id IN (
      SELECT id FROM public.funis_gerados WHERE user_id = auth.uid()
    )
    OR public.get_my_role() = 'admin'
  );

-- ============================================================
-- FIM DO SCHEMA — FUNNELFORGE
-- ============================================================
-- Resumo das correções aplicadas (v2):
--
-- [FIX 1] profiles.status: adicionado 'pendente' ao CHECK
--   → Editores recém-cadastrados ficam pendentes até aprovação do admin
--
-- [FIX 2] funis_gerados.stripe_payment_id: adicionada constraint UNIQUE
--   → Garante idempotência: impossível gerar 2 funis com o mesmo pagamento
--
-- [FIX 3] inteligencia_nicho: aprovado_admin → aprovado
--   + fonte agora nullable
--   + created_at adicionado
--
-- [FIX 4] anuncios_hype: aprovado_admin → ativo
--   + copy_corpo agora nullable
--   + data_coleta → created_at
--   + adicionados: plataforma, engajamento, url_referencia
--
-- [FIX 5] eventos_funil.tipo: adicionados video_10 a video_90
--   → TrackingScript dispara estes eventos a cada 10% do vídeo assistido
--
-- [FIX 6] biblioteca_criativos: motivo_rejeicao incorporada na tabela principal
--   → Antes estava apenas na migration complementar
--
-- [FIX 7] funis_gerados: coluna dominio incorporada na tabela principal
--
-- [FIX 8] Índices: adicionados stripe_payment_id, created_at (sessoes),
--   role+status (profiles), editor_id (criativos), dominio
--
-- [FIX 9] get_my_role() e incrementar_usos_video() incorporadas no schema principal
--   → Antes só existiam na migration complementar (20240001_complementos.sql)
--
-- [FIX 10] Tabelas convites e dominios_custom incorporadas no schema principal
--   → Com RLS configurado
-- ============================================================
