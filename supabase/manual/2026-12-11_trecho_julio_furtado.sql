-- Trecho curado da feira 50 (Av. Julio Furtado, sexta): da Praça Edmundo Rego até a esquina com a Rua Caruaru.
-- Pontos vindos do OpenStreetMap (way 69162319). Rodar no SQL Editor do Supabase.
BEGIN;

INSERT INTO public.trechos (id, feira_id, pontos, geom, origem, estado, motivo, anterior_id, autor_hash, criado_em, fechado_em)
VALUES (
  '00000000-0000-4000-8000-000000000050'::uuid, '50',
  '[[-22.922158,-43.264596],[-22.921067,-43.265108],[-22.920083,-43.265559]]'::jsonb,
  extensions.ST_GeogFromText('SRID=4326;LINESTRING(-43.264596 -22.922158, -43.265108 -22.921067, -43.265559 -22.920083)'),
  'curado', 'aberta', NULL, NULL, NULL, pg_catalog.now(), NULL
)
ON CONFLICT (id) DO UPDATE SET pontos = EXCLUDED.pontos, geom = EXCLUDED.geom;

-- Aprova este trecho, marca o anterior como substituído, cancela propostas abertas e sincroniza o público.
SELECT admin.reverter_trecho('50', '00000000-0000-4000-8000-000000000050'::uuid);

COMMIT;

-- Conferir:
-- SELECT id, trecho_vigente_id FROM public.feiras WHERE id = '50';
-- SELECT id, estado, origem, pontos FROM public.trechos WHERE feira_id = '50' ORDER BY criado_em;
