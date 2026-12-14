import webpush from 'web-push';
import type { Aviso, Portas } from './core.ts';

export type Vapid = { subject: string; publicKey: string; privateKey: string };

export function montarPedido(aviso: Aviso, payload: string, vapid: Vapid) {
  const pedido = webpush.generateRequestDetails(
    { endpoint: aviso.endpoint, keys: { p256dh: aviso.p256dh, auth: aviso.auth } },
    payload,
    // 6h: aviso das 7h não faz sentido depois do fim da feira.
    { vapidDetails: vapid, TTL: 6 * 3600 },
  );
  // O fetch calcula o Content-Length sozinho.
  const { 'Content-Length': _, ...headers } = pedido.headers as Record<string, string>;
  return { url: pedido.endpoint, init: { method: pedido.method, headers, body: new Uint8Array(pedido.body as Uint8Array) } };
}

const url = () => Deno.env.get('SUPABASE_URL')?.replace(/\/+$/, '') ?? '';

async function banco(path: string, method: string): Promise<Response> {
  const chave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const res = await fetch(`${url()}/rest/v1/${path}`, {
    method,
    headers: { apikey: chave, Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
    body: method === 'POST' ? '{}' : undefined,
  });
  if (!res.ok) throw new Error('interno');
  return res;
}

export const avisosDoDia = async (): Promise<Aviso[]> => await (await banco('rpc/avisos_do_dia', 'POST')).json();

export function portas(vapid: Vapid): Portas {
  return {
    async enviar(aviso, payload) {
      const { url, init } = montarPedido(aviso, payload, vapid);
      const res = await fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(10_000) });
      await res.body?.cancel();
      return res.status;
    },
    async remover(hash) {
      await banco(`avisos_inscricoes?dispositivo_hash=eq.${encodeURIComponent(hash)}`, 'DELETE');
    },
  };
}
