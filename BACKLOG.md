# Backlog — Història Bàsica

<!-- ## Títol = obert · ## [TANCAT] Títol = tancat (no apareix al dashboard) -->

## Dashboard al núvol: liveops des de qualsevol ordinador o el mòbil
Idea (25/12/2026), per quan calgui gestionar les liveops des d'ordinadors diferents. Ara el dashboard és un servidor
de Python **al Mac** (`_tools/dash.py`): llegeix i escriu els fitxers del repo, fa els commits amb el git del Mac i
consulta GA amb les claus del Mac. No funciona des del mòbil, i en un altre ordinador cal muntar-ho tot.
Proposta (la «1 + 3» que vam parlar):
1. **`control.babilinia.com`** (subdomini; la web principal es queda a GitHub Pages sense tocar res), amb només la
   part de liveops: Contingut (gent fixada), Avisos i els dies especials.
2. Un **Worker de Cloudflare** fa el que ara fa `dash.py`: desa els canvis i fa el **commit a GitHub** (amb un accés
   guardat com a secret). El CI publica com ara (els 5 minuts de sempre). Tot queda a git.
3. **Cloudflare Access** davant: entrar amb el compte de Google d'en Bernat, i només la seva adreça. Sense indexar.
4. **Mètriques de només lectura** a partir del `stats.json` que el CI ja genera cada dia (sense claus de GA).
5. Omplir la BD (`db.js` amb Wikidata) **es queda al Mac**.
- Es podria instal·lar com a app (és una web), i funcionaria al mòbil.
- **Cost**: gratuït (Workers, Pages i Access, fins a 50 usuaris). El pla gratuït no cobra mai sol: si un límit se
  supera, aquell servei falla fins a l'endemà. El límit que ens toca primer és el de **KV** dels avisos (1.000
  escriptures/dia ≈ uns 400 subscriptors actius, `PWA.md` §3c punt 21); la sortida gratuïta és passar-los a **D1**.
- Alternativa descartada per ara: que el joc llegeixi les liveops del Worker a l'instant (sense CI). Afegeix una
  dependència als jocs i perd l'historial de git.

Ara el web no té cap manera de contactar, queixar-se, comentar o demanar ajuda (el «Reporta un error» és
anònim i no es pot respondre). Idea acordada el 29/11/2026, a pams:
1. **`hola@babilinia.com`** amb Cloudflare Email Routing (gratis): reenvia al correu d'en Bernat. Ho fa ell
   al panell de Cloudflare (Email → Email Routing); afegeix MX/TXT al DNS i no toca el web.
2. **Enllaç «Contacte» al peu** de les dues pàgines (`mailto:`, sense formulari: un formulari vol un servei extern).
3. **Babilín**: «Escriu-nos» al seu menú, amb les FAQ i «Torna a veure la guia» (branca `mascota`).
4. Més endavant, si cal **respondre** des de @babilinia.com: **Zoho Mail** (pla gratuït, un domini) o Google
   Workspace (~6–7 €/mes).

## Manifest: d'on neix Babilinia i per què
Una pàgina pròpia (mateix aspecte que el web, ca/es/en), enllaçada des del peu i des del Babilín. **El text és
d'en Bernat** (la veu és seva); jo l'ajudo a estructurar-lo. Preguntes per arrencar, per respondre en brut:
- Quin moment o frustració et va fer començar?
- Què volies veure que no existia?
- Què **no** és Babilinia (quizzes, memoritzar…)?
- Per a qui és?
- Què vols que sigui sempre (gratuït, sense anuncis, dades obertes…)?
- Per què «Babilinia», i per què el zigurat?

## Persones i esdeveniments propis de cada usuari (més endavant)
Idea (01/12/2026): que qualsevol usuari pugui crear-se **els seus** esdeveniments i persones, que només veu ell
(com les col·leccions pròpies, al seu navegador). Cas d'ús: un professor que prepara una assignatura i necessita
gent o fets que no són a Wikidata. Per pensar:
- On viuen: al `localStorage`, com `historiabasica.mycolls` (sense servidor: només en aquell navegador).
- Formulari mínim: nom, any (o anys de vida), categoria i una descripció opcional; sense Q-id.
- Que es puguin posar a les col·leccions pròpies (avui les col·leccions guarden Q-ids: caldria admetre ids locals).
- No entren mai als jocs ni a «Mostra context» dels altres; i compartir-los voldria posar-los dins de l'enllaç.

