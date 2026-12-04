#!/usr/bin/env python3
"""
Estadistiques dels jocs per a la frase del popup de resultats (4/12/2026).

Llegeix de Google Analytics les partides acabades (`joc_completat`) dels darrers DIES dies i
escriu `stats.json` a l'arrel del repo. El joc (joc.html, `resStats`) el llegeix i, si les
dades ho permeten, ensenya UNA frase positiva sota el marcador. Si no n'hi ha prou, res.

Corre cada dia al CI (ci.yml, job build-pages, amb el secret GA_KEY_JSON) just abans de
publicar: el fitxer NO es committeja, es genera a cada publicacio. Si GA falla, es torna a
publicar el que ja hi havia a babilinia.com/stats.json; si tampoc hi es, un fitxer buit.
El script no falla mai (sortida 0): unes estadistiques no han d'aturar la publicacio del web.

Local:  python3 _tools/gen_stats.py           (fa servir la clau del dashboard)
        python3 _tools/gen_stats.py --print   (ensenya el JSON i no escriu res)

Format (per joc; el Memory es parteix per modes, «memory:easy» i «memory:hard»):
  {"gen":"2026-12-04", "des_de":"2026-11-19", "dies":30,
   "jocs":{"ordena":{"n":71, "mitjana":3.0, "ratxa":3.1, "dist":{"0":2,"1":5,...}|null}}}
`dist` = partides per nota. Ve de la dimensio personalitzada `nota` de GA, que s'envia des
del 4/12/2026: fins que no estigui registrada a GA (o no hi hagi dades) es null, i el joc
nomes fa servir la mitjana. Doc a DASHBOARD.md, seccio «Estadistiques dels jocs».
"""

import json
import os
import sys
import tempfile
import urllib.request
from datetime import date, timedelta

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import ga  # noqa: E402

DIES = 30
SORTIDA = os.path.join(os.path.dirname(AQUI), "stats.json")
PUBLICAT = "https://www.babilinia.com/stats.json"
# Quin numero es la nota de cada joc (el mateix que el marcador del resultat) i si mes es millor.
NOTA = {"abansdespres": "encerts", "ordena": "encerts", "contemporanis": "encerts", "memory": "errors",
        "bingo": None}   # Bingo: caselles plenes, que no es metrica a GA: la mitjana surt de `dist`
# ⚠️ Bingo: si canvia la mida del cartró (cfg.mida a joc.html), durant 30 dies es barregen notes de 9 i 16.


def _r1(x):
    return None if x is None else round(float(x), 1)


def calcula():
    avui = date.today()
    des_de = max(date.fromisoformat(ga.GA_DES_DE), avui - timedelta(days=DIES)).isoformat()
    fil = ga.i_(ga.igual("eventName", "joc_completat"), ga.en_llista("customEvent:joc", list(NOTA)))
    files = ga.report(["customEvent:joc", "customEvent:mode"],
                      ["eventCount", "averageCustomEvent:encerts", "averageCustomEvent:errors",
                       "averageCustomEvent:ratxa"], des_de, "today", filtre=fil)
    jocs = {}
    for r in files:
        joc, mode = r["customEvent:joc"], r["customEvent:mode"]
        if mode == "prova":
            continue
        clau = joc + ":" + mode if joc == "memory" else joc
        jocs[clau] = {"n": r["eventCount"],
                      "mitjana": _r1(r["averageCustomEvent:" + NOTA[joc]]) if NOTA[joc] else None,
                      "ratxa": _r1(r["averageCustomEvent:ratxa"]),
                      "dist": None}
    # La distribucio: nomes si la dimensio `nota` ja existeix a GA (si no, GA torna 400).
    try:
        dist = ga.report(["customEvent:joc", "customEvent:mode", "customEvent:nota"], ["eventCount"],
                         des_de, "today", filtre=fil)
        for r in dist:
            joc, mode, nota = r["customEvent:joc"], r["customEvent:mode"], r["customEvent:nota"]
            clau = joc + ":" + mode if joc == "memory" else joc
            if clau not in jocs or not nota.lstrip("-").isdigit():
                continue   # «(not set)»: partides d'abans que s'envies la nota
            d = jocs[clau]["dist"] = jocs[clau]["dist"] or {}
            d[nota] = d.get(nota, 0) + r["eventCount"]
        for v in jocs.values():   # sense metrica (Bingo): la mitjana, de la distribucio
            d = v["dist"]
            if v["mitjana"] is None and d:
                v["mitjana"] = _r1(sum(int(k) * c for k, c in d.items()) / sum(d.values()))
    except ga.GAError as e:
        print("Sense distribucio (la dimensio «nota» encara no es a GA?): %s" % str(e)[:120])
    return {"gen": avui.isoformat(), "des_de": des_de, "dies": DIES, "jocs": jocs}


def main():
    nomes_mira = "--print" in sys.argv
    clau_ci = os.environ.get("GA_KEY_JSON", "").strip()
    tmp = None
    if clau_ci:   # al CI la clau arriba per un secret: a un fitxer temporal, que ga.py llegeix
        fd, tmp = tempfile.mkstemp(suffix=".json")
        os.write(fd, clau_ci.encode())
        os.close(fd)
        ga.GA_KEY = tmp
    try:
        out = calcula()
    except Exception as e:
        print("GA no respon (%s): es manté el publicat" % str(e)[:160])
        try:
            out = json.load(urllib.request.urlopen(PUBLICAT, timeout=15))
        except Exception:
            out = {"jocs": {}}
    finally:
        if tmp:
            os.unlink(tmp)
    txt = json.dumps(out, ensure_ascii=False, sort_keys=True, indent=1)
    if nomes_mira:
        print(txt)
        return
    with open(SORTIDA, "w", encoding="utf-8") as f:
        f.write(txt + "\n")
    print("stats.json: %d jocs (%s)" % (len(out.get("jocs", {})), ", ".join(
        "%s n=%s" % (k, v.get("n")) for k, v in sorted(out.get("jocs", {}).items()))))


if __name__ == "__main__":
    main()
