# El dashboard — `_tools/`

Eina **local** per mantenir la base de dades i els calendaris dels jocs sense editar fitxers a
mà. No es publica mai: el desplegament esborra `_tools/` sencer abans de pujar el web.

```bash
python3 _tools/dash.py        # → http://127.0.0.1:7777
```

Només la biblioteca estàndard de Python. Ni dependències, ni entorn virtual, ni build.

| Fitxer | Què és |
|---|---|
| `dash.py` | El servidor: llegeix i escriu els fitxers del repo, parla amb Wikidata i fa `git commit` |
| `dashboard.html` | Tota la interfície en un fitxer, com la resta del projecte |
| `DASHBOARD.md` | Això |

## Què toca, i només què toca

Cada acció **committeja el seu fitxer i prou** (`git commit -- <fitxer>`). És a propòsit: si
tens alguna altra cosa a mig editar, un commit ampli se l'enduria pel mig.

| Acció | Escriu a |
|---|---|
| Afegir una persona | `db.js` |
| Actualitzar les descripcions des de Wikidata | `db.js` |
| Clavar un dia del «Personatge del dia» (`LIVEOPS.pd`) | `liveops.js` |
| Clavar un dia del «Contemporanis» (`LIVEOPS.con`) | `liveops.js` |
| Afegir, tancar, anotar o esborrar una entrada del backlog | `BACKLOG.md` |

⚠️ **La BD és `db.js`** (constant `DB_FILE`). Fins al 14 de novembre de 2026 vivia dins de
l'`index.html` i es copiava a `data.js`; `gen_data_js()` i `/api/db/regen` ja no existeixen.
Les línies que dona la diagnosi són línies de **`db.js`**.

## Les tres proteccions

Totes tres hi són perquè això escriu al repo i fa commits.

1. **Mateix origen.** `_same_origin()` rebutja qualsevol POST que no vingui de
   `127.0.0.1:7777` o `localhost:7777`. Sense això, qualsevol pàgina oberta al navegador
   podria fer-li fer coses mentre el tens engegat. Si no hi ha ni `Origin` ni `Referer`, es
   deixa passar: no ve d'un navegador (curl, un script).
2. **Només des de `main`.** Els POST que escriuen (`POST_QUE_ESCRIUEN`) es rebutgen amb un 409
   si no ets a la branca `BRANCA_BD`. El selector de branca de la interfície ho ensenya i
   bloqueja els botons. La BD i el backlog no s'editen des d'una branca de feina.
   **Excepció (8/12/2026)**: el que només escriu `liveops.js` (`POST_LIVEOPS`: gent fixada, Personatge del
   dia, avisos) també es deixa des de la branca `liveops` (`BRANQUES_LIVEOPS`), per provar la feina de liveops
   des del dashboard sense passar per `main`. Ho desat allà arriba a la gent quan la branca es fusiona.
3. **Els errors arriben a la pantalla.** `do_POST` embolcalla el despatxador i torna
   `{ok:false, msg:"El servidor ha petat: <Error>: <missatge>"}`. El traceback segueix anant al
   log, però el que importa és que el missatge es vegi: el dia que `_wd_year()` tornava tres
   valors en comptes de quatre, el dashboard només deia «error del servidor» i semblava que
   Wikidata hagués caigut.

`/api/push` i `/api/shutdown` no són a la llista: empènyer la branca on ets és legítim, i
aturar el servidor no escriu res.

## Omplir la BD des d'una conversa: `/omplir-bd` (29/11/2026)

