import webpush from 'web-push';
import { montarPedido } from './adapter.ts';
import { type Aviso, enviarTodos, hostPermitido, mensagem } from './core.ts';

function igual<T>(a: T, b: T) {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`esperado ${JSON.stringify(b)}, obtido ${JSON.stringify(a)}`);
}

const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

const aviso = (hash: string, endpoint: string): Aviso => ({
  dispositivo_hash: hash, bairro: 'Caju', endpoint, p256dh: '', auth: '',
  feiras: [{ endereco: 'Rua A', inicio: '06:00', fim: '13:00' }],
});

Deno.test('mensagem de uma e de várias feiras', () => {
  igual(mensagem('Caju', aviso('a', '').feiras), { title: 'Tem feira hoje: Caju', body: 'Rua A, das 6h às 13h.' });
  igual(mensagem('Tijuca', [
    { endereco: 'Rua B', inicio: '07:30', fim: '13:00' },
    { endereco: 'Rua C', inicio: '10:00', fim: '14:00' },
  ]).body, '2 feiras: Rua B e mais 1, das 7h30 às 14h.');
});

Deno.test('só serviços de push conhecidos', () => {
  igual(['https://fcm.googleapis.com/fcm/send/x', 'https://web.push.apple.com/x', 'https://updates.push.services.mozilla.com/x', 'https://wns2.notify.windows.com/x'].map(hostPermitido), [true, true, true, true]);
  igual(['http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.com/x', 'https://evilpush.apple.com/x', 'https://127.0.0.1/x', 'https://fcm.googleapis.com:8443/x', 'x'].map(hostPermitido), [false, false, false, false, false, false]);
});

Deno.test('envio remove inscrição morta e não para numa falha', async () => {
  const removidos: string[] = [];
  const r = await enviarTodos([
    aviso('ok', 'https://fcm.googleapis.com/ok'),
    aviso('morta', 'https://fcm.googleapis.com/410'),
    aviso('erro', 'https://fcm.googleapis.com/500'),
    aviso('rede', 'https://fcm.googleapis.com/rede'),
    aviso('estranha', 'https://evil.com/x'),
  ], {
    enviar: (a) => a.dispositivo_hash === 'rede' ? Promise.reject(new Error('rede')) : Promise.resolve({ ok: 201, morta: 410, erro: 500 }[a.dispositivo_hash]!),
    remover: (h) => { removidos.push(h); return Promise.resolve(); },
  }, 2);
  igual(r, { enviados: 1, removidos: 2, falhas: 2 });
  igual(removidos.sort(), ['estranha', 'morta']);
});

Deno.test('web-push monta o pedido cifrado no Deno', async () => {
  const par = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const chaves = webpush.generateVAPIDKeys();
  const { url, init } = montarPedido(
    { ...aviso('a', 'https://fcm.googleapis.com/fcm/send/x'), p256dh: b64(await crypto.subtle.exportKey('raw', par.publicKey)), auth: b64(crypto.getRandomValues(new Uint8Array(16))) },
    '{"title":"t"}',
    { subject: 'mailto:teste@example.com', ...chaves },
  );
  igual(url, 'https://fcm.googleapis.com/fcm/send/x');
  igual(init.method, 'POST');
  igual(init.headers['Content-Encoding'], 'aes128gcm');
  igual(String(init.headers.TTL), '21600');
  igual(init.headers.Authorization.startsWith('vapid t='), true);
  igual(init.body.length > 80, true);
});