## Idea: test A/B (més endavant)
Per mesurar l'impacte d'un canvi gros (p. ex. el Babilín): sorteig al navegador (A/B desat a `localStorage`,
cadascú veu sempre la mateixa), el codi a `main` i la variant com a **propietat d'usuari** a GA (cal
registrar-la). Decidir **abans** 1–2 mètriques (% que juga, jocs acabats, % que torna en 7 dies) i deixar-lo
2–4 setmanes: amb poc trànsit només es veuen diferències grans. Xoca amb «la mascota apareix tota de cop».

## Popups d'avís configurables des del dashboard («push notifications» sense servidor)
Idea (04/12/2026): reciclar el popup de l'avís de joc nou (`AVIS_NOU` a `joc.html`: un sol cop, fins a una data,
a la portada o en tancar un resultat) com a **popup estàndard** que en Bernat pugui crear i programar des del
dashboard per avisar de coses (novetats, un joc nou, una col·lecció…). Per pensar més endavant: on viu la
configuració (un fitxer que publica el web, tipus `avisos.json`), quins settings (títol, text, botó i destí,
dates d'inici i fi, a quina pàgina surt, a qui: tothom / qui ja jugava / qui no ha entrat a X, idiomes) i com
es recorda qui ja l'ha vist (una clau per avís al `localStorage`).
> Nota (08/12/2026): és la **fase 2 de liveops**. La fase 1 ja és feta: els dies clavats del PdD i del
> Contemporanis viuen a **`liveops.js`** (abans `PD_PINNED`/`CON_PINNED` al `joc.html`), amb **regió**
> (Tothom / Catalunya / Espanya; la de la regió guanya la de Tothom). L'avís hi viuria com una llista més
> (`avisos`): dates, textos ca/es/en, botó i destí, públic. Pendent de decidir: un avís sense text en
> l'idioma actiu, surt o no? (proposta: no). **Fase 3**: «tema del dia» per joc (el tema tria QUI surt;
> les parelles les segueix fent l'algoritme). I una previsualització `?dia=` per veure un dia abans que arribi.
> Nota (08/12/2026): **fase 2 feta** a la branca `liveops`: pestanya «Avisos» del dashboard, llista `avisos` de
> `liveops.js`. Decidit: sense text en l'idioma, no surt; a tothom; vist quan s'hi fa alguna cosa. Pendent:
> `?dia=` (vol un mode «prova» que no desi res a TOTS els jocs, com el del Bingo: si no, jugar un altre dia
> trepitjaria la partida d'avui) i la fase 3 (tema del dia).
> Nota (08/12/2026): **`?dia=` fet** a `liveops`, només en local (decisió d'en Bernat), amb enllaç a l'editor de cada
> dia del dashboard. Fase 3: el tema serà una llista de persones triada a mà (res de criteris programàtics), a TOTS
> els jocs, sense rètol (si cal, un avís). **Fet el 08/12/2026** a `liveops`: pestanya «Gent fixada» del dashboard
> (fins a 10 · 5 · 5 · 5 · 9 per joc i dia; si no hi caben, el joc en descarta els mínims i ho diu el diagnòstic).
> Detall a `ESTRATEGIA_JOC.md` («Gent fixada»). Pendent: que en Bernat ho validi tot.

## Guia de benvinguda també a qui arriba per un enllaç
Idea (04/12/2026): qui obre el cronograma per primer cop des d'un enllaç (`/?col=…`, `?person=…`, o des d'un joc
amb `?from=joc`) ara **no** veu la guia, perquè ja hi arriba amb una intenció (`bootDefault` d'`index.html`,
branca `COL_URL`, i `bootPersonMode`/`bootFromJoc`, que no la criden). Si és la primera visita (`GUIA_PRIMERA`),
mostrar-li la guia **primer** i, en acabar-la (o tancar-la), mostrar el contingut de l'enllaç (activar la
col·lecció i enquadrar, o posar el personatge). Per pensar: la guia buida la línia i fa servir Shakespeare i La
Il·lustració, així que el contingut de l'enllaç ha d'entrar **després**, no abans.

## Personatges: a zoom baix, només el nom dels més importants
> Les dades ja hi són (01/12/2026): cada persona té `sitelinks` (i `imp` opcional). Falta la lògica de
> visualització: quan les etiquetes no hi caben, mostrar primer les dels més importants.
El motor de zoom semàntic (§2–§4 de ESTRATEGIA.md) funciona per a events però no per a personatges: a zoom baix les etiquetes es trepitgen. Mesurat a «Vista global» amb la col·lecció de 18 filòsofs: 18/18 etiquetes desborden la barra (barra mitjana 29px vs noms de 100–190px), 6 col·lisions de nom sobre nom.

Primer pas: estendre PEOPLE amb `sitelinks` i `imp`, baixar sitelinks de Wikidata.
> ✅ Primer pas fet (29/11/2026): totes les persones porten `sitelinks` (el dashboard i `bd.py` l'omplen) i `imp`
> opcional; de moment els fa servir «Mostra context». Queda obert el que dona nom a l'ítem: que a zoom baix les
> etiquetes dels personatges no es trepitgin.
⚠️ No és copiar el motor dels events: un event degrada a mode punt; una persona és un rang (la barra = la durada de la vida). El que sobra a zoom baix és l'etiqueta, no la barra.

Segon pas: toggle «mostra-ho tot / filtra per importància» — Fase 3 del full de ruta.

## [TANCAT] Activar es/en (selector d’idioma + traduccions)
> ✅ Tancat (01/12/2026): ca/es/en actius; guia, jocs i previsualitzacions (`es/`, `en/`, og-es, og-en) traduïts;
> l'idioma es registra a GA (`idioma`). El que quedava de la fase 4 ja és fet.
> ✅ Anglès actiu des del 29/11/2026 (interfície, contingut, jocs, `/en/`). **Només si es tria**: el navegador
> en anglès segueix entrant en català (decisió d'en Bernat).


Pla acordat el 22/11/2026, **per fases** (cadascuna validada abans de la següent):

1. ✅ **Infraestructura i auditoria** (22/11/2026). `t()` avisa per consola (un cop per clau) quan una
   clau falta a l’idioma actiu o no existeix; segueix tornant `''` en l’últim cas, perquè `return key`
   ensenyaria `cro_xxx` a l’usuari i el que volem és saber-ho nosaltres. **Pseudotraducció** amb
   `?lang=xx`: `t()` surt entre ⟦ ⟧ i `L()` entre ⟪ ⟫, i el que es vegi sense marca no passa pel
   diccionari. Check del CI «Diccionari i18n — claus» (claus usades existeixen + tots els idiomes amb
   les mateixes claus) i `tests/i18n.spec.js` (pantalla, als tres dispositius).
   L’auditoria va trobar quatre textos fora del diccionari: «Tanca» (aria del popup), «avui» (barra de
   personatges), «Opcions» (⋮ de les barres) i l’error «Ens hem quedat sense història!» del joc.
2. **Diccionari en castellà**: esborrany meu, revisió d’en Bernat (la veu és seva).
3. **Contingut** (en curs). ✅ Persones (22/11/2026): camps germans `name_es`/`desc_es`/`wiki_es`
   a les 128, el dashboard els omple sols, check del CI «Contingut en castellà», i les persones de
   Wikidata desades al navegador es refresquen si eren d’un altre idioma. ✅ Events, eres, marcs i
   blocs (22/11/2026), amb el check del CI estès a tot. ✅ Jocs (22/11/2026): `localitza()` a HB_DATA i
   als homenatges del Contemporanis (que el dashboard escriu amb castellà); Personatge del dia i
   Memory trien nom, descripció i article en l’ordre de `wdLangs()` (abans, català primer a pinyó) i
   el que desen per al dia porta `lang` (si no coincideix, es torna a demanar la MATEIXA persona);
   `tapaAnys()` també amaga «siglo»/«milenio». El test de pseudotraducció ja només exceptua les
   col·leccions i el que arriba de Wikidata en temps real. **Fase 3 tancada.**
   El que l’auditoria deixa a la llista de `CONTINGUT` de `tests/i18n.spec.js`, que
   s’ha d’anar buidant:
   - `PEOPLE`: noms i descripcions → `{ca,es}`, baixats de Wikidata pel dashboard (desats, no en viu).
   - `EVENTS`, `ERAS`, `MARCS` i blocs: noms i descripcions → `{ca,es}`.
   - `COLLECTIONS`: **NO es tradueixen, cap** (decisió d’en Bernat, 22/11/2026). Són com playlists:
     es respecta el nom i la descripció de qui les crea, que en el futur podran ser públiques.
   - Camp `wiki` de `db.js`: apunta a `ca.wikipedia`; en castellà hauria d’anar a `es.wikipedia`.
   - `PD_PINNED` del joc: les descripcions estan escrites en català.
   - Als jocs els noms no passen per cap `L()`: el joc no en té, caldrà portar-l’hi.
   - Si no hi ha descripció en castellà: l’anglesa (decisió d’en Bernat, 22/11/2026).
4. **Selector i idioma per defecte** ✅ (validat per en Bernat el 22/11/2026: selector, lupa i tots els
   textos en castellà, previsualitzacions incloses).
   Compartir: pàgines `es/` (gen_compartir.py), adreça `/es/` a la barra i etiquetes del document en l’idioma
   actiu (botó de compartir de l’iPhone validat). La previsualització de WhatsApp amb el text dels resultats
   no surt: no hi comptem. ✅ (22/11/2026) «CA ▾» a la topbar (bloc compartit),
   `es` actiu, idioma: `?lang` (recordat a la sessió) → `hb_lang` → idioma principal del navegador → català.
   Falta: comprovar el disseny dels jocs en castellà (avisos de scroll), la guia en castellà, i decidir
   les metadades/previsualitzacions (WhatsApp no executa JS), l’`og.png` i si es registra l’idioma a GA.
5. **Rellevància regional**: ítem propi, «Rellevància regional (gent local)».

## [TANCAT] Rellevància regional (gent local)
> ✅ Tancat (01/12/2026): la lògica està feta (cronograma, «Mostra context», esdeveniments i jocs). Ampliar-ho
> (més locals, «la teva terra», Amèrica Llatina) és feina contínua, no un ítem.
> ✅ **Primera versió feta (29/11/2026)**: camp `regio` (cat/es, multiselecció, coincidència exacta, el
> marca en Bernat), plaça local a «Mostra context», esdeveniments locals i fora dels jocs. Regió de
> l'usuari per l'idioma. Detall a `ESTRATEGIA.md` §6.1–6.2. El que hi ha a sota era la proposta inicial;
> el que queda obert: «la teva terra» triada per l'usuari i Amèrica Llatina. La decisió dels jocs ja és presa
> (29/11/2026): els locals hi entren per a la seva regió (el «No als reptes competitius» de sota ja no val).
Fase 5 de l’i18n, pensada el 23/11/2026 i **aparcada**: el primer llançament és per a Catalunya i ja va bé
així. Es revisa quan toqui escalar a Espanya.

**Idea**: sense treure ningú, que cada usuari hi vegi també «els seus», dosificat (màxim 1 local per cada
4 globals; sense gent local a la BD o sense saber d’on és l’usuari, cap toc local).

**On**: (A) «Mostra context» hi afegeix 1–2 locals de l’època ⭐; (B) col·leccions regionals primer i marc
«Espanya» actiu per a qui és d’Espanya; (C) Personatge del dia local un dia a la setmana. **No** als reptes
competitius (Ordena, Abans o després?, Memory, Contemporanis): han de ser iguals per a tothom.

**Granularitat realista** (sense IP):
- País: bé (`es-MX`, `es-AR`, fus horari d’Amèrica).
- Dins d’Espanya, el fus horari només separa **Canàries**; l’idioma del navegador (encara que no el traduïm)
  dona **zona catalanoparlant** (no separa Catalunya/València/Balears), **Galícia** (`gl`) i **País Basc** (`eu`).
- Més fi: un «La teva terra» opcional que triï l’usuari. La IP (Cloudflare proxy + Worker) no: canvia la
  infraestructura i té cost de privacitat.

**Dades**: camp `regio` a `db.js` en **ISO 3166-2** (`ES-CT`, `ES-VC`, `ES-IB`, `ES-GA`, `ES-PV`, `MX`…),
jeràrquic (`ES-CT` també és `ES`), omplert pel dashboard des de Wikidata (P19 → P131, P27). «Local» = de la
regió **i** poc conegut al món (pocs sitelinks). El límit real és el contingut: amb menys de 10–15 persones
per regió el toc no sortiria gairebé mai.

**Ordre**: 1) `regio` + detecció (invisible) · 2) A · 3) B · 4) C, si es vol.

