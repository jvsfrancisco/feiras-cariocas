// Service worker mínimo: deixa o app instalável e prepara os avisos de feira.
// Não guarda cache: toda requisição segue direto para a rede.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request));
});

self.addEventListener('push', (event) => {
  let dados = {};
  try {
    dados = event.data.json();
  } catch {
    // Push sem corpo legível: ainda assim mostra o aviso (o iOS exige)
  }
  event.waitUntil(self.registration.showNotification(dados.title || 'Olha a Feira', {
    body: dados.body || 'Tem feira hoje no seu bairro.',
    icon: '/icon-192.png',
    tag: 'feira-do-dia',
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then((janelas) => {
    const aberta = janelas.find((j) => j.url.includes('/app'));
    return aberta ? aberta.focus() : self.clients.openWindow('/app');
  }));
});
