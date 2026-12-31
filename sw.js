// Service worker de Babilinia (PWA, branca `pwa`, 25/12/2026). Veure PWA.md.
// NO guarda res a la memòria cau: pugem canvis sovint i els dies especials depenen de liveops.js, i una versió vella faria
// perdre un dia especial. Fa tres coses:
//  1. Navegacions: les passa a la xarxa tal qual i, només si no hi ha connexió, ensenya una pàgina «sense connexió».
//     (Chrome encara demana un `fetch` de debò, no buit, per oferir la instal·lació amb beforeinstallprompt.)
//  2. Mostrar el recordatori. El push arriba SENSE contingut (el Worker no ha de xifrar res): el text surt d'aquí, en
//     l'idioma que la pàgina ha deixat a la caché 'hb-estat' (joc.html, bloc PWA).
//  3. En tocar-lo, obrir els jocs.
// El títol NO pot ser «Babilinia»: l'iPhone ja hi posa «from Babilinia» a sota i sortia repetit (26/12/2026).
const TXT = {
  ca: { t: 'Repte del dia', b: 'Els reptes d’avui t’esperen.', off: 'Sense connexió. Torna-ho a provar quan tinguis internet.' },
  es: { t: 'Reto del día', b: 'Los retos de hoy te esperan.', off: 'Sin conexión. Vuelve a intentarlo cuando tengas internet.' },
  en: { t: 'Daily challenge', b: 'Today’s challenges are waiting for you.', off: 'You’re offline. Try again when you’re connected.' }
};
async function idioma() {
  try { const r = await caches.match('/hb-estat'); if (r) { const j = await r.json(); if (TXT[j.lang]) return j.lang; } } catch (_) {}
  const n = (self.navigator && self.navigator.language || '').slice(0, 2);
  return TXT[n] ? n : 'ca';
}
// Dies de metajoc (1/1/2027): el text de l'avís surt de liveops.js (camps `push`, `push_es`, `push_en` del metajoc; el títol
// es queda «Repte del dia», que l'iPhone ja hi afegeix «from Babilinia»; el text porta l'emoji del metajoc al davant). Si no arriba en 4 s o no n'hi ha, el text de sempre.
async function pushDelDia(lang) {
  try {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch('/liveops.js', { cache: 'no-store', signal: ctl.signal }); clearTimeout(tm);
    if (!r.ok) return '';
    const L = new Function(await r.text() + '\n;return LIVEOPS;')();
    const d = new Date(), p = (n) => String(n).padStart(2, '0'), avui = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    const m = ((L && L.meta) || []).find((c) => c && c.des && c.fins && avui >= c.des && avui <= c.fins && c.push);
    if (!m) return '';
    return (m.emoji ? m.emoji + ' ' : '') + ((lang !== 'ca' && m['push_' + lang]) || m.push);   // amb l'emoji del metajoc al davant
  } catch (_) { return ''; }
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;   // la resta (scripts, imatges, Wikidata, GA…) va a la xarxa com sempre
  e.respondWith(fetch(e.request).catch(async () => {
    const x = TXT[await idioma()];
    return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      + '<title>Babilinia</title><body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;'
      + 'font:16px system-ui,sans-serif;background:#F9F8F7;color:#2C2C2B;text-align:center;padding:24px;box-sizing:border-box">'
      + '<p>' + x.off + '</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }));
});
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    const lang = await idioma(), x = TXT[lang], b = (await pushDelDia(lang)) || x.b;
    await self.registration.showNotification(x.t, {
      body: b, icon: '/img/icon-192.png', badge: '/img/badge-96.png', tag: 'repte-diari',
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
