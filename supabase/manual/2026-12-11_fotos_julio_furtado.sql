-- Duas fotos da feira 50 (Av. Julio Furtado), tiradas em 2026-12-11, publicadas à mão.
-- ANTES: subir os 4 JPEGs no bucket `fotos` (raiz, sem pasta) com estes nomes exatos:
--   fc357386-9e5b-4b8b-8b1a-8a02d508c130.jpg  e  fc357386-9e5b-4b8b-8b1a-8a02d508c130_mini.jpg
--   fd714fd0-70fd-4462-be5b-c41823de86a6.jpg  e  fd714fd0-70fd-4462-be5b-c41823de86a6_mini.jpg
-- Depois rodar no SQL Editor. Repete o que registrar_promocao_foto faz, sem device e sem checar presença.
BEGIN;
WITH novas(id) AS (VALUES
  ('fc357386-9e5b-4b8b-8b1a-8a02d508c130'::uuid),
  ('fd714fd0-70fd-4462-be5b-c41823de86a6'::uuid)
), ins AS (
  INSERT INTO private.fotos (id, feira_id, device_id, estado, caminho, caminho_mini, client_uuid, decidido_em)
  SELECT id, '50', NULL, 'visivel', id::text || '.jpg', id::text || '_mini.jpg', pg_catalog.gen_random_uuid(), pg_catalog.now()
  FROM novas
  ON CONFLICT (id) DO NOTHING
  RETURNING id, feira_id, caminho, caminho_mini, criado_em
)
INSERT INTO public.pub_fotos (id, feira_id, caminho, caminho_mini, criado_em)
SELECT id, feira_id, caminho, caminho_mini, criado_em FROM ins;
COMMIT;
-- Conferir (feira 50 deve ter 2, e no máximo config.fotos_visiveis_por_feira = 12):
-- SELECT id, caminho, criado_em FROM public.pub_fotos WHERE feira_id = '50';
