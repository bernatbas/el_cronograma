# PWA i notificacions dels jocs

Document viu: decisions, MVP i idees. La feina viu a la branca **`pwa`** (sortida de `main`) i es fusiona quan en Bernat
ho digui. Guia de referència: «Guia PWA per a un joc diari» (en Bernat, 21/9/2026).

## 1. Per què

Un joc diari viu de la rutina: icona a la pantalla d'inici i un recordatori diari. La PWA dona totes dues coses sense
botigues d'apps.

## 2. Decisions preses (25/12/2026)

| | Decisió | Per què |
|---|---|---|
| Servidor | **Cloudflare Workers** (pla gratuït) | El domini ja hi és; desa subscripcions (KV) i té tasques programades. Serviria també per a la lliga |
| Plataforma de prova | **Android i Chrome d'escriptori** | A iPhone cal afegir-la des de Safari (embut de 4 passos). A Android, 1 toc. Chrome del Mac permet provar-ho tot sense mòbil Android |
| Memòria cau | El service worker **no guarda res** | Pugem canvis sovint i els dies especials depenen de `liveops.js`: una versió vella faria perdre un dia especial |
| Arrencada | **`joc.html`** | És el que es fa cada dia |

**Dades (GA, 30 dies fins al 25/12/2026)**: visites Windows 35 · iOS 14 · Mac 11 · Android 7 · Linux 5. Han acabat algun
joc: iOS 5 · Android 3. A Android l'MVP serveix per provar que funciona, no per mesurar retenció.

## 3. MVP

1. **Manifest i icones**: `manifest.json` (name, short_name, `start_url:'/joc.html?source=pwa'`, `display:'standalone'`,
   colors de la marca) i icones 192, 512 i maskable (20% de marge). L'`apple-touch-icon` ja hi és.
2. **`sw.js` mínim a l'arrel**: sense caché. Només `push` (mostra l'avís, `tag` perquè no s'acumulin) i `notificationclick`
   (obre o enfoca el joc).
3. **Invitació a instal·lar** (Android i Chrome d'escriptori): captura `beforeinstallprompt`; després d'acabar una partida,
   popup amb text motivador i botó «Instal·la». Com a molt 2–3 vegades, espaiades. Mai si ja està instal·lada
   (`display-mode: standalone`).
4. **Activar recordatoris** (ja instal·lada): botó que demana el permís (sempre dins d'un clic), subscriu amb la clau VAPID
   pública i envia al Worker la subscripció + idioma + zona horària.
5. **Worker** (`api.babilinia.com`):
   - `POST /sub` desa la subscripció a KV; `DELETE /sub` la treu.
   - `POST /jugat` marca «avui ja ha jugat» (per no avisar-lo).
   - Tasca programada cada hora: a qui són les **19:00 locals** i no ha jugat avui, li envia l'avís en el seu idioma.
     Esborra les subscripcions que tornen 404/410.
6. **GA**: invitació vista / acceptada / instal·lada, recordatoris activats, obertures des de la notificació
   (`?source=push`).

## 4. Què ha de fer en Bernat a Cloudflare

Veure la resposta del 25/12/2026 al xat (resum): compte amb el domini, activar Workers (pla gratuït), instal·lar Node al Mac i
fer `npx wrangler login` (s'obre el navegador i s'autoritza). A partir d'aquí, la resta (KV, adreça, secret VAPID, deploy) es fa
des del terminal amb `wrangler`.

## 5. Dubtes oberts

- Textos: popup d'invitació, botó, notificacions (amb ratxa? amb el dia especial?). Els decideix en Bernat.
- Hora fixa (19:00) o que cadascú triï?
- Privacitat: les subscripcions són dades del dispositiu. Cal una línia a la política de privacitat?

## 6. Idees

- Avisos de dies especials (liveops): «avui hi ha metajoc 🎄».
- Avisos de la lliga: «demà s'acaba la lliga i ets 3r».
- `navigator.setAppBadge()`: puntet a la icona quan tens el repte pendent.
- iPhone: tutorial «Afegeix-la a la pantalla d'inici» des de Safari, i avís «obre-ho a Safari» des de WhatsApp.
