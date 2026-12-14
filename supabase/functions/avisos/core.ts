export type Feira = { endereco: string; inicio: string; fim: string };
export type Aviso = { dispositivo_hash: string; bairro: string; endpoint: string; p256dh: string; auth: string; feiras: Feira[] };

const hora = (h: string) => h.replace(/^0?(\d+):00$/, '$1h').replace(/^0?(\d+):(\d\d)$/, '$1h$2');

// O bairro vai no título: "no Caju / na Tijuca / em Copacabana" não dá para acertar em 94 nomes.
export function mensagem(bairro: string, feiras: Feira[]): { title: string; body: string } {
  const inicio = feiras.map((f) => f.inicio).sort()[0];
  const fim = feiras.map((f) => f.fim).sort().at(-1)!;
  const horario = `das ${hora(inicio)} às ${hora(fim)}`;
  const ruas = feiras.length === 1
    ? feiras[0].endereco
    : `${feiras.length} feiras: ${feiras[0].endereco} e mais ${feiras.length - 1}`;
  return { title: `Tem feira hoje: ${bairro}`, body: `${ruas}, ${horario}.` };
}

// O endpoint vem do navegador de quem se inscreveu; a função só fala com serviços de push conhecidos.
export function hostPermitido(endpoint: string): boolean {
  let u: URL;
  try { u = new URL(endpoint); } catch { return false; }
  if (u.protocol !== 'https:' || u.port || u.username || u.password) return false;
  return u.hostname === 'fcm.googleapis.com'
    || ['.push.services.mozilla.com', '.push.apple.com', '.notify.windows.com'].some((s) => u.hostname.endsWith(s));
}

export type Portas = {
  enviar(aviso: Aviso, payload: string): Promise<number>;
  remover(dispositivo_hash: string): Promise<void>;
};

export async function enviarTodos(avisos: Aviso[], portas: Portas, lote = 20) {
  const total = { enviados: 0, removidos: 0, falhas: 0 };
  const um = async (a: Aviso) => {
    const status = hostPermitido(a.endpoint) ? await portas.enviar(a, JSON.stringify(mensagem(a.bairro, a.feiras))) : 410;
    if (status === 404 || status === 410) {
      await portas.remover(a.dispositivo_hash);
      total.removidos++;
    } else if (status >= 200 && status < 300) total.enviados++;
    else total.falhas++;
  };
  for (let i = 0; i < avisos.length; i += lote) {
    const r = await Promise.allSettled(avisos.slice(i, i + lote).map(um));
    total.falhas += r.filter((x) => x.status === 'rejected').length;
  }
  return total;
}
