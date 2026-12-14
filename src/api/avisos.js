// Aviso diário (web push) da feira de um bairro. Ver docs/backend/AVISOS_BAIRRO.md.
import { backendAtivo, chamarRpc, CHAVE_AVISO } from './client.js';

const VAPID = (import.meta.env?.VITE_VAPID_PUBLIC_KEY ?? '').trim();

// Sem a chave pública o botão nem aparece.
export const avisosAtivos = backendAtivo && Boolean(VAPID);

export function suporteAviso() {
  const temPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (!temPush) {
    // No iPhone e no iPad o push só existe com o app instalado na tela de início.
    return /iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.standalone !== true
      ? 'ios-instalar'
      : 'sem-suporte';
  }
  return Notification.permission === 'denied' ? 'bloqueado' : 'ok';
}

async function inscricaoAtual() {
  const registro = await navigator.serviceWorker?.getRegistration();
  return (await registro?.pushManager?.getSubscription()) ?? null;
}

// Bairro ativo neste navegador, ou '' se não há inscrição.
export async function lerAviso() {
  try {
    const bairro = localStorage.getItem(CHAVE_AVISO);
    if (!bairro || Notification.permission !== 'granted') return '';
    return (await inscricaoAtual()) ? bairro : '';
  } catch {
    return '';
  }
}

// Chamar direto do toque: o iOS só aceita pedir a permissão a partir de um gesto.
export async function ativarAviso(bairro) {
  if ((await Notification.requestPermission()) !== 'granted') return { codigo: 'bloqueado' };
  await navigator.serviceWorker.register('/sw.js');
  const registro = await navigator.serviceWorker.ready;
  const inscricao = await registro.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: VAPID,
  });
  const { endpoint, keys } = inscricao.toJSON();
  const res = await chamarRpc('registrar_aviso', {
    p_bairro: bairro,
    p_endpoint: endpoint,
    p_p256dh: keys.p256dh,
    p_auth: keys.auth,
  });
  if (res.codigo === 'ok') localStorage.setItem(CHAVE_AVISO, bairro);
  return res;
}

export async function desativarAviso() {
  const inscricao = await inscricaoAtual();
  try {
    await chamarRpc('cancelar_aviso', { p_endpoint: inscricao?.endpoint ?? null });
  } catch {
    // Sem rede: cancelar no navegador já basta, o servidor apaga a inscrição no próximo envio.
  }
  await inscricao?.unsubscribe();
  localStorage.removeItem(CHAVE_AVISO);
}
