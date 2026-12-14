-- Avisos por bairro: as RPCs passam a usar auth.uid() em vez de um id escolhido pelo cliente.

DROP FUNCTION public.registrar_aviso(uuid, text, text, text, text);
DROP FUNCTION public.cancelar_aviso(uuid);

CREATE FUNCTION public.registrar_aviso(p_bairro text, p_endpoint text, p_p256dh text, p_auth text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE v_device uuid := auth.uid(); v_hash text;
BEGIN
  IF v_device IS NULL OR p_bairro IS NULL OR p_endpoint IS NULL OR p_p256dh IS NULL OR p_auth IS NULL
    OR pg_catalog.char_length(p_endpoint) > 2048 OR p_endpoint NOT LIKE 'https://%'
    OR pg_catalog.char_length(p_p256dh) > 256 OR pg_catalog.char_length(p_auth) > 256
    OR NOT EXISTS (SELECT 1 FROM public.feiras WHERE bairro = p_bairro AND status = 'ativa') THEN
    RETURN pg_catalog.jsonb_build_object('codigo', 'invalido');
  END IF;
  v_hash := private.hash_dispositivo(v_device);
  -- O mesmo navegador volta com outra sessão anônima: a inscrição antiga sai antes.
  DELETE FROM public.avisos_inscricoes WHERE endpoint = p_endpoint AND dispositivo_hash <> v_hash;
  INSERT INTO public.avisos_inscricoes (dispositivo_hash, bairro, endpoint, p256dh, auth)
  VALUES (v_hash, p_bairro, p_endpoint, p_p256dh, p_auth)
  ON CONFLICT (dispositivo_hash) DO UPDATE
    SET bairro = EXCLUDED.bairro, endpoint = EXCLUDED.endpoint, p256dh = EXCLUDED.p256dh,
        auth = EXCLUDED.auth, criado_em = pg_catalog.now();
  RETURN pg_catalog.jsonb_build_object('codigo', 'ok');
END;
$$;

-- Apaga também pelo endpoint: a sessão anônima pode ter expirado desde a inscrição.
CREATE FUNCTION public.cancelar_aviso(p_endpoint text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE v_device uuid := auth.uid();
BEGIN
  IF v_device IS NULL THEN RETURN pg_catalog.jsonb_build_object('codigo', 'invalido'); END IF;
  DELETE FROM public.avisos_inscricoes
  WHERE dispositivo_hash = private.hash_dispositivo(v_device) OR endpoint = p_endpoint;
  RETURN pg_catalog.jsonb_build_object('codigo', 'ok');
END;
$$;

-- A Edge Function lê pelo PostgREST, que não expõe o schema private.
ALTER FUNCTION private.avisos_do_dia() SET SCHEMA public;

REVOKE ALL ON FUNCTION public.registrar_aviso(text, text, text, text), public.cancelar_aviso(text), public.avisos_do_dia()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.registrar_aviso(text, text, text, text), public.cancelar_aviso(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.avisos_do_dia() TO service_role;
-- A função de envio apaga as inscrições que o serviço de push recusa (404/410).
GRANT SELECT, DELETE ON public.avisos_inscricoes TO service_role;

CREATE OR REPLACE FUNCTION public.apagar_meus_dados()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_device uuid := auth.uid(); v_hash text; v_feiras_afetadas text[]; v_feiras_trechos text[]; v_feira_id text; v_foto_id uuid;
BEGIN
  IF v_device IS NULL THEN RETURN pg_catalog.jsonb_build_object('codigo','invalido'); END IF;
  FOR v_foto_id IN SELECT id FROM private.fotos WHERE device_id = v_device LOOP
    PERFORM public.registrar_remocao_foto(v_foto_id,v_device);
  END LOOP;
  v_hash := private.hash_dispositivo(v_device);
  DELETE FROM public.avisos_inscricoes WHERE dispositivo_hash = v_hash;
  SELECT pg_catalog.array_agg(DISTINCT feira_id) INTO v_feiras_afetadas FROM private.confirmacoes WHERE device_id = v_device;
  DELETE FROM private.confirmacoes WHERE device_id = v_device;
  DELETE FROM public.votos v WHERE v.device_id = v_device AND (
    (v.tipo = 'trecho' AND EXISTS (SELECT 1 FROM public.trechos t WHERE t.id::text = v.alvo_id AND t.estado = 'aberta'))
    OR (v.tipo IN ('sugestao','denuncia_sugestao') AND EXISTS (SELECT 1 FROM public.feiras f WHERE f.id = v.alvo_id AND f.status = 'pendente')));
  UPDATE public.votos SET device_id = NULL WHERE device_id = v_device;
  SELECT pg_catalog.array_agg(DISTINCT feira_id) INTO v_feiras_trechos FROM public.trechos WHERE autor_hash = v_hash;
  UPDATE public.trechos SET estado = 'cancelada', fechado_em = pg_catalog.now(), autor_hash = NULL, client_uuid = NULL WHERE autor_hash = v_hash AND estado = 'aberta';
  UPDATE public.trechos SET autor_hash = NULL, client_uuid = NULL WHERE autor_hash = v_hash;
  DELETE FROM public.pub_sugestoes WHERE id IN (SELECT id FROM public.feiras WHERE autor_hash = v_hash AND status = 'pendente');
  DELETE FROM public.votos WHERE tipo IN ('sugestao','denuncia_sugestao') AND alvo_id IN (SELECT id FROM public.feiras WHERE autor_hash = v_hash AND status = 'pendente');
  DELETE FROM public.feiras WHERE autor_hash = v_hash AND status = 'pendente';
  UPDATE public.feiras SET autor_hash = NULL, client_uuid = NULL WHERE autor_hash = v_hash;
  UPDATE private.incidentes_ofensa SET expira_em = pg_catalog.now() + interval '90 days' WHERE device_hash = v_hash;
  UPDATE private.dispositivos_bloqueados SET device_id = NULL, expira_em = pg_catalog.now() + interval '90 days' WHERE device_id = v_device OR device_hash = v_hash;
  IF v_feiras_afetadas IS NOT NULL THEN FOREACH v_feira_id IN ARRAY v_feiras_afetadas LOOP PERFORM private.atualizar_pub_confirmacoes(v_feira_id); END LOOP; END IF;
  IF v_feiras_trechos IS NOT NULL THEN FOREACH v_feira_id IN ARRAY v_feiras_trechos LOOP PERFORM private.sincronizar_feira_publica(v_feira_id); END LOOP; END IF;
  DELETE FROM public.pub_trechos pt WHERE NOT EXISTS (SELECT 1 FROM public.trechos t WHERE t.id = pt.id AND t.estado IN ('aprovada','aberta'));
  DELETE FROM auth.users WHERE id = v_device;
  RETURN pg_catalog.jsonb_build_object('codigo','ok');
END;
$$;
REVOKE ALL ON FUNCTION public.apagar_meus_dados() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apagar_meus_dados() TO authenticated;