## [TANCAT] Jocs: «igual per a tothom» o «el joc em representa»
> ✅ Decidit i fet (29/11/2026): **el joc em representa**. Llavor sobre globals + locals de la regió de
> l'idioma, sense quota; regió fixada tot el dia. Detall a `ESTRATEGIA.md` §6.2.

## [TANCAT] Poblar la BD
Més esdeveniments i marcs. És manual — els blocs de període no es poden cercar a Wikidata.
> Nota (2026-11-17): És una tasca contínua, no un ítem tancable. El 17/11/2026 hi havia 59 esdeveniments (28 afegits aquell dia).

## Escalabilitat dels punts a zoom out
Ara els events en mode punt es veuen semitransparents i va bé. Amb molts events caldrà revisar densitat i soroll visual. Lligat amb el clustering «+N» (Fase 2 del full de ruta, §7 de ESTRATEGIA.md).

## Neteja de localStorage
Podar les entrades de persones per edat i ús via segell `_ts`, o límit dur (~500 persones). Opt-in: l'usuari ho activa explícitament, no es fa sol.

## Opcional: encastar Oswald en base64
Eliminar el FOUT (flash de tipografia de marca) a la primera visita. La solució actual (càrrega no bloquejant + fallback condensat) ja és prou bona; seria perfeccionisme.

