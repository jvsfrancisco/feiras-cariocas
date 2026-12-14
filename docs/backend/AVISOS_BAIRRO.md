# Avisos por bairro (notificação web)

Status: implementado no código, falta implantar (ver "Implantação").

## O que faz

- A pessoa toca em "Avisar meu bairro" e escolhe **um bairro**.
- Todo dia, às **7h (horário de Brasília)**, o servidor envia uma notificação para quem escolheu o bairro, se houver feira nele naquele dia. Título: "Tem feira hoje: Tijuca". Corpo: "Rua X, das 7h às 13h."
- Com mais de uma feira no bairro, vai uma só notificação: "2 feiras: Rua X e mais 1, das 7h às 13h."
- Funciona no Chrome e no Firefox. No iPhone, só com o app instalado na tela de início (iOS 16.4 ou mais novo).

## O que não faz

- Não usa localização.
- Não avisa em tempo real. Só o aviso diário.

## Privacidade

- Guarda: hash do identificador anônimo da sessão, bairro, dados da inscrição push (`endpoint`, `p256dh`, `auth`) e data.
- Não guarda: coordenadas, IP, nome, e-mail.
- Desativar apaga a linha, assim como "apagar meus dados". Inscrição recusada pelo serviço de push (404/410) é apagada no envio.

## Banco

- Tabela `public.avisos_inscricoes` (migração `20261113000100`), com RLS e sem políticas.
- Migração `20261214000100`: `registrar_aviso(p_bairro, p_endpoint, p_p256dh, p_auth)` e `cancelar_aviso(p_endpoint)` usam `auth.uid()`, só para `authenticated`. `avisos_do_dia()` só para `service_role`.

## Envio

- Edge Function `avisos`, `POST /avisos/enviar`, autenticada por `Authorization: Bearer <AVISOS_EDGE_SECRET>`.
- A função só fala com os serviços de push conhecidos (Google, Mozilla, Apple, Microsoft).
- Testes: `deno test supabase/functions/avisos/`.

## Front-end

- `public/sw.js` mostra a notificação e abre `/app` no toque.
- `src/api/avisos.js` e `src/components/AvisoBairroSheet.jsx`.
- O botão só aparece com `VITE_VAPID_PUBLIC_KEY` definida. A permissão só é pedida quando a pessoa toca em ativar.

## Implantação

1. Gerar o par VAPID: `npx web-push generate-vapid-keys`.
2. Aplicar a migração `20261214000100_avisos_push.sql`.
3. Segredos da função: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (um `mailto:` de contato) e `AVISOS_EDGE_SECRET` (texto aleatório longo).
4. `supabase functions deploy avisos --no-verify-jwt`.
5. Guardar o segredo no Vault e agendar (SQL, trocando `<SEGREDO>`):

```sql
SELECT vault.create_secret('<SEGREDO>', 'avisos_edge_secret');

SELECT cron.schedule('avisos-bairro', '0 10 * * *', $$
  SELECT net.http_post(
    url := 'https://luxyogfsvydfovwgfjso.supabase.co/functions/v1/avisos/enviar',
    headers := pg_catalog.jsonb_build_object('Authorization', 'Bearer ' ||
      (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'avisos_edge_secret')),
    timeout_milliseconds := 30000
  );
$$);
```

6. Na Vercel, definir `VITE_VAPID_PUBLIC_KEY` com a chave pública e fazer o deploy.
7. Ativar num celular e disparar o envio uma vez à mão para conferir.
