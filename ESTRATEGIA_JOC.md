# 🎮 Estratègia — Jocs d'Història Bàsica

> Doc mestre del projecte **paral·lel de jocs**, derivat del cronograma «Història Bàsica».
> Aquí anotem visió, decisions i backlog. La base del cronograma **NO es toca des d'aquí**
> (es desenvolupa en un altre entorn); aquí treballem en paral·lel amb `joc.html`.

## 1. Concepte
Un «hub» de jocs sobre el mateix contingut històric (persones, esdeveniments, marcs).
Un sol fitxer `joc.html` amb un menú i diversos jocs com a «modes». Mateixa filosofia que
l'app principal: **un sol HTML, offline-friendly, sense build**.

## 2. Jocs previstos
> **Tots els jocs són *daily challenge***: un sol intent al dia, mateix repte per a tothom
> (no hi ha mode lliure/infinit de moment). "Repte diari" ja **no** és un joc a part.
1. 🕰️ **Ordena la línia** — posar 4–5 items en ordre cronològic.
2. ⚖️ **Abans o després?** — encadenat *higher/lower* (implementat com a daily).
3. 🕵️ **Endevina el personatge** — pistes progressives.
4. 🤝 **Contemporanis?** — dues persones van coincidir en vida?
5. 🃏 **Memory** — trobar les parelles de personatges. ✅ *Implementat (18/08/2026)*.
6. 🎱 **Bingo** — omplir un cartró posant cada personatge a la casella on encaixa. ✅ *A main des del 4/12/2026* (veure «Joc: Bingo» al final).

## 2b. Estat actual (16/11/2026) — llegir això abans que el registre

El registre de sota és **cronològic** i hi ha decisions que en substitueixen d'altres. El que val avui:

- **Marc nou dels jocs (3/12/2026, a TOTS els jocs; camp `nou` de `GAMES`)**. Decisió d'en Bernat; nascut al
  Bingo (branca `jocs-nous`) i estès a tots. **Substitueix** la barra comuna i el resultat a la pantalla de sota:
  - **Scroll permès a la pàgina; el JOC ha de cabre sencer** a la pantalla. Menú, ajuda, etc. poden quedar a sota.
  - A dalt, **només el nom del joc** (+ el marcador). **«Com s'hi juga»** (popup amb els punts de `how` del joc a
    `GAMES`; textos provisionals, pendents de revisar) va **just a sobre del menú de baix, centrat** (3/12/2026: a
    dalt a la dreta quedava desubicat a l'ordinador i s'apretava amb el marcador al mòbil). En horitzontal baix,
    a la mateixa línia que els botons (no hi ha alçada).
  - Els botons estàndard (`.endbtn`) **s'encongeixen en prémer-los** (`:active`), perquè es noti el toc.
  - **Menú estàndard enganxat a baix** (fora de `main`, al mateix lloc a tots els jocs): anterior · inici ·
    (resultats, només icona) · següent (`pintaMenuJoc`, `#gmenu`). Anterior/següent = els veïns de la llista,
    **jugats o no**, fent la volta; si no hi cap el text, el perden **tots dos** (mai un sol).
  - **Un sol component**: menú, ajuda i popups viuen al router; cada joc només declara `nou`/`how` a `GAMES` i, en
    acabar, crida `setResultats(fn)` amb una funció que obre `obreResultat(joc, cap, share)` (contracte al codi).
  - **Bingo**: al final, **cada nom del cartró porta al cronograma d'aquella persona sola** (no hi ha «Veure al cronograma»). Tot el Bingo, a la secció «Joc: Bingo» del final.
- **Gent fixada** (8/12/2026, liveops fase 3; substitueix el «dia clavat» d'una sola persona del Contemporanis):
  en Bernat tria a mà, des del dashboard, gent que ha de sortir un dia a un joc; la resta la tria l'algoritme. Decisió
  seva: el «tema» d'un dia no es defineix per criteris al codi, es fa a mà; i **no es mostra** a qui juga (si cal, un
  avís). Llistes `con`/`ord`/`ad`/`mem`/`bin` de `liveops.js` (`fixatsDia()` a `joc.html`, regió com els avisos).
  **Regla comuna: si no hi caben tots, el joc no peta: en descarta els MÍNIMS** (primer els de data aproximada) i
  les places les omple l'algoritme. Per joc:
  - **Contemporanis, fins a 10** (`ambFixats`): es proven TOTS els aparellaments entre fixats (amb 10, 9.496) i es
    queda el que en col·loca més i millor s'ajusta als sí/no del dia; amb ≤5, cadascun va amb algú de la BD.
  - **Ordena, fins a 5** (`ambFixatsOrd`): una carta per fixat (naixement o mort) triada perquè cap parella sigui
    irresoluble (`triaCartesFixats`: mateix any o dubtosa a < APX_GAP); la resta, les bandes de sempre al voltant
    d'un fixat que fa d'àncora.
  - **Abans o després, fins a 5** (`dailyDeck`): els fixats són les **primeres** cartes (només aquestes les veu tothom).
  - **Memory, fins a 5**: primer els fixats (si tenen foto a Wikidata), la resta a l'atzar com sempre.
  - **Bingo, fins a 9** (`aparellaFixats`): entren a la baralla encara que no arribin a `fame`; les caselles es trien
    afavorint les que els van bé; l'aparellament n'hi posa tants com pot a la solució; i surten **primers** a la
    baralla. Qui té un dubte en alguna casella del cartró (data o tag que no sabem) no hi pot ser.
  Els dies **sense** fixats surten idèntics a abans (comprovat amb 200–400 dies per joc). Test: «Gent fixada» a
  `smoke.spec.js`, amb un dia inventat.
- **Eix del dia al Contemporanis** (11/12/2026): una de les persones fixades es pot marcar com a **eix** (estrella
  al dashboard, `eix:1` a liveops.js) i llavors les 5 parelles van **totes contra ella** («Jesús contra tothom»),
  amb l'eix sempre a l'esquerra. Els altres fixats van primer (com a molt 5) i la resta l'omple l'algoritme
  (`ambEix`). Les parelles fixades contra l'eix **no** passen pel marge d'`APX_GAP`: les ha triat una persona. El
  diagnòstic avisa de cada una que depèn d'una data dubtosa, amb el marge en anys. Si no surten 5 parelles, el dia
  va com un dia amb fixats normal. Test: «Contemporanis amb eix» a `smoke.spec.js`.
- **Mode prova `?dia=AAAA-MM-DD`** (8/12/2026, liveops): qualsevol joc tal com sortirà aquell dia (llavor, dies
  clavats, avisos). **Només en local** (`127.0.0.1`/`localhost`, `ES_LOCAL`): a babilinia.com s'ignora, decisió d'en
  Bernat («que no ho pugui veure qualsevol que toqui la URL»). En mode prova `readLS`/`writeLS`/`esborraProg` van a una
  memòria (`MEM_PROVA`) i **no es toca el `localStorage`**: es pot jugar sencer sense trepitjar la partida d'avui ni la
  ratxa. `todayStr()` sense argument torna el dia de prova, i per això cap joc n'ha de saber res. Etiqueta vermella
  «PROVA · dd/mm/aaaa» a baix a l'esquerra. S'obre des del dashboard (editor de cada dia del PdD i del Contemporanis).
  Els paràmetres de prova del Bingo (`?bingo=…`, `?bingo_dia=`) també són només locals des d'aquest dia.
