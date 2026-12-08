#!/usr/bin/env python3
"""bd.py — eina de línia d'ordres per OMPLIR la BD (db.js) des d'una conversa (29/11/2026).

La fa servir la skill `/omplir-bd` (.claude/skills/omplir-bd/SKILL.md). Reaprofita les funcions del
dashboard (_tools/dash.py): una persona entra EXACTAMENT igual que si l'afegissis pel formulari
(castellà, Viquipèdies, approx, categoria de P106). No toca mai res sense que se li demani i fa un sol
commit LOCAL per tanda (mai push).

Ordres:
  python3 _tools/bd.py estat
      Resum de la BD: persones i esdeveniments per segle, categoria, gènere i regió. Per buscar forats.
  python3 _tools/bd.py llista [--regio cat|es|global] [--cat philosophy] [--des 1800] [--fins 1900]
      Persones que ja hi són (nom, anys, categories, Viquipèdies, regió). Per no repetir.
  python3 _tools/bd.py verifica --wiki ca|es "Títol 1" "Títol 2" ...
      Títol d'article de la Viquipèdia → Q-id, anys de Wikidata, Viquipèdies, si és humà i si ja hi és.
      ÉS LA VERIFICACIÓ: compara l'any amb el que esperes (CLAUDE.md, «Q-ids: verificar-los sempre»).
  python3 _tools/bd.py resol --out FITXER.json Q1 Q2 ...
      Resol cada Q-id amb resolve_person() del dashboard i desa el resultat (per revisar-lo i corregir-lo).
  python3 _tools/bd.py afegeix FITXER.json [--dry] [--missatge "text del commit"]
      Afegeix les persones d'un fitxer de `resol` (o una llista [{qid, ...correccions}]). Cada element pot
      sobreescriure camps: id, name, name_es, cats, desc, desc_es, regio ('cat', 'es', 'cat,es'), imp,
      curt/curt_es/curt_en (nom curt per al Bingo; només si en Bernat l'ha triat, veure CLAUDE.md).
  python3 _tools/bd.py tags [--dry]
      Torna a calcular de Wikidata el camp `tags` de TOTA la BD (Nobel, monarca, manera de morir, continent
      de naixement; veure _tags_of a dash.py) i el desa. Les altes noves ja el porten sol.
  python3 _tools/bd.py afegeix-events FITXER.json [--dry] [--missatge "..."]
      Afegeix esdeveniments: [{id, name, name_es, name_en, year, wiki, wiki_es, wiki_en, desc, desc_es, desc_en, qid?, sitelinks?,
      imp?, regio?}]. Si porta qid i no sitelinks, els demana a Wikidata. S'insereixen per ordre d'any.
"""
import argparse
import importlib.util
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
sys.path.insert(0, HERE)
_argv = sys.argv
sys.argv = ["dash.py"]   # dash.py mira sys.argv en carregar-se; que no s'engegui el servidor
_spec = importlib.util.spec_from_file_location("dash", os.path.join(HERE, "dash.py"))
dash = importlib.util.module_from_spec(_spec)
try:
    _spec.loader.exec_module(dash)
except SystemExit:
    pass
sys.argv = _argv

DB = os.path.join(REPO, "db.js")
UA = {"User-Agent": "babilinia-bd/1.0"}
CATS = ["philosophy", "music", "literature", "science", "politics", "painting", "religion", "sport", "cinema", "art"]


def src():
    return open(DB, encoding="utf-8").read()


def get_json(url, tries=4):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as f:
                return json.load(f)
        except Exception as e:
            if k == tries - 1:
                raise
            time.sleep(5 * (k + 1))   # Wikidata talla (429) si se li demana massa de pressa