## [TANCAT] Guia de benvinguda: falta el mòbil
> ✅ Tancat (01/12/2026): la tira del mòbil està feta i al CI (`tests/guia-geo.js`, tres dispositius). Des del
> 01/12/2026 la benvinguda porta també un desplegable d'idioma.
Un tooltip o overlay que expliqui els gestos bàsics (zoom, cerca, col·leccions) a la primera visita.
> Nota (2026-11-17): Feta per a escriptori (sis passos, Shakespeare + La Il·lustració; detall a CLAUDE.md). Falta adaptar-la al mòbil: les col·leccions viuen al popup de configuració, el canvas en horitzontal és baix, i en vertical ja surt l'avís de girar.
> Nota (2026-11-18): Disseny decidit (encara no fet). En comptes de globus, una TIRA: targeta baixa (~60px) i ampla, enganxada a dalt o a baix segons on hi hagi lloc, i un halo sobre el que s'ha de tocar. Mesurat a 740×360: canvas de 300px, la fitxa puja des de baix i en fa 190, el popup de configuració ocupa el centre (420×330) i als costats només queden 160px.
> - Pas 0: targeta centrada, més compacta.
> - Pas 1: tira a baix, halo al cercador. El nom suggerit busca SENSE obrir el teclat (en horitzontal taparia mitja pantalla).
> - Pas 2: tira a dalt mentre la fitxa és oberta (halo a «Mostra context»); després, a baix amb la sorpresa.
> - Pas 3: halo al botó de configuració; amb el popup obert la tira s'amaga i l'halo va a la fila «La Il·lustració». En tancar-lo, torna amb el text de «després».
> - Passos 4 i 5: tira a baix; halo a la icona de Vista global i a la de Jocs.
> - Vertical: opció A. Surt primer la targeta de «gira el mòbil» com ara; la guia espera i comença quan l'usuari gira el mòbil (continua en horitzontal) o tanca la targeta (continua en vertical). Mai se solapen.
> - Textos: els mateixos que a l'escriptori; només el pas 3 en té un de propi («Toca aquest botó: …»).
> Nota (2026-11-18): Feta en local, pendent que en Bernat la validi al mòbil de veritat.

