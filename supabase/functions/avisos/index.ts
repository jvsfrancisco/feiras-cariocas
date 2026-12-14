import { avisosDoDia, portas } from './adapter.ts';
import { enviarTodos } from './core.ts';

const resposta = (corpo: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });

// Só o agendamento chama: sem CORS, e o segredo próprio substitui o JWT (deploy com --no-verify-jwt).
Deno.serve(async (req) => {
  if (req.method !== 'POST') return resposta({ codigo: 'invalido' }, 405);
  if (new URL(req.url).pathname.split('/').pop() !== 'enviar') return resposta({ codigo: 'invalido' }, 404);
  const segredo = Deno.env.get('AVISOS_EDGE_SECRET');
  if (!segredo || req.headers.get('Authorization') !== `Bearer ${segredo}`) return resposta({ codigo: 'nao_autorizado' }, 401);
  try {
    const vapid = {
      subject: Deno.env.get('VAPID_SUBJECT') ?? '',
      publicKey: Deno.env.get('VAPID_PUBLIC_KEY') ?? '',
      privateKey: Deno.env.get('VAPID_PRIVATE_KEY') ?? '',
    };
    return resposta({ codigo: 'ok', ...await enviarTodos(await avisosDoDia(), portas(vapid)) });
  } catch {
    return resposta({ codigo: 'interno' }, 500);
  }
});
