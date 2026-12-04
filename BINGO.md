# Bingo de la història — catàleg de categories (esborrany)

## Implementació (3/12/2026) — com provar-ho

Mòdul `Bingo` a `joc.html` (`#/bingo`). Textos (claus `bin_*`, `t_bingo`): donats per bons de moment (4/12/2026), es poden retocar més endavant. Tests: `smoke.spec.js` («Bingo»: jugar fins al final i canviar d’idioma a mitja partida), i el Bingo també és a `noscroll`, `botons` i `i18n`. Enllaç curt: `jocs/bingo/` (i `es/`, `en/`), de `_tools/gen_compartir.py`.

- Local: `http://127.0.0.1:7654/.claude/worktrees/jocs-nous/joc.html#/bingo` (en català: el castellà i l'anglès
  reescriuen l'adreça a `/es/`, `/en/`, que localment no existeixen en recarregar).
- **Mode prova** (no desa res, botó «Torna a començar» al final): `?bingo=facil` · `?bingo=dificil` ·
  claus soltes `?bingo=deck:30,traps:1,minCell:4,fame:90` · un altre dia `?bingo_dia=2026-12-25`.
- Consola: `__BINGO.sim(365)`, `__BINGO.sim(365,'dificil')`, `__BINGO.gen('2026-12-25')`.
- Paràmetres a `BINGO_CFG`: `deck` (cartes), `traps` (no encaixen enlloc), `minCell` (cartes mínimes per casella),
  `minYes`/`maxYes` (quines categories poden sortir), `fame` (sitelinks mínims), `overlap`, `maxFam`, `pes`.

Simulació de 365 dies (jugador que ho sap tot; «ingenu» posa cada carta a qualsevol casella bona, «espavilat» a la
que menys cartes futures poden omplir). **Cap dia sense bingo** als tres nivells:

| | baralla | acaba (ingenu) | acaba (espavilat) |
|---|--:|--:|--:|
| fàcil | 32 | 100% | 100% |
| normal | 26 | 93% | 100% |
| difícil | 22 | 61% | 95% |

**4/12/2026 — validació en 3×3** (decisió d'en Bernat: més curt i amb més soroll). Per defecte `mida:3, deck:20,
traps:6` (9 de la solució + 5 reforços + 6 que no van enlloc). El 4×4 d'abans: `?bingo=gran`. Simulació de 200 dies:

| | baralla | paranys reals | encaixos/carta | millor comodí (mitjana) | acaba ingenu | acaba espavilat |
|---|--:|--:|--:|--:|--:|--:|
| 3×3 | 20 | 5,8 | 1,45 | 3,6 de 9 | 95% | 100% |
| 4×4 | 26 | 2,0 | 2,55 | 4,9 de 16 | 93% | 100% |

Al 4×4 no surten els 3 paranys que demana: amb 16 caselles gairebé tothom encaixa en alguna.

Diferències amb l'esborrany de sota: «Era viu» ara és un **període** («Va viure la Segona Guerra Mundial, 1939–1945»:
viu en algun moment); s'hi han afegit les categories de `tags` (Nobel, monarca, continent de naixement, mort violenta).

Branca `jocs-nous`. Pas 1: quines caselles es poden fer amb les dades que ja tenim, i quanta gent hi encaixa.
**Els textos de les caselles són provisionals**: els decideix en Bernat.

Pool: **176 persones globals** (197 amb les locals catalanes). Fora: qui no té Q-id (en Bernat).
Esdeveniments no inclosos (el Bingo és de personatges).

## Regla sí / no / dubte

Cada persona, per a cada casella, és **sí**, **no** o **dubte**. Un «dubte» **mai** surt en aquella casella
(ni com a resposta bona ni com a parany). Mateixa regla que el «Contemporanis?»:

- **Data dubtosa** (`approx`, només la punta que digui `approx_on`) a menys de **60 anys** d'un límit → dubte.
- **Any de frontera exacte** (va néixer l'any del fet, coincideixen just un any) → dubte.
- **Edat a ±1 any** del llindar → dubte (no sabem el mes).
- **Vius**: «va morir al…» és no; «va viure més de 80» només si ja els ha fet.

## Es poden fer servir (12 o més)

| Família | Casella (text provisional) | Sí | Dubte | Sí amb locals (ca) |
|---|---|--:|--:|--:|
| Àmbit | Filosofia | 30 | 0 | 32 |
| Àmbit | Música | 20 | 0 | 22 |
| Àmbit | Literatura | 22 | 0 | 30 |
| Àmbit | Ciència | 37 | 0 | 41 |
| Àmbit | Política | 48 | 0 | 54 |
| Àmbit | Pintura | 13 | 0 | 13 |
| Persona | Dona | 31 | 1 | 33 |
| Néixer a l’època | Va néixer: Antiguitat (abans del 476) | 27 | 0 | 27 |
| Morir a l’època | Va morir: Antiguitat (abans del 476) | 27 | 0 | 27 |
| Néixer a l’època | Va néixer: Edat Mitjana (476–1491) | 21 | 2 | 28 |
| Morir a l’època | Va morir: Edat Mitjana (476–1491) | 13 | 0 | 20 |
| Néixer a l’època | Va néixer: Edat Moderna (1492–1788) | 43 | 2 | 45 |
| Morir a l’època | Va morir: Edat Moderna (1492–1788) | 33 | 0 | 35 |
| Néixer a l’època | Va néixer: Edat Contemporània (des del 1789) | 83 | 0 | 95 |
| Morir a l’època | Va morir: Edat Contemporània (des del 1789) | 94 | 0 | 105 |
| Néixer a l’època | Va néixer aC | 20 | 3 | 20 |
| Morir al segle | Va morir al segle XVI (1501–1600) | 13 | 0 | 13 |
| Néixer al segle | Va néixer al segle XVIII (1701–1800) | 23 | 1 | 23 |
| Morir al segle | Va morir al segle XVIII (1701–1800) | 17 | 0 | 18 |
| Néixer al segle | Va néixer al segle XIX (1801–1900) | 44 | 0 | 51 |
| Morir al segle | Va morir al segle XIX (1801–1900) | 26 | 0 | 28 |
| Néixer al segle | Va néixer al segle XX (1901–2000) | 39 | 0 | 43 |
| Morir al segle | Va morir al segle XX (1901–2000) | 50 | 0 | 57 |
| Edat | Va morir abans dels 40 anys | 16 | 27 | 16 |
| Edat | Va morir abans dels 50 anys | 35 | 24 | 35 |
| Edat | Va viure més de 80 anys | 30 | 30 | 34 |
| Viu durant un fet | Era viu: Revolució Francesa (1789) | 20 | 0 | 20 |
| Viu durant un fet | Era viu: Primera Guerra Mundial (1914) | 33 | 0 | 38 |
| Viu durant un fet | Era viu: Segona Guerra Mundial (1939) | 39 | 2 | 46 |
| Viu durant un fet | Era viu: arribada a la Lluna (1969) | 33 | 0 | 38 |
| Viu durant un fet | Era viu: any 2000 | 19 | 0 | 21 |
| Contemporani de | Coincideix en vida amb Isaac Newton | 14 | 2 | 15 |
| Contemporani de | Coincideix en vida amb Mozart | 23 | 1 | 23 |
| Contemporani de | Coincideix en vida amb Napoleó Bonaparte | 33 | 2 | 35 |
| Contemporani de | Coincideix en vida amb Charles Darwin | 45 | 3 | 51 |
| Contemporani de | Coincideix en vida amb Albert Einstein | 70 | 1 | 80 |
| Contemporani de | Coincideix en vida amb Pablo Picasso | 74 | 2 | 84 |
| Contemporani de | Coincideix en vida amb Karl Marx | 46 | 3 | 53 |
| Contemporani de | Coincideix en vida amb Mahatma Gandhi | 70 | 2 | 81 |

## Van justes (7–11): només amb cartes de reforç o si la BD creix

| Família | Casella (text provisional) | Sí | Dubte | Sí amb locals (ca) |
|---|---|--:|--:|--:|
| Àmbit | Religió | 7 | 0 | 9 |
| Àmbit | Esport | 8 | 0 | 9 |
| Àmbit | Cinema | 7 | 0 | 7 |
| Persona | Encara viu | 9 | 0 | 10 |
| Col·lecció | Premi Nobel | 7 | 0 | 7 |
| Col·lecció | Calb il·lustre | 7 | 0 | 8 |
| Col·lecció | Grandes Maricas | 8 | 0 | 8 |
| Néixer al segle | Va néixer al segle XV (1401–1500) | 10 | 2 | 10 |
| Néixer al segle | Va néixer al segle XVI (1501–1600) | 10 | 3 | 11 |
| Néixer al segle | Va néixer al segle XVII (1601–1700) | 8 | 1 | 9 |
| Morir al segle | Va morir al segle XVII (1601–1700) | 11 | 0 | 12 |
| Morir al segle | Va morir al segle XXI (2001–2100) | 10 | 0 | 12 |
| Viu durant un fet | Era viu: arribada de Colom a Amèrica (1492) | 8 | 2 | 8 |
| Contemporani de | Coincideix en vida amb William Shakespeare | 10 | 5 | 11 |

## No hi ha prou gent (menys de 7)

| Família | Casella (text provisional) | Sí | Dubte | Sí amb locals (ca) |
|---|---|--:|--:|--:|
| Àmbit | Art | 3 | 0 | 4 |
| Col·lecció | La Il·lustració | 5 | 0 | 5 |
| Néixer al segle | Va néixer al segle VI aC (-600–-501) | 1 | 5 | 1 |
| Morir al segle | Va morir al segle VI aC (-600–-501) | 0 | 6 | 0 |
| Néixer al segle | Va néixer al segle V aC (-500–-401) | 1 | 2 | 1 |
| Morir al segle | Va morir al segle V aC (-500–-401) | 1 | 5 | 1 |
| Néixer al segle | Va néixer al segle IV aC (-400–-301) | 3 | 3 | 3 |
| Morir al segle | Va morir al segle IV aC (-400–-301) | 4 | 1 | 4 |
| Néixer al segle | Va néixer al segle III aC (-300–-201) | 1 | 1 | 1 |
| Morir al segle | Va morir al segle III aC (-300–-201) | 3 | 1 | 3 |
| Néixer al segle | Va néixer al segle II aC (-200–-101) | 0 | 0 | 0 |
| Morir al segle | Va morir al segle II aC (-200–-101) | 0 | 0 | 0 |
| Néixer al segle | Va néixer al segle I aC (-100–-1) | 2 | 3 | 2 |
| Morir al segle | Va morir al segle I aC (-100–-1) | 2 | 1 | 2 |
| Néixer al segle | Va néixer al segle I (1–100) | 2 | 3 | 2 |
| Morir al segle | Va morir al segle I (1–100) | 2 | 3 | 2 |
| Néixer al segle | Va néixer al segle II (101–200) | 1 | 0 | 1 |
| Morir al segle | Va morir al segle II (101–200) | 1 | 2 | 1 |
| Néixer al segle | Va néixer al segle III (201–300) | 0 | 0 | 0 |
| Morir al segle | Va morir al segle III (201–300) | 0 | 0 | 0 |
| Néixer al segle | Va néixer al segle IV (301–400) | 0 | 1 | 0 |
| Morir al segle | Va morir al segle IV (301–400) | 0 | 0 | 0 |
| Néixer al segle | Va néixer al segle V (401–500) | 0 | 1 | 0 |
| Morir al segle | Va morir al segle V (401–500) | 1 | 0 | 1 |
| Néixer al segle | Va néixer al segle VI (501–600) | 1 | 0 | 1 |
| Morir al segle | Va morir al segle VI (501–600) | 0 | 0 | 0 |
| Néixer al segle | Va néixer al segle VII (601–700) | 0 | 1 | 0 |
| Morir al segle | Va morir al segle VII (601–700) | 1 | 0 | 1 |
| Néixer al segle | Va néixer al segle VIII (701–800) | 0 | 2 | 0 |
| Morir al segle | Va morir al segle VIII (701–800) | 0 | 1 | 0 |
| Néixer al segle | Va néixer al segle IX (801–900) | 3 | 2 | 3 |
| Morir al segle | Va morir al segle IX (801–900) | 4 | 1 | 4 |
| Néixer al segle | Va néixer al segle X (901–1000) | 0 | 0 | 1 |
| Morir al segle | Va morir al segle X (901–1000) | 0 | 1 | 0 |
| Néixer al segle | Va néixer al segle XI (1001–1100) | 0 | 0 | 0 |
| Morir al segle | Va morir al segle XI (1001–1100) | 0 | 0 | 1 |
| Néixer al segle | Va néixer al segle XII (1101–1200) | 3 | 0 | 3 |
| Morir al segle | Va morir al segle XII (1101–1200) | 2 | 0 | 2 |
| Néixer al segle | Va néixer al segle XIII (1201–1300) | 2 | 0 | 4 |
| Morir al segle | Va morir al segle XIII (1201–1300) | 2 | 0 | 3 |
| Néixer al segle | Va néixer al segle XIV (1301–1400) | 1 | 0 | 3 |
| Morir al segle | Va morir al segle XIV (1301–1400) | 1 | 0 | 4 |
| Morir al segle | Va morir al segle XV (1401–1500) | 2 | 0 | 4 |
| Néixer al segle | Va néixer al segle XXI (2001–2100) | 0 | 0 | 1 |
| Edat | Va morir abans dels 30 anys | 2 | 19 | 2 |
| Edat | Va viure més de 90 anys | 3 | 34 | 4 |
| Viu durant un fet | Era viu: any 1 (naixement de Crist) | 0 | 3 | 0 |
| Viu durant un fet | Era viu: caiguda de Roma (476) | 0 | 0 | 0 |
| Viu durant un fet | Era viu: caiguda de Constantinoble (1453) | 4 | 2 | 5 |

## Qui cau en dubte (casos curts)

- **Dona**: Jane Goodall
- **Va néixer: Edat Mitjana (476–1491)**: Erasme de Rotterdam, Vasco da Gama
- **Va néixer: Edat Moderna (1492–1788)**: Erasme de Rotterdam, Vasco da Gama
- **Va néixer aC**: Jesús de Natzaret, Plutarc de Queronea, Sèneca
- **Va néixer al segle XVIII (1701–1800)**: Sor Juana Inés de la Cruz
- **Era viu: Segona Guerra Mundial (1939)**: Sigmund Freud, Howard Carter
- **Coincideix en vida amb Isaac Newton**: Isaac Newton, Sor Juana Inés de la Cruz
- **Coincideix en vida amb Mozart**: Mozart
- **Coincideix en vida amb Napoleó Bonaparte**: Napoleó Bonaparte, Fiódor Dostoievski
- **Coincideix en vida amb Charles Darwin**: Charles Darwin, Virginia Woolf, Emmy Noether
- **Coincideix en vida amb Albert Einstein**: Albert Einstein
- **Coincideix en vida amb Pablo Picasso**: Pablo Picasso, Fiódor Dostoievski
- **Coincideix en vida amb Karl Marx**: Karl Marx, Franz Kafka, Coco Chanel
- **Coincideix en vida amb Mahatma Gandhi**: Mahatma Gandhi, Rubén Blades

## Observacions

1. **Segles**: abans del XV gairebé no hi ha ningú per segle. Per a l'antiguitat i l'edat mitjana van millor
   les **èpoques** («Va néixer a l'Antiguitat (abans del 476)»), i per a l'edat moderna i contemporània, els segles.
2. **Edat**: les 25 persones amb data dubtosa queden fora de totes les caselles d'edat. Acceptable: hi ha prou gent igualment.
3. **Col·leccions** (Nobel, calbs…): la gent de la col·lecció ve de Wikidata i molts **no són a la BD**. «Premi Nobel» té 49
   a la col·lecció però 7 al pool. Si es vol, millor un camp propi (veure a sota).
4. **Caselles que es trepitgen**: «Va néixer al segle XX» i «Coincideix en vida amb Einstein» són gairebé la mateixa.
   El generador no les ha de posar juntes al mateix cartró (pas 4).
5. **Error de dades**: Jane Goodall no té `gender` (surt com a dubte a «Dona»).

## Dades que falten i donarien caselles bones

Totes es poden treure de Wikidata des del dashboard, com ja fem amb les dates:

| Camp | Propietat | Caselles |
|---|---|---|
| Continent (de la ciutadania) | P27 → continent | Europeu/a, Americà/na, Asiàtic/a, Africà/na |
| Manera de morir | P1196 | Va morir assassinat/da |
| Premis | P166 | Premi Nobel (sencer, no només la col·lecció) |
| Càrrec | P39 / P97 | Rei, reina o emperador |
