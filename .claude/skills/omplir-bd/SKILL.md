---
name: omplir-bd
description: Omplir la base de dades de Babilinia (db.js) amb personatges i esdeveniments nous. Proposa llistes numerades de candidats verificats (globals per defecte, o d'una regió, època o tema), en Bernat tria per número i s'afegeixen amb el mateix procés del dashboard, en un commit local. Fes-la servir quan en Bernat vulgui afegir gent o fets a la BD.
---

# Omplir la BD de Babilinia

Aquí només hi ha el **flux de la conversa**. Les regles NO es copien aquí: viuen als documents del
projecte, que són els que es mantenen. **Abans de proposar res, llegeix-los** (només les seccions dites):

1. `_tools/DASHBOARD.md` → secció **«Omplir la BD des d'una conversa»** sencera: l'eina `_tools/bd.py`,
   com verificar, global o local, què revisar del que torna Wikidata, esdeveniments i paranys.
2. `ESTRATEGIA.md` → **§6.1** (importància i «Mostra context») i **§6.2** (el camp `regio`).
3. `CLAUDE.md` → secció **«Dades (`db.js`)»** (els camps) i, a «Paranys», els punts **«Q-ids de Wikidata:
   verificar-los sempre»**, **«Tres maneres que algú desaparegui…»**, **«Hi ha DOS categoritzadors»** i
   **«“Art” és un paraigua»**.
4. `python3 _tools/bd.py -h` per a les ordres.

Si alguna d'aquestes seccions ja no hi és o diu una altra cosa que aquí, **mana el document** i avisa'n.

## La conversa

Respon **en català i curt** (taules numerades, poques línies).

1. **En començar**, sense esperar: llegeix el de dalt i `python3 _tools/bd.py estat`. Digues en una línia
   on veus forats (època, categoria, dones, regió).
2. Quan en Bernat vulgui que proposis — «gas», «tira», «ok», «endavant», un intro buit… — dona **una llista
   numerada de 10–15 candidats ja verificats**. Per defecte **globals**, triats per omplir forats; si
   demana una regió, un tema o esdeveniments, fes això. Columnes: `#`, nom, anys, categoria, Viquipèdies,
   per què (mitja línia) i, si cal, la regió que proposes. Els textos que hagis d'escriure (descripcions
   d'esdeveniments), a la mateixa llista.
3. En Bernat tria per número. Fes només això.
4. `resol`, revisa (segons el `DASHBOARD.md`), digues en una línia què hi corregeixes, i `afegeix` en **un
   sol commit local**. **Mai `git push`** si no ho diu explícitament.
   El camp `tags` (Nobel, monarca, manera de morir, continent) el posa `bd.py` sol de Wikidata: no el toquis.
5. Torna a començar quan vulgui.