A més del formulari, hi ha una skill del projecte (`.claude/skills/omplir-bd/SKILL.md`): en una sessió nova
de Claude Code, `/omplir-bd`, i proposa llistes numerades de candidats verificats (globals per defecte, o
d'una regió, època o tema). La skill només porta el flux de la conversa: **les regles viuen aquí** i als
altres documents, i la skill els llegeix. Un commit local per tanda, mai push.

### L'eina: `_tools/bd.py`

Línia d'ordres sobre les MATEIXES funcions d'aquest dashboard (`resolve_person`, `person_literal`…): una
persona entra exactament igual que pel formulari. Les ordres i els seus arguments, a la capçalera del
fitxer (`python3 _tools/bd.py -h`): `estat` (forats per època, categoria, gènere i regió), `llista`,
`verifica` (títol d'article → Q-id, anys, Viquipèdies, ja hi és?), `resol`, `afegeix` i `afegeix-events`
(els esdeveniments no tenen formulari). `--dry` ensenya el que escriuria. Fitxers de treball, fora del repo.

### Verificar un candidat (abans de proposar-lo)

El mètode és el del `CLAUDE.md` («Q-ids de Wikidata: verificar-los sempre»): pel **títol de l'article**
(`bd.py verifica --wiki ca|es`), amb **l'any esperat al costat** de cada nom. Fora: `JA A LA BD`,
`no és persona (P31≠Q5)` i sense data de naixement (les tres maneres de desaparèixer en silenci, també al
`CLAUDE.md`). Els anys aC de la consulta surten desplaçats 1: és normal.

### Global o local

Les regles del camp `regio` (què vol dir, valors `cat`/`es`, coincidència exacta, què passa als jocs) són a
`ESTRATEGIA.md` §6.2. **Ho decideix en Bernat**: es proposa, no es marca sol. Orientació per proposar:
global si es coneix fora (en general més de ~60 Viquipèdies i rellevant a l'estranger), local si fora d'aquí
no diu res; català conegut a tot Espanya, `cat,es`.

### Revisar el que torna Wikidata (abans d'afegir)

Errors trobats el 29/11/2026 en afegir 40 persones, i que tornaran a sortir:
- **Categories** (les vàlides i la regla d'«Art», al `CLAUDE.md`): segona categoria sobrera (Bécquer
  «pintura», Ochoa «literatura», Cajal «art», Rodoreda «pintura»), exploradors sense cap (posa `politics`,
  com Colom i Marco Polo), Hernán Cortés «literatura», l'Abat Oliba «literatura» (és `religion`).
- **Descripcions**: buides, amb dates al davant («(1744-1811) polític…»), que només repeteixen el nom i
  les dates, o amb errades («la Regne de Valéncia»). Curtes, en el to de les que ja hi ha.
- **Ids**: `resol` els fa massa llargs (`narcismonturioliestarr`); curts i llegibles (`monturiol`).
- **`imp`**: només si les Viquipèdies enganyen (un article massa general); `imp:55`.
- **Cap text nou sense que en Bernat el vegi**: descripcions escrites o canviades, a la llista abans d'afegir.

### Esdeveniments

No tenen formulari: s'escriuen a mà (`bd.py afegeix-events`). Camps: `id`, `name`, `name_es`, `year`,
`wiki`, `wiki_es`, `desc`, `desc_es` i, opcionals, `qid` (per treure'n les Viquipèdies), `imp` i `regio`.
- Els dos articles han d'existir (`verifica --wiki ca` i `--wiki es`). **Compte amb els homònims**:
  «El dos de mayo de 1808 en Madrid» és el quadre de Goya, no l'aixecament.
- Si l'únic article és general (la mort de Franco → l'article de Franco), `imp:55`.
- Descripció: una o dues frases, el fet i la conseqüència. P. ex.: «Barcelona cau després de catorze mesos
  de setge. La Nova Planta acaba amb les institucions catalanes. És l'origen de la Diada.»

### Paranys

- **Wikidata talla (429)** si se li demana massa de pressa: `bd.py` espera i reintenta; tandes de 15–20.
- Els apòstrofs han de ser tipogràfics (’): `bd.py` ja els converteix (veure el `CLAUDE.md`).
- El castellà (`name_es`, `desc_es`, `wiki_es`) i l'anglès (`name_en`, `desc_en`, `wiki_en`) són obligatoris (check
  del CI): `resol` els omple. Als esdeveniments els escrius tu (els tres idiomes).
- Tota alta porta **`alta:'AAAA-MM-DD'`** (el posen el formulari i `bd.py` sols): al cronograma surt al
  moment, però **als jocs no entra fins l'endemà**, perquè el repte del dia no canviï a mitja jornada.
  Corregir una entrada que JA hi és (dates, `approx`, `regio`) sí que el canvia: aquell push, a la nit.
- Només es toca `db.js`, i sempre a través de `bd.py`. Si alguna cosa no quadra, s'atura i es diu.

## Qui hi ha (4/12/2026)

Secció de **només lectura** de `PEOPLE`, just abans de l'editor: cerca per nom (català o castellà,
sense accents, també per id o Q-id), filtre de regió (Tots · Globals · Catalunya · Espanya) amb el
comptador a cada botó, i la llista amb anys i regió. Ve de `/api/people` (`people_state()`). Un
`regio:'cat,es'` compta a totes dues regions; «Globals» són els que no porten `regio`.

**La regió es pot canviar des d'aquí**: cada fila té dos botons, CAT i ESP. Els canvis queden pendents
(fila groga i una barra groga sobre la llista, «N canvis sense desar») fins a «Desa N canvis», que fa **un sol commit** de `db.js` (`/api/db/regio`,
`db_set_regio()`: només toca el camp `regio`; treure les dues el torna global). Amb canvis pendents, tancar o recarregar la pestanya avisa (`beforeunload`), i «Atura» també. ⚠️ Canviar la regió
d'algú que ja hi és altera el repte del dia de qui no l'ha jugat: push a les 00:10.

## Afegir una persona

Dos passos: **resoldre** i **afegir**.

`resolve_person(q)` accepta un enllaç de la Viquipèdia, un QID o un nom. Amb un nom, resol pel
**títol de l'article**, que és exacte — cercar per nom a Wikidata dona sorpreses (veure el
`CLAUDE.md`). Torna els camps per al formulari **i una llista d'avisos**.

