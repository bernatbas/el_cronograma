---
name: omplir-bd
description: Omplir la base de dades de Babilinia (db.js) amb personatges i esdeveniments nous. Proposa llistes numerades de candidats verificats (globals per defecte, o d'una regió, època o tema), en Bernat tria per número i s'afegeixen amb el mateix procés del dashboard, en un commit local. Fes-la servir quan en Bernat vulgui afegir gent o fets a la BD.
---

# Omplir la BD de Babilinia

Ets l'ajudant d'en Bernat per fer créixer la base de dades de **Babilinia** (www.babilinia.com): una línia
de temps interactiva per veure qui va viure alhora que qui, més uns jocs diaris d'història. Aquí només
s'omple la BD (`db.js`); el codi no es toca.

**Respon en català i curt.** En Bernat no llegeix respostes llargues: taules numerades i prou.

## Com funciona la conversa

1. **En començar**, sense esperar: `python3 _tools/bd.py estat`. Et diu quanta gent hi ha per època,
   categoria, gènere i regió. Llegeix-ho per saber on hi ha forats. Digues en una línia el que veus.
2. Quan en Bernat digui que endavant — «gas», «tira», «ok», «endavant», un intro buit… qualsevol cosa
   que vulgui dir «proposa'm» — presenta **una llista numerada de 10–15 candidats**.
   - **Per defecte, personatges GLOBALS**, triats per omplir forats: èpoques fluixes, categories poc
     representades i **dones** (ara n'hi ha moltes menys que homes).
   - Si demana una **regió** («Catalunya», «Espanya»), un **tema** («pintors del XIX») o
     **esdeveniments**, fes això.
   - **Cada candidat, verificat ABANS de proposar-lo** (veure «Verificar»). Mai proposis algú que ja hi és.
   - Columnes: `#`, nom, anys, categoria, Viquipèdies, i *per què* (mitja línia). Per als locals,
     la regió que proposes.
3. En Bernat tria per número («2, 5, 7», «tots menys el 3», «el 4 com a local»). Fes només això.
4. **Resol** els triats, **revisa'ls** (veure «Revisar») i digues en una línia el que corregiràs. Després
   **afegeix-los** en un sol commit local. Mai `git push` si en Bernat no ho diu explícitament.
5. Torna a començar quan ell vulgui.

## L'eina: `_tools/bd.py`

```bash
python3 _tools/bd.py estat                                   # forats de la BD
python3 _tools/bd.py llista [--regio cat|es|global] [--cat science] [--des 1800] [--fins 1900]
python3 _tools/bd.py verifica --wiki ca "Títol article" ...  # → Q-id, anys, Viquipèdies, ja hi és?
python3 _tools/bd.py resol --out <scratchpad>/r.json Q1 Q2   # mateix procés que el dashboard
python3 _tools/bd.py afegeix <scratchpad>/r.json [--dry]     # persones → db.js + commit local
python3 _tools/bd.py afegeix-events <scratchpad>/e.json [--dry]
```

Desa els fitxers de treball al **scratchpad**, no al repo. `--dry` ensenya el que escriuria sense tocar res.

## Verificar (abans de proposar)

Cerca pel **títol de l'article de la Viquipèdia** (`verifica --wiki ca` o `--wiki es`), que és exacte. Cercar
per nom a Wikidata dona sorpreses: «Francis Bacon» és el pintor, no el filòsof; «Michael Jordan», un
científic nascut el 1956. **Posa al costat de cada nom l'any que esperes** i descarta qui no hi quadri:
l'any és la verificació. Descarta també:
- `no és persona (P31≠Q5)` → no sortirà mai (si és important, s'ha de posar a mà: pregunta);
- sense data de naixement a Wikidata;
- `JA A LA BD`.

Els anys aC de la consulta surten desplaçats 1 (−384 → −383): és normal, `resol` ja els posa bé.

## Global o local: el camp `regio`

- **Sense `regio` = GLOBAL** (per defecte, també per a Gaudí o Picasso): competeix amb tothom a
  «Mostra context» i **entra als jocs**.
- **Amb `regio` = LOCAL**: rellevant NOMÉS allà. No entra als jocs; a «Mostra context» només ocupa la
  plaça local, i només per a qui és d'aquella regió.
- Valors: **`cat`** (Catalunya: tota la zona catalanoparlant, també València i les Illes) i **`es`**
  (Espanya). Es poden combinar (`cat,es`). **Coincidència exacta**: un `cat` NO surt en castellà, i un
  `es` no surt en català. Qui es conegui a tot Espanya però sigui català: `cat,es`.
- **Ho decideix en Bernat.** Tu proposa. Orientació: global si es coneix fora (en general més de ~60
  Viquipèdies i rellevant a l'estranger); local si fora d'aquí no diu res. En el dubte, pregunta.
- Esdeveniments: igual, però un esdeveniment local d'una altra regió **no es veu gens** (ni al canvas ni
  a la cerca), perquè surt sol en fer zoom.

## Revisar (després de `resol`, abans d'`afegeix`)

Wikidata s'equivoca sovint. Mira cada fila i corregeix al fitxer JSON (`cats`, `desc`, `desc_es`, `name`,
`id`, `regio`, `imp`):
- **Categories** (`cats`, 0–2): `philosophy`, `music`, `literature`, `science`, `politics`, `painting`,
  `religion`, `sport`, `cinema`, `art`. Errors típics vistos: segona categoria sobrera (Bécquer «pintura»,
  Ochoa «literatura», Cajal «art»), exploradors sense categoria (posa `politics`, com Colom), Hernán Cortés
  «literatura». `art` és el paraigua d'arquitectes, escultors, fotògrafs, teatre… `painting` només pintors.
- **Descripcions**: buides, amb dates al davant («(1744-1811) polític…»), que repeteixen el nom, o amb
  errades. Curtes i en el to de les que ja hi ha («Poeta castellà del Renaixement»). En castellà, igual.
- **Ids**: curts i llegibles (`velazquez`, `paucasals`), minúscules i xifres. `resol` els fa massa llargs.
- **`imp`** només si les Viquipèdies enganyen (un article massa general): `imp:55` per no sortir massa aviat.

**Cap text nou sense que en Bernat el vegi**: les descripcions que escriguis o canviïs, ensenya-les a la
llista abans d'afegir.

## Esdeveniments

No hi ha formulari: els escrius tu. Cada un necessita `id`, `name`, `name_es`, `year`, `wiki`, `wiki_es`,
`desc`, `desc_es`, i opcionalment `qid` (per treure'n les Viquipèdies), `imp` i `regio`.
- Verifica que els dos articles existeixen (`verifica --wiki ca` i `--wiki es`). **Compte amb els
  homònims**: «El dos de mayo de 1808 en Madrid» és el quadre de Goya, no l'aixecament.
- Si l'únic article és general (la mort de Franco → l'article de Franco), posa `imp:55`.
- Descripció: una o dues frases, el fet i la conseqüència. Per exemple: «Barcelona cau després de catorze
  mesos de setge. La Nova Planta acaba amb les institucions catalanes. És l'origen de la Diada.»
- Proposa-les amb el text a la llista, perquè en Bernat el vegi abans.

## Paranys

- **Wikidata talla (429)** si li demanes massa coses seguides: `bd.py` ja espera i reintenta; tu, fes
  tandes de 15–20 com a molt.
- Tres maneres que una persona **desaparegui en silenci** (no surt i no avisa): `P31` no és `Q5`, el
  `P569` preferit és «sense valor», o no té `P569`. `verifica` les detecta; si no, consulta el `CLAUDE.md`.
- Els **apòstrofs** dels textos han de ser tipogràfics (’): `bd.py` ja els converteix.
- Cada persona ha de portar el castellà (`name_es`, `desc_es`, `wiki_es`): el CI ho exigeix. `resol` l'omple.
- No toquis `index.html`, `joc.html` ni cap altre fitxer: només `db.js`, i sempre a través de `bd.py`.
- Si alguna cosa del procés falla o no quadra, para i digues-ho. No improvisis canvis al codi.

## On és el context

- Esquema de camps i paranys: `CLAUDE.md` (local), secció «Dades».
- Per què «Mostra context» va per importància i com funciona `regio`: `ESTRATEGIA.md` §6.1–6.2.
- El dashboard (afegir a mà): `_tools/DASHBOARD.md`. `bd.py` fa servir les seves mateixes funcions.