## [TANCAT] Editar layout mòbil i replantejar funcions
En mobil no m'acaba de convencer, crec que potser alguna funció simplement s'ha d'eliminar, com veure eres i marcs històrics. També la barra lateral crec que no funciona, suggereixo posar-hi un botó tipus a baix a la dreta de settings (o icone a definir) que permeti modificar la vista amb afegir coleccons, veure personatges de la vista actual, i aquesta interacció que en desktop sí que ofereix la lat bar.
> Nota (2026-11-17): El botó de configuració a baix a la dreta amb el popup de pestanyes (Marcs, Col·leccions, Favorits, A la vista) ja substitueix la barra lateral al mòbil. Treure eres i marcs al mòbil es descarta de moment.

## [TANCAT] Unificar DB: data.js com a font única per a index.html i joc.html
Ara la DB viu embedded a index.html i es copia a data.js. Objectiu: invertir-ho. data.js (o equivalent) és la font única, i cada pàgina carrega el que necessita (PEOPLE+EVENTS per al joc, tot per al cronograma). ERAS, MARCS, COLLECTIONS seguirien embedded a index.html perquè el joc no les necessita. Afecta: db_add_person escriu a data.js, index.html llegeix HB_DATA.PEOPLE via script src. Prerequisit: i18n real (les entrades de PEOPLE podrien tenir L() en data.js). Veure CLAUDE.md opció B.
> Nota (2026-11-14): Fet el 14/11/2026, però al revés del que deia l'enunciat: en comptes de fer de data.js la font, la BD surt de l'index.html a db.js i data.js desapareix. index.html passa de 271K a 221K. El joc en treu window.HB_DATA={PEOPLE,EVENTS}.