Dues coses les calcula el servidor i no el formulari, a posta:

- **La categoria**, del `P106` (ocupació) de Wikidata via `CAT_BY_P106`.
  ⚠️ Hi ha **dos categoritzadors** al projecte i no es parlen: aquest, i `guessCats()` de
  l'`index.html`, que mira la **descripció** quan cerques algú des del cronograma. Una
  categoria nova vol **cinc llocs** — veure el `CLAUDE.md`.
- **El camp `approx`** (data aproximada / disputada), dels mateixos fets que ja alimenten els
  avisos. Es genera sol perquè si depengués de recordar-se'n quedaria a mitges, i el guard dels
  jocs cronològics (`APX_GAP`) seria fals.

- **El castellà** (22/11/2026): `_es_fields()` omple `name_es`, `desc_es` i `wiki_es` de Wikidata.
  Nom: `es` → `mul` → `en` → el català. Descripció: `es` → **`en`** (decisió d'en Bernat) → `''`.
  Article: `eswiki` → `enwiki` → `''`. El formulari els ensenya (es poden corregir) i avisa quan la
  descripció o l'article són els anglesos. `person_literal()` els escriu **sempre**, buits si cal: el
  check del CI «Contingut en castellà i anglès» els exigeix a totes les persones.
- **L'anglès** (29/11/2026): `_en_fields()`, igual però sense cap altre idioma de reserva: nom `en` → `mul` →
  el català; descripció i article, només anglesos (si no n'hi ha, `''` i un avís). Té el seu requadre al
  formulari. La revisió de la BD encara no compara els camps anglesos.

- **Importància i regió** (29/11/2026): `sitelinks` (en quantes Viquipèdies té article) s'omple sol i
  es pot corregir; és el que ordena «Mostra context» (veure `ESTRATEGIA.md` §6.1). **«Local de»** són dues
  caselles, *Catalunya* i *Espanya*, **buides per defecte**: només es marquen si la persona és rellevant
  NOMÉS allà (als jocs només hi sortirà per a aquella regió i a «Mostra context» ocuparà la plaça local, §6.2). El servidor no la
  marca mai sol: si la persona va néixer a la zona catalanoparlant o a Espanya (`_regions_of_places`,
  lloc de naixement P19 → P131*/P17), **avisa** al camp. `db_add_person` només accepta `cat`, `es` o
  totes dues (`REGIO_VALORS`). La revisió de la BD refresca `sitelinks` i no toca mai `regio`.

- **Nom curt** (8/12/2026): un camp per idioma (`curt`, `curt_es`, `curt_en`), **buit per defecte i a posta**.
  És el nom que surt a les caselles del Bingo («Cervantes»). No s'omple sol: cap regla l'encerta (veure
  `curt` a `CLAUDE.md`). Es posa en revisions periòdiques dels noms llargs, i només si cal.

`db_add_person()` torna a validar-ho tot pel seu compte (QID, id, anys, categories) i, després
d'escriure, comprova que l'array segueixi quadrant. No es refia del cos de la petició.

### Tags automàtics (3/12/2026)

El camp `tags` (Nobel, monarca, manera de morir, continent de naixement) **no surt al formulari**:
`db_add_person` el calcula de Wikidata en desar (`_tags_of`). La revisió el proposa com un camp més
(marcat), i `python3 _tools/bd.py tags` el refà per a tota la BD. Detall al `CLAUDE.md` (Dades).

### Revisar la BD (22/11/2026)

Abans era «Actualitza les descripcions» i només mirava la descripció catalana. Ara el botó
**«Revisa la BD»** (`/api/db/review`, `db_review()`) torna a resoldre **totes** les persones amb Q-id
**com si s'afegissin de nou**: fa servir `_person_fields()`, la mateixa funció que `resolve_person`,
així que proposa exactament el que hi posaria afegir-la avui. Compara camp per camp (nom, anys,
categories, gènere, `approx`, article i descripció en català i castellà) i **no escriu res**: ensenya
les diferències i en Bernat decideix.

- **Marcat** = s'aplica. **Desmarcat** = es descarta i es desa a **`_tools/revisio_ignora.json`**: no
  torna a sortir mentre Wikidata proposi **el mateix valor** (si en proposa un altre, sí).
- **Marcats d'entrada**: anys, gènere, article, descripcions i `approx`. **Desmarcats**: nom i
  categories, que solen ser decisions preses a mà («J.S. Bach», categories corregides). Els xips de
  dalt marquen o desmarquen tots els d'un camp.
- **No es proposa mai**: esborrar un camp que Wikidata no té (sense P570 no vol dir viu; sense
  descripció, la nostra és millor que res), ni un any amb precisió pitjor que l'any (Àtila 406 →
  1000 era una data de precisió de mil·lenni). Els enllaços es comparen normalitzats
  (`Sòcrates` = `S%C3%B2crates`).
- «Aplica i committeja» (`/api/db/review-apply`, `db_review_apply()`) escriu els marcats amb
  `_set_field()`, comprova que el recompte de `PEOPLE` quadri i que no hi hagi U+FFFD, desa la data
  a `DESC_SYNC` («Última revisió») i committeja `db.js` i `revisio_ignora.json`.
- La primera revisió (22/11/2026) proposava 212 canvis en 117 persones: 83 gèneres que no hi eren,
  73 categories (quasi tot soroll del P106), 21 descripcions en castellà amb els anys entre parèntesi
  que la migració no havia netejat, 12 articles reanomenats, 4 dates disputades i 3 anys.
- Mahavira surt com a error («no consta com a persona»): és a `PEOPLE` en local a posta (veure el
  `CLAUDE.md`, «Tres maneres que algú desaparegui d'una col·lecció»).

## Els calendaris dels jocs

**Una sola pestanya, «Contingut», pensada per DIES** (8/12/2026; es va dir «Gent fixada» unes hores, i abans el
Personatge del dia en tenia una de pròpia: `#personatgedia` i `#contemporanis` porten a `#contingut`). Esquerra: el calendari amb **tots els jocs alhora** (un punt
blanc per joc amb gent fixada, un punt blau si el dia té un aniversari rodó, una ratlla daurada a dalt si hi
ha un **avís**: per coordinar-los, l'avís surt a dalt de tot del dia obert i clicar-lo l'obre a Avisos). Dreta: el dia obert i res més: els seus
suggeriments de gent (aniversaris rodons, valen per a tots els jocs), un cercador i els **sis jocs en
files** amb la seva gent i el diagnòstic. Sota el calendari, la llista d'**aniversaris rodons** dels propers 12
mesos (10 files visibles, la resta amb scroll intern): clicar-ne un porta el calendari al seu mes i obre el dia amb la persona ja triada. Es tria una persona (suggeriment o cerca) un cop i es fa «+ Afegeix» als jocs
que es vulgui; la persona es queda triada. Al Contemporanis, l'estrella d'una persona la fa l'**eix** del dia (les 5 parelles contra ella;
`/api/conpinned/eix`, `ESTRATEGIA_JOC.md`). El PdD (màxim 1) escriu a `/api/pinned/*` i no té diagnòstic; la resta, a
`/api/conpinned/*`. El diagnòstic és un sol iframe del joc per dia, que pregunta el `tema` de cada joc. Els dies
passats no es toquen ni es poden desclavar.

**Dies internacionals** (8/12/2026): suggeriments **d'avís**, a la pestanya **Avisos** i no a Gent fixada (un dia
mundial és un tema, i el tema es comunica amb un avís; decisió d'en Bernat). `/api/dies` → `dies_state()`: Wikidata, «dia internacional» (Q2558684) amb data fixa (P837; els
mòbils queden fora) i article en **30 Viquipèdies o més** (`DIES_MIN_SL`): ~100 l'any. Cau d'una setmana a
`_tools/.dies_cache.json` (fora del repo); sense xarxa, el cau vell. Surten els dels propers 60 dies (`AV_DIES_N`), amb «✓ amb avís» si ja n'hi ha un que el cobreix; clicar-ne un
comença un avís nou amb les dates i l'id posats (el títol i el text, no: són la veu del producte). Errors de Wikidata es veuen tal qual (el Dia dels Drets Humans hi
té el 10 i l'11 de desembre).

