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

## 3b. Dispositius i navegadors (25/12/2026)

| On | Instal·lar | Avisos | Què fem |
|---|---|---|---|
| Android: Chrome, Edge, Samsung Internet | Botó (finestra del navegador) | Sí, un cop instal·lada | Popup «Oju! Ara també tenim app» a la portada dels jocs |
| Ordinador: Chrome o Edge (Mac, Windows, Linux) | Botó (finestra del navegador) | Sí, un cop instal·lada | El mateix popup |
| Mac: Safari (macOS 14+) | A mà: Arxiu → Afegeix al Dock | Sí, un cop instal·lada | Cap invitació (no hi ha botó); si la instal·la, li surt el popup d'avisos |
| iPhone i iPad: Safari, Chrome o qualsevol (iOS 16.4+) | A mà: Compartir → Afegeix a la pantalla d'inici | Sí, un cop instal·lada | Cap invitació de moment (caldrà una guia); si la instal·la, popup d'avisos |
| Firefox (ordinador i Android) | No es pot | — | Res |
| Dins de WhatsApp, Instagram… | No es pot | — | Res (caldria obrir-ho al navegador) |

**Fase 1 (decidit el 25/12/2026)**: només on s'instal·la amb un botó (Android i Chrome/Edge d'ordinador). Els que demanen
guia (iPhone, iPad, Safari del Mac) queden per a la **fase 2**.

**Al codi no hi ha cap llista de dispositius**: la invitació surt quan el navegador diu que es pot instal·lar
(`beforeinstallprompt`, només Chrome/Edge/Samsung), i el popup d'avisos, a qualsevol app instal·lada que suporti push.
Així, quan un navegador nou ho permeti, funcionarà sol. Tots instal·len **la mateixa app** (el manifest és un de sol).

**Provar sense publicar**: la branca `pwa` servida en local (`127.0.0.1`) al Chrome de veritat. Chrome deixa instal·lar i
rebre avisos des de `127.0.0.1`, i el Worker publicat accepta aquest origen. És una app a part de la de babilinia.com:
cal desinstal·lar-la després. `?pwa=inst` / `?pwa=avis` forcen el popup (només en local).

## 3c. Casos estranys trobats a la prova (25/12/2026) — pendent: revisar TOTA la casuística a fons

1. **Chrome d'escriptori, en instal·lar, mou la pestanya a l'app sense recarregar** (mateixa sessió): el popup d'avisos no
   sortia fins a tornar a obrir l'app. Arreglat: escoltem el canvi a `display-mode: standalone`.
2. **Chrome amb les notificacions blocades de sèrie**: no surt la finestra de permís sinó una bombolla de Chrome; la nostra
   petició torna «no» abans que l'usuari accepti. Arreglat: si el permís hi és i no hi ha subscripció, en obrir l'app ens
   hi subscrivim sols.
3. **En activar els avisos es marcava «avui ja ha jugat»** encara que no hagués jugat. Arreglat: només si avui ha jugat.
4. **Notificacions de macOS**: l'avís pot arribar a Google (201) i no veure's si macOS té blocades les notificacions de
   Chrome o de l'app. Pendent de veure com ho expliquem.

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