## [TANCAT] Desfer el copy de la db i data.js
Per garantir que el joc no canvia al llarg del dia, i el seed no genera contingut diferent, proposo només editar la db embeded, i que un cop al día, al final de dia, programar que es corri l'scrip per sincronitzar data.js només a les 11h30 de la nit cada dia, o algo així. Segurament git pot oferir coses així
> Nota (2026-11-14): Fet el 14/11/2026: no cal cap script diari ni cap còpia, perquè ja no hi ha còpia. db.js és l'original i el carreguen les dues pàgines, així que el joc no pot divergir del cronograma ni a mitja jornada.

## Afegir el mapping de paraules clau a categories en el dashboard
Poder editar el mapping de paraules clau a categories des del dashboard, veure quines paraules clau són les que porten a algú a catalogar-lo com a músic, i afegir les que detecti que hi falten.

## [TANCAT] PErmetre editar la categoria quan no es pot detectar i està "sense categoria"
> ✅ Tancat (01/12/2026): la categoria només es tria al dashboard (el formulari ja ho permet). Si a algú no li
> agrada la d'una persona, que ho reporti amb el ⚠ (decisió d'en Bernat).

## [TANCAT] verdi, beethoven, david caraben... es marquen com a literatura enlloc de música. Cal revisar si hi ha bug

## [TANCAT] Aniversaris: filtrar només els rodons quan la BD creixi
Ara la caixa «Aniversaris propers» del dashboard llista TOTS els aniversaris dels propers 30 dies perquè amb 59 persones filtrar per rodons la deixava buida gairebé sempre (~0,4 encerts per finestra). Però 869 anys de Ricard Cor de Lleó no és cap efemèride: ningú clava un personatge per celebrar-li els 73 anys de la mort. Quan la BD tingui prou gent, filtrar a múltiples de 50 (o 25) i tornar el títol a «Aniversaris rodons». El camp round ja ve calculat des de anniv_state() a _tools/dash.py: només cal filtrar la llista. Llindar orientatiu: amb ~300 persones ja surten uns 2 rodons per finestra de 30 dies.