def sparql(q):
    return get_json("https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(q))


def persones(s=None):
    out = []
    for o, _ in dash.iter_objects(s or src(), "PEOPLE"):
        out.append({"id": dash._f(o, "id"), "qid": dash._f(o, "wd"), "name": dash._f(o, "name"),
                    "birth": dash._n(o, "birth"), "death": dash._obj_val(o, "death"), "cats": dash._cats(o),
                    "gender": dash._f(o, "gender") or "", "sitelinks": dash._n(o, "sitelinks"),
                    "regio": dash._f(o, "regio") or ""})
    return out


def events(s=None):
    out = []
    for o, _ in dash.iter_objects(s or src(), "EVENTS"):
        y = re.search(r"\byear\s*:\s*(-?\d+)", o)
        out.append({"id": dash._f(o, "id"), "name": dash._f(o, "name"), "year": int(y.group(1)) if y else None,
                    "regio": dash._f(o, "regio") or ""})
    return out


def tram(y):
    """El mateix tall per a persones i esdeveniments: l'antiguitat i l'edat mitjana en blocs, i per
    segles a partir del 1500 (és on s'amuntega la BD)."""
    if y is None:
        return "?"
    if y < 500:
        return "abans de 500"
    if y < 1500:
        return "500–1499"
    return "%d–%d" % (y // 100 * 100, y // 100 * 100 + 99)


def cmd_estat(a):
    P, E = persones(), events()
    glob = [p for p in P if not p["regio"]]
    print("PERSONES: %d (globals %d · cat %d · es %d · cat,es %d)" % (
        len(P), len(glob), sum(p["regio"] == "cat" for p in P), sum(p["regio"] == "es" for p in P),
        sum(p["regio"] == "cat,es" for p in P)))
    print("  globals per gènere: F %d · M %d · ? %d" % (sum(p["gender"] == "F" for p in glob),
          sum(p["gender"] == "M" for p in glob), sum(p["gender"] not in ("F", "M") for p in glob)))
    per = {}
    for p in glob:
        for c in (p["cats"] or ["(cap)"]):
            per[c] = per.get(c, 0) + 1
    print("  globals per categoria:", ", ".join("%s %d" % kv for kv in sorted(per.items(), key=lambda x: -x[1])))
    ss = {}
    for p in glob:
        k = tram(p["birth"])
        ss[k] = ss.get(k, 0) + 1
    ordre = lambda k: -1 if k.startswith("abans") else (0 if k.startswith("500") else int(k[:4]) if k[:1].isdigit() else 9999)
    print("  globals per naixement:", ", ".join("%s %d" % (k, ss[k]) for k in sorted(ss, key=ordre)))
    print("ESDEVENIMENTS: %d (globals %d · cat %d · es %d)" % (
        len(E), sum(not e["regio"] for e in E), sum(e["regio"] == "cat" for e in E), sum(e["regio"] == "es" for e in E)))
    es = {}
    for e in E:
        if not e["regio"]:
            k = tram(e["year"])
            es[k] = es.get(k, 0) + 1
    ordre = lambda k: -1 if k.startswith("abans") else (0 if k.startswith("500") else int(k[:4]))
    print("  globals per any:", ", ".join("%s %d" % (k, es[k]) for k in sorted(es, key=ordre)))


def cmd_llista(a):
    for p in sorted(persones(), key=lambda p: (p["birth"] or 0)):
        if a.regio == "global" and p["regio"]:
            continue
        if a.regio and a.regio != "global" and a.regio not in (p["regio"] or "").split(","):
            continue
        if a.cat and a.cat not in p["cats"]:
            continue
        if a.des is not None and (p["birth"] or 0) < a.des:
            continue
        if a.fins is not None and (p["birth"] or 0) > a.fins:
            continue
        print("%-28s %-34s %5s–%-5s %-24s %4s %s" % (p["id"], p["name"], p["birth"], "" if p["death"] is None else p["death"],
              ",".join(p["cats"]), p["sitelinks"] or "-", p["regio"]))


def cmd_verifica(a):
    titols = a.titols
    qid = {}
    for k in range(0, len(titols), 20):
        u = ("https://%s.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops"
             "&ppprop=wikibase_item&titles=" % a.wiki) + urllib.parse.quote("|".join(titols[k:k + 20]))
        d = get_json(u)["query"]
        m = {x["from"]: x["to"] for x in d.get("normalized", []) + d.get("redirects", [])}
        tq = {p["title"]: p.get("pageprops", {}).get("wikibase_item") for p in d["pages"].values()}
        for t in titols[k:k + 20]:
            tt = t
            while tt in m:
                tt = m[tt]
            qid[t] = tq.get(tt)
        time.sleep(1)
    ids = [q for q in qid.values() if q]
    info = {}
    if ids:
        r = sparql("SELECT ?i ?n (MIN(YEAR(?b)) AS ?by) (MIN(YEAR(?d)) AS ?dy) (SAMPLE(?h) AS ?hum) WHERE { "
                   "VALUES ?i { %s } ?i wikibase:sitelinks ?n . OPTIONAL{?i wdt:P569 ?b} OPTIONAL{?i wdt:P570 ?d} "
                   "OPTIONAL{ ?i wdt:P31 wd:Q5 . BIND(1 AS ?h) } } GROUP BY ?i ?n" % " ".join("wd:" + q for q in ids))
        for b in r["results"]["bindings"]:
            info[b["i"]["value"].rsplit("/", 1)[1]] = (int(b["n"]["value"]), b.get("by", {}).get("value"),
                                                       b.get("dy", {}).get("value"), "hum" in b)
    ja = {p["qid"] for p in persones() if p["qid"]}
    print("%-40s %-11s %5s  %-13s %s" % ("títol", "qid", "viqui", "anys (SPARQL)", "notes"))
    for t in titols:
        q = qid.get(t)
        if not q:
            print("%-40s %-11s  FALTA l'article o no té Wikidata" % (t[:40], "-"))
            continue
        n, by, dy, hum = info.get(q, (None, None, None, False))
        notes = []
        if q in ja:
            notes.append("JA A LA BD")
        if not hum:
            notes.append("no és persona (P31≠Q5): esdeveniment, o no sortirà a byIds")
        print("%-40s %-11s %5s  %-13s %s" % (t[:40], q, n, "%s–%s" % (by or "?", dy or ""), " · ".join(notes)))
    print("\n⚠️ Els anys aC de la SPARQL van desplaçats 1 (−384 surt −383): normal (CLAUDE.md, «Dates aC»).")


def cmd_resol(a):
    out = []
    for q in a.qids:
        r = None
        for k in range(4):
            r = dash.resolve_person(q)
            if r.get("ok"):
                break
            time.sleep(8)
        if not r or not r.get("ok"):
            print("FALLA %s: %s" % (q, (r or {}).get("msg")))
            continue
        out.append(r)
        avisos = "; ".join(w["msg"] for w in r.get("warnings", []))
        print("%-26s %-32s %s–%s %-24s viqui=%-4s approx=%-15s | es: %s | %s%s" % (
            r["id"], r["name"][:32], r["birth"], r["death"] if r["death"] is not None else "", ",".join(r["cats"]),
            r.get("sitelinks"), r.get("approx") or "-", r["name_es"], (r["desc"] or "")[:60],
            ("\n      ⚠ " + avisos) if avisos else ""))
        time.sleep(2)
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print("\n%d resoltes → %s" % (len(out), a.out))


def _commit(msg):
    ok, o = dash.run(["git", "commit", "-m", msg + "\n\nCo-Authored-By: Claude <noreply@anthropic.com>", "--", "db.js"])
    print("commit:", "fet" if ok else "HA FALLAT: " + o[:200])


def cmd_afegeix(a):
    items = json.load(open(a.fitxer, encoding="utf-8"))
    s = src()
    ids_taken, qids_taken = dash.existing_people()
    m = re.search(r"const\s+PEOPLE\s*=\s*\[", s)
    before, close = dash.count_objects(s, m.end())
    lits, noms = [], []
    for it in items:
        rec = dict(it)
        if "birth" not in rec:   # només {qid, correccions}: es resol ara
            r = dash.resolve_person(rec["qid"])
            if not r.get("ok"):
                sys.exit("FALLA %s: %s" % (rec["qid"], r.get("msg")))
            r.update({k: v for k, v in rec.items() if k != "qid"})
            rec = r
        if rec["qid"] in qids_taken:
            sys.exit("%s (%s) ja és a la BD" % (rec["name"], rec["qid"]))
        if rec["id"] in ids_taken:
            sys.exit("L'id %r ja existeix: posa'n un altre" % rec["id"])
        if not re.fullmatch(r"[a-z0-9]+", rec["id"]):
            sys.exit("Id no vàlid %r (només minúscules i xifres)" % rec["id"])
        bad = [c for c in rec.get("cats") or [] if c not in CATS]
        if bad:
            sys.exit("Categoria desconeguda %s a %s" % (bad, rec["name"]))
        rg = ",".join(r for r in dash.REGIO_VALORS if r in re.split(r"[,\s]+", rec.get("regio") or ""))
        if (rec.get("regio") or "").strip() and not rg:
            sys.exit("Regió no vàlida %r a %s" % (rec["regio"], rec["name"]))
        rec["regio"] = rg
        if rec.get("tags") is None and rec.get("qid"):   # fitxers de `resol` d'abans dels tags
            rec["tags"] = (dash._tags_of([rec["qid"]]) or {}).get(rec["qid"], [])
            if rec.get("death") in (None, ""):
                rec["tags"] = [t for t in rec["tags"] if not t.startswith("mort_")]
        rec["alta"] = time.strftime("%Y-%m-%d")   # als jocs, a partir de demà (veure el final de db.js)
        lit = dash.person_literal(rec)
        if rec.get("imp") is not None:
            lit = lit[:-2] + ",imp:%d}," % int(rec["imp"])
        lits.append(lit)
        ids_taken.add(rec["id"])
        qids_taken.add(rec["qid"])
        noms.append(rec["name"] + (" [%s]" % rg if rg else ""))
    head = s[:close].rstrip()
    if not head.endswith(","):
        head += ","
    new = head + "\n" + "\n".join(lits) + "\n" + s[close:]
    m2 = re.search(r"const\s+PEOPLE\s*=\s*\[", new)
    after, _ = dash.count_objects(new, m2.end())
    if after != before + len(lits) or "�" in new:
        sys.exit("El recompte no quadra (%d → %d) o hi ha caràcters corromputs: no toco res" % (before, after))
    print("\n".join(lits))
    if a.dry:
        print("\n(--dry: no s'ha escrit res)")
        return
    open(DB, "w", encoding="utf-8").write(new)
    print("\n%d persones afegides (%d → %d)" % (len(lits), before, after))
    _commit(a.missatge or ("BD: afegeix " + ", ".join(noms)))


def _js(s):
    return (s or "").replace("\\", "").replace("'", "’").replace("\n", " ").strip()


def cmd_afegeix_events(a):
    items = json.load(open(a.fitxer, encoding="utf-8"))
    s = src()
    i = s.index("const EVENTS=[")
    j = s.index("\n];", i)
    lines = s[i:j].split("\n")
    ja = {e["id"] for e in events(s)}
    need = [it["qid"] for it in items if it.get("qid") and it.get("sitelinks") is None]
    if need:
        r = sparql("SELECT ?i ?n WHERE { VALUES ?i { %s } ?i wikibase:sitelinks ?n }" % " ".join("wd:" + q for q in need))
        sl = {b["i"]["value"].rsplit("/", 1)[1]: int(b["n"]["value"]) for b in r["results"]["bindings"]}
        for it in items:
            if it.get("qid") in sl and it.get("sitelinks") is None:
                it["sitelinks"] = sl[it["qid"]]
    nous = []
    for it in items:
        for k in ("id", "name", "name_es", "name_en", "year", "wiki", "wiki_es", "wiki_en", "desc", "desc_es", "desc_en"):
            if it.get(k) in (None, ""):
                sys.exit("A l'esdeveniment %r li falta %s" % (it.get("id"), k))
        if it["id"] in ja or not re.fullmatch(r"[a-z0-9]+", it["id"]):
            sys.exit("Id %r repetit o no vàlid" % it["id"])
        rg = ",".join(r for r in dash.REGIO_VALORS if r in re.split(r"[,\s]+", it.get("regio") or ""))
        parts = ["id:'%s'" % it["id"], "name:'%s'" % _js(it["name"]), "name_es:'%s'" % _js(it["name_es"]),
                 "year:%d" % int(it["year"]), "wiki:'%s'" % it["wiki"].replace("'", "%27"),
                 "wiki_es:'%s'" % it["wiki_es"].replace("'", "%27"),
                 "name_en:'%s'" % _js(it["name_en"]), "wiki_en:'%s'" % it["wiki_en"].replace("'", "%27")]
        if it.get("sitelinks") is not None:
            parts.append("sitelinks:%d" % int(it["sitelinks"]))
        if it.get("imp") is not None:
            parts.append("imp:%d" % int(it["imp"]))
        parts += ["desc:'%s'" % _js(it["desc"]), "desc_es:'%s'" % _js(it["desc_es"]), "desc_en:'%s'" % _js(it["desc_en"])]
        if rg:
            parts.append("regio:'%s'" % rg)
        parts.append("alta:'%s'" % time.strftime("%Y-%m-%d"))   # als jocs, a partir de demà
        lit = "  {" + ",".join(parts) + "},"
        y = int(it["year"])
        k = next((n for n, l in enumerate(lines)
                  if (mm := re.search(r"^\s*\{id:'[^']+',name:.*?year:(-?\d+)", l)) and int(mm.group(1)) > y), None)
        if k is None:
            last = max(n for n, l in enumerate(lines) if l.strip().startswith("{id:"))
            if not lines[last].rstrip().endswith(","):
                lines[last] = lines[last].rstrip() + ","
            lines.insert(last + 1, lit.rstrip(","))
        else:
            lines.insert(k, lit)
        ja.add(it["id"])
        nous.append(it["name"] + (" [%s]" % rg if rg else ""))
        print(lit)
    new = s[:i] + "\n".join(lines) + s[j:]
    if "�" in new:
        sys.exit("Caràcters corromputs: no toco res")
    if a.dry:
        print("\n(--dry: no s'ha escrit res)")
        return
    open(DB, "w", encoding="utf-8").write(new)
    print("\n%d esdeveniments afegits" % len(nous))
    _commit(a.missatge or ("BD: esdeveniments " + ", ".join(nous)))


def cmd_tags(a):
    s = src()
    m = re.search(r"const\s+PEOPLE\s*=\s*\[", s)
    before, close = dash.count_objects(s, m.end())
    objs = [o for o, _ in dash.iter_objects(s, "PEOPLE")]
    qids = [dash._f(o, "wd") for o in objs]
    tg = dash._tags_of([q for q in qids if q])
    if tg is None:
        sys.exit("Wikidata no respon: no toco res")
    block = s[m.end():close]
    canvis = 0
    for o, q in zip(objs, qids):
        if not q or q not in tg:
            continue
        nous = tg[q]
        if dash._n(o, "death") is None:
            nous = [t for t in nous if not t.startswith("mort_")]
        if dash._obj_val(o, "tags") == sorted(nous):
            continue
        n = dash._set_field(o, "tags", nous)
        assert block.count(o) == 1, q
        block = block.replace(o, n)
        canvis += 1
        print("%-32s %s" % (dash._f(o, "name"), ", ".join(nous) or "—"))
    new = s[:m.end()] + block + s[close:]
    m2 = re.search(r"const\s+PEOPLE\s*=\s*\[", new)
    after, _ = dash.count_objects(new, m2.end())
    if after != before or "\ufffd" in new:
        sys.exit("El recompte no quadra (%d → %d) o hi ha caràcters corromputs: no toco res" % (before, after))
    print("\n%d persones amb tags nous o canviats" % canvis)
    if a.dry or not canvis:
        return
    open(DB, "w", encoding="utf-8").write(new)
    _commit("BD: tags automàtics de Wikidata (%d persones)" % canvis)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest="cmd", required=True)
    sp.add_parser("estat")
    l = sp.add_parser("llista")
    l.add_argument("--regio")
    l.add_argument("--cat")
    l.add_argument("--des", type=int)
    l.add_argument("--fins", type=int)
    v = sp.add_parser("verifica")
    v.add_argument("--wiki", default="ca")
    v.add_argument("titols", nargs="+")
    r = sp.add_parser("resol")
    r.add_argument("--out", required=True)
    r.add_argument("qids", nargs="+")
    for nom in ("afegeix", "afegeix-events"):
        x = sp.add_parser(nom)
        x.add_argument("fitxer")
        x.add_argument("--dry", action="store_true")
        x.add_argument("--missatge")
    sp.add_parser("tags").add_argument("--dry", action="store_true")
    a = p.parse_args()
    {"estat": cmd_estat, "llista": cmd_llista, "verifica": cmd_verifica, "resol": cmd_resol,
     "afegeix": cmd_afegeix, "afegeix-events": cmd_afegeix_events, "tags": cmd_tags}[a.cmd](a)


if __name__ == "__main__":
    main()