- **Avisos des del dashboard** (8/12/2026, liveops fase 2; **substitueix** l'«Avís de joc nou» de sota): llista
  `avisos` de **`liveops.js`**, que s'escriu des de la pestanya «Avisos» del dashboard. Cada avís: `id`, `des`–`fins`
  (data local), `regio` opcional (com els dies clavats), `emoji`, `desti` (un joc, `'cronograma'` o res = sense botó)
  i títol/text/botó en ca/es/en (`tit`, `txt`, `btn`, `tit_es`…). Decisions d'en Bernat (8/12/2026):
  **un avís sense títol i text en l'idioma de qui juga NO li surt** (mai en un idioma que no és el seu);
  **a tothom** (ja no només a qui jugava: `JA_JUGAVA` fora); **vist quan s'hi fa alguna cosa** (botó o tancar-lo,
  `hb_avis_<id>`), igual que abans. On i quan surt, igual que abans (portada o en tancar un resultat), un de cada cop
  (el primer de la llista que toqui). `?avis=<id>` el força (sense mirar dates, regió ni vist; si no té text en
  l'idioma, en català): és el «Previsualitza» del dashboard. Text sempre escapat (`escA`), sense HTML. GA: event
  `avis` amb `{avis, accio}` (`vist`, `boto`, `tanca`). L'avís del Bingo ara és l'entrada `bingo` (ja passada).
  **Avís dins d'un joc** (23/12/2026, per al Nadal temàtic): amb el camp `joc` (dashboard: «On surt»), l'avís NO surt
  a la portada ni en tancar un resultat, sinó en **entrar en aquell joc** (`avisJoc`, des del router), i **cada cop que
  l'obres aquell dia fins que l'hagis jugat** (`doneToday`, mirat ABANS de muntar el joc: el Personatge del dia es dona
  per fet només d'obrir-lo). No es marca com a vist. ✕ i el botó fan el mateix: tancar-lo i deixar-te jugar (el botó
  és obligatori, `desti` no s'hi fa servir). Pot conviure amb un avís de portada el mateix dia.
- **Avís de joc nou** (4/12/2026, `AVIS_NOU` a `joc.html`; **ja no existeix**, veure el punt de dalt): popup UN sol cop per navegador, o a la portada dels jocs
  (en tancar-lo, la targeta del joc nou fa pampallugues) o mig segon després de tancar el resultat d'un altre joc,
  el que arribi primer. Només a qui no té cap partida del joc nou desada i fins a `AVIS_NOU.fins` (el Bingo: 4 i 5 de
  desembre). Un sol botó («Prova'l») i la ✕. `?avisnou` el força; als tests (`navigator.webdriver`) no surt mai sol.
  **Es marca com a vist quan s'hi fa alguna cosa** («Prova'l» o tancar-lo): si surt i recarregues sense tocar-lo,
  torna a sortir. I **només a qui ja jugava** (`JA_JUGAVA`: alguna clau de partida o ratxa dels altres jocs en
  carregar la pàgina): per a qui no ha jugat mai a res, tot és nou (4/12/2026, decisió d'en Bernat).
- **Com t'ha anat comparat amb la resta** (4/12/2026, `resStats` a `joc.html`): UNA frase sota el marcador del popup
  de resultat (els cinc jocs; al Bingo, no en mode prova), a partir de `stats.json` (GA,
  darrers 30 dies, el genera el CI cada dia: veure `_tools/DASHBOARD.md`). Decisions d'en Bernat:
  - **Només frases positives**; si no n'hi ha cap, o el joc té menys de 30 partides (`STATS_MIN`), no surt res.
  - La mitjana **sense decimals** i arrodonida cap al jugador (`stAprox`): si l'has superada, «menys de 4 encerts»; al Memory (menys és millor), «més de 3 errors»; i una sola frase, sense coletilla.
  - Quan vas per sota: «costa a tothom» (només a prop de la mitjana: amb un 0/5 sonaria a excusa), **companyia**
    («el X% de les partides acaben igual», només si X ≥ 15) o el teu rècord. Res negatiu.
  - **Contra tu mateix** (`hb_hist`, des del 4/12/2026: una nota per joc i dia): nou rècord, iguales el rècord, el
    teu rècord és X, millor que la teva mitjana, N partides. No necessita `stats.json`.
    Des del 8/12/2026: el nou rècord diu quin era l'anterior («abans era de 15 encerts»), i si t'has quedat a 1 o 2 del
    rècord, «a només 1 encert del teu rècord» en comptes de «el teu rècord és X». «Costa a tothom» porta la
    unitat («no arriba a 4 encerts»). **Frases curtes**: una línia al peu, res de frases llargues (en Bernat) i a l'Ordena no surt quan seria «4 posats bé», que no es pot fer (amb 4 de bé, el 5è també).
  - Descartat (en Bernat): «aquest és el joc que més costa de tots».
  - **Revisió del 25/12/2026** (en Bernat: «la idea és generar hype»). `stTipus` (pura, es prova amb `window.__ST`) +
    `stTria`. **Nivells**: 1 contra la resta i positiva · 2 contra la resta (consol) · 3 fites teves (rècord nou,
    «és la 3a vegada que ho fas perfecte», 10/25/50/100… dies jugats, no seguits) · 4 la resta de contra tu mateix. Només
    surt el millor nivell. **Mai números absoluts de jugadors**, sempre percentatges (es veuria pobre). Fora: les dues de
    **ratxa** (les de la resta són curtes i delatarien que som pocs) i «el teu rècord és X». Amb un **perfecte**, res de
    «ningú ho ha fet millor», mitjanes ni companyia (és obvi). «A prop del rècord» només a l'Abans o després i el Bingo
    (notes altes). La teva mitjana porta número i només si la superes per un sencer. Noves: «Només el 12% dels jugadors
    arriben a 9 encerts o més» (si sou ≤30%) i, a l'Ordena amb 3 de 5, «com el 47% dels jugadors: només una parella fora
    de lloc» (amb 3 de bé, les altres dues sempre estan intercanviades). Simulat amb 15.000 partides a l'atzar: cap incoherència.
  - **Revisió de casos** (4/12/2026, banc de proves amb totes les notes × historials × ratxes): cap «millor que el
    100%» (tope 99) ni «millor que el 50%» (mínim 60); rècords només amb nota digna (cap «iguales el teu rècord» amb
    1/5); «nou rècord» a partir de la 3a partida; singulars i apostrofació («d’1 encert», «l’11%»); percentatges «dels
    jugadors» (en Bernat: encara que el que mesurem són partides). Cap frase acaba amb exclamació (en Bernat).
  - Varietat: tipus (mitjana, costa, percentil, top, perfecte, companyia, ratxa, rècords…) × maneres de dir-ho (`ST_VARIANTS`):
    primer el tipus (tots igual de probables) i després la manera, amb la llavor del dia i el joc: si reobres el resultat, la mateixa; l'endemà, una altra.
  - **No va al «Comparteix»** ni hi ha histograma. Les dades són aproximades (30 dies, no el repte d'avui).
  - Percentil, top i perfecte necessiten la dimensió `nota` a GA: sortiran soles quan n'hi hagi prou.
  - Textos (`st_*_n`) revisats per en Bernat: to animat, amb un punt de passió.
  Per al pròxim joc nou: un avís des del dashboard (pestanya «Avisos»), amb `desti` el joc nou.
  - **Resultats en un popup** estàndard (títol, marcador, compte enrere, Comparteix): s'obre sol només en **acabar**
    la partida. Si tornes a un joc ja jugat el veus acabat **sense popup** (navegant amb anterior/següent no s'ha
    d'anar tancant popups); el botó «Resultats» del menú el torna a obrir. Al joc acabat hi queda el títol del
    nivell (Ordena: al mòbil, al lloc del botó; Memory: al mòbil, sota el tauler; Abans o després i Contemporanis: amb les cartes per
    repassar). **A l'ordinador, el títol va centrat A DALT a tots els jocs** (3/12/2026; l'Ordena acabat hi deixa la
    llista sola i centrada). Els noms porten al cronograma com abans. El Personatge del dia no té resultat.
  - **Botó estàndard**: `.endbtn` (+ `.sec` contorn, `.clar` crema, `.ico` només icona). No se'n dissenya cap altre.
- **Barra de joc comuna (29/11/2026)** — ⚠️ en part substituïda pel marc nou de dalt (la casa i el «Següent» ara
  són al menú de baix; el nom i el marcador segueixen igual): `🏠 · icona i nom del joc · marcador · Següent joc »`, **sempre**
  visible, a mig joc i al resultat, igual als 5 jocs. La pinta el **router** (`muntaNav`, `#gamenav`)
  fora de `main#app`, així el CSS de cada joc no se n'assabenta; cada joc hi posa el seu marcador amb
  `setNavStat()` (cors i punts a l'Abans o després, puntets al Contemporanis, errors al Memory). Fa
  la mateixa amplada que el joc (`ajustaNav`, mesura el que hi ha pintat). Si el nom no hi cap,
  «Següent joc» passa a «»» i després marxa l'emoji; el nom no marxa mai. Substitueix la capçalera de
  cada joc i la casa i el «Següent» del final (al final només hi queda «Comparteix»). **Sense
  targeta** al voltant del joc (decidit: caixa dins de caixa i alçada perduda al mòbil).
- **Partida a mig fer desada (29/11/2026)**: «Abans o després?», «Contemporanis?» i «Ordena» desen on
  són després de cada jugada (`hb_*_prog`, només per avui, s'esborra en acabar; `llegeixProg`). Sortir,
  saltar a un altre joc, canviar l'idioma o recarregar ja no fan perdre la partida. El Memory ja ho feia.
- **Personatge del dia (01/12/2026)**: sota el nom, el resum de la Viquipèdia (`ambResum`, `resum.js`, màx. 240 lletres)
  en lloc de la descripció curta; es demana abans de pintar la carta (fins a 1,5 s, si no la curta). Al mòbil en
  vertical la línia es talla a 2 línies (`line-clamp`): tot sense scroll.
- **Pista del «Contemporanis?» (01/12/2026)**: tocar el nom d'una carta obre el globus comú (`obreDesc`): resum de la
  Viquipèdia per a les persones, descripció pròpia per als esdeveniments, anys i segles tapats fins a respondre.
- **Memory (01/12/2026)**: el panell de la parella trobada ensenya el resum de la Viquipèdia (`ambResum`), demanat en
  segon pla en carregar el tauler; si encara no ha arribat, la descripció curta. No és pista: no es tapa res.
- **El joc no canvia de forma en acabar (01/12/2026)**: l'espai del joc i el del resultat es reserven des del principi.
  «Ordena» (el primer): files sempre compactes (en resoldre només es fa invisible la nansa); en vertical, sota la llista
  hi ha una còpia invisible del resultat (`ordFantasma`) amb el botó a sobre, i el resultat de veritat ocupa just aquell
  lloc; a l'escriptori i en horitzontal, el resultat va en una columna a la dreta. Mesurat: cap fila es mou a
  390×664, 320×460, 568×320, 740×360 i 1366×657, i cap scroll. Fet també (01/12/2026) a la resta:
  - **Barra de dalt fixa**: en acabar, el marcador (cors, punts, errors) es queda INVISIBLE però al seu lloc
    (`setNavStat(html,true)`), i si el resultat és més ample que el joc (dues columnes en horitzontal i a
    l'ordinador baix) la barra manté l'amplada que tenia (`gnavEl.dataset.fixa`; es torna a mesurar si canvia
    l'amplada de la finestra). `ajustaNav` mesura `.game` i `.gameover` per tota la caixa.
  - **«Abans o després?» i «Contemporanis?»** (jocs de seqüència: el resultat substitueix les cartes): sense caixa
    (`.gameover` sense vora ni fons), el mateix marge de dalt que jugant, i en horitzontal el resultat a DALT
    (abans centrat, 40 px més avall que les cartes).
  - **Memory**: el comptador d'errors es queda a la barra (abans baixava al cos i empenyia el tauler); espai del
    resultat reservat (`.mfantasma`); la mateixa graella de dues columnes jugant i acabat (abans el tauler saltava
    a l'esquerra); mateix marge i mateixa mida mínima del tauler.
  Mesurat jugant fins al final: res es mou a 390×664, 320×460, 740×360 i 1366×657, i cap scroll.
- **Pista de l'«Ordena» (01/12/2026)**: tocar el NOM d'una fila sense moure el dit (< 6 px) obre el mateix globus
  (comú: `obreDesc`, abans de `buildPool`), amb anys i segles tapats; arrossegar segueix movent la fila. Un cop
  resolt, la fila porta al cronograma com abans (sense pista).
- **Pista de l'«Abans o després?» (01/12/2026)**: en tocar el nom d'una PERSONA surt el resum de la Viquipèdia
  (`resum.js`, les mateixes regles que la fitxa del cronograma), amb anys i segles tapats a la carta de la pregunta
  (`tapaAnys`) i «Viquipèdia» al peu, sense enllaç (l'article donaria la resposta). Sense resum o si triga més de
  900 ms, la descripció curta. Els esdeveniments es queden amb la seva, escrita a mà.
- **Tots els jocs en vertical omplen l'alçada (01/12/2026)**: Abans o després (les dues cartes, fins a 200px cada una),
  Contemporanis (fins a 290px el bloc de cartes, centrat si sobra), Memory (el tauler, que depèn de l'amplada, centrat
  entre els botons i el resultat enganxat a baix) i Personatge del dia (la foto omple el que queda, 150–460px).
- **«Ordena» en vertical omple l'alçada (01/12/2026)**: el resultat (o la còpia invisible) enganxat a baix i la llista
  creix fins a omplir la resta (files fins a 76px, lletra amb `vh`); per sota del mínim, scroll. ⚠️ El scroll que compta
  és el de `main#app`, no el del document (body no fa scroll): mesurar-lo allà. Amb aquesta mesura bona, a 320×460
  l'Ordena i el resultat del Contemporanis feien scroll (i a 568×320 el del Contemporanis, 56px): arreglats.
- **Cartes (01/12/2026)**: a l'«Abans o després?» la carta de la PREGUNTA porta la vora terracota (aixecada) i la de
  referència, gris fosc; en obrir el joc la primera surt del revés (dors amb trama i el zigurat) i es gira als 0,8 s;
  en respondre, la carta puja al lloc de la de dalt (`renderPuja`, FLIP) i la nova entra per sota. Al «Contemporanis?»
  les dues cartes porten l'estil de la pregunta i, en obrir el joc, es giren totes dues alhora.
- **Estirar per refrescar (01/12/2026, només jocs i tàctil)**: la pàgina no fa scroll (body 100dvh) i el gest natiu no
  funciona; un de propi: a dalt de tot, estirar cap avall més de 80 px i deixar anar recarrega (la partida a mig fer
  ja es desa). No compta si comença en una fila de l'Ordena, la carta de l'Abans o després, un globus o una finestra,
  ni si és horitzontal o el cancel·la el sistema. Al cronograma no hi és a posta (arrossegar mou la línia).
- **:hover només amb ratolí** als elements que es toquen una i altra vegada (a l'iPhone «Abans» es quedava marcat).
- **Contingut local (29/11/2026)**: l'«Abans o després?», el «Contemporanis?» i l'«Ordena» trien d'entre els
  globals + els locals (`regio`) de la regió de l'idioma, a l'atzar i sense quota. El repte és **per regió**
  (català ≠ castellà). La regió es fixa per a cada joc en començar-lo (`reg` dins del `_prog`/`_daily`, `regioJoc`). Detall i raons a
  `ESTRATEGIA.md` §6.2. Personatge del dia i Memory, sense canvis (Wikidata).

- **Ratxa (tots els jocs)** = dies seguits **acabant** el joc, guanyis o perdis. Helper únic
  `tocaRatxa(key)`; fallar no la trenca mai i qui no havia jugat comença a 1. Abandonar a mitja
  partida no compta. Al Personatge del dia, acabar = obrir-lo. (Abans l'Ordena comptava dies
  *encertant* i fallar la posava a 0: ja no.)
- **«Abans o després?»**: ronda de **20** preguntes, **2 vides** (cors, es buiden d'esquerra a
  dreta), **comodí** un cop que ensenya la resposta (gira la carta, pinta de verd el botó bo, no
  suma, compta com a pregunta). **Ronda perfecta** = arribar a la 20a amb algun cor. **Barra de
  progrés** fina sobre la carta de referència. **Lliscar** la carta (← Abans, → Després, ↑ comodí)
  i **fletxes del teclat** igual. Resultat: «encerts», no «encerts seguits».
- **«Abans o després?» — descripció en tocar el nom**: globus amb ✕ (també es tanca tocant fora o
  amb Esc). A la carta de la **pregunta** els anys van **tapats** per regla fixa (`tapaAnys()`):
  qualsevol número → «····», i un romà només darrere de «segle/s./mil·lenni» → «···» (els noms de
  reis no es toquen). Girada la carta, o a la de referència, surt sencera. Tapa de més (edats,
  ordinals), mai de menys. ⚠️ **En traduir**, la regla dels segles s'ha d'ampliar amb les paraules de
  cada idioma («siglo», «century»…); la dels números ja val per a tots.
  **Sense descripció**, el nom es pot tocar igualment i el globus ho diu (en cursiva, claus
  `desc_none_person` i `desc_none` del diccionari): a una persona amb Q-id, «Em sap greu, encara no en
  tenim descripció. Quan acabis la partida pots col·laborar amb Wikidata i afegir-ne una tu.»; a un
  esdeveniment, només la primera frase (els escrivim nosaltres, no venen de Wikidata). **Sense
  enllaç** a Wikidata, a posta: allà es veurien els anys. Al cronograma no hi ha text de reserva:
  ja hi ha l'enllaç a la Viquipèdia.
- **Contemporanis**: la mateixa **barra de progrés** (5 tirades); al resultat **totes** les
  parelles porten al cronograma; en horitzontal i al portàtil baix, resultat en **dues columnes**.
- **Ordena la línia**: en encertar «🔥 n dies seguits»; en fallar, només el títol («Ai, per poc!»…).
- **Final de partida, igual als 4 jocs** (17/11/2026): capçalera (icona, nom, «Repte diari · data»)
  → **títol de 4 nivells** sense números → **marcador de dues xifres** (🎯 el resultat del joc + 🔥 la
  ratxa) → el detall del joc (parelles, taulell, cartes per repassar) → compte enrere → botons. Fora el
  «Ja has jugat el repte d'avui…» (el compte enrere ja ho diu). Helpers globals `resTitol()` i
  `resMarcador()`; claus `res_lvl1..4`, `res_k_placed`, `res_k_errors`.
  - Títols (els vacilons que tenia el Memory): **Increïble 🤩 · Bona feina 😌 · Bueno, si tu t'ho has
    passat bé… 🙄 · Osti quin desastre… 🙈**. El primer, en verd.
  - Llindars (decisió d'en Bernat): **Abans o després** 20 encerts / 15+ / 7–14 / 0–6 (amb el comodí
    no s'arriba a 20, perquè no suma) · **Contemporanis** 5 / 4 / 2–3 / 0–1 · **Ordena** 5 / 3 / 2 /
    0–1 posats bé (4 no pot passar) · **Memory** fàcil 0–1 / 2–3 / 4–6 / 7+ errors, difícil 0–2 /
    3–5 / 6–9 / 10+.
  - **Abans o després**: a sota del marcador, les cartes per repassar (la del **comodí en groc**, les
    **fallades en vermell**), amb l'any, clicables cap al cronograma. Substitueixen el botó «A veure,
    ensenyam-ho», que només es queda a l'Ordena. Es desa `comodiKey` al `hb_ad_daily`.
  - Sense scroll: en horitzontal i al portàtil baix, l'Abans o després amb llista també va en dues
    columnes, com el Contemporanis (`:has(> .aodrows)`).
- **Text de compartir, igual als 4 jocs** (17/11/2026): targeta sense frase, estil Wordle, **sense el
  títol del nivell** (decisió d'en Bernat). Quatre línies: icona i nom del joc · data (dd/mm) → `🎯
  resultat · 🔥 n dies seguits` (les paraules del marcador) → quadrets (Contemporanis i Ordena com
  abans; **Abans o després**, un per pregunta: 🟩 encert, 🟥 error, 🟨 comodí, desats a `seq` del
  `hb_ad_daily`; el Memory no en té i porta la dificultat al nom) → enllaç **fix**
  **curt `babilinia.com/jocs/<joc>`**, que porta directe al joc. Helper `shareCard()`. No revela cap
  resposta. Amb 1, «1 encert» / «1 error» en singular; els quadrets de l'Abans o després, en files de 10.
- **Enllaços curts** (17/11/2026): una carpeta per joc dins de **`jocs/`** (`jocs/abansdespres/`,
  `jocs/ordena/`, `jocs/memory/`, `jocs/contemporanis/`, `jocs/personatgedia/`) amb un `index.html` que
  només redirigeix a `/joc.html#/<joc>`. Dins de `jocs/` i no a l'arrel per ordre: que no quedin
  barrejades amb els scripts i els `.md`. En arribar-hi, la barra d'adreces mostra `joc.html#/…`: els
  jocs segueixen vivint tots a `joc.html`. **Si afegeixes un joc**, crea-li la seva carpeta (copia'n una).
- **Hub**: una **fila per joc a tot arreu** (escriptori i horitzontal inclosos), totes de la
  mateixa alçada, sense descripcions. A dalt només el compte enrere: **fora la data i el
  comptador «n/5 fets avui»**.
- **Sense scroll**: és la màxima dels jocs (el hub en queda fora). `tests/noscroll.spec.js` ho
  mira a 12 mides i ho converteix en **avisos grocs** al CI, no en errors. **Criteri d'en Bernat (21/11/2026):**
  si per fer-hi cabre tot s'hauria de fer malbé el joc (cartes massa petites per tocar-les, layouts estranys),
  val més deixar **una mica de scroll residual** als mòbils vells o petits. Residuals coneguts: «Abans o
  després?» jugant a 1366×657 (17px), Memory jugant a 568×320 (53px) i 740×340 (33px), Contemporanis
  resultat a 568×320 (11px), Memory resultat a 568×320 (2px).
- **Ordena la línia, on va cada cosa** (18/11/2026, per una queixa): «▲ més antic» **a dalt** de la
  llista i «▼ més nou» **a baix**. Abans anaven totes dues a dalt, una a cada banda, i «més nou ↓»
  quedava just on va el més antic. Sense guanyar scroll: en horitzontal «▲ més antic» comparteix fila
  amb el títol (la fila estalviada és la que fa servir la de baix), i a 320×460 s'amaga el subtítol,
  que ara repetia el que diuen les etiquetes (de −58px a −39px). Etiquetes a 13px i en color de text
  (a 11px i en gris no es veien a l'escriptori). En horitzontal la fila de la llista és
  `minmax(0,max-content)` amb `align-content:start`: si s'estirava (`1fr`), «▼ més nou» quedava enganxada
  a baix de tot, lluny de l'última carta. La llista en horitzontal ja tenia scroll intern (25px a
  568×320, 5px a 740×340); ara en té 22 i 2.
- **Botons del final, iguals als 5** (21/11/2026): **casa · Comparteix · Següent joc**, per aquest ordre,
  tots tres del **mateix color** (terracota ple) i amb icona + text. Helper `endBtnsHTML(joc, attrsShare)`
  + `wireEndBtns(scope)`; classes pròpies (`.endbtns`, `.endbtn`) perquè les regles velles de cada joc no
  els toquin.
  - **Següent joc** = el proper que **no has fet avui**, en l'ordre del hub i fent la volta. Si ja els has
    fet tots, no surt. Event GA `joc_seguent` amb el joc de destí.
  - Cantonades de 8px i alçada de 34px, com els botons de la topbar (no píndola).
  - **Si no hi caben** (mai scroll), tres graons: 1) la casa només amb la icona; 2) botons més petits;
    3) «Següent joc» passa a **»** (doble fletxa, decisió d'en Bernat). «Comparteix» sempre porta text.
    Mesurat a 8 mides de mòbil: cap fila surt de l'ample.
  - Al **Personatge del dia**: casa + Següent (no té compartir), sota la targeta. Per fer-hi lloc, la foto
    s'encongeix en vertical baix i en horitzontal la targeta cedeix l'alçada. Al cronograma s'hi va **tocant
    el nom o la foto** (com als resultats dels jocs); a la targeta queden **«☆ Favorits» i «Llegeix-ne més»**,
    iguals de mida (mitja fila cadascun; en horitzontal, un sota l'altre) i sense salt de línia. El text de
    Favorits no canvia en marcar-lo: l'estat el diu l'estrella. Fora el «Has descobert n personatges» (no
    aportava); l'àlbum es continua desant a `hb_personatge_album`.
  - **Fora el botó «Tots els jocs» de la topbar**: ja hi porta la casa del final i «Jocs» del commutador.
    L'`id="back"` ja no existeix.
- **Tocar algú al resultat = directe al cronograma, a tots els jocs** (21/11/2026, decisió d'en Bernat).
  Abans o després (cartes per repassar), Contemporanis (parelles), **Ordena** (les 5 cartes, ja no l'enllaç
  «🏛️ A veure, ensenyam-ho», que s'ha tret). Fora de la partida, la descripció només surt **DURANT
  l'Abans o després** (el globus amb els anys tapats).
  - **Excepció: el Memory.** Al taulell només hi ha cares, sense nom: anar directe al cronograma et treia
    del joc sense saber qui era. Tocar una carta obre el **panell** (foto, nom, dates, descripció) amb el
    botó cap al cronograma. Es va provar l'altra manera i es va desfer el mateix dia.
    Els dos botons del panell («Veure al cronograma», «Llegeix-ne més») fan servir l'estil `.endbtn`.
  - «Copiat!» canvia només l'etiqueta (`copiatAlBoto`): `textContent=` s'enduia la icona.
- **Memory, comptador d'errors sempre al mateix lloc** (21/11/2026): píndola «◎ n errors» entre Fàcil/Difícil i
  les cartes, jugant (en viu) i acabat (el final). Abans només sortia jugant i la graella saltava en canviar de mode.
- **Sense subtítols** (21/11/2026): fora el «Repte diari · data» del títol dels resultats i del peu de l'Abans o
  després i el Contemporanis, el «Fàcil · Repte diari · data» del Memory i la instrucció de l'Ordena (ja la diuen
  «▲ més antic / ▼ més nou»). Que és diari ho diuen la portada i el compte enrere; la data, el text de compartir.
- **Resultats de l'Ordena i el Memory sense scroll** (21/11/2026). Abans en feien 50–420px.
  - **Ordena**: resolt ja no s'arrossega, així que fora la nansa ⠿ i «mort/naixement» va al costat del nom (una
    línia per carta). En horitzontal, la columna del resultat té **amplada fixa** i la fila de la llista és `auto`
    un cop resolt: amb `minmax` el resultat (que travessa les tres files) inflava el títol i la fila de baix.
  - **Memory**: el resultat ja no va en caixa, i en horitzontal i a l'escriptori baix va **al costat** de la
    graella. La graella **s'encongeix sola** (`encaixaGraella()`) fins que no hi ha scroll, amb un mínim:
    300px jugant (les cartes s'han de poder tocar) i 220px acabat. Es refà en girar el mòbil.
  - ⚠️ Es va provar una fila de 10 cartes en horitzontal: **descartat** (en Bernat). Si no hi cap, scroll residual.
  - Al mòbil vertical, `main` tenia **48px buits a sota** (de quan el peu flotava): ara 18, com a dalt.
- **Ordre del hub** (21/11/2026): el **Personatge del dia, a l'última** (menú i «Següent joc»).
- **Compte enrere, un sol component** (21/11/2026): `compteHTML(id)` → xip (píndola) amb rellotge SVG i
  **«Nou repte en hh:mm:ss»**, el mateix a la portada (abans «⏳ Es reinicia en») i al final dels 4 jocs (abans
  text solt amb mida i marges diferents per joc). Fora totes les regles `.countdown`. A les pantalles justes
  (`max-height:660px` o `max-width:400px`) el xip és més baix: no ha de sumar scroll.
- **Resultat: diana de línia** (`ICO_DIANA`, 21/11/2026) en lloc del 🎯, al marcador i al comptador de l’Abans o després; al text de compartir es queda el 🎯.
- **Ratxa: flama de línia** (`ICO_FLAMA`, 21/11/2026) en lloc de l'emoji 🔥, al marcador i a les etiquetes del
  hub. Al **text de compartir es queda el 🔥** (allà només hi van emojis, i tothom l'entén com a ratxa).

## 3. Decisions (registre)
- **2026-08-12 · Dades: snapshot provisional (`data.js`).** De moment **dupliquem** la DB en un
  `data.js` (còpia de PEOPLE/EVENTS/MARCS d'index.html) per poder testejar en local amb doble
  clic (`file://`). És **PROVISIONAL**: quan hi hagi DB externa, es substitueix pel carregador
  real (fetch). *Alternativa avaluada i ajornada*: llegir directament d'index.html via **iframe
  ocult** (same-origin) — sense duplicar, però no funciona amb `file://` (Chrome bloqueja la
  lectura entre fitxers), només a GitHub Pages / servidor local.
- **2026-08-12 · Arquitectura: un sol HTML + router per hash.** Cada joc és una «pantalla»
  (`joc.html#/<id>`); res de fitxers per joc ni pop-ups. El botó enrere del navegador i els
  enllaços directes funcionen. Cada joc serà un mòdul amb `mount()/unmount()` (a implementar).
- **2026-08-12 · Font de dades: només la nostra DB per començar.** El «mode infinit» amb
  Wikidata queda **ajornat** (veure backlog). La DB no s'esgota tan ràpid perquè els jocs són
  **combinatoris** (plantilles × dades).
- **2026-08-12 · Primer joc = «Abans o després?» (encadenat).** Mecànica *higher/lower*: es manté
  un item de **referència** (any visible) i apareix un item **nou** (any ocult). L'usuari respon
  si el nou és **abans** o **després**. Encert → el nou passa a referència i la cadena continua i
  suma; error → fi de partida. Es desa la **millor ratxa** a `localStorage`
  (`hb_abansdespres_best`). Arquitectura: mòdul amb `mount()/unmount()` registrat a `MODULES`;
  el router crida `unmount()` en sortir.
- **2026-11-15 · «Abans o després?»: 2 vides, rondes de 20 i comodí que ensenya la resposta.**
  Substitueix el «error → fi de partida» de dalt.
  - **Ronda de 20 preguntes** (`ROUND_N`). Abans era infinita fins al primer error.
  - **2 vides** (`VIDES`), pintades com dos cors a la capçalera. El primer error buida un cor i
    la carta fallada passa a referència igualment; el segon acaba la partida.
  - **Comodí:** un cop per partida. Gira la carta (surt l'any) i pinta de **verd** el botó bo;
    **no suma punt**, però compta com una de les 20 i la carta passa a referència.
  - **Ronda perfecta** = arribar a la 20a amb algun cor. Un error i el comodí hi caben.
  - **Totes les parelles fallades** van a `failKeys` i al botó «Veure al cronograma», que ara
    surt també amb ronda perfecta si hi ha hagut l'error.
  - Tests: `Abans o després?` a `smoke.spec.js`. Llegeixen la resposta del pool del dia via
    `window.__AD.pool(data)`, per nom de la carta.
  - **Els cors es buiden d'esquerra a dreta** (decisió d'en Bernat, 15/11). `livesHtml()` pinta
    ple el cor `i >= VIDES-lives`, i `guess()` buida el `VIDES-1-lives`.
  - **El comodí no s'apaga en respondre.** Abans `guess()` desactivava `.choice,.pass` i el comodí
    sortia gris dos segons a cada pregunta. Ara només desactiva `.choice`; el comodí queda bloquejat
    pel `locked`, que `skip()` ja mirava. Només s'apaga quan l'has gastat.
  - **Text:** «encerts seguits» → **«encerts»** (`hits_in_row` i `share_ad`): amb dues vides ja no
    han de ser seguits. El globus del comodí («passa aquesta parella») es queda així de moment.
- **2026-11-16 · «Abans o després?»: barra de progrés de la ronda.**
  - **Fina (4px), contínua, sense números**, terracota sobre el rosa de la pastilla del marcador
    (`#F7E5E0`). Es va triar entre contínua i 20 segments: contínua.
  - Va **dins de `.cards2`** amb `grid-column:1/-1`: en vertical fa l'amplada de la carta de
    referència, en horitzontal la de les dues cartes (la fila de cartes passa a
    `grid-template-rows:auto minmax(0,1fr)`).
  - **S'omple en respondre** (a `avanca()`), sigui encert, error o comodí, **tot del mateix
    color**: 0% a l'inici, 100% en contestar la 20a. Si perds el segon cor **no s'omple**: acaba on
    acaba (decidit).
- **2026-11-16 · Resultat de Contemporanis i Personatge del dia, sense scroll.** Mesurats amb
  iframes a 17 mides (vertical, horitzontal i escriptori). Abans: resultat de Contemporanis
  **65–310px** de scroll (pitjor a 320×460) i Personatge del dia **9–80px**, també als portàtils.
  Ara **0 a totes**. No s'amaga res:
  - **Vertical**: dos trams (`max-height:770px` i `520px`) que retallen aires, lletra i el
    `padding` de `main` (`main:has(...)`); al Personatge del dia, la foto passa a 120px al tram baix.
  - **Resultat de Contemporanis en horitzontal i a l'escriptori amb finestra baixa**
    (`min-width:861px and max-height:820px`): **dues columnes**, el resum a l'esquerra (títol, punts,
    compte enrere, botons, aquests un al costat de l'altre) i les 5 parelles a la dreta.
    Al **portàtil**, la lletra i els aires **de sempre** (més amplada, 860px, i 44px entre columnes):
    la primera versió hi aplicava la compactació de l'horitzontal i quedava petit i perdut.
  - **Personatge del dia a l'escriptori baix**: la foto, que era fixa de 320px, fa
    `clamp(160px,34vh,320px)`.
  - Eina de mesura reutilitzable: un script que obre la pantalla en un `iframe` de la mida que vols
    (les media queries del `iframe` van per la seva mida; el `pointer:coarse` l'hereta de la finestra).
- **2026-11-16 · RATXA = dies seguits ACABANT el joc, guanyis o perdis** (decisió d'en Bernat).
  Substitueix tot el que diu més amunt sobre ratxes (sobretot la de l'Ordena, que era «encertant» i
  fallar la posava a 0).
  - Un sol helper per a tots els jocs, **`tocaRatxa(key)`**: si l'últim dia és avui no suma res; si és
    ahir, +1; si no, **1**. Per tant qui no havia jugat mai, o feia dies que no jugava, **no pot
    «perdre» res** en fallar: comença a 1.
  - Es crida **en acabar**: `finish()` de l'«Abans o després?» i del Contemporanis, l'enviament de
    l'Ordena, el `finishGame()` del Memory. Al **Personatge del dia** acabar = obrir-lo.
    **Abandonar a mitja partida no compta.**
  - Es va provar primer «jugar = primera interacció» i en Bernat ho va descartar: compta acabar.
  - Textos de l'Ordena: encertar → «🔥 n dies seguits» (com els altres jocs; fora el «…encertant»).
    Fallar → només el títol que ja hi era («Ai, per poc!», etc.); fora «S'ha trencat la ratxa. En
    vermell, els que…» (es va provar «Oh, llàstima!» a sota i sobrava). Claus `streak_days_hit` i
    `ord_streak_broken` esborrades.
- **2026-11-16 · Resultat de Contemporanis: TOTES les parelles porten al cronograma.** Abans només
  les fallades, amb un 📅 per indicar-ho; ara ho són totes (encertades en verd, fallades en vermell)
  i l'icona s'ha tret. Només queda inert una parella sense cap ítem que es pugui posar al cronograma.
- **2026-11-16 · Contemporanis: la mateixa barra de progrés.** 0% a l'inici, +20% a cada tirada
  **en respondre**, 100% a la 5a. Mateixa classe `.gprog` i dins de `.concards` (`grid-column:1/-1`),
  així fa l'amplada de les dues cartes. `answer()` refà la barra amb el valor d'abans i l'amplia
  després d'un `offsetWidth`, perquè la transició es vegi. Els **punts** de la capçalera
  (`.conprog`, verd/vermell per tirada) **es queden**: diuen com t'ha anat, la barra només per on vas.
  - A 320×460 ja feia **15px de scroll** abans de la barra, i en va afegir 18. Tram
    `max-height:520px` en vertical (padding de `main`, aires de capçalera i cartes): ara 0, també
    amb les tirades respostes. A la resta de mides no fa scroll ni amb barra.
- **2026-11-16 · «Abans o després?» sense scroll al mòbil vertical.** Mesurant amb la barra del
  navegador (el que queda de veritat), el joc **ja feia scroll abans de la barra** a tots els
  mòbils baixos: demanava 595px de `main` i un iPhone SE en deixa 493. La barra en va afegir 14 i
  va fer caure també l'iPhone 14 (664 d'alt). La pantalla de resultat també en feia (566).
  - Dos trams `@media (orientation:portrait)`, a `max-height:770px` i `520px`, que **retallen aires
    i lletra i no amaguen res**. Van amb la classe **`.game.ad` / `.gameover.ad`** perquè no toquin
    els altres jocs, i el `padding` de `main` amb `main:has(...)`.
  - Mesurat (alt de `main` necessari / disponible): 320×460 **362/400**, 360×560 i 375×553
    **468/≈495**, 390×664 **468/604**. Resultat: 375×553 i 320×460, **just a ras**.
  - **El pitjor cas són dos noms llargs a la mateixa parella.** A 320px n'hi ha 4 que fan dues
    línies (al-Khwarazmí, la Declaració d'Independència dels EUA, Hiroshima i Nagasaki, la
    Declaració Universal dels Drets Humans); a 360, només l'última; a 390, cap. Amb dos d'aquests
    a 320×460: **396/400**. Si n'entren de més llargs a la BD, és aquí on petarà primer.
  - En horitzontal (568×320, 667×375, 740×340) i a l'escriptori: cap scroll.
  - ⚠️ Al panell del navegador les animacions es queden congelades, i la `cardIn` (translateY
    26px) fa semblar que en horitzontal hi ha 8px de scroll. **No és real**: traient `.enter`
    quadra.
- **2026-11-16 · «Abans o després?»: lliscar la carta i fletxes del teclat.**
  - **Lliscar** la carta nova: esquerra = Abans, dreta = Després, **amunt = comodí**. La carta
    **segueix el dit** i s'inclina (`rotate(dx/18)`); cap avall s'hi resisteix (×0,3) perquè no vol
    dir res. Llindar `SWIPE_TH = 70px`, i guanya l'eix que s'ha mogut més. En passar el llindar
    **s'encén el botó** que es premerà (`.aim`, el mateix aspecte que el hover). Si no hi arriba,
    torna al lloc.
  - **Pointer Events** (`wireSwipe()`): el mateix codi per al dit i per arrossegar amb el ratolí.
    `touch-action:none` a la carta perquè el navegador no s'ho quedi.
  - **Teclat** (`onKey`, registrat a `mount()` i tret a `unmount()`): ← Abans, → Després, ↑ comodí.
    No fa res amb el joc bloquejat, a la pantalla de resultat, amb modificadors o escrivint en un camp.
  - Els botons no canvien. Test a `smoke.spec.js`.
- **2026-11-16 · Avís de scroll al CI (`tests/noscroll.spec.js`).** Obre tots els jocs (i el hub,
  i els resultats d'«Abans o després?» i Contemporanis) a 12 mides —vertical, horitzontal i
  escriptori, amb l'alçada útil de debò— i mira si `main` o la pàgina fan scroll. **No peta mai**:
  apunta cada cas a `noscroll-warnings.txt`, i el pas «Avisos de scroll als jocs» del CI el converteix
  en un **avís groc** a la pàgina de l'execució. Només corre al projecte `desktop`.
  - ⚠️ El `test.skip` va **dins** de cada test (`test.info().project.name`). Al primer push el vaig
    posar al `describe` com a `test.skip((fixtures, info) => …)` i el CI va petar als tres projectes:
    aquella funció només rep fixtures, no el `testInfo`.
  - Primer mesurament a mà (375×553): fan scroll el **hub** (281px), el **resultat de Contemporanis**
    (112px) i el **Personatge del dia** (14px). Els dos últims, arreglats el mateix dia (a sota).
  - **El hub NO és al test**, decisió d'en Bernat: és una llista i en un mòbil molt petit pot fer
    scroll. Però ha de cabre en un mòbil normal (ell té un iPhone 13 → 390×664).
- **2026-11-16 · Hub dels jocs més fi** (proposta d'en Bernat).
  - **Fora les descripcions** de les targetes (no aportaven). Les claus `d_*` i el `descKey` de
    `GAMES` segueixen al codi, sense fer-se servir.
  - **Fora la data d'avui** de dalt. Quedava «n/5 fets avui» i el compte enrere; el comptador
    també es va treure el mateix dia (decisió d'en Bernat): ara només hi ha el compte enrere.
  - Al mòbil vertical, **una fila per joc**: icona i títol a l'esquerra, l'estat (Repte diari,
    Fet avui · 🔥n, ratxa…) a la dreta. (Al principi l'horitzontal i l'escriptori seguien amb
    targetes; el mateix dia van passar també a files: veure a sota.)
  - Mesurat: 390×664 **sense scroll** (i de sobres), 375×553 i 360×560 també; 320×460 encara en fa
    (123px), acceptat.
  - **Totes les caixes, la mateixa alçada** (`grid-auto-rows:1fr`): si un títol salta de línia en
    una, l'espai hi és a totes. A 320px «Abans o després?» i «Personatge del dia» fan dues línies i
    les cinc fan 62px.
  - **Disposició (decisió d'en Bernat, 16/11): una fila per joc a TOT ARREU** —escriptori i
    horitzontal inclosos—, en una llista de 560px centrada (l'aire als laterals és a posta). **Si cal
    scroll, se'n fa**: en horitzontal al mòbil en fa (667×375: 486px de 315). Es va provar els 5 en
    una fila en horitzontal, amb targetes quadrades, i **no li va agradar**. Abans l'escriptori feia
    un 3+2 i l'horitzontal un 4+1.
- **2026-08-12 · Contingut dels jocs cronològics: esdeveniments + persones; MAI marcs/eres.**
  Els anys d'inici/fi de marcs/eres són massa imprecisos (p. ex. l'edat mitjana no acaba en un any
  concret), així que **s'exclouen** del pool. Per a **persones** cal **especificar sempre**
  l'àncora temporal: cada carta indica si és **any de naixement** (🎂) o **any de mort** (🕯️).
  Cada persona genera fins a **dos items** (naixement i mort) → més varietat amb dataset petit.
  Es descarten empats d'any (es re-tria candidat) per evitar preguntes ambigües.
- **2026-08-12 · Definició del Repte diari.** Serà la **mateixa mecànica encadenada**: «quants de
  seguits en fas sense fallar», però amb **seqüència determinista pel dia** (mateix repte per a
  tothom) + ratxa de dies.
- **2026-08-12 · GIR: el *daily challenge* és el model de TOTS els jocs, no un joc a part.**
  Cada joc es juga **un cop al dia** amb seqüència determinista. S'elimina la targeta «Repte
  diari» del menú. De moment **no** hi ha mode lliure/infinit per practicar (es reconsiderarà en
  el futur). Per tant no cal cap refactor de "dos modes": «Abans o després?» **és** el daily.
- **2026-08-12 · Daily challenge — disseny tècnic (implementat i verificat).**
  - **Determinisme:** llavor = **data local** (`YYYY-MM-DD`) → hash FNV-1a → PRNG *mulberry32* →
    barreja sembrada del pool (ordenat de forma **estable per `id`** abans de sembrar). Mateix
    codi + mateixa data + mateix `data.js` = mateix repte per a tothom, **sense servidor ni
    pujades diàries**. Funciona en 100% local, GitHub Pages i servidor.
  - **Frontera del dia:** **mitjanit LOCAL** de cada jugador (`new Date()` del navegador).
  - **Baralla FINITA sense rebarreig** → si te la fas tota, «ronda perfecta». Es salten empats
    d'any de forma determinista.
  - **Cada persona apareix NOMÉS UN COP per dia** (naixement O mort, triat per la llavor del dia):
    mai es compara el naixement d'algú amb la seva pròpia mort ni surt duplicada; entre dies pot
    alternar. Fet i verificat 2026-08-12 (recorregut complet: 36 persones + 15 esdeveniments, 0 duplicats, 0 autocomparacions).
  - **Un intent/dia:** en acabar es desa a `localStorage` (`hb_ad_daily` = `{date,score,perfect}`).
    Si tornes a entrar el mateix dia → pantalla de resultat **bloquejada** (no es pot rejugar).
    Bloqueig **tou** (client-side); anti-trampa dur → quan hi hagi backend.
  - **Ratxa de dies consecutius:** `hb_ad_streak` = `{last,days}` (+1 si `last`=ahir, si no reinicia). *(Des del 16/11/2026, via `tocaRatxa()` en acabar.)*
  - **Pantalla de resultat:** marcador + ratxa de dies + **compte enrere** fins a mitjanit local
    + **botó de compartir** (text estil Wordle sense spoilers; Web Share API al mòbil, còpia al
    porta-retalls al desktop).
  - **Sense versionat de dataset ni històric** de moment (no oferim "juga el d'ahir").
  - **UI/UX:** capçalera del joc amb títol + data, disseny centrat (max 560px) per desktop,
    botons grans i tàctils per mòbil. Distintiu 📅 "Repte diari" a les targetes actives.
- **2026-08-12 · Refinament UI/UX del joc (implementat i verificat desktop + mòbil).**
  - **Icones coherents:** 🎯 **diana** = encerts seguits (dins la partida i al resultat; *des del 15/11/2026 «encerts», que amb 2 vides ja no són seguits*); 🔥 **foc** =
    dies consecutius. Abans el foc s'usava per a les dues coses (incoherència, corregida).
  - Marcador 🎯 alineat a la **dreta** (número + etiqueta), amb pols en encertar.
  - Cartes **sense els ròtuls "Referència/Nou"**: la referència és "fixada" (fons suau + 📌) i la
    nova és "elevada" (ombra) i **entra animada**; el `?` marca que és la desconeguda.
  - Cartes **sense l'etiqueta Persona/Esdeveniment**: esdeveniments només 📜; persones mantenen
    🎂 naixement / 🕯️ mort (imprescindible saber quin any es compara).
  - **Instrucció** com a subtítol sota el títol; **data + 📅 Repte diari** al **peu**, sota els botons.
  - **Animació Fase 1** (sense llibreries): entrada de la carta nova + flip de l'any en revelar-se;
    respecta `prefers-reduced-motion`. **Sense swipe** (Fase 2 descartada: poc intuïtiu).
  - Botons Abans/Després amb aparença més "premible" (ombra inferior, hover/active, targets grans).
  - Pantalla final: dues estadístiques 🎯 encerts + 🔥 dies. Botó compartir: Web Share al mòbil/Mac,
    còpia al porta-retalls a Windows (menys vistós però funcional).
- **2026-08-12 · Comodí, contrast de cartes i color de marca (implementat i verificat).**
  - **Comodí "Passa (1)":** botó estret i secundari **entre** Abans i Després. Es pot fer servir
    **un sol cop per repte**; en gastar-lo queda deshabilitat. En passar, apareix un nou candidat
    **sense sumar ni restar** encerts (no compta com a fallada). Si en passar s'esgota la baralla,
    compta com a ronda perfecta. Segueix sent determinista (només avança la baralla). Estat `skipUsed`.
  - **Cartes = mateix color** (fons blanc totes). La **fixada** es distingeix per **vora gruixuda
    terracota (2px) i SENSE hover**; la **nova** per **ombra elevada** (+ animació d'entrada). Es
    retira el fons beix de la referència perquè no es camuflava amb el fons de pàgina.
  - **Color de marca (terracota #B8503C, del topbar):** fletxes dels botons i insígnia **VS** en
    terracota; *hover* dels botons amb vora + text terracota i ombra inferior càlida. Sense colors nous.
  - **Subtítol d'instrucció eliminat** (el joc s'entén visualment). Separació entre 🎯 i el número.
- **2026-08-12 · Afinat visual (ronda 3, implementat i verificat).**
  - Vora de la carta fixada més gruixuda (**3px** terracota). **Sense pin 📌** i **sense icôna 📜**
    d'esdeveniment (les persones mantenen 🎂/🕯️, imprescindible).
  - Més **separació** entre el marcador superior i la carta fixada (marge 20px).
  - Botó **"Passa (1)"** ara **estèticament igual** que Abans/Després (mateixa vora, fons, ombra,
    alçada i comportament hover/active), només més estret.
  - **Revelació de l'any més lenta**: flip 0.5s i la carta es manté ~2.0s (encert) / ~2.1s (error)
    abans d'avançar, per tenir temps de llegir l'any.
  - **Marcador d'encerts = opció A**: pastilla compacta `🎯 N` (fons terracota suau), sense el text
    "encerts seguits". Manté el pols en encertar.
- **2026-08-12 · Generador de "game path" per dificultat (implementat + script d'anàlisi).**
  - **Mètrica de dificultat perceptiva:** `g = |ln(edatA/edatB)|` amb `edat = ANY_REF − any` (ANY_REF=2026).
    Captura "quant fa": g petit = ítems propers en percepció = DIFÍCIL; g gran = FÀCIL. Els mateixos
    anys de diferència pesen menys com més antic (Cleòpatra) i més en època recent (Tomeu Penya).
  - **Construcció:** passeig voraç sembrat des de la llavor del dia. A cada pas es tria banda
    (gruix difícil vs respir fàcil) i un ítem dins la banda, tot amb el mateix rng → 100% determinista.
    No és corba creixent (descartada per difícil de calibrar): **dificultat plana amb respirs**.
  - **CONFIG ajustable** dins el mòdul `AbansDespres`: `gHardMax` (0.55), `gEasyMin` (0.70),
    `gEasyMax` (1.25), `pRespir` (0.22), `warmup` (2), `refYear` (2026).
  - **2026-08-13 · Respirs acotats:** abans la banda fàcil era `g >= 0.90` sense sostre → apareixien
    salts trivials (g=3..7). Ara és una **finestra `gEasyMin..gEasyMax`** (respir moderat). Resultat
    (200 dies): TRIVIAL (g>1.25) 33%→8%, mediana 0.40→0.39, mitjana 0.95→0.64. Els ~8% de trivials
    restants són inevitables a la cua d'ítems molt antics (no hi ha parella moderada disponible).
  - **Cost:** O(n²) amb n≈51 → pocs milers d'operacions, <1 ms. Es calcula UN cop en obrir el joc
    (client, a partir de la data local). Sense servidor.
  - **Script d'anàlisi:** `_analisi.js` (Playwright, usa el codi real via el hook `window.__AD`). 200 dies:
    mediana de g 1.46 → 0.39 i DIFÍCIL 21% → 66% vs. baseline aleatori. Bandes: DIFÍCIL / MIG /
    RESPIR (finestra) / TRIVIAL. Serveix per calibrar el CONFIG.
- **Desplegament (test):** joc 100% estàtic (HTML+JS+localStorage, sense backend). Cal pujar **`joc.html`
  + `data.js`** (mateixa carpeta). **GitHub Pages sí** que ho serveix (només serveix fitxers; el JS
  s'executa al navegador). Enllaç directe a un joc: `joc.html#/abansdespres`. Des de l'`index` només
  cal un botó/enllaç relatiu a `joc.html`.

## 4. Contracte de dades (`window.HB_DATA`)
- `PEOPLE[]`: `{ id, wd, name, birth, death, cats:[], gender, wiki, desc }` (anys negatius = aC)
- `EVENTS[]`: `{ id, name, year, wiki, sitelinks, desc }`
- `MARCS[]`:  `{ id, name, color, blocks:[ { name, start, end, wiki } ] }`

Nota: `sitelinks` = mètrica d'importància (per graduar dificultat). `birth/death` permeten
calcular solapaments («contemporanis»).

## 5. Backlog
- [x] Implementar la lògica del **primer joc**: «Abans o després?» (encadenat) — fet i verificat 2026-08-12.
- [x] **Convertir «Abans o després?» en *daily challenge*** (determinista per data + 1 intent/dia + ratxa de dies + compartir) — fet i verificat 2026-08-12.
- [ ] Implementar la resta de jocs (tots com a daily): següent recomanat «Ordena la línia».
- [ ] Millores «Abans o després?»: mostrar breu `desc` en revelar (context educatiu), so/feedback hàptic.
- [ ] Rànquing/estadístiques personals (distribució de resultats, ratxa màxima).
- [ ] *(Futur)* Reconsiderar un **mode lliure/infinit** per practicar, a part del daily.
- [ ] *(Amb backend)* Bloqueig dur anti-trampa + rànquings globals + fixar data des del servidor.
- [ ] Graduar **dificultat** amb `sitelinks` (fàcil = coneguts, difícil = obscurs).
- [ ] Substituir `data.js` (snapshot) pel **carregador de la DB externa** quan existeixi.
- [ ] *(Ajornat)* **Mode infinit amb Wikidata** + control de qualitat: llindar de sitelinks,
      exigir etiqueta+desc en català i dates presents, whitelist de categories, cache d'«aprovats».
- [ ] Alinear **paleta i tipografia** exactes amb l'app principal (Oswald non-blocking).

### Cartes verticals en horitzontal — «Abans o després?» (2026-08-17)
En landscape tàctil les cartes tenien *feel* horitzontal (barretes amples i baixes: `align-items:center` + padding baix). En Bernat vol un *feeling de carta* (retrat) aprofitant que hi ha espai de sobres i SENSE scroll a cap dispositiu.
- **Fix:** dins del media horitzontal-tàctil, `.game{height:100%;grid-template-rows:auto 1fr}` (la fila de cartes ocupa tota l'alçada sobrant de `main`, que ja és `flex:1` sota `body{height:100svh}`). `.cards2` passa a columnes estretes `minmax(0,220px) auto minmax(0,220px)` amb `justify-content:center` i `align-items:stretch` → dues cartes RETRAT centrades amb la insígnia VS al mig. `.itemcard` és `flex-column` amb `justify-content:center` (contingut al centre, aire a dalt/baix). `#candslot` (embolcall de la carta nova) també s'estira i passa l'alçada a la `.itemcard` de dins (`flex:1`). Tipografia una mica més gran (nom 18px, any 32px).
- Verificat amb Playwright/Chromium (executablePath del chromium de sistema) a 667×375, 740×360, 844×390 i 932×430 (hasTouch+isMobile): cartes ~191–220px amples × 238–308px altes (retrat), 0 scroll, 0 errors JS. NOTA: el binari de Playwright no està baixat al sandbox; s'usa `/usr/local/bin/chromium`.

### Pantalla de RESULTAT compacta en horitzontal — «Abans o després?» (2026-08-17)
En landscape tàctil la `.gameover` mantenia les mides grans (padding 32px, números 42px, `head` amb títol+data redundant) → alçada fixa de **371px**, no cabia i el `footer` (en flux) tapava el text → calia scroll (pitjor des que hi ha footer).
- **Fix (només dins el media horitzontal-tàctil):** reduïts padding (14px 24px), `rtitle` 18px, `stat .v` 42→30px, i marges/tipografies de `locknote`/`countdown`/CTA.
- **Capçalera:** decisió d'en Bernat (17/08) = MANTENIR la capçalera `⚖️ Abans o després? · Repte diari · data` però compacta (`gamehead h2` 15px, `.sub` 11px) — aporta la DATA del repte i hi cap de sobres. Alçada final **265px**. (Primer ho havia amagat sense preguntar; corregit segons regla 2.)
- **Centrat vertical elegant:** `main:has(.gameover){display:flex;flex-direction:column;justify-content:center;align-items:center}` — només afecta la pantalla de resultat. *Fallback* segur: si un navegador no suporta `:has()`, la regla s'ignora i la targeta queda a dalt, però ja compacta i sense scroll.
- Verificat amb Chromium a 844×390, 667×375 i 740×320 (hasTouch+isMobile, daily completat via localStorage): `overflow:false` a totes, 0 errors.

### Aire a «Ordena la línia» en horitzontal + footer més petit (2026-08-17)
En Bernat: en horitzontal la llista d'Ordena quedava «suuuper enganxada» al footer (poc aire). Filosofia acordada: **disseny elegant, una mica d'aire sempre benvingut**.
- **Nota important:** al sandbox el mode compacte SÍ s'aplicava i ja deixava ~65px de marge; a la captura del mòbil d'en Bernat les targetes es veien més grosses i enganxades → possible que la versió **desplegada a github.io fos més antiga** que el `joc.html` actual. Cal **redeployar** per veure els canvis.
- **Canvi (només media horitzontal-tàctil):** `.ordlist` passa a `align-self:center` (abans `start`) i `gap` 4→6px → aire equilibrat a dalt i a baix.
- ⚠️ **FOOTER = NO TOCAR:** en Bernat ja l'ha ajustat ell (és més petit del que es veu en captures velles). Vaig canviar-lo per error (22→18px) i s'ha **revertit** a `min-height:22px; font-size:10px`. No modificar el footer sense demanar-ho.
- Verificat amb Chromium (estat resolt) a 667×375, 740×360, 844×390, 932×430 i stress 800×340: 0 scroll, aire dalt/baix equilibrat només amb el centrat de la llista.

### CI / tests automàtics a master (2026-08-17)
En Bernat ha muntat un **entorn de CI**: en pujar a `master` es corren tests automàtics bàsics (detecció d'errors de JS, botons que falten, i similars). Si algun push peta, en Bernat **passarà el log del test** perquè el diagnostiqui i corregeixi.

### Revisió de copys «Ordena la línia» (2026-08-17) — pas a pas amb en Bernat
APLICAT i verificat amb Chromium (0 errors JS):
- **Menú — descripció:** "Posa 4–5 fets o personatges…" → **"Ordena aquests 5 fets històrics correctament."**
- **Menú — etiquetes alineades a sota:** `.tagd`/`.soon` passen a `margin-top:auto` → les etiquetes queden a la base de la targeta, en línia independentment de la llargada de la descripció (només afecta el grid multi-columna d'escriptori; en mòbil ja usaven grid-area).
- **Mentre jugues:** eliminat el subtítol de reentrada ("Repte d'avui · consulta…"); quan `locked`, `render()` no pinta cap `.sub`. El subtítol de joc fresc es manté.
- **Títols de fallada per nombre d'errors** (comptats a `applyReveal` → `wrong`, passats a `showBanner`): ≤2 = "Ai, per poc! 😅"; ==3 = "Suposo que la idea era bona però… 🤔"; ≥4 = "Osti quin desastre… 🙈". (Emojis PROVISIONALS, a confirmar per en Bernat.)
- **Eliminat codi de recuperació** (`revealNeutral`+`showRecoverNote`): era temporal de l'inici, ja no passa. `renderResolved` simplificat amb fallback de seguretat silenciós.
- **Missatge sense dades** (data.js absent o insuficient, només a Ordena): "No hi ha (prou) dades per jugar." → **"Ens hem quedat sense història! N'estem fabricant de nova. Torna demà 🛠️"**. (NO s'ha tocat el mateix text a «Abans o després?».)
- **`renderLocked`** = codi mort (mai s'invoca), no s'ha tocat.

PENDENT de decisió d'en Bernat: (a) nova icòna del joc (🕰️ no li agrada) — proposar alternatives; (b) emojis definitius dels títols de fallada; (c) **afegir botó Comparteix a Ordena** (equivalent al d'«Abans o després?») — mostrat mockup, pendent d'aprovar.

*Últim update: 2026-08-12 («Abans o després?» convertit en *daily challenge*: determinista per data, 1 intent/dia, ratxa de dies, compte enrere i compartir — implementat i verificat).*


---

## Joc nou: «Personatge del dia» (2026-08-13)

**Concepte:** joc de DESCOBRIMENT (no competitiu). Cada dia presenta una persona real, la mateixa per a tothom durant 24h (per poder-ho comentar amb amics). Objectiu: descobrir i aprendre.

**Font de dades:** dades de cada persona en VIU de Wikidata (client-side, CORS `origin=*`). No es cura el contingut: la gràcia és que surti gent poc coneguda. La bossa d'on es tria (el "pool") NO és tot Wikidata, sinó una llista pregenerada (v. Selecció).

### Selecció (decisió final: índex offline, "opció A")

Es va DESCARTAR el sondeig de QIDs random en viu (era ràpid amb filtre ampli ca/es/en però NO garantia localització i, en estrènyer a només-ca, es tornava lentíssim: ~0,16% de vàlids → ~12 lots).

En lloc d'això:
1. **Offline (generador):** `gen_personatges.py` (o `_gen_personatges.js`, són idèntics) consulta Wikidata i escriu `personatges.js` = `window.HB_PERSONATGES = [enters]`, una llista NOMÉS d'IDs (QIDs sense la "Q"), ~120-150k persones (AND ca+es+en). Sense noms ni dades.
2. **Runtime:** la llavor del dia `mulberry32(seedFromStr('pd:'+data))` tria un índex de la llista → un QID. Es baixa la seva fitxa en viu amb `wbgetentities` (props=labels|descriptions|claims|sitelinks/urls, languages=ca|es|en). Mateix personatge per a tothom, determinista.

**Filtre (s'aplica al GENERADOR, no en runtime):**
- Humà (`P31=Q5`).
- Amb data de naixement (`P569`) — necessari per pintar-lo al cronograma.
- Amb article a la Viquipèdia en CATALÀ **I** CASTELLÀ **I** ANGLÈS (AND dels tres sitelinks: cawiki + eswiki + enwiki). Assegura que la fitxa i el link funcionin en els tres idiomes de cara a la i18n; el nom i el link prioritzen el català (idioma de treball actual).

**Varietat (decisió d'en Bernat: AND(ca+es+en)):** OR(ca/es/en)≈2,3M però sense localització garantida; AND(3)≈120-150k, gent més coneguda però amb els 3 idiomes assegurats; només-ca≈180k. Es tria **AND(3)**: en Bernat prioritza tenir els tres idiomes coberts per a la i18n, assumint menys varietat i personatges més coneguts. (Al principi es va valorar només-ca, però el requisit real és AND.)

**Repetició (decisió: acceptada, es deixa com està):** amb pool ~130k (AND dels 3 idiomes) i tria diària independent, la primera repetició s'espera als ~450 dies (~1,3 anys) de joc diari; repetir algú dels últims 2 mesos ≈0,03%/dia. Estadísticament menyspreable → NO es fa baralla. IMPORTANT: descartada qualsevol llista de "ja vistos" PER USUARI, perquè trencaria que tothom vegi el mateix el mateix dia.

**Fitxa (camps):** imatge (P18 → Commons Special:FilePath), nom, descripció curta, ocupació (P106), nacionalitat (P27), anys de vida (P569–P570), enllaç a Viquipèdia.

**Accions:**
- ⭐ Afegir a favorits — stub a `localStorage` (`hb_favorits`), enllaçarà amb Favorits reals més endavant.
- 📅 Veure al cronograma — escriu `hb_view_person` (caché: qid,name,birth,death,img,desc) i navega a `index.html?person=Q<ID>`.
- 🔗 Llegeix-ne més — enllaç a la Viquipèdia.

**Àlbum:** cada personatge descobert s'afegeix a `hb_personatge_album` (dedup per qid). Es mostra el recompte «Has descobert N personatges».

**Cost computacional:** amb l'índex offline, **1 sola crida** en viu (la fitxa del QID triat); es cacheja a `hb_personatge_cache` per no re-consultar el mateix dia. Millora pendent: **precompute en background** en carregar la pàgina de jocs (fire-and-forget) perquè estigui llest en obrir el joc.

**Rendiment/seguretat:** render amb DOM APIs + `textContent` (dades de Wikidata tractades com no fiables, sense injecció HTML).

**localStorage nou:** `hb_personatge_cache` {date,person}, `hb_personatge_album` […], `hb_favorits` […], `hb_view_person` {…}.

**Menu:** afegit a GAMES amb id `personatgedia` (🎭), registrat a MODULES, badge propi «🌟 Descobreix» (via `g.discover`, diferent del «📅 Repte diari» dels reptes).

### Generadors i cicles de vida
- `_gen_data.js` → `data.js`: **PROVISIONAL**. Snapshot de les dades curades de l'`index.html` per testejar en local. Desapareix quan hi hagi la DB externa (es substituirà pel carregador real).
- `gen_personatges.py` (ús al Mac, només stdlib, sense pip) / `_gen_personatges.js` (Node 18+): **PERMANENT / manteniment**. Genera `personatges.js`. Cal regenerar-lo cada X temps (mesos/any) perquè la Viquipèdia catalana creix. Futur: automatitzar amb un GitHub Action programat. Recordatori: editar `USER_AGENT` amb un contacte real (Wikimedia ho exigeix).

### Contracte amb l'index (traspas al cronograma) — PENDENT
Documentat en detall a `REQUISITS_INDEX.md`. Resum: `index.html` ha de llegir `?person=Q<ID>`, resoldre dades (primer caché `hb_view_person`, si no re-consultar Wikidata pel QID) i pintar en «mode personatge únic». Els canvis de l'index els fa en Bernat.

### Estat actual (2026-08-13)
- ✅ Joc integrat al menú (`personatgedia`, badge «🌟 Descobreix»), fitxa, favorits (stub), àlbum, traspàs al cronograma — tot verificat amb Playwright (Wikidata simulada, sandbox sense internet).
- ✅ Runtime reconnectat a l'índex offline (mètode A): llegeix `window.HB_PERSONATGES` de `personatges.js`, tria diària sembrada, 1 fetch per fitxa, precompute en background i comentaris al mòdul. Verificat amb Playwright + un `personatges.js` de MOSTRA (3 entrades: 937, 1339, 7259).
- ⏳ PENDENT: en Bernat corre `gen_personatges.py` amb internet per generar el `personatges.js` real (~180k) i el puja al git (substituint la mostra). Per desplegar cal pujar `joc.html` + `personatges.js` (i `data.js`).

### Layout horitzontal (mobil tactil) — «Abans o despres?» (2026-08-13)
El cronograma es mes eficient en horitzontal, aixi que el joc tambe es repensa en columnes (no nomes apretat).
- **Trigger (nomes CSS, sense JS):** `@media (orientation:landscape) and (pointer:coarse) and (max-height:600px)`. Es a dir: horitzontal + tactil + alcada petita. El limit d'alcada deixa fora les TAULETES en horitzontal (tenen prou espai i es queden amb el layout normal). Decisio d'en Bernat: nomes mobils.
- **Disposicio:** titol a dalt (amb marcador a la dreta) · carta fixa a l'esquerra · carta nova al mig (VS entremig) · botons apilats a la dreta = zona del polze DRET (per a dretans, decisio d'en Bernat).
- **Ordre dels botons (dalt->baix):** Abans, Despres, Comodi (via `order`; el DOM segueix sent Abans/Comodi/Despres).
- Cartes i botons mes compactes en aquest mode; el peu (`.gamefoot`) s'amaga per guanyar alcada.
- Verificat amb Playwright (viewport 760x360, hasTouch+isMobile): grid actiu, ordre i posicions correctes, tot dins de l'alcada; en desktop 1200x800 NO s'activa.
- PENDENT (2a fase): repensar el «Personatge del dia» en horitzontal (imatge a un costat, text a l'altre). De moment es deixa el layout actual.

### Layout «Personatge del dia» — imatge sencera + sense scroll + horitzontal (2026-08-14)
Tres correccions de layout de la fitxa:
- **Imatges tallades (mobil i desktop):** `.pimg` passava de `object-fit:cover` (retallava els retrats) a **`object-fit:contain`** (mostra la imatge sencera, amb fons neutre als costats). Alcada base 320px.
- **Mobil vertical sense scroll:** alcada d'imatge `clamp(150px,32vh,250px)`, marges/xips/botons mes compactes, descripcio limitada a 2 linies. Verificat: scrollHeight == innerHeight (390x844).
- **Horitzontal tactil (des del cronograma):** mateix trigger que «Abans o despres?» `@media (orientation:landscape) and (pointer:coarse) and (max-height:600px)`. La `.pcard` passa a grid de 3 columnes: **foto esquerra | info centre | botons a la dreta** (en columna, amplada completa). Card d'alcada `calc(100dvh - 96px)` per no fer scroll. Verificat 844x390.
- Canvi de marcatge menor al render: `.pacts` (botons) ara es fill directe de `.pcard` (abans dins de `.pbody`) perque pugui ser columna propia en horitzontal. En vertical es veu igual.

### Ocupacions en femeni — «Personatge del dia» (2026-08-14)
Les targetes/xips d'ocupacio surten de Wikidata: ocupacio (P106) i nacionalitat (P27), agafant l'etiqueta en ca (fallback es/en). Problema: l'etiqueta principal de Wikidata sol ser en masculi generic, aixi que en dones sortia "matematic", "programador"... (estrany).
- **Fix:** es llegeix el genere de la persona (P21 == Q6581072 => dona) i, per a les ocupacions, s'usa la forma en femeni de l'etiqueta si Wikidata la te (P2521, "female form of label", text monolingue ca>es>en). Si no hi ha forma femenina, es manté l'etiqueta per defecte. La nacionalitat NO es genera.
- Implementacio runtime: nous helpers `monolingual()` i `isFemale()`; `labelsFor()` ara baixa `labels|claims` i retorna `{label, female}` per item; `build()` tria femeni si escau.
- Verificat amb Playwright (mock): dona => "matematica"/"compositora"; home => "matematic"/"compositor".

### Fix layout horitzontal «Personatge del dia» — es tallava per sota (2026-08-14)
En live, el layout horitzontal s'activava correctament (3 columnes) pero la targeta es tallava per sota: l'alcada fixa `calc(100dvh - 96px)` no encertava l'alcada real de la topbar del mobil, aixi que la card sortia mes alta que la pantalla i, sense scroll, no s'hi arribava.
- **Fix robust (sense numeros magics):** dins del media horitzontal-tactil, `body{display:flex;flex-direction:column}` + `main{flex:1;min-height:0}` => la barra ocupa la seva alcada natural i main omple exactament la resta. La `.pwrap` i `.pcard` passen a `height:100%`. Aixi s'ajusta sigui quina sigui l'alcada de la topbar.
- Descripcio limitada a 3 linies i xips/botons una mica mes compactes per seguretat.
- Verificat amb Playwright (contingut llarg, 3 mides: 844x390, 740x360, 667x375): card dins de pantalla, 3 botons visibles, ordre foto|info|botons, cap scroll.

### Ajust horitzontal «Personatge del dia» — foto mes petita + fix Safari (2026-08-14)
En live seguia demanant un mini-scroll: la foto omplia tota l'alcada i, sobretot a Safari/Chrome iOS, la barra d'adreces deixa menys espai del que calcula 100dvh, aixi que el body sobresortia.
- **Fix Safari:** al media horitzontal-tactil, `body{height:100svh;min-height:0}` (svh = alcada petita amb barres visibles) => mai sobresurt de la pantalla visible.
- **Foto mes petita:** columna de la imatge mes estreta (minmax(120px,24%)) i `.pimg{height:90%;align-self:center}` (marge de seguretat, centrada). Verificat Chromium: imatge ~81-83% de la targeta, cap scroll a 844x390 / 667x375 / 740x320.
- NOTA: Safari no es pot provar al sandbox (nomes Chromium); svh es l'arreglo estandard per al dvh d'iOS. Cal confirmacio en dispositiu real.

## Joc 3: «Ordena la línia» (2026-08-14)
Nou mòdul `OrdenaLinia` a joc.html, registrat a MODULES amb id `ordena`.

**Disseny (confirmat amb Bernat):**
- **Repte diari**: mateixos 5 elements per a tothom (deterministes per la llavor del dia `ord:<data>`), 1 sol intent al dia. L'ORDRE INICIAL dels 5 sí que és 100% aleatori (Math.random, es regenera cada càrrega fins que envies).
- **Selecció de 5** amb la mateixa mètrica que «Abans o després?» (g=|ln(edatA/edatB)|, refYear 2026): 1 àncora + 2 difícils propers (g<=0.55) + 1 mig (g in [0.70,1.10]) + 1 fàcil lluny (g>=1.20). Anys sempre distints. Mateix pool que AD (esdeveniments + persones amb naixement O mort segons la llavor; sense marcs).
- **Targeta**: nom + matís 🎂 naixement / 🕯️ mort / 📜 esdeveniment. Any ocult (?) fins enviar.
- **Drag & drop** vertical amb Pointer Events (ratolí + tàctil): "ghost" fix segueix el dit, la fila original queda buida i es reinsereix entre germans pel punter. touch-action:none a `.orditem`. Ordre = ordre del DOM (`syncOrder`).
- **Botó**: "Ho tinc!".
- **Revelació**: tot bé => tots verds + festa (okpulse) + títol "Ben ordenat! 🎉". Error => es revelen els anys i NOMÉS es marquen en vermell (.no) els mal col·locats (posició actual != posició correcta); els ben col·locats queden neutres (.rev). Sense puntuació, és SÍ/NO.
- **Ratxa** `hb_ord_streak`={last,days}: ~~dies consecutius ENCERTANT; fallar => days=0~~ *(superat el 16/11/2026: ara compta acabar)*. Estat diari `hb_ord_daily`={date,correct}; en remuntar un dia ja jugat => pantalla de bloqueig (gameover) amb ratxa + compte enrere fins mitjanit.
- **Horitzontal tàctil** (mateix trigger que AD/Personatge): llista compacta perquè els 5 càpiguen sense scroll (sub amagat, files padding 4px, fonts reduïdes). Verificat Chromium a 844x390 / 740x360 / 667x375: 5 files, cap scroll, botó visible.

**localStorage nou:** `hb_ord_daily`, `hb_ord_streak`.

**Verificat (Playwright/Chromium, tool _ptest.js):** estructura 5 distints amb forma de dificultat (grup proper + un de lluny); drag reordena el DOM; submit correcte => verd+festa+ratxa=1; submit erroni (invers) => 4 vermells, 0 verds, ratxa=0; bloqueig diari mostra gameover; horitzontal sense scroll a 3 mides. NOTA: drag verificat amb ratolí (Pointer Events unificats); el tàctil real caldrà confirmar-lo al mòbil. Safari no es pot provar al sandbox.

## Ajust meta «Ordena la línia» (2026-08-14)
Els esdeveniments ja NO mostren cap etiqueta (abans "📜 esdeveniment"); només les persones porten 🎂 naixement / 🕯️ mort. La fila d'esdeveniment omet del tot el div `.ometa`. Verificat Chromium.

## Menu compacte (mobil) + consulta del resultat a «Ordena la línia» (2026-08-14)
**Menu de jocs (mobil, <=600px):** targetes horitzontals i lleugeres (grid: icôna esquerra centrada, títol+descripció+badge apilats a la dreta), padding 12/14, gap 10, icôna 26px, títol 15px, desc 12px. Verificat Chromium 390x844: les 5 targetes hi caben SENSE scroll.
**«Ordena la línia» reentrada:** en enviar es desa també l'ordre jugat (`hb_ord_daily`={date,correct,order:[keys]}). En tornar a entrar el mateix dia ja NO es mostra només el resum: es reconstrueixen els 5 elements en l'ordre que va posar el jugador, amb els anys revelats i el resultat marcat (tot verd si encert, només vermells els mal col·locats si error) + banner/ratxa/compte enrere a sota. Bloquejat (no es pot tornar a arrossegar ni reenviar). Refactor: `applyReveal(animate)` (reutilitzat per submit i reentrada; sense flip en reentrar) + `renderResolved(daily)`. `renderLocked` antic queda com a codi mort. Fallback per partides antigues sense `order` desat: ordre cronològic. Verificat Chromium: reentrada erroni (4 vermells, banner "No del tot") i correcte (5 verds, banner "Ben ordenat", ratxa 1).

## Reentrada de partides ANTIGUES (sense ordre desat) a «Ordena la línia» (2026-08-14)
Les partides jugades ABANS d'afegir el desat d'ordre (`hb_ord_daily` només {date,correct}) no es poden reconstruir amb el teu ordre real. En aquest cas NO es pinten verd/vermell (seria enganyós): es mostren els 5 en ordre cronològic amb els anys revelats (neutres) + nota "D'aquesta partida no vam desar el teu ordre..." + títol segons `correct` desat (Vas encertar/No vas encertar) + ratxa + compte enrere. Funcions noves: `revealNeutral()` i `showRecoverNote(correct)`. A partir d'ara (nous enviaments) es desa `order` i es marca tot correctament. La ratxa (`hb_ord_streak`) sempre s'ha desat, no es perd. Verificat Chromium.

## Ajustos menu + horitzontal (2026-08-14)
- **Subtítol del menú eliminat del tot** (`<p class="lead">Cada joc és un repte diari…</p>` fora, a tots els dispositius). Això elimina el mini-scroll del menú vertical al mòbil (390×844: docH==innerH).
- **Menú horitzontal (landscape coarse):** nou bloc `@media (orientation:landscape) and (pointer:coarse) and (max-height:600px)` amb `.menu{grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:8px}` i `.gamecard` compacta (padding 10/11, ic 22px, t 13.5, d 11 clamp 2, badge 10px). Ara els 5 caben en 1 fila sense scroll (844×390).
- **FIX amplada `main` en horitzontal:** amb `body{display:flex;flex-direction:column}`, el `main{margin:0 auto}` NO s'estirava (quedava ~446px → només 2 targetes/fila). Afegit `margin:0;max-width:none;width:100%` al `main` dins del bloc landscape coarse. Ara main ocupa tot l'ample (844). Re-verificat que «Personatge del dia» horitzontal segueix sense scroll a 740×360, 844×390, 667×375.
- **«Ordena la línia» horitzontal:** mateixa lògica que «Abans o després?». `.ordwrap` passa a grid `1fr minmax(140px,190px)` amb àrees `head/head`, `bar/foot`, `list/foot`: la pila (llista) a l'esquerra, el botó «Ho tinc!» a la dreta centrat verticalment. En enviar, el banner de resultat surt també a la dreta (mateix `.ordfoot`). Verificat: listCx<btnCx abans, bannerCx>listCx després, sense scroll.
- **Botó casa renombrat:** «Inici» → «Tots els jocs» (botó `#back` que torna al menú de jocs).

## Nova base joc.html de l'usuari (2026-08-17)
Bernat ha generat la llista SENCERA de personatges (personatges.js real, al seu costat/GitHub) i ha adjuntat una nova versió de joc.html. Adoptada com a BASE de treball (substitueix la meva última). Diff vs la meva última = només estètic:
- **body** ara `display:flex;flex-direction:column` + **main** `flex:1 0 auto;width:100%;box-sizing:border-box` → empeny el footer al peu.
- **Footer nou** `.footer` (barra fosca #1E1E1D al peu): «© 2026 HISTÒRIA BASica» + «Dades de Wikidata · CC0» amb enllaços. Ha de ser IDÈNTIC al d'index.html. Versió mòbil compacta al bloc max-width:600.
- **Topbar** amb gra de paper (SVG feTurbulence inline, ha de ser idèntic a index.html).
- Separador secnav mogut de `.secnav::after` a `.modeswitch::after` (`.secnav.sep .modeswitch::after`).
- Marca i footer diuen «HISTÒRIA BASica» (abans «HISTÒRIA BÀSICA»): wordmark amb «BAS» (cognom d'en Bernat), sense l'accent de «Bàsica». **CONFIRMAT (2026-08-17): és volgut, és el nom comercial i es queda.** No corregir l'accent.
- JS secnav: `if(search&&!plega)`, debounce 180→300, resize dins rAF, listener `screen.orientation.change` (+350ms) i `pageshow` (bfcache) per recalcular la barreta.
Verificat (Chromium): footer a totes les seccions, jocs horitzontals sense scroll (footerTop 368/390), menú vertical i horitzontal OK, 0 errors JS. NOTA: al sandbox segueixo amb el personatges.js STARTER (la llista sencera només la té l'usuari).


---

## Registre 17/08/2026 — Revamp «Ordena la línia» (reposat) + incident sandbox

### Incident sandbox (IMPORTANT)
- El sandbox es va **reiniciar i esborrar tots els fitxers** del projecte entre torns; a més va quedar en estat inconsistent (edicions aplicades que després desapareixien).
- Recuperat via re-pujada de `joc.html` + `ESTRATEGIA_JOC.md` per part de l'usuari. `data.js` real i `personatges.js` NO estan al sandbox (els té l'usuari en local).
- **Regla nova:** fer `cp joc.html joc.backup.html` després de cada tram verificat. Hi ha un `/data/data.js` que és un **FIXTURE DE PROVA** (no el real) només per poder testar amb Chromium.

### Canvis aplicats i verificats (Chromium) a «Ordena la línia»
- **Icona** del catàleg i capçalera: 🕰️ → **↕️** (PROVISIONAL, pendent de validació visual de l'usuari).
- **Descripció** al catàleg: "Ordena aquests 5 fets històrics correctament."
- **Subtítol** només mentre es juga (desapareix un cop resolt).
- **Títols de fallada** segons nombre de mal col·locats: ≤2 "Ai, per poc! 😅"; ===3 "Suposo que la idea era bona però… 🙄" (eye roll); ≥4 "Osti quin desastre… 🙈". Encert: "Ben ordenat! 🎉".
- **Botó «📤 Comparteix»** injectat via DOM dins de `.ordbanner` (evita problemes d'escapat). Handler `ordDoShare` → `navigator.share` amb fallback a clipboard ("Copiat! ✅").
- **Text a compartir (estil Wordle)**: `↕️ Història BASica · Ordena la línia — {dd/mm}` + línia de quadrets 🟩/🟥 (per posició) + `🔥 {N} dies seguits` + **link dinàmic** (`location.origin+location.pathname`; en sandbox surt `file:///…`, en producció serà la URL de /joc). Salt de línia amb `String.fromCharCode(10)`.
- `applyReveal` ara retorna `{allCorrect, wrong, marks[]}`; `submit` i `renderResolved` passen `marks` a `showBanner`.

### Resultats verificació scroll (pantalla de resultats)
- **Landscape**: 0 scroll a totes les mides provades. ✅
- **Portrait normal** (iPhone 12 390×844 i superiors): 0 scroll. ✅
- **Portrait petit**: iPhone SE 375×667 → **109px de scroll vertical**; 360×640 encara més. Sense el botó ja hi havia ~62px de base (el bàner de resultats és més alt que la pantalla de joc); el botó hi suma la resta.
- **PENDENT DECISIÓ USUARI** (regla "si no hi cap ho comentem, no xapuses"): (A) acceptar scroll petit només a la pantalla de resultats en mòbils petits en vertical; o (B) condensar el bàner de resultats en pantalles baixes (p. ex. fusionar/treure alguna línia) perquè hi càpiga tot sense scroll.

### Pendents
- Confirmar icona ↕️ definitiva.
- Decidir tractament del scroll a SE portrait.
- Re-desplegar a bernatbas.github.io (joc.html + data.js + personatges.js) quan estigui validat. *(Històric: el web viu a www.babilinia.com des del 17/11/2026 i es desplega sol pel CI.)*

### Actualització scroll — RESOLT (opció lletra més petita)
- Decisió de l'usuari: en comptes de treure elements, **reduir mida de lletra i marges** en pantalles baixes (hi ha espai horitzontal de sobres).
- Afegit `@media (orientation:portrait) and (max-height:770px)` a «Ordena la línia»: redueix `.ordhead h2`, `.onm` (noms) a 13px, `.ometa`, `.oyr`, padding de `.orditem` (6px 12px), gap de la llista, i tot el bàner de resultats (`.rtitle`,`.streak`,`.locknote`,`.countdown`) + `.btnrow .cta`.
- **Verificat Chromium**: Vscroll=0 i Hscroll=0 a 375×667, 360×640, 390×844 (vertical) i landscape; botó present, 0 errors JS. Problema del scroll TANCAT.

### Bug landscape «Ordena la línia» (test real usuari) — RESOLT
- **Símptoma** (mòbil real, obert en vertical i girat a horitzontal): la 5a targeta i el footer quedaven tallats/trepitjats en la pantalla de resultats en landscape.
- **Causa**: la graella de landscape d'Ordena tenia la fila de la llista com a `1fr` i `.ordlist{align-self:center}` sense overflow. Amb l'alçada real reduïda per la barra de Safari (~50-80px menys que el viewport teòric), la llista es desbordava per sota i trepitjava el footer. En headless (sense barra) hi cabia just just i no es reproduïa.
- **Fix**: a la media query landscape d'Ordena, `grid-template-rows` de la llista passa a `minmax(0,1fr)` i `.ordlist{align-self:stretch;overflow-y:auto;-webkit-overflow-scrolling:touch;}`. Així la llista mai desborda: si l'espai és molt just fa un petit scroll intern (només la llista), i el footer + botó Comparteix queden sempre visibles.
- **Verificat Chromium** amb alçades landscape retallades simulant la barra (300/320/360px) i plenes: pageVscroll=0, overlap=ok, footerVisible=true, botoVisible=true a tots els casos; scroll intern de llista només 25-45px en els casos més extrems. 0 errors JS.
- **Llçó**: els tests headless no reprodueixen la barra del navegador mòbil; cal simular alçades landscape retallades (~300-360px) per validar el pitjor cas.

### Scroll infinit en mòbil (Chrome real) + model header/footer — RESOLT
- **Símptoma** (mòbil real, Chrome): en algunes vistes es podia fer scroll molt més del necessari, amb un gran espai buit sota el footer. No es reproduïa en headless.
- **Causa**: el `body` feia `min-height:100dvh` i era la PÀGINA SENCERA la que scrollejava (patró sticky-footer). Amb la barra dinàmica del navegador mòbil (que s'amaga/mostra i fa variar `dvh`), això genera scroll extra. El headless no té barra dinàmica, per això no sortia.
- **Fix (model fix definitiu)**: `body{height:100dvh;overflow:hidden}` (mai scrolleja la pàgina) + `main{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}`. Així el header queda fix a dalt, el footer fix a baix, i NOMÉS el contingut central (main) scrolleja si cal. Elimina tota la classe de bugs de scroll de pàgina a qualsevol navegador i orientació.
- **Validat Chromium** (bateria _valida.js): menú + 3 jocs × portrait (852/844/640/667) i landscape (300/330/360/430) = 32 casos: pageScroll=0, headTop=0, footer sempre visible al fons, 0 errors. El main scrolleja intern només quan cal (menú en pantalla molt baixa).
- **Llçó**: per a apps d'una pantalla en mòbil, usar `height:100dvh + overflow:hidden` al body i deixar scrollar un contenidor intern, en comptes de `min-height:100dvh` amb scroll de pàgina.

### Icona d'Ordena
- Revertida de ↕️ (fletxa, provisional) a 🕰️ (rellotge) a petició de l'usuari. Afecta catàleg, títol del joc, i prefix del text de compartir.

### Missatge d'error de dades — unificat (decisió usuari)
- **Decisió**: usar SEMPRE el missatge divertit "Ens hem quedat sense història! N'estem fabricant de nova. Torna demà 🛠️" a tot arreu (menú i dins de cada joc), en comptes del missatge tècnic de data.js.
- **Motiu**: si mai falla, l'usuari no s'espanta i el dev ja sap que només pot venir d'un lloc (data.js). A més, tècnicament el joc quasi mai s'obrirà sense data (petaria abans el propi joc.html) → super corner case, però està bé que cada joc capturi l'error igualment.
- **Aclariment `pickFive` (per què `!five`)**: el pool diari = tots els EVENTS + un ítem per persona (naix/mort segons llavor). Retorna null només si hi ha <5 ítems amb any numèric o <5 anys DIFERENTS (cada ítem necessita any distint). El pool es reconstrueix sencer cada dia (determinista per llavor, sense marcar ítems com a gastats) → el contingut NO s'esgota mai amb el temps; qualsevol fallada és de dades. Per això té sentit un missatge únic.
- **Canvi aplicat**: `renderMenu` (línia ~1134) passa del missatge tècnic al divertit. Ordena ja el feia servir (buildAndRender/renderResolved).
- **Validat Chromium** (data.js bloquejat amb route abort): menú i #/ordena mostren el mateix text, 0 errors JS.

## Registre: Fallback d'imatge + invitació a contribuir (Personatge del dia)
- **imgUrl (P18) → imgSource**: `build()` ara marca l'origen de la imatge: `'wikidata'` (P18), `'wikipedia'` (fallback) o `null` (cap).
- **Fallback Viquipèdia**: nova funció `wikiImage(lang,title)` → API REST de resum (`/api/rest_v1/page/summary/{títol}`), agafa `thumbnail.source` o `originalimage.source`. Només s'invoca quan NO hi ha P18. Idioma/títol des dels sitelinks ja descarregats (ca→es→en). Afegeix latència només en aquest cas.
- **3 escenaris**: (1) P18 → foto, sense invitació; (2) sense P18 però foto a Viquipèdia → foto + invitació a **enllaçar-la a Wikidata** (link a l'ítem QID); (3) sense foto enlloc → placeholder 👤 + invitació a **pujar-ne una a Commons** (UploadWizard).
- **Cas B unificat amb A**: si `onerror` de la <img>, es reemplaça per placeholder 👤 (abans quedava buit amb display:none). Es distingeix internament: B té imgSource='wikidata' → NO mostra invitació (error transitori).
- **CSS**: `.pinvite` (base + variants mòbil vertical i landscape).
- **Validat (xarxa MOCKED, sandbox sense internet)** amb `_pdtest.js`: S1/S2/S3/B en vertical 393×852 + S2/S3 landscape 844×390 = TOT OK (imatge/placeholder/invitació correctes, footer visible, pageScroll=0, 0 errors JS).
- Nota: si es recupera imatge de Viquipèdia, es guarda a la caché i l'àlbum (queda `img` omplert). El P18 continua sent la font preferent.

## Registre: fix emoji àlbum + Ordena resolt horitzontal (bugs mòbil/Windows)
- **Bug Windows (emoji àlbum trencat):** la línia `.palbum` tenia bytes UTF-8 INVÀLIDS (l'emoji 🗂 seguit de bytes corruptes → es veia `🗂<U+FFFD><U+FFFD>`). Corregit a nivell de byte substituint-lo per `📇` (F0 9F 93 87), verificant que el fitxer segueix sent UTF-8 vàlid.
- **Bug mòbil (Ordena resolt horitzontal, tallat sense scroll):** en horitzontal tàctil (`max-height:600px`), l'estat resolt fixava `.ordwrap{height:100%}` i delegava el scroll a `.ordlist` (contenidor imbricat dins el grid). iOS Safari sovint NO deixa scrollar un contenidor imbricat dins un grid; com que `body{overflow:hidden}`, l'últim ítem quedava tallat sense poder fer scroll. Només es reproduïa a alçades reals ≤300px (barra del Safari visible); en headless a 390px cap tot.
- **Fix:** en estat resolt s'afegeix la classe `.resolved` a `.ordwrap` (a `renderResolved`) i en el media query horitzontal: `.ordwrap.resolved{height:auto}` + `.ordwrap.resolved .ordlist{overflow:visible}`. Així el scroll el fa el `main` (contenidor exterior), que iOS gestiona sempre bé. L'estat jugable (playable) queda intacte.
- **Validació headless:** 844×390/340/320/300, 812×330, 667×300 → últim ítem visible després de scroll, botó Comparteix accessible, main scrollable quan cal, 0 errors.

## Registre: pop-up d'invitacio a contribuir (Personatge del dia)
- **Substitueix la invitacio inline** `.pinvite` (eliminada) per un **modal overlay** afegit al `body` (`#pinvov` > `.pinvmodal`), de manera que NO afecta el layout de la fitxa (nomes cal validar el modal, no re-validar totes les resolucions de la fitxa).
- **Punt 1 (timing):** el temporitzador de 1,5s arrenca a `renderPerson`, quan `imgSource` ja esta resolt. Si `imgSource` es desconegut o `'wikidata'` (te P18 / cas B) => MAI es mostra.
- **Punts 2:** nomes escenaris 2 (`imgSource='wikipedia'` => CTA enllacar a Wikidata) i 3 (`imgSource=null` => CTA pujar a Commons).
- **Punt 3 (clau per DATA):** `POPUP_KEY='hb_personatge_popup'` guarda `{date: todayStr()}`. Si ja s'ha mostrat/tancat AVUI, no reapareix; en canviar de dia es reactiva. (Per data, no per QID, perque l'estat de la imatge pot canviar amb el temps.)
- **Punt 4:** tancar amb ✕, clic al fons, Esc O clic al CTA => `markPopupSeen()` (compta com a vist del dia).
- **Punt 5:** enllac de suport al final del modal (`.pinvhelp`): Wikidata Help:Statements (escenari 2) / Commons First_steps Uploading_files (escenari 3). *Pendent verificar URLs live (sandbox sense internet).*
- **Punt 6:** nomes al joc Personatge del dia (dins joc.html), no a index.html.
- **Neteja:** `unmount()` cancel¡la el timer i tanca el popup obert; treu el listener de teclat.
- **Validacio headless (8 escenaris, 0 errors):** A wikipedia (apareix a 1.5s, mai abans, contingut+CTA Wikidata+help; ✕ tanca i marca), A2 revisita mateix dia (NO apareix), B null (CTA Commons+help), C wikidata (MAI apareix), D Esc, E clic fons, F clic CTA (tots tanquen i marquen), G horitzontal 844x390 (modal dins viewport, pageScroll=0).

## Opció A — P18 única font de retrat (17/08/2026)
- **Decisió de disseny:** la imatge principal de l'article de la Viquipèdia NO és fiable com a retrat (en artistes sol ser una obra seva, no un retrat d'ells). Eliminat el fallback `wikiImage()` i l'escenari 2 (Viquipèdia). Ara `build()` només usa **P18 de Wikidata**: `img=imgUrl(e)`, `imgSource = img ? 'wikidata' : null`.
- **Pop-up d'invitació:** ara només surt quan `imgSource===null` (sense P18). Missatge únic "Falta un retrat" 🖼️ amb tracte segons **P21** (`genderCode`): 'f'→"aquesta mossa", 'm'→"aquest nano", desconegut/altre→"aquesta persona" (neutre). Text: "Si tens una imatge d'{qui}, et convido a pujar-la. Entre tots farem del món un lloc millor 🌍". CTA → Commons Special:UploadWizard. Enllaç ajuda → Commons First_steps/Uploading_files. Cas B (té P18 però la imatge peta) segueix sense pop-up.
- **UI:** botó "Ara no" (`.pinvno`) ara té hover consistent amb el terracota (bg `--surface`, border `--border`, `translateY(-1px)`).
- **Validat (Chromium):** gènere f/m/desconegut OK, amb P18 mai apareix, ✕/Esc/backdrop tanquen+marquen vist (clau per data `{"date":"YYYY-MM-DD"}`), no reapareix, landscape 844×390 modal dins viewport. 0 errors.
- **PENDENT LIVE:** verificar URLs d'ajuda (existència/idioma /ca) i comportament al mòbil real.

---

## Registre 17/08/2026 (tarda-2) — Pendents d'Ordena tancats

- **Icona:** confirmada **🕰️** (rellotge) definitiva al catàleg i capcçalera. El `↕️` provisional queda descartat.
- **Scroll a mòbils petits (pantalla de resultats):** condensat el bàner. Al media `@media (orientation:portrait) and (max-height:770px)` s'amaga la línia redundant `.ordbanner .locknote` ("Ja has resolt el repte d'avui...") perquè el compte enrere ("Nou repte en HH:MM:SS") ja ho comunica. A pantalles normals (>770px) la nota segueix visible.
- **Validat (Chromium):** scroll 0 a 375×667 (iPhone SE) i 360×640, tant en ENCERT com en ERROR; nota amagada en baixes i visible a 390×844; botó Comparteix present; 0 errors JS.

---

## Registre 17/08/2026 (tarda-3) — Corrupció propagada + REGRESSIÓ per revert del sandbox

### ⚠️ Incident greu: el sandbox ha revertit a un estat antic
Els fitxers de treball del sandbox NO són fiables entre torns: ha tornat a aparèixer un snapshot vell (amb els shots antics) que havia perdut fixos ja tancats. La font de veritat és la ÚLTIMA descàrrega local del Bernat. Cal SEMPRE re-descarregar després de cada tanda i substituir la còpia local sencera.

### Bug: caràcters trencats (U+FFFD) propagats
La corrupció UTF-8 anterior s'havia "consolidat" com a caràcter de reemplaçament «U+FFFD (<U+FFFD>)» (que és UTF-8 vàlid, per això no el detecta un escaneig de bytes invàlids; cal buscar \uFFFD). Trobats i corregits al fitxer:
1. **Capcçalera «Abans o després?»** — la é de "després" → restaurada.
2. **Emoji del COMODÍ** (`.jk`) → restaurat a 🃏 (joker). PENDENT confirmar si es prefereix un altre.
3. **Placeholder sense imatge** (`.pimg.ph`, branca else) → 👤 (havia regressat).

### Regressió del copy del pop-up (recuperada)
El revert havia tornat el pop-up a "Falta un retrat" sense "a la wikipedia:". Restaurat: títol **"Falta la foto"** i text **"Si tens una imatge d'{qui}, et convido a pujar-la a la wikipedia: entre tots farem del món un lloc millor 🌍"**.

### Validat (Chromium)
placeholder 👤; pop-up títol/text correctes (gen. m/f/neutre); capcçalera amb é; COMODÍ 🃏; **0 caràcters U+FFFD a tot el fitxer**; 0 errors JS.

### 🔍 Aprenentatge / TODO preventiu
- Afegir a la validació estàndard un check: `grep`/scan de `\uFFFD` a joc.html abans de cada descàrrega (0 obligatori).
- Sospita d'origen: cicles de lectura/escriptura o pujada/baixada que reinterpreten bytes. Mantenir SEMPRE utf-8 explícit (errors='surrogateescape' en manipulacions byte-level).

---

## Registre 17/08/2026 (tarda-4) — Scroll fantasma al DESKTOP

- **Problema:** a desktop/laptop, les pantalles de resultats quedaven justes de milímetres i apareixia la barra de scroll («Abans o després?» quedava exactament al límit a 1366×768: 663=663, zero marge; Ordena resolt sobreeixia ~25px).
- **Fix 1 (global):** `main` padding `24px 18px 64px` → `20px 18px 28px` (el `padding-bottom:64px` era excessiu per a pantalles fixes). Això dona aire a totes les vistes sense afectar el mòbil (té els seus propis media a ≤600px) ni el cronograma.
- **Fix 2 (Ordena, més alt):** `.ordfoot` margin-top `20→14`, i nou media `@media (min-width:861px) and (max-height:820px)` que compacta Ordena resolt (padding targetes, gaps, amaga `.locknote`) per a finestres de desktop baixes (barra de pestanyes+marcadors).
- **Validat (Chromium):** overflow **0** — AD a 900/768/720/700/680; Ordena a 900/768/720/700/680; mòbil SE (375×667) Ordena resolt segueix a 0. 0 errors JS. 0 U+FFFD.

---

## Joc 4: «Memory» (2026-08-18)

Joc de parelles amb retrats de Wikidata. **Daily challenge** com la resta: mateixa graella per
a tothom cada dia, i l'estat es desa (si surts i tornes, segueixes on eres).

### Dos modes, un toggle persistent

| Mode | Cares de la parella |
|---|---|
| 🟢 **Fàcil** | la **mateixa foto** dues vegades |
| 🔴 **Difícil** | **foto + nom** del mateix personatge |

El mode **es recorda** (`hb_memory_mode`): si el poses a difícil, cada dia arrenca en difícil.
Cada mode té el **seu propi estat i el seu propi ordre** (seeds `mem:<data>:easy` i
`mem:<data>:hard`), així que jugar-ne un no destapa l'altre.

### Pool diari (5 personatges)

`ensurePool()` — seed `mem:<data>`, independent del `pd:<data>` del «Personatge del dia»
perquè els dos jocs no coincideixin en la tria.

- Batches de **30 QIDs** a `wbgetentities` (fins a 6 intents) filtrant per **P18** (retrat) i
  etiqueta disponible (`ca|es|en`). Es queda amb els **5 primers** que compleixen les dues coses.
- Es cacheja a `hb_memory_pool` amb la data. **Es precarrega en carregar la pàgina** (crida a
  `ensurePool()` fora del `mount`, amb la Promise memoritzada) perquè en entrar al joc ja hi sigui.
- Si no s'arriba a 5, missatge d'error de xarxa; **mai** graella a mitges.

### Graella i lògica d'encert

10 cartes en **5 columnes × 2 files**, sempre — també al mòbil (veure «Layout» avall). Els
valors 0–4 són la primera cara de cada personatge i 5–9 la segona; l'encert és:

```js
(a.cardValue % 5) === (b.cardValue % 5) && a.cardValue !== b.cardValue
```

Serveix igual per als dos modes. Encert → les dues queden girades (`.matched`, vora verda 3px);
error → vora vermella 3px i es tornen a tapar als **900 ms**. El comptador d'errors s'actualitza
**sense re-renderitzar la graella** (si no, es perdria l'animació de gir).

### ⚠️ Ordre de les cartes: Fisher-Yates pur, i per què

`seededShuffle([0..9], mulberry32(seedFromStr('mem:<data>:<mode>')))`. **Sense cap correcció.**

Hi va haver dos intents fallits que val la pena no repetir:

1. **`memoryLayout()` (#87, viu ~30 min)** — repartia les parelles per garantir «files
   oposades», però ho feia amb `order[col]` i `order[col+5]`: això posa cada parella a la
   **mateixa columna**. El resultat era una graella perfectament alineada en vertical, molt
   pitjor que l'atzar. **Revertit al #87b.**
2. **Filtre `sameColCount()` (#89)** — rebutjava el seed si ≥3 parelles queien a la mateixa
   columna. **Tret al #90**: qualsevol restricció regala informació al jugador («si no és
   aquí, és allà») i redueix l'espai de cerca.

**Decisió: 100 % aleatori, quedi com quedi.** El generador està verificat estadísticament
(1460 mostres): χ² d'uniformitat posició/valor **96,2** contra un crític del 5 % de ~103, i
mitjana de parelles en columna **0,599** contra **0,556** teòric (5 × 1/9). Que un dia les
parelles caiguin alineades és atzar, no biaix — passa en un ~0,5 % dels dies.

### Segell `ALGO` a l'estat (aprenentatge del #90)

El bug del `memoryLayout` **va sobreviure al seu propi revert**: els navegadors que havien
carregat el joc durant aquells 30 minuts tenien l'ordre dolent desat a `hb_memory_state`, i
`loadState()` només comprovava la **data** — un estat d'avui es reutilitza sempre, vingui de
l'algorisme que vingui. Resultat: el revert no es veia fins l'endemà i semblava que el random
seguís trencat.

```js
const ALGO = 2;  // puja’l si canvia com es genera `order`
return (s && s.date===today && s.algo===ALGO) ? s : {date:today, algo:ALGO, easy:null, hard:null};
```

**Regla general**: qualsevol estat persistit que depengui d'un algorisme ha de portar-ne la
versió, si no un revert no arriba als usuaris que ja tenen estat desat.

### Layout — cap scroll al mòbil

Primer es va provar **2 columnes × 5 files** en portrait: obligava a un scroll molt llarg i el
joc perdia tot el sentit (no es pot memoritzar el que no es veu). Ara **5 × 2 a totes les
mides**; sota 560px només es redueixen `gap` (6px), padding i la mida del nom (11px). Les
cartes queden petites (~64px) però **les 10 caben a pantalla d'un cop**, que és el que compta.

### Aspecte de la carta tapada

`#EBCDBE` de fons amb vora **2px `#612E25`** — el terracota clar de la marca amb la línia fosca
del separador de la topbar. Es va arribar aquí en dos passos: `var(--topbar-bg)` era massa intens
(#88 el va aclarir a `#D49070`, encara fort) fins al to pastel actual. Icona 🏛 al centre.

### Fitxa del personatge en acabar

Un cop resolt, la graella queda clicable: qualsevol carta obre un overlay (`.mem-overlay`) amb
**foto, nom, dates i descripció** i dos botons. Envia l'event `joc_2_cronograma` i fa el traspàs
per `goToCronograma()`, **no** per `?person=` (v. «Traspàs unificat»). Es tanca amb la ✕ o
clicant el fons. És la manera de tancar el cercle: jugues, i d'allà saltes a veure qui era
aquella gent.

**La fitxa no menteix mai sobre les dades que té** (2026-08-18):

- La **descripció** ve del camp `descriptions` de Wikidata, com a «Personatge del dia». Arriba en
  `ca|es|en` amb fallback, així que de vegades surt en castellà o anglès («futbolista español»).
  S'accepta: és el que ja fa el joc germà, i una descripció en un altre idioma informa més que
  cap descripció.
- Els camps que **no hi són no deixen forat**: sense cap any, la línia de dates desapareix (abans
  es veia un «? – …» buit, que no diu res); sense descripció, tampoc surt el bloc.
- Sense any de naixement el cronograma **no pot** pintar res, així que el botó surt gris i
  deshabilitat amb el motiu escrit al `title`. Val més dir-ho que enviar l'usuari a una vista
  buida. El gris és `.cta:disabled{opacity:.45;filter:grayscale(1)}` — i per això el `:hover` dels
  CTA es limita a `:not(:disabled)`: si no, un botó mort semblava viu en passar-hi el ratolí.

**Caché amb versió implícita** (v3): afegir un camp nou al pool obliga a **invalidar** els pools
d'ahir, o la fitxa d'un dia sencer surt sense el camp. En lloc d'un número de versió es comprova
que la clau hi sigui: `'desc' in cached.pool[0]`. Regla general — **quan afegeixis un camp al
pool, canvia la clau que es comprova.** (v2 comprovava `'birth'`.)

**Landscape baix** (`@media(max-height:560px)`): en horitzontal de mòbil (375px d'alçada) la fitxa
sencera no hi cap i el segon botó quedava **fora de pantalla**. Dues defenses, i calen totes dues:
`max-height:100%` + `overflow-y:auto` al panell (xarxa de seguretat — si res més falla, s'hi
arriba fent scroll), i el tram compacte que fa que no calgui: foto 72×96, descripció retallada a 2
línies amb `-webkit-line-clamp`, menys padding. La fitxa passa de 381px a 340px i hi cap sencera.
El llindar és per **alçada**, no per amplada ni per `pointer:coarse`: el que falta és alçada, i
així també cobreix una finestra de desktop aixafada.

### Copys del resultat

| Errors | Text |
|---|---|
| 0 | `0 ERRORS! Increïble 🤩` |
| 1–4 | `X errors – Bona feina 😌` |
| 5+ | `X errors – Bueno, si tu t’ho has passat bé… 🙄` |

### Compartir

Botó **«📤 Comparteix»** al banner de resultat: `navigator.share` al mòbil i
`navigator.clipboard` al desktop (el botó passa a `✓ Copiat!` durant 2 s). Text:

```
🃏 Memory – 18/08/2026
🟢 Fàcil – 0 ERRORS! Increïble 🤩
bernatbas.github.io/el_cronograma/joc.html
```
*(Superat el 17/11/2026: ara el Memory comparteix amb la targeta comuna de tots els jocs, veure «2b. Estat actual».)*

### Persistència

| Clau | Contingut |
|---|---|
| `hb_memory_pool` | `{date, pool:[{qid,name,img}×5]}` |
| `hb_memory_state` | `{date, algo, easy:{errors,found,order,done}, hard:{…}}` |
| `hb_memory_mode` | `'easy'` \| `'hard'` — **persistent entre dies** |
| `hb_memory_streak` | `{last, days}` — dies seguits |

### GA4

`joc_vist{joc:'memory'}` · `joc_iniciat{joc,mode}` (al primer clic, no en entrar) ·
`joc_completat{joc,mode,errors}` · `joc_2_cronograma{joc}` (des de la fitxa).


## Traspàs unificat joc→cronograma (2026-08-18)

Tots els jocs envien al cronograma per la **mateixa porta**: `goToCronograma(source, items)` escriu
`hb_cronograma_ctx` a `localStorage` i navega a `index.html?from=joc`. L'`index` el consumeix i
**l'esborra** (ús únic): recarregar no reprodueix el traspàs, que seria desconcertant. `items` és
una barreja de personatges (`{qid,…}`) i events (`{kind:'event',id,name,year}`).

### La barra és una línia de temps, no dues llistes

`jocBar(items, source)` rebia abans persones i events **per separat** i els pintava en dos grups.
Ara rep **una sola llista ordenada per any**. És la decisió de fons: el cronograma tracta persones
i esdeveniments com el mateix tipus de cosa — punts en el temps — i la barra ha de dir el mateix.
Si «Ordena la línia» t'ha fet ordenar 5 items, la barra els ha de llistar en aquell mateix ordre, o
el joc i la vista es contradiuen.

L'àncora de l'ordre és **`p.birth`** per a les persones i `ev.year` per als events. Per a una
persona el naixement és l'única data que sempre hi és: la mort pot ser `null` (encara viu).

Amb més d'un item el nom passa a **scroll horitzontal intern** (`overflow-x:auto` dins un
contenidor amb `min-width:0`). Sense el `min-width:0` el flex item no cedeix i el text desborda la
pàgina sencera, que al mòbil es nota com un scroll lateral fantasma.

### Encaminament: una persona i prou, o tot per la barra

`bootFromJoc()` té dos camins i la condició ha de ser **exacta**:

- `_np===1 && !_ne` → camí d'una sola persona (personbar amb foto i descripció, vista centrada).
- **tot el demés** → `jocBar`.

Amb `people.length===1` (com estava) un traspàs d'1 persona **més events** queia al camí d'una
persona, que ignora `ctx.events`, i els esdeveniments desapareixien sense cap error. La condició ha
de mirar **les dues** llistes, no només la de persones.


## Homenatges: forçar el «Personatge del dia» (2026-08-19)

Els dies assenyalats (una mort recent, un dia internacional, un centenari) la tria aleatòria no
serveix. `PD_PINNED` és un **calendari d'excepcions** dins `PersonatgeDia`, a `joc.html`:

> ⚠️ **Des del 8/12/2026 ja no viu al `joc.html`**: és la llista `pd` de **`liveops.js`**
> (`{dia, regio?, qid, nota}`), la llegeix `liveop('pd', ds, regioAra())` i l'escriu el dashboard. Una entrada
> amb `regio` guanya la de Tothom aquell dia, només per a aquella regió. La resta d'aquesta secció (ordre
> respecte de la caché i la llavor) segueix valent igual.

```js
const PD_PINNED = {
  '2026-08-19': 'Q733621'    // Juan Tamariz — mag, mort el 18/08/2026
};
```

Data en `AAAA-MM-DD` (hora **local** del visitant, com tota la resta del joc) → QID. Per afegir un
homenatge, una línia. **Els dies que no hi surten segueixen sent aleatoris**: no és un mode, és una
excepció puntual.

### Per què va abans de la llavor

`pickDaily(ds)` consulta `PD_PINNED` **després de la caché però abans de la llavor i abans de
comprovar el pool offline**. Aquest ordre no és arbitrari:

- **Després de la caché**: qui ja hagi obert el joc avui conserva el seu personatge. Vol dir que un
  homenatge s'ha de **publicar el dia abans**, o qui hagi entrat de matinada es queda amb el de la
  llavor tot el dia. És l'única limitació real del mecanisme.
- **Abans del pool**: l'homenatjat **no** ha de ser a `personatges.js`. Pots destacar qualsevol QID
  de Wikidata sense regenerar l'índex.
- **Amb `try/catch` i sense `return` en cas de fallada**: si Wikidata no respon o el QID és dolent,
  es cau a la tria aleatòria. Un homenatge trencat no ha de deixar el dia **buit** — val més un
  personatge qualsevol que una pantalla d'error.

### El filtre d'idiomes no s'aplica als homenatges

`isValid(e, trusted)` accepta un segon paràmetre, i `fetchPerson(qid, trusted)` el propaga. Amb
`trusted = true` **se salta el filtre de sitelinks** (article a la Viquipèdia en ca **i** es **i**
en). Aquest filtre té sentit per a la tria automàtica — garanteix que qui surti tingui prou
material — però és contraproduent aquí: justament les **perles locals** que vols destacar són les
que no tenen article en anglès, i quedarien descartades sense dir res.

El criteri: **si la tria l'ha fet una persona, ja està validada.** El que `trusted` **no** relaxa
mai és el mínim per poder pintar la fitxa — humà (`P31=Q5`), any de naixement (`P569`) i etiqueta
en algun dels tres idiomes. Sense això no hi ha fitxa possible, i el fallback aleatori és millor.

Efecte lateral: sense cap article a ca/es/en, `build()` feia `wiki:''` i el botó «Llegeix-ne més»
es quedava sense destí. Ara cau a la fitxa de **Wikidata** (`wikidata.org/wiki/<QID>`), que sempre
existeix.

### Verificar-ho abans que arribi el dia

⚠️ **Comprova sempre el QID** abans de posar-lo (`wbsearchentities`, o obrint
`wikidata.org/wiki/Q…`): cercar pel nom retorna sorpreses. Comprova també que tingui **P18**, o la
fitxa sortirà sense retrat.

Per provar un dia que no és avui, la manera pràctica és **duplicar `joc.html`** amb la data del
`PD_PINNED` canviada i obrir la còpia (`todayStr()` viu dins una IIFE i no es pot monkey-patchejar
des de la consola). Casos que val la pena tocar: el dia forçat surt qui toca · un dia **no** forçat
segueix sent aleatori · un QID inventat cau a l'aleatori en lloc de deixar la pantalla morta.

### Què no s'ha fet, i per què

**Efemèrides automàtiques** («els morts un 19 d'agost») demanarien SPARQL per mes-dia a cada
càrrega: car, fràgil i contrari a la idea de pàgina estàtica sense servidor. Si algun dia es vol,
el lloc és `gen_personatges.py` — precalcular un índex `mes-dia → [QIDs]` i servir-lo com ja es
serveix la llista. Mentrestant, el calendari a mà cobreix el cas real, que és compartir un detall
quan toca.

## El Memory agrupa els personatges, i es queda així (2026-09-27)

El 09/09/2026 el Memory va sortir amb cinc noms gairebé iguals: Émile Jean-Fontaine, Emile
Jourdan, Émile Maggi, Émile Michelet i Éric Dupond-Moretti. Feia tota la pinta que s'hagués
trencat el generador d'atzar. **No s'havia trencat**, i el comportament **es deixa tal com
està**: en Bernat el prefereix així.

> **Superat el 20/11/2026** (efectiu des del **21/11/2026**): en Bernat va veure un dia amb cinc «Dimitri»
> (Dimitri De Fauw, Dimitrie Pompeiu, Dimitri Verhulst, Dimitri Claeys…) i va preferir la mostra
> barrejada. Ara les 30 posicions es trien amb el mateix `rng()` del dia (sense repetir), com proposava
> el paràgraf «Si algun dia es vol treure» de sota. Els dies anteriors al 21/11 es continuen generant
> com abans, perquè cap tauler canviï a mitja jornada. El que segueix és la història de la decisió antiga.

⚠️ ~~**Per tant això NO és un bug i no s'ha d'«arreglar».** El codi ho sembla, i qui hi passi
veurà «agafa 30 entrades seguides» i voldrà tocar-ho. És una decisió presa.~~

**Com funciona.** `ensurePool()` tira **un sol** número a l'atzar (sembrat amb `mem:<data>`)
per triar on comença, i després agafa **30 entrades consecutives** de `HB_PERSONATGES`:

```js
let batchStart=Math.floor(rng()*list.length);
for(let i=0;i<BATCH;i++) ids.push('Q'+list[(batchStart+i)%list.length]);
```

Com que la llista va **ordenada per QID** i a Wikidata els QIDs veïns són entitats creades
alhora, cada dia et toca un tros d'una mateixa remesa.

**Què se'n va mesurar** (365 dies simulats amb la llavor de debò, i noms consultats a Wikidata):

| | |
|---|---|
| Recorregut de QIDs de la finestra, mediana | **719** |
| Dies amb finestra de menys de 1.000 QIDs | **54,5%** |
| Dies de mostra amb un nom de pila repetit | **1 de 16 (~2 al mes)** |

El punt que costa de veure: **caure en un tros atapeït no vol dir que s'assemblin**. El dia més
atapeït de tot l'any (21/09, QIDs literalment consecutius Q57423–Q57435) dona John Jacob Astor,
Manuel Serifo Nhamadjo, Hans Knappertsbusch, Heiner Müller i Michel Suleiman — variadíssim. Es
nota **només** quan la remesa es va importar per ordre alfabètic, i els dos casos trobats són
tots dos francesos (Q1,68M i Q3,59M).

**Per què es deixa:** l'agrupament diari és un tret simpàtic —un dia per nom, un altre per país,
un altre per professió— i no fa el joc ni més fàcil ni més difícil, que el Memory va de fotos.
Si algun dia es vol treure, n'hi ha prou de triar les 30 posicions amb el mateix `rng()` en
comptes de `+i`: mateixes peticions, mateix determinisme per dia.

**Dues coses que SÍ que van quedar obertes, i es van deixar a posta per petites:**

- Si després de 180 candidats no en surten 5 amb foto, s'agafa `cached.pool` **sigui de quin dia
  sigui**: jugaries amb la gent d'un altre dia. Molt rar.
- `wdLbl` no mirava `mul` i es menjava en silenci ~1,1% dels candidats (mesurat sobre 90).
  **Aquest sí que es va arreglar** el 27/09/2026: era una paraula, i el que molestava de debò
  era tenir dos lectors d'etiquetes que no es posaven d'acord dins del mateix fitxer.

## Clavar algú al «Contemporanis»: `CON_PINNED` (2026-10-26)

> ⚠️ **Des del 8/12/2026 és la llista `con` de `liveops.js`** (`{dia, regio?, qid, name, by, dy, …}`), via
> `liveop('con', ds, regioJoc('con'))`. Mateixa regla de regió que el PdD. El ganxo de test és
> `__CON.pin(ds)` / `__CON.dies()`.

Germà del `PD_PINNED` del «Personatge del dia», però **no és el mateix mecanisme**, i la raó
d'això decideix tot el disseny:

| | Personatge del dia | Contemporanis |
|---|---|---|
| D'on surt la gent | Wikidata (109k QIDs) | **La nostra BD** (`HB_DATA`) |
| `start()` | `async` | **síncron** |
| El pin porta… | només el QID, i va a buscar-ho | **les dades a sobre** |

Com que aquest joc és síncron i no parla amb Wikidata, el pin **es porta el nom i els anys**:

```js
const CON_PINNED = {
  '2026-10-27': {qid:'Q37181', name:'Luiz Inácio Lula da Silva', by:1945, dy:null,
                 desc:'35è i 39è president del Brasil'}
};
```

`by` = naixement · `dy` = mort, o **`null` si és viu** · `approx:true` si la data no és fiable a
l'any (mira `APX_GAP`; per a figures d'actualitat no cal).

### Per què NO s'afegeix l'homenatjat a `PEOPLE`

Era l'altra opció i es va descartar. Posar-lo a la BD el faria sortir **també al cronograma i
als altres dos jocs cronològics**, per sempre. Un homenatge és d'un dia: no ha de canviar el
dataset. Portant les dades al calendari no cal ni tocar `PEOPLE`, ni regenerar `data.js`, ni
xarxa, ni fer `start()` asíncron.

### Tres decisions que no es veuen al codi

- **L'homenatjat es reserva ABANS del bucle de les 5 parelles.** Si se'l deixés al seu torn, una
  parella anterior ja hauria pogut gastar-lo (`used`) i el dia clavat no serviria de res.
- **Es busca per QID, no per `uid`.** Si l'homenatjat **ja** és a la BD, `beings()` no el duplica
  i la seva entitat porta l'uid de la BD (`pe:…`), no el del pin (`pin:…`). Sense això, clavar
  algú que ja teníem era un **no-op silenciós** — provat amb la Frida Kahlo (Q5588).
- **Si l'homenatjat no té cap parella jugable, el dia va com sempre.** Mateix criteri que
  `PD_PINNED`: val més una ronda qualsevol que una pantalla morta.

### Com es verifica

El hook `window.__CON` exposa `round(ds)` **i** `pinned`, així que els dos tests del CI
recorren el calendari que hi hagi i **no depenen de qui hi estigui clavat**. Comparen per
**QID i no per nom**, perquè si l'homenatjat ja és a la BD la ronda fa servir el nom de la BD.

Mesurat en afegir el mecanisme: **7 de 7 dies sense clavar donen una ronda byte-idèntica** a la
d'abans del canvi. Un dia clavat sí que canvia les 5 parelles senceres —afegir una entitat canvia
l'enumeració de parelles i, per tant, les barreges— i això és inevitable i inofensiu.

⚠️ El QID es verifica **sempre** pel títol de l'article, no de memòria: muntant això jo hauria
dit que el Lula era `Q39837`, i `Q39837` **és Averroes**. El bo és `Q37181`.

### La UI: pestanya «Contemporanis» al dashboard (2026-10-26)

Mirall de la del Personatge del dia: calendari del mes, clica un dia, cerca per enllaç/QID/nom,
fitxa, «Clava aquest dia» / «Canvia'l» / «Treu l'homenatge», i la llista de dies clavats.
Endpoints `/api/conpinned`, `/api/conpinned/set`, `/api/conpinned/del`, tots tres al guard de
branca (`POST_QUE_ESCRIUEN`): la BD i els calendaris només s'editen des de `main`.

**Dues diferències amb el del Personatge del dia, i les dues són del joc, no del dashboard:**

1. **El navegador només envia `{date, qid}`.** Els anys, la descripció i l'`approx` els torna a
   resoldre el servidor amb `resolve_person(qid, allow_existing=True)`. Si els enviés el
   formulari, el dia que el formulari canviés quedarien desparellats — i l'`approx`, que decideix
   si els jocs poden emparellar aquesta persona, quedaria a mitges.
2. **`allow_existing=True` a propòsit.** Que ja sigui a `PEOPLE` no és cap problema: el joc busca
   per QID i força l'entitat de la BD, així que el pin funciona igual i no la duplica.

**Es rebutja qui no tingui any de naixement**, perquè «Contemporanis» no en pot preguntar res. Es
talla al navegador (per no fer el viatge) i també al servidor (perquè la comprovació no depengui
del formulari).

⚠️ **`name` i `desc` passen per `_js_str()`.** El `PD_PINNED` només guarda un QID i mai va tenir
aquest problema; aquí hi ha TEXT dins de cometes simples i una «Joana d'Arc» amb apòstrof recte
deixaria el joc en blanc.

**Els errors del servidor arriben a la pantalla.** `do_POST` embolcalla el despatxador: si un
handler peta, el navegador rep `{ok:false, msg:"El servidor ha petat: <Error>: <missatge>"}` en
comptes d'un 500 pelat, i el traceback segueix anant al log. No és cosmètic — el dia que
`_wd_year()` tornava 3 valors en comptes de 4, el dashboard deia només «error del servidor» i
semblava que Wikidata hagués caigut; amb això hauria dit «ValueError: not enough values to
unpack» i s'hauria trobat de seguida. El servidor sobreviu a la petició i segueix atenent.

⚠️ **El pin garanteix QUI surt, no contra qui.** El rival es decideix amb la BD que hi hagi quan
es carrega la pàgina: afegir gent a `PEOPLE` canvia l'enumeració de parelles i, per tant, les
barreges. Mesurat el mateix dia: al Lula li tocava la Frida Kahlo, i després d'afegir sis
persones a la BD li tocava en Kafka. No és cap inestabilitat del mecanisme.

**Deute conscient**: el calendari és ~120 línies duplicades entre les dues pestanyes. No s'han
unificat **a posta** — refactoritzar la pestanya que ja es fa servir cada dia dins del mateix
canvi que n'estrena una altra és escalar sense validar. Quan arribi el **tercer** joc amb pin,
toca extreure'n un component compartit. Mentrestant: si toques el calendari d'una, mira l'altra.


## El hub només ensenya jocs que existeixen (2026-11-14)

«Endevina el personatge» sortia al hub amb el distintiu 🚧 i sense mòdul: clicar-lo només treia
un toast. Tret. Una targeta que no fa res no crea expectativa, resta credibilitat — és el primer
senyal que això encara no està acabat, i justament el que no vols el dia que ho ensenyes.

El mecanisme del distintiu **es queda**: `badge()` el posa a qualsevol joc de `GAMES` sense entrada
a `MODULES`. Tornar-hi un joc és afegir la línia i prou, i les claus `t_personatge`/`d_personatge`
segueixen al diccionari.

## L'estrella de favorits del «Personatge del dia» (2026-11-14)

Era un botó que canviava de **text sencer** («☆ Afegeix a favorits» ↔ «★ Als favorits») i, amb
ell, d'amplada: es movia tota la fila de botons. Ara és **només la icona**, la mateixa que al
cronograma, buida o groga. Mesurat: 44px abans i després de clicar-lo.

El text de `fav_on`/`fav_off` es queda com a **`aria-label`**, que és el que ha de llegir un lector
de pantalla.

⚠️ Fins ara `hb_favorits` era una via d'un sol sentit: l'escrivia el joc i el cronograma no en
sabia res. **Des d'avui el cronograma també hi escriu** (estrella a la fitxa i a «A la vista»), i
hi té la seva pròpia secció al panell lateral. Si toques la forma del que es desa, mira'ls tots
dos: el contracte és `{qid,name,birth,death,img,desc}` i la `img` només la posa el joc.

## Joc: «Bingo» (3–4/12/2026)

> Abans vivia a `BINGO.md` (esborrany de la branca `jocs-nous`); integrat aquí el 4/12/2026. A main des del 4/12/2026.

Mòdul `Bingo` a `joc.html` (`#/bingo`). Es reparteix un cartró de caselles (categories: «Va morir al segle XXI»,
«Coincideix amb Charles Darwin», «Àmbit: Filosofia»…) i van sortint personatges d'un en un: cada un es posa a la
casella on encaixa (només en una), o es passa. Un comodí per partida el posa a totes les seves caselles lliures.
Repte diari com la resta (mateix cartró per a tothom, de la llavor del dia i de la regió).

- **Textos** (claus `bin_*`, `t_bingo`): donats per bons de moment (4/12/2026), es poden retocar.
- **Tests**: `smoke.spec.js` («Bingo»: jugar fins al final amb la solució del generador, i canviar d'idioma a mitja
  partida); també és a `noscroll`, `botons` i `i18n`. **Enllaç curt**: `jocs/bingo/`, de `_tools/gen_compartir.py`.
- **Regió fixada en començar** (4/12/2026): la partida es desa abans del primer moviment (`desa()` a `comença()`),
  així `writeLS` hi posa `reg` i `regioJoc('bin')` la llegeix tot el dia. Canviar d'idioma a mitja partida no canvia
  el cartró (només els textos); l'endemà el cartró surt amb la regió del nou idioma.
- **Mode prova** (no desa res, botó «Torna a començar» al final; **només en local** des del 8/12/2026, i també amb `?dia=`): `?bingo=facil` · `?bingo=dificil` · `?bingo=gran`
  (4×4) · claus soltes `?bingo=deck:30,traps:1,minCell:4,fame:90` · un altre dia `?bingo_dia=2026-12-25`.
- **Consola**: `__BINGO.sim(365)`, `__BINGO.sim(365,'dificil')`, `__BINGO.gen('2026-12-25')`; `__BINGO.v` és la
  versió de l'estat desat (`DAILY_V`, la fan servir els tests).
- **Paràmetres** a `BINGO_CFG`: `mida` (3 o 4), `deck` (cartes), `traps` (no encaixen enlloc), `minCell` (cartes
  mínimes per casella), `minYes`/`maxYes` (quines categories poden sortir), `fame` (sitelinks mínims), `overlap`,
  `maxFam`, `pes`.

### Mida: 3×3 (4/12/2026)

Decisió d'en Bernat: més curt i amb més soroll. Per defecte `mida:3, deck:20, traps:6` (9 de la solució + 5 reforços
+ 6 que no van enlloc). Simulació de 200 dies («ingenu» posa cada carta a qualsevol casella bona; «espavilat», a la
que menys cartes futures poden omplir):

| | baralla | paranys reals | encaixos/carta | millor comodí (mitjana) | acaba ingenu | acaba espavilat |
|---|--:|--:|--:|--:|--:|--:|
| 3×3 | 20 | 5,8 | 1,45 | 3,6 de 9 | 95% | 100% |
| 4×4 | 26 | 2,0 | 2,55 | 4,9 de 16 | 93% | 100% |

Al 4×4 no surten els 3 paranys que demana: amb 16 caselles gairebé tothom encaixa en alguna. Abans (4×4, 365 dies),
**cap dia sense bingo** a cap nivell: fàcil (32 cartes) 100/100%, normal (26) 93/100%, difícil (22) 61/95%.

### Regla sí / no / dubte

Cada persona, per a cada casella, és **sí**, **no** o **dubte**. Un «dubte» **mai** surt en aquella casella (ni com
a resposta bona ni com a parany). Mateixa regla que el «Contemporanis?»:

- **Data dubtosa** (`approx`, només la punta que digui `approx_on`) a menys de **60 anys** d'un límit → dubte.
- **Any de frontera exacte** (va néixer l'any del fet, coincideixen just un any) → dubte.
- **Edat a ±1 any** del llindar → dubte (no sabem el mes).
- **Vius**: «va morir al…» és no; «va viure més de 80» només si ja els ha fet.
- **Tags** (`nobel`, `monarca`, `mort_*`, `naix_*`, veure `CLAUDE.md`): sense cap `mort_*` o `naix_*` → no ho sabem → dubte.

### Quines caselles (estudi del 3/12/2026, pool de 176 globals, 197 amb les locals catalanes)

Fora del pool: qui no té Q-id. El Bingo és de personatges: no hi ha esdeveniments.

- **Van bé (12 o més persones)**: els àmbits grans (filosofia, música, literatura, ciència, política, pintura), dona,
  néixer i morir per **època** (Antiguitat, Edat Mitjana, Moderna, Contemporània), néixer aC, els segles del XVI al
  XX, les edats (morir abans dels 40/50, viure més de 80), «va viure» durant un fet (Revolució Francesa, les dues
  guerres mundials, la Lluna, l'any 2000) i «coincideix amb» (Newton, Mozart, Napoleó, Darwin, Einstein, Picasso, Marx,
  Gandhi).
- **Justes (7–11)**: religió, esport, cinema, encara viu, els segles XV–XVII i XXI, Colom (1492), Shakespeare.
- **No hi ha prou gent**: art, i tots els segles anteriors al XV (per a l'antiguitat i l'edat mitjana van millor les
  **èpoques**), morir abans dels 30, viure més de 90.
- Després s'hi van afegir les categories dels `tags`: Nobel, monarca, continent de naixement, mort violenta. «Era viu»
  va passar a ser un **període** («Va viure la Segona Guerra Mundial, 1939–1945»: viu en algun moment).

### Observacions

1. **Col·leccions** (Nobel, calbs…) com a casella: descartat. La gent ve de Wikidata i molts no són a la BD («Premi
   Nobel» té 49 a la col·lecció i 7 al pool). Per això el Nobel surt del tag `nobel`.
2. **Caselles que es trepitgen** («Va néixer al segle XX» i «Coincideix amb Einstein» són gairebé la mateixa): el
   generador no les posa juntes al mateix cartró (`overlap`, `maxFam`).
3. **Edat**: les persones amb data dubtosa queden fora de les caselles d'edat. Hi ha prou gent igualment.

## Metajoc: amagar persones pels jocs (23/12/2026)

Un dia (o uns dies) de metajoc, sota la topbar dels jocs surt una barra amb `n` siluetes d'un emoji (🎄 per Nadal). Hi ha
unes quantes persones amagades pels jocs; cada cop que en **veus** una, s'omple una silueta. En arribar a `n`, popup de
celebració. La idea és que es juguin tots els jocs. Ningú sap quantes n'hi ha (pot haver-n'hi més que caselles: per Nadal
2026, 7 amagades per a 5 caselles). Primera: **25/12/2026, «els Nadal»** (gent que es diu Nadal en diferents idiomes).

### Com es munta un metajoc (la recepta)

1. **Tria les persones** (QIDs de Wikidata, amb dates fiables si han d'anar a jocs cronològics).
2. **Amaga-les** fixant-les als jocs del dia com qualsevol gent fixada (dashboard, pestanya «Contingut»). La metajoc NO
   amaga res: només diu quins QIDs compten. Per fer-ho difícil: `pos:N` (la carta N) a l'Abans o després i al Bingo
   (sense `pos`, el Bingo els canta PRIMERS i l'Abans o després els posa a les primeres cartes), o al Memory (s'ha de
   girar la carta). `pos` s'escriu a mà a `liveops.js` (el dashboard el conserva, però no el deixa editar).
   Fàcils: Personatge del dia i Ordena (es veuen d'entrada). Comptar quants en dona jugar «normal»: que no arribin a `n`.
3. **Configura-la** a `liveops.js`, a `LIVEOPS.meta` (a baix de tot, FORA del bloc `const LIVEOPS={…}`: el dashboard
   reescriu aquell bloc sencer i se la menjaria). S'edita a mà:
   ```js
   LIVEOPS.meta=[
     {id:'nadal-2026', des:'2026-12-25', fins:'2026-12-25', emoji:'🎄', n:5, q:['Q10132', …],
      trobat:'🎄 Has trobat {nom}!', trobat_es:'…', trobat_en:'…',
      tit:'…', txt:'…', btn:'…', tit_es:'…', …},
   ];
   ```
   `desc` = la frase de cada persona a la targeta, `trobat` = etiqueta opcional de la targeta (`{nom}` = qui),
   `tit/txt/btn` = la celebració. Sense text en un idioma, en
   aquell idioma no surt (com els avisos). Els textos són d'en Bernat.
4. **Explica-ho (obligatori)** amb un avís a la portada dels jocs (dashboard, Avisos) que cobreixi tots els dies del
   metajoc, en els tres idiomes, i posa'n l'id a l'entrada: `avis:'<id>'`. Si falta, no el cobreix, és de dins d'un joc o
   li falta un idioma, el **CI peta** (no es publica res). El dashboard tampoc deixa esborrar-lo ni treure'l de la portada.
5. **Prova-ho** en local amb `?dia=AAAA-MM-DD` (mode prova: res es desa al navegador).

### Com funciona (joc.html, bloc «METAJOC»)

- `metaInicia()` (abans del router): si avui hi ha metajoc, pinta la barra (`#metabar`) i engega un `MutationObserver`
  sobre `#app`. A cada canvi, `metaMira()` busca els elements `[data-q]` **visibles**: ni dins d'una carta del revés
  (`.dors`), ni una carta del Memory sense girar, ni a mida zero, i dins la pantalla.
- **Cada joc marca les persones amb `data-q="<QID>"`**: les cartes de l'Abans o després (`it.wd`), les files de l'Ordena,
  les cartes del Contemporanis (`crono.qid`), les cartes del Memory (`p.qid`), la persona del Bingo (`.binwho`) i la fitxa
  del Personatge del dia. **Un joc nou ha de posar `data-q` a les persones que pinta**, i ja entra a les caces.
- **Quan compta** (decisió d'en Bernat, 23/12/2026): en veure'l, al girar la carta, EXCEPTE al **Memory** (només en
  encertar la parella: `.mem-card.matched`) i a l'**Ordena** (només un cop enviat, encertat o no: l'any ja no és «?»).
- **L'animació**: el nom de qui t'ha sumat s'encén (`.metanom`); a les cartes de l'Abans o després i del Contemporanis,
  tota la carta (`.metaout`, outline de la carta: un element fill dins el subgrid del Contemporanis desquadrava el nom a l'iPhone); l'emoji surt volant del nom fins a la casella (`.metafly`)
  i la casella s'omple en arribar-hi (al Memory, que és una foto, la carta fa un contorn daurat). Llavors, sota la barra,
  una **targeta que no bloqueja** (es tanca sola als ~5 s o tocant-la): l'emoji, el nom i **una frase de qui és**
  (`desc:{QID:'…'}`, amb `desc_es`/`desc_en`; sense frase pròpia, la de la BD). `trobat` = etiqueta opcional a dalt.
  **Clicar una casella plena** torna a ensenyar la targeta de qui la va omplir (el nom es desa amb la troballa, `nm`).
  Es va descartar un popup: tallava la partida. I un daurat fix al nom: amb la targeta, sobrava.
  Es desa a `hb_caca_<id>` (`{t:[QIDs], fi:celebrat}`). La celebració espera que no hi hagi cap altre popup obert.
- **En completar-la** (24/12/2026): popup de celebració (`tit/txt/btn`) amb **confeti** i botó **Comparteix**
  (`compartir` + una fila d'emojis + `babilinia.com/joc.html`). Espera que no hi hagi cap popup, i si el resultat
  d'un joc se li posa a sobre (`obrePopup` el trepitja), torna a sortir quan el tanques, sense confeti.
- **Tots trobats** (els de `q`, no només `n`): l'arbre de la barra es torna **daurat** i surt una segona celebració
  amb l'arbre daurat (`tit_tots`, `txt_tots`, `compartir_tots`; `metaEst.tots`). Si coincideix amb la de `n`, només
  surt aquesta. El premi de la portada també és daurat fins a `premi_fins`.
- **Premi**: qui l'ha completada porta l'emoji al costat del títol de la portada fins a `premi_fins` (Nadal 2026:
  Reis), daurat si els va trobar tots, amb el globus `premi`. Lloc provisional: en Bernat decidirà on va.
  **Clicar-lo obre el record** (`metaRecord`): el títol de la celebració que va aconseguir, el dia (`dia`, desat en
  completar-la), els noms que va trobar per ordre (només els trobats: el total segueix secret) i Comparteix.
- **GA4** (decisió d'en Bernat, 24/12/2026): un sol event, en arribar a `n`: el **`joc_completat`** dels jocs, amb
  `joc:'metajoc'`, igual per a totes les caces (no són diàries ni cal distingir-les). No cal donar d'alta res.
  Ampliat el 24/12/2026 perquè el dashboard en faci una targeta com la dels jocs («Metajoc (caces)», a Analytics):
  `joc_vist` (en arrencar un dia de metajoc), `joc_iniciat` (la primera troballa), `joc_completat` (en arribar a `n`) i
  `joc_completat` amb `mode:'tots'` (els ha trobat tots: la targeta ho ensenya a part).
  Res més per troballa. La targeta només surt si hi ha dades.
- Amb `navigator.webdriver` (tests) no hi ha metajoc: la barra canviaria el layout dels tests.
- Els dies de metajoc la barra suma ~44px d'alçada: decidit que aquells dies l'scroll no importa.
- **Esdeveniments al metajoc (31/12/2026)**: un esdeveniment de la BD amb `wd:'Q…'` a `EVENTS` es pot fixar a l'**Abans o després** i a
  l'**Ordena** (entrada de gent fixada amb aquest QID, `by`/`dy` = l'any) i posar-lo a `q` del metajoc: el joc el troba pel `wd` (`cartesDeFixat`).
  Els altres jocs són de persones. El dashboard encara no sap fixar esdeveniments: l'entrada s'escriu a mà a `liveops.js`.