## Personatge del dia: text lliure per al motiu de l'homenatge
Ara el clavat del PdD (llista `pd` de `liveops.js`, abans PD_PINNED) guarda data, QID i una `nota` (nom + descripció de Wikidata) que el joc no ensenya. Voldria poder-hi escriure jo el motiu: «avui fa 100 anys de la seva mort», «ahir va guanyar una medalla d'or», etc. Cal decidir on viu aquest text: al comentari de PD_PINNED no serveix perquè el joc no llegeix comentaris — hauria de passar a un objecte {qid, motiu} o a una segona constant. I al joc, decidir on es pinta (sota el nom? un badge?). Afegir el camp al formulari del calendari del dashboard.

## [TANCAT] Categoria «arts» genèrica per a les especialitats no mapejades
Desena categoria, paraigua per a tot el que ara cau a «sense categoria» perquè no hi encaixa: arquitectes, fotògrafs, ballarins, dissenyadors, il·lustradors, escultors que no siguin pintors, dramaturgs de teatre. No substitueix painting, music, literature ni cinema: recull el que queda fora. Cal decidir el nom visible (arts? altres arts?) i un color que aguanti la mesura — la família viu a L 61-71 i croma 31-65, i el parell més just actual (science/nocat) està a 19,8 de deltaE. Recordar que una categoria nova vol CINC llocs: CAT_COLORS i cat_<slug> a index.html, guessCats(), CAT_BY_P106 a _tools/dash.py i l opció del selector a dashboard.html. Veure CLAUDE.md.
> Nota (2026-11-17): Feta com a «Art» (slug `art`, bronze #A29058). Hi van arquitectes, escultors, fotògrafs, ballarins, dissenyadors, il·lustradors i teatre; Pintura queda per a pintors i gravadors. Art només compta si va abans que Pintura, Literatura, Música o Cinema. Gaudí és el primer.

## [TANCAT] Col·leccions: favorits i cercador (model Spotify complet)
Ara la barra lateral llista TOTES les col·leccions que existeixen, i això no escala: a Spotify una cosa són les playlists que existeixen i una altra les que tens a la teva biblioteca. Cal separar-ho: (1) un concepte de FAVORIT per a col·leccions —les teves i les d altri—, (2) que el menú lateral i el popup del mòbil només mostrin les que tens a favorits, (3) un cercador per trobar-ne d altres i afegir-les a favorits. Depèn de tenir el directori públic (i per tant servidor) per a les d altri, però el mecanisme de favorits i el cercador es poden fer abans, contra les pròpies i les de sèrie. Nota: el camp vis ja es desa a cada col·lecció des del #149, així que la part de public/privat no necessitarà migració.
> Nota (2026-11-14): Aquesta entrada és per a favoritejar COL·LECCIONS, i no la tanca el que es va fer el 14/11/2026, que són favorits de PERSONES (secció pròpia al lateral + estrella a la fitxa i a «A la vista», a hb_favorits). Però ja deixa el patró fet: estrella buida/plena, i la secció al nivell de «Marcs històrics». Quan es faci això, que segueixi el mateix patró.
> Nota (2026-11-17): Tancada com a duplicada: la idea continua, més detallada, a «Col·leccions com a playlists: catàleg, «Les meves» i compartir».

## [TANCAT] Posar un nom comercial al projecte, comprar el domini i publicar
> Nota (2026-11-17): Fet el 17/11/2026: «Babilinia», domini www.babilinia.com (Cloudflare → GitHub Pages, HTTPS), logo amb la I-zigurat, icona, og.png i metadades a totes les pàgines.

## [TANCAT] Reportar error: decidir qui rep el report
> ✅ Tancat (29/11/2026): sense servei de tercers. El ⚠ (fitxa i «A la vista») obre un desplegable amb el camp
> que falla i envia un event anònim a Google Analytics (`report_error`: `qid` + `camp`, tots dos registrats);
> el dashboard en fa la llista. Sense text lliure ni res que identifiqui qui ho envia.
El ⚠ de cada persona a «A la vista» i l'entrada del menú ⋮ criden WIP() i només treuen un toast de «En construcció». És l'últim placeholder que queda a la interfície. El que es vol és sense fricció: popup, descrius l'error, s'envia. Això no es pot fer només amb el navegador — hi ha d'haver algú escoltant a l'altra banda. mailto: envia des del correu de l'usuari i la meitat de la gent no té client configurat al mòbil; una incidència de GitHub prellenada demana compte de GitHub. Queda un servei de formularis: sense servidor propi i sense fricció. Cal decidir QUIN servei i QUÈ s'hi envia (el mínim: QID, camp que falla i text; mai res que identifiqui qui ho envia), i dir-ho a la pàgina, perquè són dades que van a un tercer.

## Col·leccions com a playlists: catàleg, «Les meves» i compartir
Idea oberta (16/11/2026), encara per decidir. Les col·leccions haurien de ser com les playlists d'Spotify: en entrar no les veus totes, cadascú es guarda les que vol i les pot compartir amb amics.

Model proposat:
- **Barra lateral**: només «Les meves» (les guardades del catàleg + les creades per un mateix). Avui hi surten totes les de `db.js`.
- **Catàleg**: les de `db.js`, que es troben amb un cercador (o una llista per explorar) i es guarden amb un botó.
- **Compartir**: un botó a cada col·lecció que copia un enllaç. Qui l'obre la veu al canvas i la pot guardar.

⚠️ El límit que ho condiciona: **no hi ha servidor**. Una col·lecció del catàleg es comparteix amb el seu id (`?col=ipcuned`). Una de creada per l'usuari només viu al seu navegador, així que l'enllaç ha de **portar dins la llista de Q-ids** (p. ex. `?col=Nom&q=Q37388,Q37160,…`). La còpia de l'amic és independent: si després hi afegeixes algú, ell no ho veu. Que quedin connectades voldria un servidor, i això és un altre projecte.

Decidit:
- Les notes per persona (p. ex. «precursor de la visió inductivista») **no** van a l'enllaç ni a la col·lecció.

Per decidir:
1. Qui arriba de nou: barra lateral buida o amb una o dues col·leccions suggerides?
2. Catàleg: només cercador, o també una llista per explorar? Amb 7 col·leccions un cercador sobra; amb 50, no.
3. Qui obre un enllaç: veu només aquella col·lecció, o s'afegeix al que ja tenia?
> Nota (2026-11-20): Fet el primer tros: compartir les col·leccions del catàleg amb `/?col=<id>` (icona a cada fila). Qui obre l'enllaç conserva el que ja tenia. Falta compartir les pròpies (amb els Q-ids a l'enllaç) i la resta del model.

