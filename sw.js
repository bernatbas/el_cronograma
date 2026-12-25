// Service worker de Babilinia (PWA, branca `pwa`, 25/12/2026).
// A posta NO té `fetch`: no guarda res a la memòria cau. Pugem canvis sovint i els dies especials depenen de liveops.js:
// una versió vella faria perdre un dia especial. Només fa dues coses: mostrar els recordatoris i obrir el joc en tocar-los.
// El push arriba SENSE contingut (així el Worker no ha de xifrar res): el text surt d'aquí, en l'idioma que la pàgina ha
// deixat a la caché 'hb-estat' (veure pwaDesaEstat a joc.html).
const TXT = {
  ca: { t: 'Babilinia', b: 'Els reptes d’avui t’esperen.' },
  es: { t: 'Babilinia', b: 'Los retos de hoy te esperan.' },
  en: { t: 'Babilinia', b: 'Today’s challenges are waiting for you.' }
};
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    let lang = 'ca';
    try { const r = await caches.match('/hb-estat'); if (r) { const j = await r.json(); if (TXT[j.lang]) lang = j.lang; } } catch (_) {}
    const x = TXT[lang];
    await self.registration.showNotification(x.t, {
      body: x.b, icon: '/img/icon-192.png', badge: '/img/icon-192.png', tag: 'repte-diari',
      data: { url: '/joc.html?source=push' }
    });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/joc.html';
  e.waitUntil((async () => {
    const ws = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of ws) { if (new URL(w.url).pathname === '/joc.html' && 'focus' in w) { await w.navigate(url).catch(() => {}); return w.focus(); } }
    return self.clients.openWindow(url);
  })());
});