| | Personatge del dia | Contemporanis |
|---|---|---|
| Llista a `liveops.js` | `pd` | `con` |
| Cada entrada porta | `{dia, regio?, qid, nota}` | `{dia, regio?, qid, name, by, dy, desc…}` |
| D'on surt la gent | Wikidata | la nostra BD |

**`liveops.js` (8/12/2026)**: abans eren `PD_PINNED` i `CON_PINNED` dins del `joc.html`. Ara és un fitxer a
part, script clàssic com `db.js` (`const LIVEOPS={pd:[…],con:[…]}`, una entrada per línia), i el dashboard
només toca aquest fitxer. Pensat per créixer: cada joc nou amb dies especials hi tindrà la seva llista.

**Regió**: cada calendari té un selector **Tothom / Catalunya / Espanya**. Un dia pot tenir un clavat de
Tothom i un per regió; **el de la regió guanya**, només per a qui juga des d'allà (`regioAra()` al PdD,
`regioJoc('con')` al Contemporanis: la regió surt de l'idioma, com tota la resta de contingut local). Mirant
una regió, els dies que només tenen el de Tothom surten amb vora terracota. La llista de sota els ensenya tots,
amb l'etiqueta CAT/ES; clicar-ne un posa el selector a la seva regió. La clau és **`(dia, regio)`**: treure el
de CAT no toca el de Tothom.