## Dates aproximades als esdeveniments
Les persones tenen el camp `approx` (aprox / disputada) i els jocs no emparellen dues dates incertes a menys de 60 anys (`APX_GAP`). Els esdeveniments no en tenen: la Gran Piràmide o el Codi d'Hammurabi tenen data aproximada i un joc els podria comparar amb un altre esdeveniment a pocs anys. Cal: el camp a `EVENTS` (mateixos tres codis), que la fitxa de l'event ho mostri amb `~`, i que el guard dels jocs també el miri per als events.

## Afegir esdeveniments des del dashboard
> Nota (01/12/2026): en part, fet per una altra via: `_tools/bd.py afegeix-events` (el fa servir la skill `/omplir-bd`
> des d'una conversa) escriu esdeveniments amb els tres idiomes, `sitelinks` i `alta`. Al dashboard encara no hi ha formulari.
Ara el dashboard només afegeix persones; els esdeveniments s'escriuen a mà a `db.js`. Un formulari que, a partir d'un QID de Wikidata, en tregui nom, any, article de la Viquipèdia, descripció i `sitelinks` (el motor de zoom els necessita), i deixi posar `imp` a mà. Compte amb les dates aC (veure CLAUDE.md, «Dates aC de Wikidata»).

## Botó «?» per tornar a veure la guia de benvinguda
> Nota (01/12/2026): previst dins del Babilín (branca `mascota`): el seu menú tindrà «Torna a veure la guia».
Ara la guia només surt sola a la primera visita, i per tornar-la a veure cal afegir `?guia` a l'adreça. Un botó «?» que la reobri. Si va a la topbar és bloc compartit amb el joc.html i s'ha d'encaixar a l'escala de compressió (CLAUDE.md, «El commutador de secció»).

