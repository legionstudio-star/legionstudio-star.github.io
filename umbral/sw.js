// UMBRAL · service worker del residente: muestra "Portería llamando" aunque la app esté cerrada
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// Instalable como app: responde siempre desde la red (los datos viven en la nube y en el equipo)
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { titulo: 'Portería llamando', cuerpo: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Portería llamando', {
    body: (d.cuerpo || 'Toca para contestar') + ' · Toca para contestar',
    tag: 'umbral-llamada', renotify: true, requireInteraction: true,
    vibrate: [600, 250, 600, 250, 600, 250, 600],
    icon: 'icono-app-192.png', badge: 'icono-app-192.png',
    data: { url: 'residente.html?llamada=' + encodeURIComponent(d.callId || '') },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data && e.notification.data.url || 'residente.html', self.registration.scope).href;
  e.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const abierta = ventanas.find((w) => w.url.includes('residente.html'));
    if (abierta) { await abierta.focus(); abierta.postMessage({ tipo: 'contestar' }); return; }
    await self.clients.openWindow(url);
  })());
});