La diferència ve del joc, no del dashboard: «Contemporanis» arrenca de manera síncrona i no
parla amb Wikidata, així que el pin s'ha de portar els anys a sobre. El detall, a
`ESTRATEGIA_JOC.md`.

⚠️ Les entrades desen **text** dins de cometes simples (`name`/`desc` al `con`, `nota` al `pd`), i per això
passen per `_js_str()`: una «Joana
d'Arc» amb apòstrof recte deixaria el joc en blanc.

### Gent fixada (8/12/2026, liveops fase 3): la pestanya que abans era «Contemporanis»

Un selector de **joc** al costat del de regió: Contemporanis, Ordena, Abans o després, Memory, Bingo. Cada dia hi pots
**afegir gent d'un en un** fins al màxim del joc (`FIX_MAX` a `dash.py` i a `dashboard.html`: 10 · 5 · 5 · 5 · 9) i
treure'n amb la × (la × de la llista de sota els treu tots). La resta de la partida la fa l'algoritme. Llistes
`con`, `ord`, `ad`, `mem`, `bin` de `liveops.js`, totes amb la forma de `con` (+ `approx_on` i `tags`, que el Bingo
necessita si la persona no és a la BD). `/api/conpinned` torna totes, cada entrada amb el seu `joc`.

**Diagnòstic** (la franja verda o groga sota l'editor): el fa **el mateix joc**, no una còpia de l'algoritme.
`conDiag()` carrega `/web/joc.html?dia=…` (mode prova) en un iframe amagat i en crida el ganxo (`__CON.tema`,
`__ORD.tema`, `__AD.tema`, `__BINGO.tema`, `__MEM.tema()`, aquest asíncron perquè va a Wikidata). Diu quants
n'hi caben i, si en queda algú fora, qui i per què. Mai bloqueja: el joc **no peta**, en descarta els mínims i
les places les omple l'algoritme (regles a `ESTRATEGIA_JOC.md`, «Gent fixada»).

⚠️ Es rebutja qui no tingui any de naixement (menys al Memory), perquè el joc no en pot
preguntar res. Es talla al navegador i **també** al servidor, perquè la comprovació no depengui
del formulari.

### Aniversaris rodons

Llista qui de la BD fa un múltiple de **25 anys** (`ANNIV_ROUND`) de naixement o de mort durant
els propers **365 dies** (`ANNIV_WINDOW`). Clicar-ne un obre aquell dia amb la persona ja
carregada.

⚠️ **Són suggeriments, no res més.** `anniv_state()` no escriu enlloc, i clicar un aniversari
només deixa la feina feta: res queda clavat fins que prems el botó. Si aquell dia ja té algú
clavat, el suggeriment **no el trepitja**.

⚠️ Els homenatges del **Contemporanis** porten nom i descripció a dins (no van a Wikidata en temps real):
`_lo_con_line()` hi escriu també `name_es`, `desc_es`, `name_en` i `desc_en` (de `resolve_person`, la mateixa norma
que a `PEOPLE`), i el check del CI «Contingut en castellà i anglès» els exigeix.

## Avisos (8/12/2026, liveops fase 2)

Pestanya «Avisos»: el popup dels jocs, entre dues dates. Escriu la llista `avisos` de `liveops.js` (una entrada
per `id`; l'id no es canvia un cop desat, que és com el joc recorda qui ja l'ha vist). Regles al joc: veure
`ESTRATEGIA_JOC.md` («Avisos des del dashboard»). Un avís sense títol i text en un idioma no surt en aquell idioma.

- **«On surt»** (23/12/2026): la portada dels jocs, o **dins d'un joc** (camp `joc`): llavors surt en entrar en aquell
  joc fins que l'has jugat, el botó només el tanca i «El botó porta a» es desactiva. Previsualitza l'obre dins del joc.
- **Salts de línia** al text (23/12/2026): es desen com a `\n` i el joc els pinta com a `<br>` (el títol, d'una línia).
  Dins d'un joc, el botó s'omple sol amb «Juga» / «Juega» / «Play» (es pot canviar).
- **Conflicte** (23/12/2026): si ja hi ha un altre avís al mateix lloc («On surt»), amb dates i regió que se solapen,
  abans de desar surt un avís amb «Segueix editant / Sobreescriu (esborra l'altre) / Descarta aquest». Al joc només
  en surt un. Botó per defecte al Personatge del dia: «Descobreix / Descubre / Discover».
- `avis_set()` ho valida tot (id, dates, regió, destí, títol+text per idioma, botó si porta a algun lloc, llargades)
  i guarda el text pla per `_js_str()`; el joc l'escapa sencer.
- **Previsualitza** (CA · ES · EN) obre `/web/joc.html?avis=<id>&lang=xx`: el dashboard serveix el web **tal com
  és al disc** sota `/web/` (només lectura, res que comenci per `_` o `.`, ni `tests/`), així es veu el
  `liveops.js` local abans del push. Cal haver **desat** l'avís abans.
- Com tots els canvis de `liveops.js`, arriba a la gent quan es fa **push**.

**Previsualitzar un dia** (8/12/2026): a l'editor d'un dia del Personatge del dia o del Contemporanis, «Previsualitza:
CA · ES · EN» obre `/web/joc.html?dia=<dia>&lang=xx#/<joc>`, el mode prova del joc (`ESTRATEGIA_JOC.md`): el joc tal
com sortirà aquell dia, amb el `liveops.js` del disc i sense desar res. Només funciona en local, i per tant des d'aquí.

## Estadístiques dels jocs: `gen_stats.py` (4/12/2026)

Genera `stats.json` (no és al repo: `.gitignore`) amb les partides acabades dels darrers 30 dies a GA
(des de `GA_DES_DE`), per joc i, al Memory, per mode: `n`, `mitjana` (encerts, o errors al Memory), `ratxa`
mitjana i `dist` (partides per nota). El llegeix `resStats()` de `joc.html` per a la frase del resultat.
- **Al CI**: pas «Estadistiques dels jocs» del job `build-pages`, a cada push i cada dia a les 03:30 UTC
  (`schedule` a `ci.yml`). Clau: secret **`GA_KEY_JSON`** (el JSON sencer de `~/.config/babilinia/ga-key.json`).
  Sense clau o si GA falla, torna a publicar el `stats.json` que ja hi ha a babilinia.com: no atura mai el web.
- **`dist`** ve de la dimensió personalitzada **`nota`** (paràmetre que `joc_completat` envia des del
  4/12/2026). Mentre no estigui registrada a GA (Administració → Definicions personalitzades → dimensió,
  abast Esdeveniment, paràmetre `nota`), `dist` és `null` i el joc només fa servir la mitjana.
- A mà: `python3 _tools/gen_stats.py --print` (no escriu res).

## Analytics

Pestanya de **només lectura** amb les xifres de Google Analytics (GA4 Data API). Tot surt d'un sol
`/api/ga`, que crida `overview()` de **`_tools/ga.py`**; les consultes es desen 5 minuts en memòria
perquè «Refresca» no les repeteixi. Es carrega **a part del boot** (Google tarda uns segons).

- **La clau** és d'un compte de servei (`dashboard@babilinia-dashboard.iam.gserviceaccount.com`,
  projecte de Google Cloud `babilinia-dashboard`, sense facturació) i viu a
  **`~/.config/babilinia/ga-key.json`**, fora del repo. Té permís de **lector** a la propietat
  `550219092`. Sense el fitxer, la pestanya ho diu i la resta del dashboard no se n'assabenta.
- **Sense dependències**: el JWT es signa amb l'`openssl` del sistema (Python estàndard no té RSA).
- **Les dades comencen el 19/11/2026** (`GA_DES_DE`): abans, el CI comptava com a ~1.000 usuaris al dia.
  Les gràfiques sempre tenen 30 columnes (`GA_FINESTRA` al JS, `overview(n=30)` al Python: han de coincidir).
- Els paràmetres dels events (`joc`, `encerts`, `errors`, `ratxa`, `nom`, `text`…) ja estan registrats
  com a dimensions i mètriques personalitzades a GA. **Un paràmetre nou no es pot consultar fins que el
  registres** (GA → Administrador → Definicions personalitzades), i només compta d'aquell dia endavant.
- ⚠️ Les cerques (`cerca_wikidata`) s'envien mentre escrius («Sh», «Sha»…): no serveixen per a un
  rànquing. Per això la llista és de **personatges afegits** (`personatge_afegit`, paràmetre `nom`).
- ⚠️ WhatsApp no passa origen: surt com a «Directe».
- **Idioma** (propietat d'usuari `idioma`, registrada) i **errors reportats** (`report_error`: `qid` + `camp`) des del
  29/11/2026. «Sense dada» = visites d'abans que s'enviés l'idioma. El `camp` només surt quan està registrat a GA;
  `camp` registrat el 29/11/2026. També des d'aquell dia: `pas` (a quin pas es tanca la guia, a «Guia de
  benvinguda») i `des_de` (si se salta al joc següent des de la barra o des del final, sota els jocs).

**Què hi ha**, de dalt a baix:

| Bloc | Què mostra |
|---|---|
| Visió global | Usuaris, avui, % recurrents, % mòbil · línia d'usuaris per dia (tots i recurrents) · d'on venen · dispositiu |
| Cronograma ↔ Jocs | Qui obre cada pàgina i qui passa de l'una a l'altra (pel `pageReferrer`) · línia del % que **obre** `joc.html` i del % que **comença** un joc (`joc_iniciat`): obrir no és jugar |
| Cronograma | Accions per dia · personatges afegits · guia (vista / tancada) |
| Jocs | **Una targeta per joc**, no un embut comú: cada joc té la seva idiosincràsia. Quatre xifres iguals a totes (jugadors, partides, % acaben, ratxa) + un extra propi a la capçalera (comodí, clics a la Viquipèdia, partides de prova del Bingo) + una línia de 30 dies amb **la mètrica que diu com de difícil va ser el repte del dia** (`JOC_METRICA` al JS) |

- **Bingo** (4/12/2026): les caselles plenes viatgen com a `encerts` (i `caselles`, que no està registrada), així la
  mitjana surt igual que als altres. Les partides del **mode prova** queden fora de les mitjanes i es compten a part.
  La primera partida (abans d'enviar `encerts`) compta com a 0 a la mitjana d'aquell dia.
- **Gràfiques**: `gaLinia()` (línies) i `gaBarres()` (barres), sempre de 30 columnes. Les línies són un SVG
  estirat amb `non-scaling-stroke` i els punts són HTML (no es deformen). Un dia sense dada (`null`) **talla**
  la línia; el darrer tram (avui, a mig fer) va **puntejat**.
- ⚠️ A la gràfica de línies, la columna **no** pot fer de capa (`z-index`): el seu hover tapava les línies.
  Ordre: guia vertical (1) < línies (2) < punts (3).
- ⚠️ «Acaben» pot passar del 100% (més usuaris amb `joc_completat` que amb `joc_iniciat`): es talla a 100.
- Pendent: la gràfica del **Personatge del dia** (a la seva pestanya, amb el nom reconstruït per data) i un
  event per **pas de la guia** (avui només sabem que 23 l'han vista i ningú l'ha tancada).

## Mode demo

Si el servidor no respon, la interfície es pinta igual amb les dades de `DEMO` i un avís a
dalt. Serveix per poder obrir `dashboard.html` sol i veure com queda sense arrencar res.

⚠️ Si afegeixes una secció nova que llegeixi una ruta nova, posa-li la seva clau a `DEMO` o el
mode demo petarà.

## Paranys

- **`[hidden]{display:none!important}`.** L'atribut `hidden` és una regla de baixa
  especificitat i qualsevol `display:` d'una classe li passa per davant. Va passar aquí i a
  l'`index.html`: caixes que no s'amagaven mai. Ja hi és als dos fitxers; si en comences un de
  nou, posa-l'hi de sortida.
- **El calendari sempre al dia 1.** `calCursor.setDate(1)`: amb el dia real, `setMonth()`
  desborda als mesos curts i des del 31 d'agost «mes següent» se salta el setembre. Va passar
  de debò, amb un homenatge clavat un mes més tard.
- **Hi ha dos calendaris i són codi duplicat** (~120 línies). No s'han unificat a posta: quan
  es va fer el segon, refactoritzar el primer —que ja es feia servir cada dia— dins del mateix
  canvi hauria estat escalar sense validar. **Quan n'hi hagi un tercer, toca extreure'n un
  component compartit.** Mentrestant: si toques el calendari d'un, mira l'altre.
- **El CI no toca `dash.py`.** Cap test ni cap check hi entra, així que un error aquí no
  l'atrapa ningú fins que el fas servir. És el que va deixar passar mesos el `_wd_year()` que
  petava amb qualsevol persona viva.
