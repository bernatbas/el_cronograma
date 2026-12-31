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

### Avisos a l'iPhone sense guia (26/12/2026)
El popup d'avisos surt a **qualsevol app instal·lada** que sàpiga rebre'n, també l'iPhone (iOS 16.4+) instal·lat a mà
(«Comparteix → Afegeix a la pantalla d'inici», des de Safari o Chrome). La **invitació a instal·lar** segueix sent
només on hi ha botó. La guia per a l'iPhone continua sent la fase 2. El Worker ja acceptava els avisos d'Apple
(`web.push.apple.com`) i el `sub` del JWT és una URL https, com demana Apple.

### Guia de l'iPhone (30/12/2026)
A l'iPhone/iPad (Safari o Chrome, iOS 16.4+) no hi ha botó d'instal·lar: la mateixa invitació («Oju! Ara també tenim
app», mateixos límits: 3 cops, 2 dies d'espai) porta, en tocar el botó, a una **guia de 3 passos** dins del mateix popup
(`iosGuiaHTML` a `joc.html`). El pas 1 canvia segons el navegador: Safari, «≡» al costat de l'adreça → Share; Chrome,
Share a dalt a la dreta. Després View More → Add to Home Screen, i **Open as Web App activat** (si no, és una adreça
d'interès de Safari, sense avisos) → Add. Firefox/Edge de l'iPhone i les apps amb navegador propi (Instagram…) no la veuen.
- Les **instruccions** van en l'idioma de Babilinia; els **noms dels botons**, en l'idioma DE L'IPHONE
  (`navigator.language`), amb la seva icona. Noms a `IOS_NOMS` (en, ca, es, fr), de la guia d'Apple «Convertir un lloc web
  en una app» (iOS 26/27) i, en anglès, de l'iPhone d'en Bernat (iOS 27.3). On no n'hi ha un de segur (`null`, «View
  More» en castellà i francès) o en un altre idioma, **només la icona**.
- No s'avisa que l'app comença de zero (a l'iPhone no comparteix dades amb Safari): decisió d'en Bernat, ara que hi ha
  poca gent. Per això la invitació va abans que l'avís del dia.
- GA: `pwa_invitacio` amb `accio:'guia'` quan s'obre la guia. Prova local: `?pwa=ios`.
- **L'idioma passa a l'app**: hi ha un manifest per idioma (`manifest.json`, `manifest-es.json`, `manifest-en.json`, mateix
  `id`) i cada pàgina enllaça el de l'idioma actiu. L'`start_url` porta `?idioma=xx`, que l'app desa a `hb_lang` el primer cop
  (si encara no n'hi ha cap). En obrir la guia, la barra també el porta, per si l'iPhone agafés l'adreça de la pàgina.
  ⚠️ L'enllaç al manifest l'escriu un script a la **capçalera** (`document.write`, mateix ordre que `detectLang`): Safari el
  llegeix en carregar i no veu un canvi posterior. Amb el canvi fet des del JS del final, l'app d'una web en castellà s'obria en català.
- **iPad**: el Safari de l'iPad té Compartir a la barra de dalt; el pas 1 hi diu «a la barra de dalt» (`pwa_ios_p1i`).

### Popups d'inici a la portada dels jocs (30/12/2026)
**De més macro a més micro**: primer l'app («Instal·la l'app» o, dins de l'app, «Avisa'm»), i en tancar-la, l'avís del
dia (el del metajoc, si n'hi ha). Com a molt **aquests dos seguits i en aquest ordre**; cap altre popup d'inici.
- Si en instal·la l'app, l'avís no surt al navegador: el veurà en obrir l'app (encara no l'havia vist).
- Si l'avís ja ha sortit en aquesta visita (p. ex. la instal·lació no estava disponible en obrir, i Chrome la deixa oferir
  als 30 s), la invitació espera a la visita següent (`iniciAvis` a `joc.html`).
- Per què l'app primer: a l'iPhone (fase 2) l'app comença de zero, i val més instal·lar-la **abans** de jugar.
- Fora d'aquest torn, a posta: el resultat, la celebració i la targeta del metajoc, «Com s'hi juga» i l'avís de dins d'un
  joc (responen a una cosa que fas tu). La guia és només al cronograma.
- Si mai s'hi afegeix un altre popup d'inici (la lliga del dilluns…), ha d'entrar en aquest torn, no anar pel seu compte.

## 3c. Casuística (revisió del 25/12/2026)

✅ cobert · ⚠️ acceptat (i per què) · ❓ s'ha de veure al mòbil de debò

**Instal·lar**
1. ✅ **Chrome no ofereix instal·lar sense un `fetch` de debò al service worker** (un de buit no compta). `sw.js` passa les
   navegacions a la xarxa i, sense connexió, ensenya «Sense connexió». No guarda res a la caché.
2. ✅ **Chrome només ho ofereix després d'un toc i 30 s a la web**, també a la primera visita. Si l'esdeveniment arriba amb
   la portada oberta, el popup surt llavors; si no, en tornar a la portada (per exemple, després d'un joc).
3. ✅ El popup no surt si ja està instal·lada, si hi ha l'avís del dia o un altre popup, ni més de 3 cops ni dos dies seguits,
   ni dos cops a la mateixa sessió.
4. ✅ **Chrome d'escriptori mou la pestanya a l'app sense recarregar**: escoltem el canvi a `display-mode: standalone`.
5. ⚠️ Si rebutja la finestra d'instal·lar, aquell dia ja no hi tornem (Chrome la pot tornar a oferir, nosaltres no insistim).
6. ⚠️ En navegadors dins d'apps (WhatsApp, Instagram), en privat i a Firefox: res (no es pot instal·lar).
7. ⚠️ Fase 1 només Chromium (`BeforeInstallPromptEvent`): si algú instal·la a mà a l'iPhone o al Safari del Mac, no li
   oferim avisos (fase 2, sense provar).

**Permís i subscripció**
8. ✅ **Chrome amb notificacions blocades de sèrie** respon «default» i ensenya una bombolla seva: si l'accepta, ens hi
   subscrivim en aquell moment; i si no, a la propera obertura de l'app.
9. ✅ Si diu que no (denied), no tornem a preguntar mai (el navegador tampoc ho deixaria).
10. ✅ **Cada cop que s'obre l'app amb permís**: si el navegador ha perdut o canviat la subscripció, o fa 7 dies que no la
    recordem al Worker, s'hi torna a enviar (idioma i zona horària al dia, i si el Worker la perdés, torna a ser-hi).
11. ✅ En activar-los, només es marca «avui ja ha jugat» si de debò ha jugat.
12. ❓ **Desinstal·lar l'app a Android**: la documentació no diu si el permís i la subscripció es queden a Chrome (els
    permisos de les WebAPK es gestionen des de Chrome). Si es queden, li seguirien arribant avisos. Cal provar-ho; si passa,
    un botó «No m'avisis més» a la mateixa notificació (Android ho permet) ho resoldria.
13. ⚠️ **macOS amb les notificacions de Chrome desactivades**: l'avís arriba però no es veu. Ordinador = fase secundària.

**L'avís**
14. ✅ A les 20 h de cadascú (zona horària del navegador; canvi d'hora inclòs, el Worker mira cada hora). Zones de mitja hora
    (Índia): a les 20.30.
15. ✅ Un sol cop al dia, i només si aquell dia no ha jugat **en aquest dispositiu** (a la web o a l'app, és el mateix).
    ⚠️ Si juga en un altre dispositiu, se l'avisa igualment.
16. ✅ Prioritat alta a Google (`Urgency: high`), perquè Android no el retardi en mode estalvi. Caduca a les 4 h.
17. ✅ Icona petita (badge) blanca a la barra d'estat d'Android (`img/badge-96.png`); sense, hi sortiria la de Chrome.
18. ✅ En tocar-lo s'obren els jocs (si l'app ja és oberta, hi va).
19. ✅ Si la subscripció ja no existeix (Google diu 404/410), el Worker l'esborra.
20. ✅ Idioma del text: el de l'última vegada que va obrir la web (si no, el del mòbil; si no, català).

**Servidor (Cloudflare, pla gratuït)**
21. ⚠️ **Límit de 1.000 escriptures al dia al magatzem (KV)**: cada subscriptor en fa com a molt ~2 al dia («ha jugat» i
    «avisat») i una per setmana: n'hi ha prou fins a uns 400 subscriptors actius. Si hi arribem, caldrà el pla de pagament
    (5 $/mes) o canviar de magatzem (D1).
22. ✅ `/prova` (enviar un avís a mà) demana una clau secreta; abans estava obert.
23. ⚠️ `/sub` no té límit de peticions: algú podria omplir-lo de subscripcions falses (consumirien escriptures; el Worker
    les esborraria en fallar). Si passa, es pot posar un límit per IP.
24. ✅ No es guarda res personal: l'adreça de push, l'idioma, la zona horària i dues dates.

## 3d. Com es canvia (sense mi)

| Què | On | Com es publica |
|---|---|---|
| Text de la notificació (i el de «sense connexió») | `sw.js`, a dalt: `TXT` (ca, es, en) | Push a `main` normal. Cada mòbil agafa el `sw.js` nou la propera vegada que obre la web |
| Textos dels popups (instal·lar, avisos, confirmació) | `joc.html`, diccionari: claus `pwa_inst_*` i `pwa_avis_*` (als tres idiomes) | Push a `main` normal |
| Quan surt el popup (2 s, 3 cops, cada 2 dies) | `joc.html`: `pwaPortada` i `pwaQueToca` | Push a `main` normal |
| **Hora de l'avís** (20 h) | `worker/src/index.js`: `const HORA = 20;` | ⚠️ **El push NO el publica.** Cal republicar el Worker (a sota) |

Republicar el Worker (des del Mac, un cop fet `npx wrangler login`):

```bash
cd ~/Documents/cronograma-historia/worker
npx -y wrangler@4.177.0 deploy
```

**Avís dels dies de metajoc (1/1/2027)**: si el metajoc del dia porta `push` (`push_es`, `push_en`) a `liveops.js`, el `sw.js` el
posa com a text de l'avís de les 20 h (el títol es queda «Repte del dia»). Es baixa `liveops.js` en arribar l'avís; si no hi és en
4 s, el text de sempre. Només el rep qui encara no ha jugat aquell dia.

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
