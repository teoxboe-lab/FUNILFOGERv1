-- ──────────────────────────────────────────────────────────────
-- Migração complementar — colunas e funções referenciadas no código
-- Execute após schema_completo.sql
-- ──────────────────────────────────────────────────────────────

-- 1. Coluna dominio em funis_gerados (usada em api/admin/dominio)
ALTER TABLE funis_gerados
  ADD COLUMN IF NOT EXISTS dominio TEXT;

-- 2. Coluna motivo_rejeicao em biblioteca_criativos (usada em api/admin/moderar-video)
ALTER TABLE biblioteca_criativos
  ADD COLUMN IF NOT EXISTS motivo_rejeicao TEXT;

-- 3. RPC incrementar_usos_video (usada em lib/funnel/gerar-core.ts)
--    Incrementa total_usos atomicamente para evitar race conditions
CREATE OR REPLACE FUNCTION incrementar_usos_video(video_uuid UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE biblioteca_criativos
     SET total_usos = COALESCE(total_usos, 0) + 1
   WHERE id = video_uuid;
END;
$$;

-- 4. Index para busca de domínio customizado
CREATE INDEX IF NOT EXISTS idx_funis_gerados_dominio
  ON funis_gerados (dominio)
  WHERE dominio IS NOT NULL;

-- 5. Tabela convites (usada em api/admin/convites)
CREATE TABLE IF NOT EXISTS convites (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code       TEXT NOT NULL UNIQUE,
  email      TEXT NOT NULL,
  role       TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('editor', 'admin')),
  usado      BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  usado_em   TIMESTAMPTZ
);

ALTER TABLE convites ENABLE ROW LEVEL SECURITY;

-- Apenas admins podem ver e gerenciar convites
CREATE POLICY "admin_convites_all" ON convites
  FOR ALL
  TO authenticated
  USING (get_my_role() = 'admin')
  WITH CHECK (get_my_role() = 'admin');

-- 6. Tabela dominios_custom (usada em api/admin/dominio GET/POST)
CREATE TABLE IF NOT EXISTS dominios_custom (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  funil_id       UUID NOT NULL REFERENCES funis_gerados(id) ON DELETE CASCADE,
  dominio        TEXT NOT NULL,
  dns_verificado BOOLEAN NOT NULL DEFAULT FALSE,
  ssl_ativo      BOOLEAN NOT NULL DEFAULT FALSE,
  status         TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'ativo', 'erro')),
  criado_em      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (funil_id)
);

ALTER TABLE dominios_custom ENABLE ROW LEVEL SECURITY;

-- Dono do funil pode ver seu próprio domínio
CREATE POLICY "usuario_dominio_select" ON dominios_custom
  FOR SELECT TO authenticated
  USING (
    funil_id IN (
      SELECT id FROM funis_gerados WHERE user_id = auth.uid()
    )
  );

-- Apenas service role (via createAdminClient) pode inserir/atualizar
-- As rotas de API usam createAdminClient() que bypassa RLS

-- 7. Storage buckets (execute via Supabase Dashboard ou CLI)
-- Criar manualmente no painel: Storage → New bucket
--   Nome: videos      | Public: true | Limit: 524288000 (500MB)
--   Nome: thumbnails  | Public: true | Limit: 10485760  (10MB)
--
-- Policies necessárias para o bucket 'videos':
--   INSERT: authenticated (role = editor ou admin, status = ativo)
--   SELECT: public (anon)
--   DELETE: authenticated (apenas o editor dono ou admin)
