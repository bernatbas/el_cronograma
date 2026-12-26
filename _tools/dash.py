#!/usr/bin/env python3
"""
Babilinia · Control — servidor local del dashboard.

    python3 _tools/dash.py        ->  http://127.0.0.1:7777

Nomes escolta a 127.0.0.1: no es accessible des de fora d'aquesta maquina.
No fa servir cap token: el `gh` ja esta autenticat al sistema.

Els endpoints encara no implementats son a NOT_YET: retornen 501 i el frontend
cau a dades d'exemple tot sol, amb el badge de pendent a la seccio.
"""

import json
import os
import re
import subprocess
import sys
import time
import traceback
import unicodedata
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import ga   # Google Analytics: _tools/ga.py

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
PORT = 7777
HOST = "127.0.0.1"

# El dashboard ESCRIU i COMMITTEJA (BD, personatge del dia, backlog), i fins ara seguia la
# branca que hi hagues posada sense dir-ho. El 27/09/2026 aixo va deixar dues persones a la
# branca `colleccions`, que anava 42 commits enrere: ni sortien a GitHub —alla es mira `main`
# per defecte— ni engegaven el CI, que nomes escolta `main`.
#
# Ara: el selector de branca del dashboard deixa canviar-hi, pero fora de BRANCA_BD les
# escriptures es refusen. Es a proposit que NO committegem a `main` des d'una altra branca:
# deixaria el fitxer de disc i el committejat divergits, que es menys control i no mes.
DB_FILE = "db.js"   # la BD ja no viu dins de index.html
BRANCA_BD = "main"

# Els POST que toquen fitxers del repo. /api/push i /api/shutdown no hi son: empenyer la
# branca on ets es legitim, i aturar el servidor no escriu res.
POST_QUE_ESCRIUEN = (
    "/api/db/add", "/api/db/review-apply", "/api/db/regio",
    "/api/pinned/set", "/api/pinned/del",
    "/api/conpinned/set", "/api/conpinned/del", "/api/conpinned/eix",
    "/api/avisos/set", "/api/avisos/del",
    "/api/backlog/add", "/api/backlog/close",
    "/api/backlog/delete", "/api/backlog/annotate",
)

# Els que NOMES escriuen liveops.js (gent fixada, Personatge del dia, avisos) tambe es poden fer
# des de la branca `liveops` (8/12/2026): s'hi treballa la feina de liveops abans de portar-la a
# main, i en Bernat ho ha de poder provar des del seu dashboard. La BD i el backlog, nomes main.
POST_LIVEOPS = (
    "/api/pinned/set", "/api/pinned/del",
    "/api/conpinned/set", "/api/conpinned/del", "/api/conpinned/eix",
    "/api/avisos/set", "/api/avisos/del",
)
BRANQUES_LIVEOPS = (BRANCA_BD, "liveops")

# Endpoints previstos pero encara no implementats. El frontend els demana,
# rep 501 i ensenya la seccio en mode demo amb el badge de pendent.
NOT_YET = ()


# --------------------------------------------------------------------------
# utilitats
# --------------------------------------------------------------------------

def run(args, cwd=REPO, timeout=15):
    """Executa un proces sense shell. Retorna (ok, stdout). Mai llenca."""
    try:
        p = subprocess.run(
            args, cwd=cwd, timeout=timeout,
            stdout=subprocess.PIPE, stderr=subprocess.PIPE,
        )
        out = p.stdout.decode("utf-8", "replace").strip()
        return (p.returncode == 0, out)
    except Exception:
        return (False, "")


def read(path):
    """Llegeix un fitxer del repo en text. Cadena buida si no hi es."""
    try:
        with open(os.path.join(REPO, path), "rb") as f:
            return f.read().decode("utf-8", "replace")
    except Exception:
        return ""


def ago(iso_ts):
    """'2026-08-19T11:20:49Z' -> 'fa 2 h'. Cadena buida si no es parseja."""
    if not iso_ts:
        return ""
    try:
        ts = datetime.strptime(iso_ts.replace("Z", "+0000"), "%Y-%m-%dT%H:%M:%S%z")
    except Exception:
        return ""
    secs = (datetime.now(timezone.utc) - ts).total_seconds()
    if secs < 90:
        return "ara mateix"
    mins = secs / 60
    if mins < 60:
        return "fa %d min" % int(mins)
    hours = mins / 60
    if hours < 24:
        return "fa %d h" % int(hours)
    days = int(hours / 24)
    return "fa %d dia" % days if days == 1 else "fa %d dies" % days



# --------------------------------------------------------------------------
# INGESTA A LA BD — d'un enllac / QID / nom a una entrada de PEOPLE
# --------------------------------------------------------------------------
# Sense IA i sense raspar HTML: cada article de la Viquipedia sap el seu QID, i
# Wikidata dona les dades ja estructurades. Dues crides i prou.
# De moment NOMES persones (es valida P31=Q5) i NOMES en catala.

WD_API = "https://www.wikidata.org/w/api.php"
UA = {"User-Agent": "HB-Control/1.0 (dashboard local)"}
PREC = {6: "mil·lenni", 7: "segle", 8: "decada", 9: "any", 10: "mes", 11: "dia"}

# Ocupacio (P106) -> slug de CAT_COLORS, per ordre d'especificitat: la primera
# que encaixa mana. P106 en dona moltes (Rosa Luxemburg en te 11) i a l'index
# nomes hi caben 2 per persona.
CAT_BY_P106 = [
    ("philosophy", {"Q4964182", "Q1234713", "Q16267607"}),
    # Les ciencies naturals de camp hi faltaven, i el forat feia mal: Darwin obre
    # amb geoleg, explorador, etoleg i naturalista —cap hi era— i acabava sortint
    # de filosofia, que a ell li ve a la sisena posicio.
    ("science",    {"Q901", "Q169470", "Q170790", "Q11063", "Q593644", "Q81096",
                    "Q205375", "Q39631", "Q864503", "Q2374149", "Q13418253",
                    "Q520549", "Q18805", "Q16831721", "Q350979", "Q2055046",
                    "Q10872101"}),
    ("literature", {"Q36180", "Q49757", "Q6625963", "Q214917", "Q482980",
                    "Q1930187", "Q4853732", "Q18939491"}),
    ("music",      {"Q36834", "Q639669", "Q486748", "Q1259917", "Q158852", "Q177220"}),
    # Pintura = pintors i gravadors. Escultors, fotografs i il·lustradors van a «art» (17/11/2026).
    ("painting",   {"Q1028181", "Q11569986", "Q329439", "Q10862983"}),
    ("politics",   {"Q82955", "Q193391", "Q116", "Q47064", "Q189290", "Q30461",
                    "Q372436", "Q842782", "Q10076267", "Q1097498"}),
    ("religion",   {"Q42603", "Q2259532", "Q3315492"}),
    ("sport",      {"Q937857", "Q2066131", "Q10833314", "Q3665646", "Q11513337",
                    "Q13141064", "Q13381863", "Q10843402", "Q2309784"}),
    # Nomes ocupacions especifiques de cinema. L'«actor» generic (Q33999) queda
    # FORA a proposit: el porta tambe en Shakespeare, i li encolomaria cinema.
    ("cinema",     {"Q2526255", "Q10800557", "Q3282637", "Q28389", "Q7042855",
                    "Q2405480", "Q2059704", "Q20971250"}),
    # ART: paraigua per al que no es Pintura, Literatura, Musica ni Cinema. Nomes s'aplica
    # si la persona no te cap ocupacio d'aquestes quatre (ho fa resolve_person). L'«artista»
    # generic (Q483501) queda FORA: el porten cantants i compositors.
    ("art",        {"Q42973",            # arquitecte
                    "Q1281618",          # escultor
                    "Q33231",            # fotograf
                    "Q5716684", "Q2490358",            # ballari, coreograf
                    "Q5322166", "Q3501317", "Q627325", # dissenyador, de moda, grafic
                    "Q644687", "Q1114448", "Q715301", "Q1925963",  # il·lustrador, dibuixant, comic, artista grafic
                    "Q7541856", "Q211423",             # ceramista, orfebre
                    "Q2259451", "Q3387717",            # actor de teatre, director de teatre
                    "Q3391743"}),        # artista visual
]
ART_EXCLOU = {"painting", "literature", "music", "cinema"}


def _clean_desc(s):
    """La description de Wikidata es una etiqueta per desambiguar en una llista,
    no una descripcio: «filòsof xinès (cir. 551 – cir. 479 aC)». Li traiem el
    parentesi final si porta xifres —els anys ja son als seus camps— i li posem
    majuscula, que es la forma que tenen les de PEOPLE escrites a ma. Queda una
    llavor curta i correcta per ampliar.
    Un parentesi SENSE xifres es contingut («pintor (escola de Barbizon)») i es queda."""
    s = (s or "").strip()
    m = re.match(r"^(.*?)\s*\(([^()]*)\)\s*$", s)
    if m and re.search(r"\d", m.group(2)):
        s = m.group(1).strip()
    return (s[0].upper() + s[1:]) if s else s


# Castella (22/11/2026). Cada persona porta name_es, desc_es i wiki_es al costat dels camps
# catalans: index.html i joc.html els posen al seu lloc quan la pagina va en castella. Es
# treuen de Wikidata en afegir-la, i el dashboard (que va en catala) no ho demana a ma.
#   nom:  label es -> mul (els noms llatins iguals a tot arreu) -> en -> el catala
#   desc: es -> en (decisio d'en Bernat: millor l'anglesa que la catalana) -> ''
#   wiki: article es -> article en -> ''
# '' vol dir «no n'hi ha»: la pagina en castella no ensenya res, en lloc del catala.
def _es_fields(ent, name_ca):
    lab = ent.get("labels") or {}
    des = ent.get("descriptions") or {}
    sl = ent.get("sitelinks") or {}
    v = lambda d, k: (d.get(k) or {}).get("value") or ""
    name = v(lab, "es") or v(lab, "mul") or v(lab, "en") or (name_ca or "")
    desc, desc_src = v(des, "es"), "es"
    if not desc:
        desc, desc_src = v(des, "en"), ("en" if v(des, "en") else "")
    wiki, wiki_src = "", ""
    for site, lang in (("eswiki", "es"), ("enwiki", "en")):
        t = (sl.get(site) or {}).get("title")
        if t:
            wiki = "https://%s.wikipedia.org/wiki/%s" % (lang, urllib.parse.quote(t.replace(" ", "_")))
            wiki_src = lang
            break
    return {"name_es": name, "desc_es": _clean_desc(desc), "wiki_es": wiki,
            "desc_es_src": desc_src, "wiki_es_src": wiki_src}


# Anglès (29/11/2026), com el castellà però sense cap altre idioma de reserva: en anglès no hi ha
# res millor que l'anglès. '' = «no n'hi ha».
#   nom: label en -> mul -> el catala · desc: en -> '' · wiki: article en -> ''
def _en_fields(ent, name_ca):
    lab = ent.get("labels") or {}
    des = ent.get("descriptions") or {}
    sl = ent.get("sitelinks") or {}
    v = lambda d, k: (d.get(k) or {}).get("value") or ""
    t = (sl.get("enwiki") or {}).get("title")
    return {"name_en": v(lab, "en") or v(lab, "mul") or (name_ca or ""),
            "desc_en": _clean_desc(v(des, "en")),
            "wiki_en": ("https://en.wikipedia.org/wiki/%s" % urllib.parse.quote(t.replace(" ", "_"))) if t else ""}


def _wd_get(url, timeout=12):
    """GET + JSON contra una API de Wikimedia. None si falla."""
    try:
        r = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(r, timeout=timeout) as f:
            return json.load(f)
    except Exception:
        return None


# ===== Personatge LOCAL: el camp `regio` (29/11/2026) =====
# `regio` vol dir «personatge local d'aquí», i NOMÉS el posa en Bernat a mà (decisió seva): sense
# `regio` (Gaudí, Picasso, tothom per defecte) la persona entra als jocs i competeix pels 8 llocs de
# «Mostra context»; amb `regio`, NO entra als jocs de la BD i a «Mostra context» només surt a la plaça
# local, per a qui és d'aquella regió. Valors (decisió d'en Bernat, 29/11/2026): 'cat' (Catalunya: tota
# la zona catalanoparlant, perquè l'idioma no permet distingir més) i 'es' (Espanya). MULTISELECCIÓ i
# COINCIDÈNCIA EXACTA: «cat,es» surt a tots dos; res no inclou res (un 'cat' no surt en castellà).
# Aquí NO s'omple sol: el lloc de naixement només serveix per AVISAR al formulari.
REGIO_VALORS = {"cat": "Catalunya", "es": "Espanya"}
REGIONS = [   # (item de Wikidata, valor de `regio`) — de la més concreta a la més general
    ("Q5705", "cat"),     # Catalunya
    ("Q5720", "cat"),     # País Valencià
    ("Q5765", "cat"),     # Illes Balears
    ("Q12709", "cat"),    # Pirineus Orientals (Catalunya del Nord)
    ("Q228", "cat"),      # Andorra
    ("Q29", "es"),        # Espanya
]
WDQS = "https://query.wikidata.org/sparql?format=json&query="


def _regions_of_places(places):
    """{lloc: codi} per a una llista de Q-ids de llocs (una sola consulta). Codi '' si no és de cap
    regió coneguda. None si Wikidata no respon (qui crida no ha de tocar res)."""
    places = [p for p in dict.fromkeys(places) if p and re.fullmatch(r"Q\d+", p)]
    if not places:
        return {}
    vals = " ".join("wd:" + r for r, _ in REGIONS)
    q = ("SELECT ?place ?r WHERE { VALUES ?place { %s } VALUES ?r { %s } "
         "{ ?place wdt:P131* ?r } UNION { ?place wdt:P17 ?r } UNION { FILTER(?place = ?r) } }"
         % (" ".join("wd:" + p for p in places), vals))
    d = _wd_get(WDQS + urllib.parse.quote(q))
    if d is None:
        return None
    rank = {r: i for i, (r, _) in enumerate(REGIONS)}
    best = {}
    for b in (d.get("results") or {}).get("bindings", []):
        pl = b["place"]["value"].rsplit("/", 1)[-1]
        r = b["r"]["value"].rsplit("/", 1)[-1]
        if pl not in best or rank[r] < rank[best[pl]]:
            best[pl] = r
    codi = dict(REGIONS)
    return {p: codi[best[p]] if p in best else "" for p in places}


def _birthplace(ent):
    for c in ((ent.get("claims") or {}).get("P19") or []):
        if c.get("rank") == "deprecated":
            continue
        v = ((c.get("mainsnak") or {}).get("datavalue") or {}).get("value")
        if isinstance(v, dict) and v.get("id"):
            return v["id"]
    return None


# ===== Tags automàtics (3/12/2026) =====
# Camp `tags` de PEOPLE: fets que surten SOLS de Wikidata, per a les caselles del Bingo de la
# història (ESTRATEGIA_JOC.md, «Joc: Bingo»). Ningú no els escriu a mà: s'omplen en afegir una persona i la revisió amb
# Wikidata els manté. Què vol dir NO tenir-ne un:
#   nobel, monarca  → que no (Wikidata hi és prou complet).
#   mort_*          → que NO HO SABEM (molta gent no té la manera de morir a Wikidata). Un mort sense
#                     cap mort_* és «dubte» a les caselles de mort, mai «no».
#   naix_*          → que no ho sabem (sense lloc de naixement, o país a cavall de dos continents).
# ⚠️ Si un tag surt malament, el lloc d'arreglar-ho és Wikidata, no aquí (p. ex. a Moctezuma II li falta
# monarca perquè «huey tlatoani» no està lligat a «monarca»).
TAG_NOBEL = ["Q38104", "Q44585", "Q80061", "Q37922", "Q35637", "Q47170"]   # física, química, medicina, literatura, pau, economia
TAG_MORT = {   # manera de morir (P1196)
    "Q3739104": "mort_natural", "Q149086": "mort_assassinat", "Q8454": "mort_executat",
    "Q2746270": "mort_executat",   # suïcidi forçat (Sòcrates, Sèneca): condemnats
    "Q10737": "mort_suicidi", "Q171558": "mort_accident", "Q21142718": "mort_accident",
}
TAG_CONT = {"Q46": "europa", "Q48": "asia", "Q15": "africa", "Q49": "america", "Q18": "america",
            "Q828": "america", "Q538": "oceania", "Q55643": "oceania", "Q3960": "oceania"}
# Països a cavall de dos continents: decideix la longitud del lloc. Qualsevol altre país amb dos
# continents (Geòrgia, Xipre…) queda sense tag: és dubte de debò.
TAG_PARTITS = {
    "Q159": lambda lon, lat: "europa" if lon < 60 else "asia",            # Rússia: els Urals
    "Q232": lambda lon, lat: "europa" if lon < 51 else "asia",            # Kazakhstan: el riu Ural
    "Q43": lambda lon, lat: "europa" if (lon < 29.05 and lat > 40.85) else "asia",   # Turquia: el Bòsfor
    "Q79": lambda lon, lat: "africa" if lon < 32.4 else "asia",           # Egipte: el Sinaí
}
TAGS_VALORS = ({"nobel", "monarca"} | set(TAG_MORT.values())
               | {"naix_" + c for c in set(TAG_CONT.values())})


def _tags_of(qids):
    """{qid: [tags ordenats]} per a una llista de Q-ids, en dues consultes per cada 100.
    None si Wikidata no respon (qui crida no ha de tocar res)."""
    qids = [q for q in dict.fromkeys(qids) if q and re.fullmatch(r"Q\d+", q)]
    out = {q: set() for q in qids}
    for k in range(0, len(qids), 100):
        vals = " ".join("wd:" + q for q in qids[k:k + 100])
        q1 = ("SELECT ?p ?k ?v ?c ?coord WHERE { VALUES ?p { %s } "
              "{ ?p wdt:P166 ?v . VALUES ?v { %s } BIND('nobel' AS ?k) } "
              "UNION { ?p wdt:P1196 ?v . BIND('mort' AS ?k) } "
              "UNION { ?p wdt:P157 ?v . BIND('mata' AS ?k) } "
              "UNION { ?p wdt:P19 ?pl . ?pl wdt:P17 ?c . ?c wdt:P30 ?v . "
              "OPTIONAL { ?pl wdt:P625 ?coord } BIND('cont' AS ?k) } }"
              % (vals, " ".join("wd:" + x for x in TAG_NOBEL)))
        q2 = ("SELECT DISTINCT ?p WHERE { VALUES ?p { %s } "
              "{ ?p wdt:P39 ?v } UNION { ?p wdt:P97 ?v } UNION { ?p wdt:P106 ?v } "
              "?v (wdt:P31|wdt:P279)* wd:Q116 }" % vals)
        d1 = d2 = None
        for _ in range(3):   # el servei de consultes de vegades falla un cop i a la següent va bé
            d1 = d1 or _wd_get(WDQS + urllib.parse.quote(q1), timeout=60)
            d2 = d2 or _wd_get(WDQS + urllib.parse.quote(q2), timeout=60)
            if d1 is not None and d2 is not None:
                break
            time.sleep(2)
        if d1 is None or d2 is None:
            return None
        mata, morts, conts = set(), {}, {}
        for b in (d1.get("results") or {}).get("bindings", []):
            p = b["p"]["value"].rsplit("/", 1)[-1]
            kind = b["k"]["value"]
            v = b["v"]["value"].rsplit("/", 1)[-1]
            if kind == "nobel":
                out[p].add("nobel")
            elif kind == "mort":
                if v in TAG_MORT:
                    morts.setdefault(p, set()).add(TAG_MORT[v])
            elif kind == "mata":
                mata.add(p)
            elif kind == "cont" and v in TAG_CONT:
                c = b["c"]["value"].rsplit("/", 1)[-1]
                m = re.match(r"Point\((-?[\d.]+) (-?[\d.]+)\)", (b.get("coord") or {}).get("value", ""))
                conts.setdefault(p, {}).setdefault(c, {"set": set(), "coord": None})
                conts[p][c]["set"].add(TAG_CONT[v])
                if m:
                    conts[p][c]["coord"] = (float(m.group(1)), float(m.group(2)))
        for b in (d2.get("results") or {}).get("bindings", []):
            out[b["p"]["value"].rsplit("/", 1)[-1]].add("monarca")
        for p in out:
            ms = morts.get(p, set())
            # «assassinat per» (P157) també compta: a Martin Luther King, Lincoln o Lennon els falta P1196
            if p in mata and "mort_executat" not in ms:
                ms = (ms - {"mort_natural"}) | {"mort_assassinat"}
            out[p] |= ms
            cs = set()
            for c, info in (conts.get(p) or {}).items():
                if len(info["set"]) == 1:
                    cs |= info["set"]
                elif c in TAG_PARTITS and info["coord"]:
                    cs.add(TAG_PARTITS[c](*info["coord"]))
                else:
                    cs.add("?")
            if len(cs) == 1 and "?" not in cs:
                out[p].add("naix_" + cs.pop())
    return {q: sorted(t) for q, t in out.items()}


def _qid_from_wikipedia(url):
    """Enllac d'article -> (QID, titol). Via pageprops; cap parseig d'HTML."""
    try:
        host = url.split("//", 1)[1].split("/", 1)[0]
        title = urllib.parse.unquote(url.rstrip("/").rsplit("/", 1)[1])
    except Exception:
        return None, None
    d = _wd_get("https://%s/w/api.php?action=query&prop=pageprops&ppprop=wikibase_item"
                "&titles=%s&format=json&origin=*" % (host, urllib.parse.quote(title)))
    if not d:
        return None, title
    for pg in ((d.get("query") or {}).get("pages") or {}).values():
        q = (pg.get("pageprops") or {}).get("wikibase_item")
        if q:
            return q, pg.get("title") or title
    return None, title


def _qid_from_name(name):
    """Nom lliure -> QID. wbsearchentities vol UN sol codi d'idioma, no llista."""
    d = _wd_get(WD_API + "?action=wbsearchentities&format=json&origin=*&type=item"
                "&limit=8&language=ca&uselang=ca&search=" + urllib.parse.quote(name))
    for hit in (d or {}).get("search") or []:
        if re.fullmatch(r"Q\d+", hit.get("id", "")):
            return hit["id"]
    return None


def _wd_year(claims, pid):
    """(any, precisio, quantes_dates_diferents, separacio_en_anys) de P569/P570.
    Prefereix el rank 'preferred'. Alguns antics tenen 5 dates de fonts
    diferents, i cal poder avisar-ne.
    ⚠️ wbgetentities NO desplaça les dates aC: -0384 son 384 aC i prou. El -1
    nomes cal per a SPARQL (veure els avisos del CLAUDE.md)."""
    # ⚠️ Dues passades, i no una. Abans hi havia un `break` en trobar la preferida, i aixo
    # deixava de comptar les declaracions posteriors: si la preferida anava primera, `anys`
    # en tenia una sola i el recompte deia que no hi havia conflicte quan si que n'hi havia
    # (Newton, amb 1642 i 1643 pel canvi de calendari, sortia com si fos una data neta).
    # El recompte alimenta l'avis del dashboard I el flag `disputada`, que al seu torn decideix
    # si els jocs poden preguntar per aquesta persona: subestimar-lo no es cosmetic.
    vius = [c for c in claims.get(pid, []) if c.get("rank") != "deprecated"]
    vals = []
    for c in vius:
        v = ((c.get("mainsnak") or {}).get("datavalue") or {}).get("value")
        if v and v.get("time"):
            vals.append((c.get("rank"), v))
    anys = set()
    for _, v in vals:
        t0 = v["time"]
        try:
            anys.add(int(t0[1:5]) * (-1 if t0[0] == "-" else 1))
        except Exception:
            pass
    best = None
    for rank, v in vals:
        if rank == "preferred":
            best = v
            break
    if best is None and vals:
        best = vals[0][1]
    # ⚠️ QUATRE valors a TOTS els camins. Aquests dos tornaven 3 i qui crida fa
    # `a, b, c, d = _wd_year(...)`: amb algu VIU (sense P570) petava amb un 500 i el
    # dashboard deia «error del servidor», que semblava que Wikidata hagues caigut.
    # Va passar desapercebut perque la BD gairebe no te gent viva i el CI no toca dash.py.
    if not best:
        return None, None, 0, 0
    t = best["time"]
    try:
        year = int(t[1:5]) * (-1 if t[0] == "-" else 1)
    except Exception:
        return None, None, 0, 0
    return year, best.get("precision"), len(anys), (max(anys) - min(anys)) if anys else 0


def _slug_id(name, taken):
    """id a partir del nom: sense accents, minuscules, nomes lletres i xifres."""
    s = unicodedata.normalize("NFD", name or "")
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = re.sub(r"[^A-Za-z0-9]+", "", s).lower()[:22] or "persona"
    base, n = s, 2
    while s in taken:
        s = "%s%d" % (base, n)
        n += 1
    return s


def existing_people():
    """(ids, qids) que ja son a PEOPLE, per no duplicar."""
    src = read(DB_FILE)
    m = re.search(r"const\s+PEOPLE\s*=\s*\[", src)
    if not m:
        return set(), set()
    _, end = count_objects(src, m.end())
    seg = src[m.end():end]
    return (set(re.findall(r"id:'([^']+)'", seg)),
            set(re.findall(r"wd:'(Q\d+)'", seg)))


def _person_fields(ent, qid, title="", wiki_url="", q="", regio_of=None, tags_of=None):
    """Tots els camps d'una persona a partir de la seva entitat de Wikidata, igual en AFEGIR-la
    (resolve_person) que en REVISAR la BD (db_review): una sola manera de llegir Wikidata, aixi
    la revisio proposa exactament el que hi posaria afegir-la de nou. {"human": False} si no
    es una persona."""
    claims = ent.get("claims") or {}

    def ids_of(pid):
        out = []
        for c in claims.get(pid, []):
            if c.get("rank") == "deprecated":
                continue
            v = ((c.get("mainsnak") or {}).get("datavalue") or {}).get("value")
            if isinstance(v, dict) and v.get("id"):
                out.append(v["id"])
        return out

    # VALIDACIO: nomes persones, igual que el cercador de l'index (humansOnly)
    if "Q5" not in ids_of("P31"):
        return {"human": False}

    warnings = []   # [{field, msg}]
    ca_link = (ent.get("sitelinks") or {}).get("cawiki") or {}
    ca_title = ca_link.get("title") or ""
    # Ordre a proposit: titol de l'article enganxat > titol de l'article catala >
    # label de Wikidata > el que hagi escrit l'usuari. Hi ha entitats sense label
    # en catala (Q7231) i el label d'un altre idioma donava «Rosa Luxemburgo».
    name = (title or ca_title
            or ((ent.get("labels") or {}).get("ca") or {}).get("value") or "")
    if not name and not q.startswith("http") and not re.fullmatch(r"[Qq]\d+", q):
        name = q
    if not name:
        warnings.append({"field": "dnom", "msg": "Sense nom en catala a Wikidata: escriu-lo tu"})
    desc = _clean_desc(((ent.get("descriptions") or {}).get("ca") or {}).get("value") or "")
    if not desc:
        warnings.append({"field": "ddesc", "msg": "Sense descripcio en catala a Wikidata: escriu-la tu"})

    birth, bp, bn, bsp = _wd_year(claims, "P569")
    death, dp, dn, dsp = _wd_year(claims, "P570")
    if birth is None:
        warnings.append({"field": "dbirth", "msg": "Wikidata no en dona cap any de naixement. Es obligatori: posa'l tu."})
    elif bp is not None and bp < 9:
        warnings.append({"field": "dbirth", "msg": "La data nomes te precisio de %s, no d'any exacte. Comprova-la." % PREC.get(bp, bp)})
    if death is not None and dp is not None and dp < 9:
        warnings.append({"field": "ddeath", "msg": "La data nomes te precisio de %s, no d'any exacte. Comprova-la." % PREC.get(dp, dp)})
    if bn > 1:
        warnings.append({"field": "dbirth", "msg": "Wikidata en dona %d de diferents (%d anys de separacio). He agafat la preferida (%s)." % (bn, bsp, birth)})
    if dn > 1:
        warnings.append({"field": "ddeath", "msg": "Wikidata en dona %d de diferents (%d anys de separacio). He agafat la preferida (%s)." % (dn, dsp, death)})

    # Mana l'ordre de P106, no el de CAT_BY_P106. Wikidata posa «escriptor»
    # (Q36180) a tothom qui hagi escrit res, i amb l'ordre de la nostra llista
    # —literature abans que music— Verdi i Beethoven sortien de literatura.
    # A P106, en canvi, la principal va primer: Verdi obre amb «compositor»,
    # Leonardo amb «pintor», Voltaire amb «filosof». Per aixo guanya la categoria
    # de l'ocupacio que apareix abans.
    occ = ids_of("P106")
    primera = {}
    for i, q in enumerate(occ):
        for slug, qids in CAT_BY_P106:
            if q in qids:
                primera.setdefault(slug, i)
    # Art nomes si va ABANS que pintura, literatura, musica o cinema: Wikidata hi posa moltes
    # ocupacions secundaries (Van Gogh porta «dibuixant» a la vuitena) i sense aixo tothom
    # sortiria amb art. Miquel Angel (escultor primer) i Rodin si que el mantenen.
    rivals = [primera[c] for c in ART_EXCLOU if c in primera]
    if "art" in primera and rivals and primera["art"] > min(rivals):
        primera.pop("art")
    cats = sorted(primera, key=primera.get)[:2]
    if not cats:
        warnings.append({"field": "dcat", "msg": "No he pogut deduir la categoria de l'ocupacio (P106) de Wikidata: tria-la tu"})

    gender = ""
    g = ids_of("P21")
    if g:
        gender = "F" if g[0] == "Q6581072" else ("M" if g[0] == "Q6581097" else "")

    if not wiki_url:
        if ca_title:
            wiki_url = "https://ca.wikipedia.org/wiki/" + urllib.parse.quote(ca_title.replace(" ", "_"))
        else:
            warnings.append({"field": "dwiki", "msg": "Aquesta entitat no te article a la Viquipedia catalana"})

    # Nota d'incertesa per al camp `approx` de PEOPLE. Es construeix dels MATEIXOS fets que
    # ja alimenten els avisos de dalt, pero mentre que l'avis es per a qui afegeix la persona
    # (i desapareix), aixo queda desat i ho veu qui fa servir l'eina: la fitxa ensenya «~406»
    # i la nota, i els jocs cronologics eviten emparellar-lo amb algu massa a prop.
    # Es genera SOL a proposit: si depengues de recordar-se'n, el camp quedaria a mitges i el
    # guard dels jocs seria fals.
    # Nomes un CODI, no una frase: el text viu al diccionari de l'index (cro_date_*), que es
    # crom d'UI i s'ha de poder traduir. Tres valors possibles i prou; l'index no en pinta cap
    # altre. Dues regles independents:
    #   precisio pitjor que l'any  -> aproximada
    #   mes d'una data a Wikidata  -> disputada
    inexacta = (birth is not None and bp is not None and bp < 9) or \
               (death is not None and dp is not None and dp < 9)
    # «Disputada» vol dir que les fonts DISCREPEN, no que n'hi hagi mes d'una. Mesurat sobre
    # les 91 persones de la BD: 19 tenen mes d'una data de naixement, pero 9 d'aquestes nomes
    # se separen 1 o 2 anys —el canvi de calendari julia/gregoria (Newton 1642/1643), o un
    # arrodoniment (Colom, Aristotil, Confuci)— i aixo no es cap disputa. Per sobre dels 2 anys
    # el salt es net: Jesus 5, Carlemany 6, Plutarc 10, Laozi 33, Safo 40, Atila 105, Buda 123.
    # Importa perque el flag tanca 60 anys de parelles als jocs: marcar-hi Newton seria soroll.
    DISPUTA_MIN = 2
    disputada = bsp > DISPUTA_MIN or dsp > DISPUTA_MIN
    approx = ("aprox_disputada" if (inexacta and disputada)
              else "aprox" if inexacta
              else "disputada" if disputada
              else "")
    # QUINA punta és la dubtosa (29/11/2026): 'naix', 'mort', o '' si ho són totes dues. La barra
    # només difumina aquella punta, la fitxa hi posa la ~ i els jocs, que pregunten pel naixement O
    # per la mort, poden fer servir sense límit la data segura.
    dub_n = (birth is not None and ((bp is not None and bp < 9) or bsp > DISPUTA_MIN))
    dub_m = (death is not None and ((dp is not None and dp < 9) or dsp > DISPUTA_MIN))
    approx_on = "naix" if (dub_n and not dub_m) else ("mort" if (dub_m and not dub_n) else "")

    es = _es_fields(ent, name)
    en = _en_fields(ent, name)
    if not en["desc_en"]:
        warnings.append({"field": "ddesc_en", "msg": "Wikidata no en te descripcio en angles"})
    if not en["wiki_en"]:
        warnings.append({"field": "dwiki_en", "msg": "No hi ha article a la Viquipedia en angles"})
    if es["desc_es_src"] == "en":
        warnings.append({"field": "ddesc_es", "msg": "Wikidata no en te descripcio en castella: he posat l'anglesa"})
    elif not es["desc_es"]:
        warnings.append({"field": "ddesc_es", "msg": "Sense descripcio en castella ni en angles a Wikidata"})
    if es["wiki_es_src"] == "en":
        warnings.append({"field": "dwiki_es", "msg": "No hi ha article a la Viquipedia en castella: enllaç a l'anglesa"})

    # Regió del lloc de naixement: NOMÉS per avisar (veure REGIONS), el camp `regio` el posa en Bernat.
    # La revisió de tota la BD no la demana (regio_of={}); afegint-ne una sola, es pregunta aquí.
    bpl = _birthplace(ent)
    if regio_of is None:
        regio_of = _regions_of_places([bpl]) or {}
    neix = regio_of.get(bpl, "") if bpl else ""
    if neix:
        warnings.append({"field": "dregio", "msg": "Nascut a %s. Si només és rellevant allà (no als jocs ni per a tothom), marca-ho a «Local de»." % REGIO_VALORS.get(neix, neix)})

    # Tags automàtics (veure _tags_of). None = Wikidata no ha respost: la revisió no hi toca res.
    if tags_of is None:
        tags_of = _tags_of([qid])
        if tags_of is None:
            warnings.append({"field": "dtags", "msg": "No he pogut calcular els tags (Wikidata no respon): es quedarà sense"})
    tags = None if tags_of is None else tags_of.get(qid, [])
    if tags is not None and death is None:
        tags = [t for t in tags if not t.startswith("mort_")]

    return {"human": True, "name": name, "desc": desc, "birth": birth, "death": death, "tags": tags,
            "cats": cats, "gender": gender, "wiki": wiki_url, "approx": approx, "approx_on": approx_on if approx else "",
            "name_es": es["name_es"], "desc_es": es["desc_es"], "wiki_es": es["wiki_es"],
            "name_en": en["name_en"], "desc_en": en["desc_en"], "wiki_en": en["wiki_en"],
            "sitelinks": len(ent.get("sitelinks") or {}), "warnings": warnings,
            "birth_prec": bp, "death_prec": dp}


def resolve_person(q, allow_existing=False):
    """Enllac | QID | nom -> camps per omplir el formulari + avisos."""
    q = (q or "").strip()
    if not q:
        return {"ok": False, "msg": "Escriu un enllac, un QID o un nom"}

    wiki_url, title = "", ""
    if q.startswith("http"):
        if "wikipedia.org" not in q:
            return {"ok": False, "msg": "Nomes enllaços de la Viquipedia"}
        qid, title = _qid_from_wikipedia(q)
        wiki_url = q
        if not qid:
            return {"ok": False, "msg": "Aquest article no te item de Wikidata"}
    elif re.fullmatch(r"[Qq]\d+", q):
        qid = "Q" + q[1:]
    else:
        qid = _qid_from_name(q)
        if not qid:
            return {"ok": False, "msg": "No he trobat res amb aquest nom"}

    e = _wd_get(WD_API + "?action=wbgetentities&ids=%s&props=labels|descriptions|claims|sitelinks"
                "&languages=ca|es|en|mul&format=json&origin=*" % qid)
    ent = ((e or {}).get("entities") or {}).get(qid)
    if not ent or "missing" in ent:
        return {"ok": False, "msg": "Wikidata no retorna cap entitat per a " + qid}
    r = _person_fields(ent, qid, title=title, wiki_url=wiki_url, q=q)
    if not r.get("human"):
        return {"ok": False, "msg": "%s no es una persona (de moment nomes persones)" % qid}
    name = r["name"]

    # Ser ja a PEOPLE nomes es un problema si vols AFEGIR-lo. Per clavar-lo com a
    # personatge del dia es indiferent (de fet es bon senyal), i per aixo qui crida
    # pot demanar que no bloquegi.
    ids_taken, qids_taken = existing_people()
    if qid in qids_taken and not allow_existing:
        return {"ok": False, "msg": "%s ja es a PEOPLE" % qid}

    out = {"ok": True, "qid": qid, "id": _slug_id(name or qid, ids_taken)}
    out.update({k: v for k, v in r.items() if k != "human"})
    return out


def _js_str(s):
    """Literal per a [1] DATA. Les strings son de cometa simple: un ' recte
    deixaria la pagina en blanc, aixi que passa a l'apostrof tipografic."""
    return (s or "").replace("\\", "").replace("'", "\u2019").replace("\n", " ").strip()


def person_literal(d):
    """Literal d'una persona per a [1] DATA.

    TOT el que va dins d'una cometa simple passa per _js_str(): un ' cru s'escapa
    de la string i injecta codi a l'array (CLAUDE.md, «Apostrofs a les strings de
    DATA»). El name i el desc ja hi passaven; el qid, el gender i el wiki no, i
    les dues xarxes de db_add_person no ho veien (el recompte d'objectes seguia
    quadrant i no hi havia cap U+FFFD). L'id, el qid i les cats arriben ja
    validats per db_add_person; se'ls hi passa igualment, que no costa res.
    """
    cats = ",".join("'%s'" % _js_str(c) for c in (d.get("cats") or []))
    death = d.get("death")
    parts = [
        "id:'%s'" % _js_str(d["id"]),
        ("wd:'%s'" % _js_str(d["qid"])) if d.get("qid") else None,
        "name:'%s'" % _js_str(d.get("name")),
        # Castella: SEMPRE presents (buits si no n'hi ha), aixi el check del CI pot exigir-los.
        "name_es:'%s'" % _js_str(d.get("name_es") or d.get("name")),
        # Nom curt per als jocs amb poc espai (8/12/2026). Opcional i triat a mà: sense el camp, el nom sencer.
        ("curt:'%s'" % _js_str(d["curt"].strip())) if (d.get("curt") or "").strip() else None,
        ("curt_es:'%s'" % _js_str(d["curt_es"].strip())) if (d.get("curt_es") or "").strip() else None,
        ("curt_en:'%s'" % _js_str(d["curt_en"].strip())) if (d.get("curt_en") or "").strip() else None,
        "birth:%d" % int(d["birth"]),
        "death:%s" % ("null" if death in (None, "") else int(death)),
        "cats:[%s]" % cats,
        ("gender:'%s'" % _js_str(d["gender"])) if d.get("gender") else None,
        ("wiki:'%s'" % _js_str(d["wiki"])) if d.get("wiki") else None,
        "wiki_es:'%s'" % _js_str(d.get("wiki_es")),
        ("desc:'%s'" % _js_str(d["desc"])) if d.get("desc") else None,
        "desc_es:'%s'" % _js_str(d.get("desc_es")),
        # Anglès (29/11/2026): igual que el castellà, sempre present
        "name_en:'%s'" % _js_str(d.get("name_en") or d.get("name")),
        "wiki_en:'%s'" % _js_str(d.get("wiki_en")),
        "desc_en:'%s'" % _js_str(d.get("desc_en")),
        ("approx:'%s'" % _js_str(d["approx"])) if d.get("approx") else None,
        # data d'alta: als jocs no hi entra fins l'endemà (veure el final de db.js)
        ("alta:'%s'" % _js_str(d["alta"])) if re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(d.get("alta") or "")) else None,
        # quina punta (naix/mort); sense el camp = totes dues (veure _person_fields)
        ("approx_on:'%s'" % _js_str(d["approx_on"])) if d.get("approx") and d.get("approx_on") in ("naix", "mort") else None,
        # Importància (Viquipèdies on té article) i regió: per a «Mostra context» (29/11/2026).
        ("sitelinks:%d" % int(d["sitelinks"])) if str(d.get("sitelinks") or "").isdigit() else None,
        ("regio:'%s'" % _js_str(d["regio"])) if d.get("regio") else None,
        # Tags automàtics de Wikidata (3/12/2026, veure _tags_of)
        ("tags:[%s]" % ",".join("'%s'" % t for t in sorted(set(d["tags"])) if t in TAGS_VALORS))
        if [t for t in (d.get("tags") or []) if t in TAGS_VALORS] else None,
    ]
    return "  {" + ",".join(x for x in parts if x) + "},"


def db_add_person(d):
    """Insereix la persona al final de PEOPLE i committeja. Comprova ABANS que
    els essencials hi son i DESPRES que l'array segueix quadrant."""
    name = (d.get("name") or "").strip()
    if not name:
        return False, "Falta el nom"
    try:
        birth = int(str(d.get("birth")).strip())
    except Exception:
        return False, "Falta l'any de naixement (o no es un numero)"
    death = d.get("death")
    if death not in (None, ""):
        try:
            death = int(str(death).strip())
        except Exception:
            return False, "L'any de mort no es un numero"
        if death < birth:
            return False, "Mor abans de neixer"
    pid = (d.get("id") or "").strip()
    if not re.fullmatch(r"[a-z0-9]+", pid or ""):
        return False, "L'id ha de ser lletres minuscules i xifres"
    # El QID i les categories tenen format tancat: es validen aqui i no s'arreglen
    # despres. Aixi person_literal no ha de confiar en el cos de la peticio.
    qid = (d.get("qid") or "").strip()
    if qid and not re.fullmatch(r"Q\d+", qid):
        return False, "El QID ha de ser Q seguit de xifres"
    cats = [c for c in (d.get("cats") or []) if re.fullmatch(r"[a-z]+", str(c))]

    ids_taken, qids_taken = existing_people()
    if pid in ids_taken:
        return False, "L'id '%s' ja existeix" % pid
    if qid and qid in qids_taken:
        return False, "%s ja es a PEOPLE" % qid

    src0 = read(DB_FILE)
    m = re.search(r"const\s+PEOPLE\s*=\s*\[", src0)
    if not m:
        return False, "No trobo PEOPLE a %s" % DB_FILE
    before, close = count_objects(src0, m.end())

    approx = (d.get("approx") or "").strip()
    if approx not in ("", "aprox", "disputada", "aprox_disputada"):
        return False, "Codi d'incertesa desconegut: %r" % approx
    if (d.get("approx_on") or "") not in ("", "naix", "mort"):
        return False, "approx_on desconegut: %r (naix, mort o res)" % d.get("approx_on")
    # Una o més regions (multiselecció, 29/11/2026), en l'ordre de REGIO_VALORS i sense repetir.
    tria = [r for r in re.split(r"[,\s]+", (d.get("regio") or "").strip()) if r]
    dolentes = [r for r in tria if r not in REGIO_VALORS]
    if dolentes:
        return False, "Regió no vàlida: %s (només %s)" % (", ".join(dolentes), ", ".join(REGIO_VALORS))
    regio = ",".join(r for r in REGIO_VALORS if r in tria)
    d = dict(d, regio=regio)

    rec = dict(d)
    # Els tags no venen del formulari: es calculen aquí, de Wikidata (veure _tags_of).
    if qid:
        tg = _tags_of([qid])
        rec["tags"] = (tg or {}).get(qid, []) if tg is not None else (d.get("tags") or [])
        if death in (None, ""):
            rec["tags"] = [t for t in rec["tags"] if not t.startswith("mort_")]
    rec["alta"] = date.today().isoformat()   # als jocs, a partir de demà (veure el final de db.js)
    rec.update({"id": pid, "qid": qid, "cats": cats, "approx": approx,
                "birth": birth, "death": death, "name": name})
    head = src0[:close].rstrip()
    if not head.endswith(","):
        head += ","
    new_src = head + "\n" + person_literal(rec) + "\n" + src0[close:]

    # xarxes: l'array ha de quadrar i haver crescut EXACTAMENT en 1
    m2 = re.search(r"const\s+PEOPLE\s*=\s*\[", new_src)
    after, _ = count_objects(new_src, m2.end())
    if after != before + 1:
        return False, "El recompte no quadra (%d -> %d): no toco res" % (before, after)
    if "\ufffd" in new_src:
        return False, "S'han colat caracters corromputs: no toco res"

    with open(os.path.join(REPO, DB_FILE), "w", encoding="utf-8") as f:
        f.write(new_src)
    # Ja no cal regenerar res: db.js es l'unic lloc on viuen les dades i el carreguen les
    # dues pagines. Abans aqui es refeia data.js, que n'era una copia per al joc.
    ok, out = run(["git", "commit", "-m", "BD: afegeix %s" % name, "--", DB_FILE])
    return True, ("Afegit i committejat" if ok else "Afegit (el commit ha fallat: %s)" % out[:120])


# --------------------------------------------------------------------------
# Lectura de la BD (db.js) cap a estructures de Python
# --------------------------------------------------------------------------

def _unescape_js_str(raw):
    """Desescapa el contingut d'una string JS (entre cometes simples)."""
    result = []
    i = 0
    while i < len(raw):
        if raw[i] == '\\' and i + 1 < len(raw):
            nxt = raw[i + 1]
            if nxt == 'u' and i + 5 <= len(raw):
                try:
                    result.append(chr(int(raw[i + 2:i + 6], 16)))
                    i += 6
                    continue
                except ValueError:
                    pass
            result.append("\n" if nxt == "n" else nxt)
            i += 2
        else:
            result.append(raw[i])
            i += 1
    return ''.join(result)


def _split_top_objects(text):
    """Retorna els objectes {...} de primer nivell d'un text d'array JS."""
    objects = []
    i = 0
    n = len(text)
    while i < n:
        if text[i] != '{':
            i += 1
            continue
        depth = 0
        in_str = False
        quote = ''
        j = i
        while j < n:
            c = text[j]
            if in_str:
                if c == '\\':
                    j += 2
                    continue
                if c == quote:
                    in_str = False
            elif c in ("'", '"'):
                in_str = True
                quote = c
            elif c == '{':
                depth += 1
            elif c == '}':
                depth -= 1
                if depth == 0:
                    objects.append(text[i:j + 1])
                    i = j + 1
                    break
            j += 1
        else:
            break
    return objects


def _extract_people_events(html):
    """Extreu PEOPLE i EVENTS de db.js com a llistes de dicts Python."""

    def get_str(text, field):
        m = re.search(field + r":'((?:[^'\\]|\\.)*)'", text)
        if m:
            return _unescape_js_str(m.group(1))
        m = re.search(field + r':"((?:[^"\\]|\\.)*)"', text)
        return _unescape_js_str(m.group(1)) if m else None

    def get_int(text, field):
        m = re.search(field + r':(-?\d+)', text)
        return int(m.group(1)) if m else None

    def get_death(text):
        m = re.search(r'death:(null|-?\d+)', text)
        if not m:
            return None
        return None if m.group(1) == 'null' else int(m.group(1))

    def get_cats(text):
        m = re.search(r'cats:\[([^\]]*)\]', text)
        if not m:
            return []
        return re.findall(r"['\"]([^'\"]+)['\"]", m.group(1))

    def arr_text(name):
        pat = re.search(r'const\s+' + name + r'\s*=\s*\[', html)
        if not pat:
            return ''
        _, close = count_objects(html, pat.end())
        return html[pat.end():close]

    people = []
    for obj in _split_top_objects(arr_text('PEOPLE')):
        entry = {
            'id':     get_str(obj, 'id'),
            'wd':     get_str(obj, 'wd') or '',
            'name':   get_str(obj, 'name'),
            'birth':  get_int(obj, 'birth'),
            'death':  get_death(obj),
            'cats':   get_cats(obj),
            'gender': get_str(obj, 'gender') or '',
            'wiki':   get_str(obj, 'wiki') or '',
            'desc':   get_str(obj, 'desc') or '',
        }
        # Opcional: nota d'incertesa de les dates. Nomes la porten unes poques persones
        # (antigues, amb precisio de segle o amb fonts en conflicte), pero el guard dels
        # jocs cronologics hi depen: si no s'hi copies, es perdria en llegir la BD.
        approx = get_str(obj, 'approx')
        if approx:
            entry['approx'] = approx
        if entry['id'] and entry['name'] is not None:
            people.append(entry)

    events = []
    for obj in _split_top_objects(arr_text('EVENTS')):
        entry = {
            'id':        get_str(obj, 'id'),
            'name':      get_str(obj, 'name'),
            'year':      get_int(obj, 'year'),
            'wiki':      get_str(obj, 'wiki') or '',
            'sitelinks': get_int(obj, 'sitelinks') or 0,
            'desc':      get_str(obj, 'desc') or '',
        }
        imp = get_int(obj, 'imp')
        if imp is not None:
            entry['imp'] = imp
        if entry['id'] and entry['name'] is not None:
            events.append(entry)

    return people, events


def branca_actual():
    ok, b = run(["git", "rev-parse", "--abbrev-ref", "HEAD"])
    return b if ok else "?"


def branques():
    """Branques LOCALS i quina hi ha posada. Nomes locals: canviar a una de remota crearia
    una branca nova sense voler, i aixo no es feina d'un desplegable."""
    ok, out = run(["git", "for-each-ref", "--format=%(refname:short)", "refs/heads/"])
    llista = [l.strip() for l in out.splitlines() if l.strip()] if ok else []
    actual = branca_actual()
    return {"branques": llista, "actual": actual,
            "esperada": BRANCA_BD, "ok": actual == BRANCA_BD}


def canvia_branca(nom):
    """Checkout, amb dues condicions: que la branca existeixi i que l'arbre estigui NET.
    Amb canvis sense committejar el checkout se'ls emporta a l'altra branca o falla a
    mitges, i des d'un desplegable aixo seria una sorpresa lletja."""
    nom = (nom or "").strip()
    info = branques()
    if nom not in info["branques"]:
        return False, "La branca «%s» no existeix en local" % nom
    if nom == info["actual"]:
        return True, "Ja eres a «%s»" % nom
    ok, porcelain = run(["git", "status", "--porcelain"])
    if ok and [l for l in porcelain.splitlines() if l.strip()]:
        return False, ("Tens canvis sense committejar. Committeja'ls o desa'ls "
                       "abans de canviar de branca.")
    ok, out = run(["git", "checkout", nom])
    if not ok:
        return False, "No s'ha pogut canviar: %s" % out[:160]
    return True, "Ara ets a «%s»" % nom


def git_state():
    ok, branch = run(["git", "rev-parse", "--abbrev-ref", "HEAD"])
    branch = branch if ok else "?"

    ok, porcelain = run(["git", "status", "--porcelain"])
    dirty = len([l for l in porcelain.splitlines() if l.strip()]) if ok else 0

    # --left-right compta darrere...davant respecte del remot
    ahead = behind = 0
    ok, counts = run(["git", "rev-list", "--left-right", "--count",
                      "origin/%s...HEAD" % branch])
    if ok and counts:
        parts = counts.split()
        if len(parts) == 2:
            behind, ahead = int(parts[0]), int(parts[1])

    return {"branch": branch, "dirty": dirty, "ahead": ahead, "behind": behind,
            "branch_ok": branch == BRANCA_BD, "branca_bd": BRANCA_BD}


# --------------------------------------------------------------------------
# CI (gh)
# --------------------------------------------------------------------------

def ci_state():
    blank = {"conclusion": "unknown", "name": "CI", "when": "", "url": ""}
    ok, out = run([
        "gh", "run", "list", "--workflow", "CI", "--limit", "1",
        "--json", "conclusion,status,displayTitle,createdAt,url",
    ], timeout=25)
    if not ok or not out:
        return blank
    try:
        runs = json.loads(out)
    except Exception:
        return blank
    if not runs:
        return blank
    r = runs[0]
    # Un run en curs no te conclusion: ho marquem com a "in_progress"
    concl = r.get("conclusion") or ("in_progress" if r.get("status") != "completed" else "unknown")
    return {
        "conclusion": concl,
        "name": (r.get("displayTitle") or "CI")[:48],
        "when": ago(r.get("createdAt", "")),
        "url": r.get("url", ""),
    }


# --------------------------------------------------------------------------
# comptadors de la base de dades (db.js)
# --------------------------------------------------------------------------

def count_objects(src, i):
    """
    Compta els objectes de primer nivell d'un array, comencant a `i` (just
    despres del [ que l'obre). Retorna (compte, index_del_claudator_de_tancar).

    Camina els caracters portant la compta de profunditat i saltant-se el que
    hi ha dins de strings, perque una descripcio amb un [ o un { no desquadri
    el recompte. Les strings de DATA son sempre de cometa simple.

    ⚠️ Els comentaris s'han de saltar ABANS de mirar les cometes: dins de DATA
    n'hi ha molts i porten apostrofs catalans («// Tomas d'Aquino»), que si no
    es tracten obren una string fantasma i desquadren tot el recompte.
    """
    depth = 0            # profunditat DINS de l'array
    count = 0
    in_str = False
    quote = ""
    n = len(src)
    while i < n:
        ch = src[i]
        if in_str:
            if ch == "\\":
                i += 2
                continue
            if ch == quote:
                in_str = False
            i += 1
            continue
        # comentaris primer que res (veure l'avis del docstring)
        if ch == "/" and i + 1 < n:
            nxt = src[i + 1]
            if nxt == "/":
                j = src.find("\n", i)
                i = n if j == -1 else j + 1
                continue
            if nxt == "*":
                j = src.find("*/", i + 2)
                i = n if j == -1 else j + 2
                continue
        if ch in ("'", '"', "`"):
            in_str = True
            quote = ch
            i += 1
            continue
        if ch in ("{", "["):
            if depth == 0 and ch == "{":
                count += 1
            depth += 1
        elif ch in ("}", "]"):
            if depth == 0 and ch == "]":
                return (count, i)        # tanca l'array: fi
            depth -= 1
        i += 1
    return (count, n)


def count_entries(src, name):
    """Objectes de primer nivell de `const NAME=[ ... ]`."""
    m = re.search(r"const\s+" + name + r"\s*=\s*\[", src)
    if not m:
        return 0
    return count_objects(src, m.end())[0]


def count_marc_blocks(src):
    """
    Blocs de periode de dins de MARCS. Es el numero que importa de veritat:
    els marcs nomes son dos contenidors (Occident, Espanya), pero els blocs
    son contingut escrit a ma i son els que diuen com de plena esta la BD.
    """
    m = re.search(r"const\s+MARCS\s*=\s*\[", src)
    if not m:
        return 0
    _, end = count_objects(src, m.end())
    total = 0
    for bm in re.finditer(r"blocks\s*:\s*\[", src[m.end():end]):
        total += count_objects(src, m.end() + bm.end())[0]
    return total


def db_state():
    src = read(DB_FILE)
    return {
        "people": count_entries(src, "PEOPLE"),
        "events": count_entries(src, "EVENTS"),
        "marcs": count_entries(src, "MARCS"),
        "blocks": count_marc_blocks(src),
        "collections": count_entries(src, "COLLECTIONS"),
        "eras": count_entries(src, "ERAS"),
        "desc_sync": _desc_sync_date(src),
    }


DESC_SYNC_RE = re.compile(r"const\s+DESC_SYNC\s*=\s*'(\d{4}-\d{2}-\d{2})'\s*;")


def _desc_sync_date(src):
    m = DESC_SYNC_RE.search(src)
    return m.group(1) if m else None


# --------------------------------------------------------------------------
# Liveops: el calendari de dies especials dels jocs (liveops.js, 8/12/2026)
# --------------------------------------------------------------------------
# Abans vivia dins de joc.html (PD_PINNED i CON_PINNED). Ara es un fitxer a part, com db.js:
# el dashboard l'escriu sense tocar el codi del joc. Cada llista es un calendari d'un joc, una
# entrada per linia, i la mateixa data pot sortir mes d'un cop si cada entrada es d'una regio
# diferent (`regio`: sense = tothom; 'cat' o 'es' = nomes aquella regio, i mana sobre la global).
# Veure la capçalera de liveops.js i ESTRATEGIA_JOC.md.

LIVEOPS_FILE = "liveops.js"
LO_BLOCK = re.compile(r"(const\s+LIVEOPS\s*=\s*\{)(.*?)(\n\};)", re.DOTALL)
LO_LINE = re.compile(r"^\s*\{(.+)\}\s*,?\s*$")
LO_JOCS = ("pd", "con", "ord", "ad", "mem", "bin", "avisos")   # l'ordre en que s'escriuen al fitxer
# Gent fixada per joc i dia (liveops fase 3): totes les llistes tenen la forma de `con`. Maxim per dia i regio:
# el que hi cap a la partida (Contemporanis 5 parelles; Ordena 5 cartes; Abans o despres, les primeres 5;
# Memory 5 parelles; Bingo, una per casella del 3x3).
FIX_MAX = {"con": 10, "ord": 5, "ad": 5, "mem": 5, "bin": 9}
FIX_NOM = {"con": "Contemporanis", "ord": "Ordena la línia", "ad": "Abans o després", "mem": "Memory", "bin": "Bingo"}


def _lo_list_re(key):
    return re.compile(r"(?:^|\n)[ \t]*%s\s*:\s*\[(.*?)\n[ \t]*\]" % key, re.DOTALL)


def _con_field(body, name):
    m = re.search(r"\b%s\s*:\s*'((?:[^'\\]|\\.)*)'" % name, body)
    return m.group(1) if m else ""


def _con_num(body, name):
    m = re.search(r"\b%s\s*:\s*(null|-?\d+)" % name, body)
    if not m or m.group(1) == "null":
        return None
    return int(m.group(1))


def _lo_bodies(key):
    """Els cossos {…} de les entrades d'un joc, tal com son al fitxer."""
    try:
        src = read(LIVEOPS_FILE)
    except OSError:
        return []
    m = LO_BLOCK.search(src)
    if not m:
        return []
    lm = _lo_list_re(key).search(m.group(2))
    if not lm:
        return []
    return [x.group(1) for x in (LO_LINE.match(l) for l in lm.group(1).splitlines()) if x]


def _lo_regio(r):
    """'' (tothom) o un codi de REGIO_VALORS. Qualsevol altra cosa -> None (invalid)."""
    r = (r or "").strip()
    return r if (r == "" or r in REGIO_VALORS) else None


def parse_pinned():
    """Personatge del dia: [{date, regio, qid, name, note}] ordenat per data. Nomes llegeix."""
    out = []
    for b in _lo_bodies("pd"):
        note = _con_field(b, "nota")
        name = note.split("—")[0].strip() if note else ""
        qid = _con_field(b, "qid")
        out.append({"date": _con_field(b, "dia"), "regio": _con_field(b, "regio"),
                    "qid": qid, "name": name or qid, "note": note})
    out.sort(key=lambda p: (p["date"], p["regio"]))
    return out


def _con_tags(body):
    m = re.search(r"\btags\s*:\s*\[([^\]]*)\]", body)
    return re.findall(r"'([a-z_]+)'", m.group(1)) if m else []


def parse_con_pinned(joc="con"):
    """Gent fixada d'un joc: [{date, regio, qid, name, by, dy, approx, approx_on, tags, desc, …_es, …_en}]. Nomes llegeix."""
    out = []
    for b in _lo_bodies(joc):
        out.append({"joc": joc, "approx_on": _con_field(b, "approx_on"), "tags": _con_tags(b),
            "eix": bool(re.search(r"\beix\s*:\s*(1|true)\b", b)),
            "pos": int((re.search(r"\bpos\s*:\s*(\d+)", b) or [0, 0])[1]),
            "date": _con_field(b, "dia"), "regio": _con_field(b, "regio"),
            "qid": _con_field(b, "qid"), "name": _con_field(b, "name"),
            "by": _con_num(b, "by"), "dy": _con_num(b, "dy"),
            "approx": _con_field(b, "approx"), "desc": _con_field(b, "desc"),
            "name_es": _con_field(b, "name_es"), "desc_es": _con_field(b, "desc_es"),
            "name_en": _con_field(b, "name_en"), "desc_en": _con_field(b, "desc_en"),
        })
    out.sort(key=lambda p: (p["date"], p["regio"]))
    return out


def _lo_pd_line(e):
    reg = (",regio:'%s'" % e["regio"]) if e.get("regio") else ""
    note = (e.get("note") or "").replace("\n", " ").strip()
    return "{dia:'%s'%s,qid:'%s',nota:'%s'}" % (e["date"], reg, e["qid"], _js_str(note))


def _lo_con_line(e):
    """⚠️ `name` i `desc` passen per _js_str(): un apostrof recte de «Joana d'Arc» tancaria la
    cadena i deixaria el joc en blanc."""
    reg = (",regio:'%s'" % e["regio"]) if e.get("regio") else ""
    dy = "null" if e.get("dy") is None else str(int(e["dy"]))
    extra = ",eix:1" if e.get("eix") else ""   # Contemporanis: totes les parelles del dia contra aquesta persona
    if e.get("pos"):
        extra += ",pos:%d" % int(e["pos"])   # Abans o després: la carta N (23/12/2026); sense, de les primeres
    if e.get("approx"):
        extra += ",approx:'%s'" % _js_str(e["approx"])
        if e.get("approx_on") in ("naix", "mort"):
            extra += ",approx_on:'%s'" % e["approx_on"]
    if e.get("tags"):   # els fets del Bingo (nobel, monarca, mort_*, naix_*): el joc els necessita si no es a la BD
        extra += ",tags:[%s]" % ",".join("'%s'" % t for t in sorted(set(e["tags"])) if t in TAGS_VALORS)
    if e.get("desc"):
        extra += ",desc:'%s'" % _js_str(e["desc"])
    # Castella i angles, com a PEOPLE: sempre presents, buits si no n'hi ha
    extra += ",desc_es:'%s'" % _js_str(e.get("desc_es"))
    extra += ",name_en:'%s',desc_en:'%s'" % (_js_str(e.get("name_en") or e["name"]), _js_str(e.get("desc_en")))
    by = "null" if e.get("by") is None else str(int(e["by"]))   # el Memory no necessita anys
    return "{dia:'%s'%s,qid:'%s',name:'%s',name_es:'%s',by:%s,dy:%s%s}" % (
        e["date"], reg, e["qid"], _js_str(e["name"]), _js_str(e.get("name_es") or e["name"]),
        by, dy, extra)


# --- Avisos (fase 2, 8/12/2026): el popup dels jocs, programat des del dashboard ---
AVIS_IDIOMES = ("", "_es", "_en")          # ca, es, en: els sufixos dels camps tit/txt/btn
AVIS_TEXTOS = (("tit", 80), ("txt", 320), ("btn", 30))   # camp, llargada maxima
AVIS_DESTINS = ("abansdespres", "ordena", "memory", "contemporanis", "bingo", "personatgedia", "cronograma")
AVIS_JOCS = AVIS_DESTINS[:-1]   # `joc` (23/12/2026): l'avís surt en ENTRAR en aquell joc, no a la portada


def parse_avisos():
    """[{id, des, fins, regio, emoji, desti, tit, txt, btn, tit_es, …}] en l'ordre del fitxer. Nomes llegeix."""
    out = []
    for b in _lo_bodies("avisos"):
        a = {k: _con_field(b, k) for k in ("id", "des", "fins", "regio", "emoji", "desti", "joc")}
        for suf in AVIS_IDIOMES:
            for camp, _ in AVIS_TEXTOS:
                a[camp + suf] = _unescape_js_str(_con_field(b, camp + suf))
        out.append(a)
    return out


def _lo_avis_line(a):
    """Nomes els camps que porten alguna cosa. Tot el text passa per _js_str()."""
    parts = ["id:'%s'" % a["id"], "des:'%s'" % a["des"], "fins:'%s'" % a["fins"]]
    for k in ("regio", "emoji", "desti", "joc"):
        if a.get(k):
            parts.append("%s:'%s'" % (k, _js_str(a[k])))
    for suf in AVIS_IDIOMES:
        for camp, _ in AVIS_TEXTOS:
            if a.get(camp + suf):
                # el text pot portar salts de linia (23/12/2026): van com a \n dins la string
                v = _js_str(a[camp + suf].replace("\n", "\ue000")).replace("\ue000", "\\n")
                parts.append("%s:'%s'" % (camp + suf, v))
    return "{" + ",".join(parts) + "}"


LO_LINIA = {"pd": _lo_pd_line, "avisos": _lo_avis_line}
LO_ORDRE = {"pd": lambda p: (p["date"], p.get("regio") or ""),
            "avisos": lambda a: (a["des"], a["fins"], a["id"])}
for _j in FIX_MAX:   # sort() es estable: dins d'un dia, l'ordre en que es van afegir
    LO_LINIA[_j] = _lo_con_line
    LO_ORDRE[_j] = lambda p: (p["date"], p.get("regio") or "")


def _lo_write(key, entries, commit_msg):
    """Reescriu UNA llista de liveops.js (la resta, tal com era) i committeja el fitxer."""
    src = read(LIVEOPS_FILE)
    m = LO_BLOCK.search(src)
    if not m:
        return False, "No trobo «const LIVEOPS» a liveops.js"
    llistes = {k: (entries if k == key else None) for k in LO_JOCS}
    blocs = []
    for k in LO_JOCS:
        if llistes[k] is None:   # les altres llistes, sense tocar: es reescriuen des del que diuen
            lin = ["{%s}" % b for b in _lo_bodies(k)]
        else:
            ents = sorted(llistes[k], key=LO_ORDRE[k])
            lin = [LO_LINIA[k](e) for e in ents]
        blocs.append("  %s:[%s\n  ]" % (k, "".join("\n    " + l + "," for l in lin)))
    new_src = src[:m.start()] + m.group(1) + "\n" + ",\n".join(blocs) + m.group(3) + src[m.end():]

    if "�" in new_src:
        return False, "S'han colat caracters corromputs: no toco res"
    # xarxa: tornar a llegir el que s'escriuria i comptar
    vell = read(LIVEOPS_FILE)
    with open(os.path.join(REPO, LIVEOPS_FILE), "w", encoding="utf-8") as f:
        f.write(new_src)
    if len(_lo_bodies(key)) != len(entries):
        with open(os.path.join(REPO, LIVEOPS_FILE), "w", encoding="utf-8") as f:
            f.write(vell)
        return False, "El calendari reescrit no quadra: no toco res"
    ok, out = run(["git", "commit", "-m", commit_msg, "--", LIVEOPS_FILE])
    return True, ("Desat i committejat" if ok else "Desat (el commit ha fallat: %s)" % out[:120])


def _lo_dia(d):
    """Valida data i regio d'una peticio. (ds, regio, error)."""
    ds = (d.get("date") or "").strip()
    reg = _lo_regio(d.get("regio"))
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", ds):
        return ds, reg, "Data invalida (cal AAAA-MM-DD)"
    try:
        datetime.strptime(ds, "%Y-%m-%d")
    except ValueError:
        return ds, reg, "Aquesta data no existeix"
    if reg is None:
        return ds, reg, "Regio invalida"
    return ds, reg, None


def _lo_nom_regio(reg):
    return " (%s)" % REGIO_VALORS[reg] if reg else ""


def pinned_set(d):
    """Clava (o reassigna) un dia del Personatge del dia. {date, regio, qid, name, note}."""
    ds, reg, err = _lo_dia(d)
    if err:
        return False, err
    qid = (d.get("qid") or "").strip().upper()
    if not re.fullmatch(r"Q\d+", qid):
        return False, "QID invalid"
    if ds < date.today().isoformat():
        return False, "El %s ja ha passat: els dies emesos no es toquen" % ds
    note = (d.get("note") or "").strip() or (d.get("name") or "").strip() or qid
    entries = [p for p in parse_pinned() if (p["date"], p["regio"]) != (ds, reg)]
    entries.append({"date": ds, "regio": reg, "qid": qid, "note": note})
    return _lo_write("pd", entries, "Joc: clava %s al %s%s" % (note.split("—")[0].strip(), ds, _lo_nom_regio(reg)))


def pinned_del(d):
    """Treu un dia clavat del Personatge del dia. {date, regio}."""
    ds, reg, err = _lo_dia(d)
    if err:
        return False, err
    if ds < date.today().isoformat():
        return False, "El %s ja ha passat: l'historic no es desfa" % ds
    pins = parse_pinned()
    keep = [p for p in pins if (p["date"], p["regio"]) != (ds, reg)]
    if len(keep) == len(pins):
        return False, "El %s%s no estava clavat" % (ds, _lo_nom_regio(reg))
    gone = next(p for p in pins if (p["date"], p["regio"]) == (ds, reg))
    return _lo_write("pd", keep, "Joc: desclava %s (%s%s)" % (gone["name"], ds, _lo_nom_regio(reg)))


def pd_state():
    pins = parse_pinned()
    today = date.today().isoformat()
    upcoming = [p for p in pins if p["date"] > today]
    cushion = None
    if upcoming:
        nxt = datetime.strptime(upcoming[0]["date"], "%Y-%m-%d").date()
        cushion = (nxt - date.today()).days
    return {
        "pinned": len(pins),
        "future": len(upcoming),
        "next": upcoming[0]["date"] if upcoming else None,
        "cushion": cushion,
    }


def con_pinned_set(d):
    """AFEGEIX algu als fixats d'un dia d'un joc (fins a FIX_MAX[joc] per dia i regio). {joc, date, regio, qid}.
    Si no hi caben tots a les parelles, el joc en descarta els minims i els omple l'algoritme: aqui no es valida
    (el diagnostic el fa el mateix joc, des del dashboard, amb ?dia=).

    Els anys i l'`approx` NO els envia el navegador: es resolen aqui des de Wikidata, com
    a [1] DATA. Si depengues del formulari, l'`approx` quedaria a mitges i el guard
    d'APX_GAP del joc seria fals.
    """
    joc = d.get("joc") or "con"
    if joc not in FIX_MAX:
        return False, "Joc desconegut"
    ds, reg, err = _lo_dia(d)
    if err:
        return False, err
    qid = (d.get("qid") or "").strip().upper()
    if not re.fullmatch(r"Q\d+", qid):
        return False, "QID invalid"
    if ds < date.today().isoformat():
        return False, "El %s ja ha passat: els dies emesos no es toquen" % ds

    # allow_existing: que ja sigui a PEOPLE no es cap problema. El joc busca per QID i
    # forca l'entitat de la BD, aixi que el pin funciona igual (i no el duplica).
    r = resolve_person(qid, allow_existing=True)
    if not r.get("ok"):
        return False, r.get("msg") or "No he pogut resoldre %s" % qid
    if r.get("birth") is None and joc != "mem":
        return False, ("%s no te any de naixement a Wikidata, i «%s» el necessita "
                       "per poder preguntar res: no es pot fixar." % (r.get("name") or qid, FIX_NOM[joc]))

    entries = parse_con_pinned(joc)
    dia = [p for p in entries if (p["date"], p["regio"]) == (ds, reg)]
    if any(p["qid"] == qid for p in dia):
        return False, "%s ja hi és, el %s%s" % (r.get("name") or qid, ds, _lo_nom_regio(reg))
    if len(dia) >= FIX_MAX[joc]:
        return False, "El %s%s ja en té %d, el màxim per a «%s»" % (ds, _lo_nom_regio(reg), FIX_MAX[joc], FIX_NOM[joc])
    entries.append({"date": ds, "regio": reg, "qid": qid, "name": r.get("name") or qid,
                    "pos": int(d.get("pos") or 0) if joc in ("ad", "bin") else 0,
                    "by": r["birth"], "dy": r.get("death"),
                    "approx": r.get("approx") or "", "approx_on": r.get("approx_on") or "",
                    "tags": r.get("tags") or [], "desc": r.get("desc") or "",
                    "name_es": r.get("name_es") or "", "desc_es": r.get("desc_es") or "",
                    "name_en": r.get("name_en") or "", "desc_en": r.get("desc_en") or ""})
    return _lo_write(joc, entries, "Joc: fixa %s a «%s» el %s%s"
                     % (r.get("name") or qid, FIX_NOM[joc], ds, _lo_nom_regio(reg)))


def con_pinned_eix(d):
    """Contemporanis (11/12/2026): fa (o desfà) l'EIX d'un dia, la persona contra qui van les 5 parelles.
    {date, regio, qid}: un sol eix per dia i regio; marcar-ne un desmarca l'altre. Tornar a marcar el mateix
    el desfà (el dia torna a ser de parelles barrejades)."""
    ds, reg, err = _lo_dia(d)
    if err:
        return False, err
    if ds < date.today().isoformat():
        return False, "El %s ja ha passat: els dies emesos no es toquen" % ds
    qid = (d.get("qid") or "").strip().upper()
    pins = parse_con_pinned("con")
    dia = [p for p in pins if (p["date"], p["regio"]) == (ds, reg)]
    tria = next((p for p in dia if p["qid"] == qid), None)
    if not tria:
        return False, "%s no és fixat al Contemporanis el %s%s" % (qid, ds, _lo_nom_regio(reg))
    treu = tria.get("eix")
    for p in dia:
        p["eix"] = (p is tria) and not treu
    if treu:
        return _lo_write("con", pins, "Joc: el %s%s el Contemporanis ja no té eix" % (ds, _lo_nom_regio(reg)))
    return _lo_write("con", pins, "Joc: %s, eix del Contemporanis el %s%s" % (tria["name"], ds, _lo_nom_regio(reg)))


def con_pinned_del(d):
    """Treu fixats d'un dia d'un joc. {joc, date, regio, qid?}: amb qid, nomes aquell; sense, tots els del dia."""
    joc = d.get("joc") or "con"
    if joc not in FIX_MAX:
        return False, "Joc desconegut"
    ds, reg, err = _lo_dia(d)
    if err:
        return False, err
    if ds < date.today().isoformat():
        return False, "El %s ja ha passat: l'historic no es desfa" % ds
    qid = (d.get("qid") or "").strip().upper()
    pins = parse_con_pinned(joc)
    treu = lambda p: (p["date"], p["regio"]) == (ds, reg) and (not qid or p["qid"] == qid)
    keep = [p for p in pins if not treu(p)]
    gone = [p for p in pins if treu(p)]
    if not gone:
        return False, "El %s%s no hi tenia ningú fixat" % (ds, _lo_nom_regio(reg))
    noms = gone[0]["name"] if len(gone) == 1 else "%d fixats" % len(gone)
    return _lo_write(joc, keep, "Joc: treu %s de «%s» (%s%s)" % (noms, FIX_NOM[joc], ds, _lo_nom_regio(reg)))

def avis_set(d):
    """Crea o reescriu un avis (per id). Ho valida tot aqui: el joc es refia del fitxer."""
    a = {"id": (d.get("id") or "").strip().lower()}
    if not re.fullmatch(r"[a-z0-9-]{2,40}", a["id"]):
        return False, "L'id ha de ser de 2 a 40 lletres minuscules, xifres o guionets"
    for k in ("des", "fins"):
        a[k] = (d.get(k) or "").strip()
        try:
            datetime.strptime(a[k], "%Y-%m-%d")
        except ValueError:
            return False, "Data invalida a «%s» (cal AAAA-MM-DD)" % ("Des de" if k == "des" else "Fins a")
    if a["fins"] < a["des"]:
        return False, "«Fins a» no pot ser abans de «Des de»"
    for mid, mdes, mfins in _metes_de_lavis(a["id"]):
        if (d.get("joc") or "").strip():
            return False, "Aquest avis presenta el metajoc «%s»: ha de sortir a la portada dels jocs" % mid
        if a["des"] > mdes or a["fins"] < mfins:
            return False, "Aquest avis presenta el metajoc «%s» (%s a %s): ha de cobrir tots aquests dies" % (mid, mdes, mfins)
    reg = _lo_regio(d.get("regio"))
    if reg is None:
        return False, "Regio invalida"
    a["regio"] = reg
    a["desti"] = (d.get("desti") or "").strip()
    if a["desti"] and a["desti"] not in AVIS_DESTINS:
        return False, "Desti desconegut: %r" % a["desti"]
    a["joc"] = (d.get("joc") or "").strip()
    if a["joc"] and a["joc"] not in AVIS_JOCS:
        return False, "Joc desconegut: %r" % a["joc"]
    if a["joc"]:
        a["desti"] = ""   # dins d'un joc, el boto nomes tanca l'avis (i ja ets al joc)
    a["emoji"] = (d.get("emoji") or "").strip()[:8]
    algun = False
    for suf, nom in zip(AVIS_IDIOMES, ("català", "castellà", "anglès")):
        for camp, mx in AVIS_TEXTOS:
            v = str(d.get(camp + suf) or "")
            if camp == "txt":   # el text conserva els salts de linia (com a molt una linia en blanc seguida)
                v = re.sub(r"\n{3,}", "\n\n", "\n".join(re.sub(r"[ \t\r]+", " ", l).strip() for l in v.split("\n"))).strip()
            else:
                v = re.sub(r"\s+", " ", v).strip()
            if len(v) > mx:
                return False, "En %s, el %s passa de %d caracters" % (nom, {"tit": "titol", "txt": "text", "btn": "boto"}[camp], mx)
            a[camp + suf] = v
        te = [a[c + suf] for c, _ in AVIS_TEXTOS]
        if any(te):
            if not (a["tit" + suf] and a["txt" + suf]):
                return False, "En %s hi falta el titol o el text (o tots dos o cap)" % nom
            if (a["desti"] or a["joc"]) and not a["btn" + suf]:
                return False, "En %s hi falta el text del boto" % nom
            algun = True
    if not algun:
        return False, "Cal el titol i el text en almenys un idioma"
    entries = [x for x in parse_avisos() if x["id"] != a["id"]]
    nou = len(entries) == len(parse_avisos())
    entries.append(a)
    return _lo_write("avisos", entries, "Avis: %s «%s» (%s – %s)%s" % (
        "nou" if nou else "canvia", a["id"], a["des"], a["fins"], _lo_nom_regio(reg)))


def _metes_de_lavis(aid):
    """Metajocs (LIVEOPS.meta, escrits a ma) que es presenten amb l'avis `aid`: [(id, des, fins)]."""
    try:
        src = read(LIVEOPS_FILE)
    except OSError:
        return []
    i = src.find("LIVEOPS.meta=[")
    if i < 0:
        return []
    blk = src[i:src.find("\n];", i)]
    out = []
    for m in re.finditer(r"\{id:'([^']+)',des:'([^']+)',fins:'([^']+)'(.*?)\bavis:'([^']+)'", blk, re.S):
        if m.group(5) == aid:
            out.append((m.group(1), m.group(2), m.group(3)))
    return out


def avis_del(d):
    aid = (d.get("id") or "").strip()
    metes = _metes_de_lavis(aid)
    if metes:
        return False, "Aquest avis presenta el metajoc «%s»: sense ell, ningu sabria que hi ha metajoc. Canvia-li l'avis a LIVEOPS.meta primer." % metes[0][0]
    tots = parse_avisos()
    keep = [x for x in tots if x["id"] != aid]
    if len(keep) == len(tots):
        return False, "No hi ha cap avis «%s»" % aid
    return _lo_write("avisos", keep, "Avis: esborra «%s»" % aid)


# --------------------------------------------------------------------------
# Aniversaris propers (des de PEOPLE)
# --------------------------------------------------------------------------

# PEOPLE nomes guarda l'ANY: sense mes i dia no hi ha «propers 30 dies». El dia
# el demanem a Wikidata, pero NOMES per als QIDs que ja tenim a la BD —no es cap
# cerca oberta— i es guarda en cau: una data de naixement no canvia mai.
ANNIV_CACHE = os.path.join(REPO, "_tools", ".anniv_cache.json")


def _anniv_cache():
    try:
        with open(ANNIV_CACHE, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def _fetch_daymonth(qids):
    """{qid: {'b':'MM-DD'|None, 'd':'MM-DD'|None}} per als qids que falten al cau."""
    out = {}
    for i in range(0, len(qids), 50):          # l'API accepta 50 ids per crida
        lot = qids[i:i + 50]
        data = _wd_get(WD_API + "?action=wbgetentities&ids=%s&props=claims"
                       "&format=json&origin=*" % "|".join(lot))
        for qid in lot:
            ent = ((data or {}).get("entities") or {}).get(qid) or {}
            claims = ent.get("claims") or {}
            rec = {"b": None, "d": None}
            for pid, key in (("P569", "b"), ("P570", "d")):
                for c in (claims.get(pid) or []):
                    val = (((c.get("mainsnak") or {}).get("datavalue") or {}).get("value") or {})
                    # precisio 11 = dia. Menys que aixo no serveix per a un aniversari.
                    if val.get("precision", 0) < 11:
                        continue
                    t = val.get("time") or ""
                    m = re.match(r"[+-]\d+-(\d{2})-(\d{2})", t)
                    if m and m.group(1) != "00" and m.group(2) != "00":
                        rec[key] = m.group(1) + "-" + m.group(2)
                        break
            out[qid] = rec
    return out


ANNIV_ROUND = 25       # que compta com a rodo: quarts de segle (25, 50, 75, 100...)
ANNIV_WINDOW = 365     # horitzo en dies


def anniv_state(window=ANNIV_WINDOW):
    """
    Aniversaris RODONS (de naixement o de mort) dels propers `window` dies.

    Nomes multiples de 25: ningu clava un personatge per celebrar-li 73 anys de
    res. Aixo fa la llista molt escassa, i per aixo la finestra es de dotze mesos
    i no de trenta dies: un centenari es una efemeride d'escala anual i es
    planifica amb temps —a 90 dies la caixa sortia buida; a un any, hi ha els 200
    de Beethoven i els 300 de Newton—. Els multiples de 100 van marcats a part.
    """
    people = [p for p in _extract_people_events(read(DB_FILE))[0] if p.get("wd")]
    cache = _anniv_cache()
    falten = [p["wd"] for p in people if p["wd"] not in cache]
    if falten:
        try:
            cache.update(_fetch_daymonth(falten))
            with open(ANNIV_CACHE, "w", encoding="utf-8") as f:
                json.dump(cache, f, ensure_ascii=False, indent=1, sort_keys=True)
        except Exception:
            pass                                # sense xarxa: tirem del que ja hi hagi

    today = date.today()
    out = []
    for p in people:
        rec = cache.get(p["wd"]) or {}
        for key, camp, mena in (("b", "birth", "naixement"), ("d", "death", "mort")):
            md, orig = rec.get(key), p.get(camp)
            if not md or orig is None:
                continue
            mm, dd = int(md[:2]), int(md[3:])
            for any_ in (today.year, today.year + 1):   # la finestra pot creuar l'any
                try:
                    quan = date(any_, mm, dd)
                except ValueError:                       # 29 de febrer en any no de traspas
                    continue
                if not (today <= quan <= today + timedelta(days=window)):
                    continue
                anys = any_ - orig
                if anys <= 0 or anys % ANNIV_ROUND:
                    continue
                out.append({
                    "date": quan.isoformat(), "qid": p["wd"], "name": p["name"],
                    "desc": p.get("desc", ""), "kind": mena, "years": anys,
                    "century": anys % 100 == 0,
                })
    out.sort(key=lambda a: a["date"])
    return out


# --------------------------------------------------------------------------
# Dies internacionals (suggeriments de dia per a «Gent fixada», 8/12/2026)
# --------------------------------------------------------------------------

# Una llista a part de la dels aniversaris: un dia internacional no porta cap persona, suggereix un
# TEMA i la gent la tria en Bernat. Surten de Wikidata: «dia internacional» (Q2558684) amb data fixa
# (P837 = un dia del calendari; els mobils, tipus «segon diumenge de novembre», queden fora). N'hi ha
# ~525 i molts son petits: nomes els que tenen article en DIES_MIN_SL Viquipedies o mes (amb 30, ~100
# a l'any, uns 9 per mes; el mateix criteri d'importancia que els sitelinks de PEOPLE).
# Cau d'una setmana a disc: canvien poc, i aixi el dashboard no espera Wikidata cada cop que arrenca.
DIES_CACHE = os.path.join(REPO, "_tools", ".dies_cache.json")
DIES_TTL = 7 * 86400
DIES_MIN_SL = 30
_MESOS_EN = ["January", "February", "March", "April", "May", "June", "July", "August",
             "September", "October", "November", "December"]


def _dies_fetch():
    q = ("SELECT ?d ?dLabel ?dayEn ?sl WHERE { ?d wdt:P31 wd:Q2558684; wdt:P837 ?day; "
         "wikibase:sitelinks ?sl . FILTER(?sl >= %d) ?day rdfs:label ?dayEn . FILTER(lang(?dayEn)=\"en\") "
         "SERVICE wikibase:label { bd:serviceParam wikibase:language \"ca,es,en\". } }" % DIES_MIN_SL)
    d = _wd_get(WDQS + urllib.parse.quote(q))
    if d is None:
        return None
    out, vist = [], set()
    for b in (d.get("results") or {}).get("bindings", []):
        m = re.fullmatch(r"(\w+) (\d{1,2})", b["dayEn"]["value"].strip())
        if not m or m.group(1) not in _MESOS_EN:
            continue                                   # dia mobil: no hi ha data fixa
        md = "%02d-%02d" % (_MESOS_EN.index(m.group(1)) + 1, int(m.group(2)))
        qid = b["d"]["value"].rsplit("/", 1)[-1]
        nom = b["dLabel"]["value"]
        if (qid, md) in vist or re.fullmatch(r"Q\d+", nom):   # sense nom en cap idioma: no diu res
            continue
        vist.add((qid, md))
        out.append({"md": md, "qid": qid, "name": nom, "sl": int(b["sl"]["value"])})
    out.sort(key=lambda x: (x["md"], -x["sl"]))
    return out


def dies_state():
    """Tots els dies internacionals de l'any ({md:'MM-DD', qid, name, sl}), del cau o de Wikidata.
    El dashboard en mostra els del mes que tens obert al calendari."""
    try:
        with open(DIES_CACHE, encoding="utf-8") as f:
            cau = json.load(f)
    except Exception:
        cau = {}
    if cau.get("dies") and time.time() - cau.get("ts", 0) < DIES_TTL and cau.get("min") == DIES_MIN_SL:
        return cau["dies"]
    nous = _dies_fetch()
    if nous is None:
        return cau.get("dies") or []                   # sense xarxa: el que hi hagi, encara que sigui vell
    try:
        with open(DIES_CACHE, "w", encoding="utf-8") as f:
            json.dump({"ts": time.time(), "min": DIES_MIN_SL, "dies": nous}, f, ensure_ascii=False, indent=1)
    except Exception:
        pass
    return nous


# --------------------------------------------------------------------------
# densitat de contingut per segle
# --------------------------------------------------------------------------

_ROMAN_VALS = [
    (1000,'M'),(900,'CM'),(500,'D'),(400,'CD'),(100,'C'),(90,'XC'),
    (50,'L'),(40,'XL'),(10,'X'),(9,'IX'),(5,'V'),(4,'IV'),(1,'I'),
]

def _to_roman(n):
    r = ''
    for v, s in _ROMAN_VALS:
        while n >= v:
            r += s; n -= v
    return r


def _century_label(c):
    """Etiqueta per al segle que comença a l'any c (múltiple de 100)."""
    if c >= 0:
        return "s. " + _to_roman(c // 100 + 1)
    else:
        return "s. " + _to_roman((-c) // 100) + " aC"


def _field_years(src, const_name, field_name):
    """Extreu tots els valors numèrics de 'field_name:N' dins de 'const NAME=[...]'."""
    m = re.search(r'const\s+' + const_name + r'\s*=\s*\[', src)
    if not m:
        return []
    _, end = count_objects(src, m.end())
    chunk = src[m.end():end]
    return [int(x) for x in re.findall(r'\b' + field_name + r'\s*:\s*(-?\d+)', chunk)]


def density_state():
    """Nombre d'ítems (events + naixements) per segle, s. I aC fins avui.
    Segles buits inclosos (n=0) per mostrar els buits. Contingut anterior
    al s. I aC (any -100) s'ignora: massa antic per ser útil com a densitat.
    """
    src = read(DB_FILE)
    years = _field_years(src, "EVENTS", "year") + _field_years(src, "PEOPLE", "birth")

    today_c = (date.today().year // 100) * 100
    # Omple tots els segles del rang amb 0
    counts = {c: 0 for c in range(-100, today_c + 100, 100)}
    for y in years:
        c = (y // 100) * 100
        if c in counts:          # ignora el contingut anterior al s. I aC
            counts[c] += 1

    return [
        {"label": _century_label(c), "year": c, "n": counts[c]}
        for c in sorted(counts)
    ]


# --------------------------------------------------------------------------
# diagnosi de la BD (db.js)
# --------------------------------------------------------------------------

MAX_CATS = 2          # el disseny en permet 0-2 (2 = barra ratllada)
MAX_AGE = 110         # longevitat per sobre de la qual val la pena mirar-s'ho



# --------------------------------------------------------------------------
# Revisio de la BD (22/11/2026): torna a resoldre TOTES les persones amb Q-id com si
# s'afegissin de nou (_person_fields, el mateix que resolve_person) i ensenya les
# diferencies camp per camp. NO escriu res: qui decideix es en Bernat, perque hi ha camps
# triats a ma a posta («J.S. Bach», categories corregides, dates tradicionals) que Wikidata
# contradiria cada vegada. El que rebutja es desa a REVISIO_IGNORA i no torna a sortir
# mentre Wikidata proposi el MATEIX valor (si en proposa un altre, si).
# --------------------------------------------------------------------------
REVISIO_IGNORA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "revisio_ignora.json")
REVISIO_CAMPS = ["name", "name_es", "birth", "death", "cats", "gender",
                 "wiki", "wiki_es", "desc", "desc_es", "approx", "approx_on", "sitelinks", "tags"]


def _ignora_load():
    try:
        with open(REVISIO_IGNORA, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def _obj_val(obj, field):
    """Valor actual d'un camp dins del literal d'una persona, normalitzat per comparar."""
    if field in ("birth", "sitelinks"):
        return _n(obj, field)
    if field == "death":
        m = re.search(r"\bdeath\s*:\s*(null|-?\d+)", obj)
        return None if (not m or m.group(1) == "null") else int(m.group(1))
    if field == "cats":
        return _cats(obj)
    if field == "tags":
        m = re.search(r"\btags\s*:\s*\[([^\]]*)\]", obj)
        return sorted(re.findall(r"'([^']*)'", m.group(1))) if m else []
    v = _f(obj, field)
    return v if v is not None else ""


def _new_val(fields, field):
    v = fields.get(field)
    if field in ("birth", "death", "sitelinks"):
        return v
    if field == "cats":
        return list(v or [])
    if field == "tags":
        return None if v is None else sorted(v)
    return _js_str(v or "")


def _url_norm(u):
    """El mateix enllaç s'escriu de moltes maneres (Sòcrates / S%C3%B2crates, d'Arc / d\\u0027Arc):
    sense normalitzar, la revisio proposaria 22 canvis que no ho son."""
    u = (u or "").replace("\\u0027", "'").replace("\u2019", "'")
    return urllib.parse.unquote(u).replace(" ", "_")


# Marcats d'entrada (es proposa aplicar-los): el que Wikidata sap millor que nosaltres.
# Desmarcats: noms i categories, que solen ser decisions preses a ma.
REVISIO_MARCATS = {"birth", "death", "gender", "wiki", "wiki_es", "desc", "desc_es", "approx", "approx_on", "sitelinks", "tags"}


def db_review():
    src = read(DB_FILE)
    persones = []
    for o, _ in iter_objects(src, "PEOPLE"):
        pid, q = _f(o, "id"), _f(o, "wd")
        if pid and q and re.fullmatch(r"Q\d+", q):
            persones.append((pid, q, o))
    ents = {}
    qids = [q for _, q, _ in persones]
    for k in range(0, len(qids), 50):
        e = _wd_get(WD_API + "?action=wbgetentities&props=labels|descriptions|claims|sitelinks"
                    "&languages=ca|es|en|mul&format=json&origin=*&ids=" + "|".join(qids[k:k + 50]))
        if not e or "entities" not in e:
            return {"ok": False, "msg": "Wikidata no respon: torna-ho a provar"}
        ents.update(e["entities"])
    ign = _ignora_load()
    regio_of = {}   # la regió no es revisa: la posa en Bernat a mà (veure REGIONS)
    tags_all = _tags_of(qids)   # una tanda per a tothom; None = Wikidata no respon i els tags no es toquen
    out, errors = [], []
    for pid, q, o in persones:
        ent = ents.get(q)
        if not ent or "missing" in ent:
            errors.append("%s (%s): Wikidata no la troba" % (pid, q))
            continue
        fl = _person_fields(ent, q, regio_of=regio_of, tags_of=tags_all if tags_all is not None else {})
        if tags_all is None:
            fl["tags"] = None
        if not fl.get("human"):
            errors.append("%s (%s): a Wikidata no consta com a persona" % (pid, q))
            continue
        canvis = []
        for camp in REVISIO_CAMPS:
            old, new = _obj_val(o, camp), _new_val(fl, camp)
            # Wikidata no en sap res: el nostre es millor que res (no es proposa esborrar)
            # (death tambe: sense P570 a Wikidata no vol dir que sigui viu)
            if camp in ("birth", "death", "name", "name_es", "desc", "desc_es", "gender", "wiki") and new in (None, ""):
                continue
            if camp == "tags" and new is None:
                continue
            # Una data amb precisio de segle o mil·lenni no es un any: Atila 406 -> 1000
            prec = fl.get(camp + "_prec")
            if camp in ("birth", "death") and prec is not None and prec < 9:
                continue
            if camp in ("wiki", "wiki_es") and _url_norm(old) == _url_norm(new):
                continue
            # Els sitelinks pugen d'un en un cada setmana: només es proposa quan falten o es mouen un 10%.
            if camp == "sitelinks" and old and new and abs(new - old) < max(3, old * 0.1):
                continue
            if old == new:
                continue
            if (ign.get(pid) or {}).get(camp) == new:
                continue
            canvis.append({"field": camp, "old": old, "new": new, "on": camp in REVISIO_MARCATS})
        if canvis:
            out.append({"id": pid, "qid": q, "name": _f(o, "name") or pid, "changes": canvis})
    return {"ok": True, "people": out, "errors": errors, "total": len(persones)}


def _set_field(obj, field, value):
    """Escriu un camp dins del literal (d'una linia) d'una persona. '' o None esborra els
    opcionals; birth/death/cats tenen format propi."""
    if field == "birth":
        return re.sub(r"\bbirth\s*:\s*-?\d+", "birth:%d" % int(value), obj, count=1)
    if field == "death":
        lit = "null" if value is None else str(int(value))
        if re.search(r"\bdeath\s*:", obj):
            return re.sub(r"\bdeath\s*:\s*(null|-?\d+)", "death:" + lit, obj, count=1)
        return obj[:-1].rstrip() + ",death:" + lit + "}"
    if field == "sitelinks":
        if re.search(r"\bsitelinks\s*:", obj):
            return re.sub(r"\bsitelinks\s*:\s*\d+", "sitelinks:%d" % int(value), obj, count=1)
        return obj[:-1].rstrip() + ",sitelinks:%d}" % int(value)
    if field == "cats":
        lit = "cats:[%s]" % ",".join("'%s'" % _js_str(c) for c in value if re.fullmatch(r"[a-z]+", c))
        return re.sub(r"\bcats\s*:\s*\[[^\]]*\]", lit, obj, count=1)
    if field == "tags":
        bons = sorted(set(t for t in (value or []) if t in TAGS_VALORS))
        obj = re.sub(r",?\btags\s*:\s*\[[^\]]*\]", "", obj, count=1)
        if not bons:
            return obj
        return obj[:-1].rstrip() + ",tags:[%s]}" % ",".join("'%s'" % t for t in bons)
    pat = r",?\b" + field + r"\s*:\s*'(?:[^'\\]|\\.)*'"
    if not value and field in ("approx", "approx_on"):
        return re.sub(pat, "", obj, count=1)
    lit = "%s:'%s'" % (field, _js_str(value))
    if re.search(r"\b" + field + r"\s*:\s*'", obj):
        return re.sub(r"\b" + field + r"\s*:\s*'(?:[^'\\]|\\.)*'", lambda m: lit, obj, count=1)
    return obj[:-1].rstrip() + "," + lit + "}"


def db_review_apply(data):
    """data = {accept:[{id,field,new}], reject:[{id,field,new}]}. Escriu els acceptats a db.js,
    desa els rebutjats a REVISIO_IGNORA (no tornaran a sortir mentre Wikidata proposi el
    mateix) i ho committeja tot."""
    acc, rej = data.get("accept") or [], data.get("reject") or []
    for c in acc + rej:
        if c.get("field") not in REVISIO_CAMPS:
            return {"ok": False, "msg": "Camp desconegut: %r" % c.get("field")}
    src0 = read(DB_FILE)
    m = re.search(r"const\s+PEOPLE\s*=\s*\[", src0)
    if not m:
        return {"ok": False, "msg": "No trobo PEOPLE a %s" % DB_FILE}
    before, close = count_objects(src0, m.end())
    head, block, tail = src0[:m.end()], src0[m.end():close], src0[close:]
    objs = {}
    for o, _ in iter_objects(src0, "PEOPLE"):
        objs[_f(o, "id")] = o
    nous = dict(objs)
    for c in acc:
        pid = c.get("id")
        if pid not in nous:
            return {"ok": False, "msg": "No trobo %r a PEOPLE: no toco res" % pid}
        nous[pid] = _set_field(nous[pid], c["field"], c.get("new"))
    for pid, o in objs.items():
        if nous[pid] != o:
            assert block.count(o) == 1, pid
            block = block.replace(o, nous[pid])
    new_src = head + block + tail
    today = date.today().isoformat()
    if DESC_SYNC_RE.search(new_src):
        new_src = DESC_SYNC_RE.sub("const DESC_SYNC='%s';" % today, new_src, count=1)
    m2 = re.search(r"const\s+PEOPLE\s*=\s*\[", new_src)
    after, _ = count_objects(new_src, m2.end())
    if after != before:
        return {"ok": False, "msg": "El recompte no quadra (%d -> %d): no toco res" % (before, after)}
    if "\ufffd" in new_src:
        return {"ok": False, "msg": "S'han colat caracters corromputs: no toco res"}
    ign = _ignora_load()
    for c in rej:
        ign.setdefault(c["id"], {})[c["field"]] = c.get("new")
    with open(os.path.join(REPO, DB_FILE), "w", encoding="utf-8") as f:
        f.write(new_src)
    with open(REVISIO_IGNORA, "w", encoding="utf-8") as f:
        json.dump(ign, f, ensure_ascii=False, indent=1, sort_keys=True)
    msg = "BD: revisió des de Wikidata (%d canvis aplicats, %d descartats)" % (len(acc), len(rej))
    ok, outc = run(["git", "add", "--", DB_FILE, os.path.relpath(REVISIO_IGNORA, REPO)])
    ok, outc = run(["git", "commit", "-m", msg, "--", DB_FILE, os.path.relpath(REVISIO_IGNORA, REPO)])
    return {"ok": True, "date": today, "applied": len(acc), "ignored": len(rej),
            "msg": ("%d aplicats, %d descartats" % (len(acc), len(rej))) + ("" if ok else " (el commit ha fallat: %s)" % outc[:120])}


def iter_objects(src, const_name):
    """
    Genera (text_de_l_objecte, numero_de_linia) per cada objecte de primer
    nivell de `const NAME=[...]`. Camina els caracters com count_objects
    (saltant strings i comentaris) pero retorna el contingut, no el compte.
    """
    m = re.search(r"const\s+" + const_name + r"\s*=\s*\[", src)
    if not m:
        return
    i = m.end()
    n = len(src)
    depth = 0
    start = None
    in_str = False
    quote = ""
    while i < n:
        ch = src[i]
        if in_str:
            if ch == "\\":
                i += 2
                continue
            if ch == quote:
                in_str = False
            i += 1
            continue
        if ch == "/" and i + 1 < n:
            nxt = src[i + 1]
            if nxt == "/":
                j = src.find("\n", i)
                i = n if j == -1 else j + 1
                continue
            if nxt == "*":
                j = src.find("*/", i + 2)
                i = n if j == -1 else j + 2
                continue
        if ch in ("'", '"', "`"):
            in_str = True
            quote = ch
            i += 1
            continue
        if ch in ("{", "["):
            if depth == 0 and ch == "{":
                start = i
            depth += 1
        elif ch in ("}", "]"):
            if depth == 0 and ch == "]":
                return               # tanca l'array: fi
            depth -= 1
            if depth == 0 and start is not None:
                yield (src[start:i + 1], src.count("\n", 0, start) + 1)
                start = None
        i += 1


def _f(obj, field):
    """Valor d'un camp string (`camp:'text'`). None si no hi es."""
    m = re.search(r"\b" + field + r"\s*:\s*'((?:[^'\\]|\\.)*)'", obj)
    return m.group(1) if m else None


def _n(obj, field):
    """Valor d'un camp numeric. None si no hi es o es null."""
    m = re.search(r"\b" + field + r"\s*:\s*(-?\d+)", obj)
    return int(m.group(1)) if m else None


def _cats(obj):
    """Llista de categories de `cats:['A','B']`. [] si el camp no hi es."""
    m = re.search(r"\bcats\s*:\s*\[([^\]]*)\]", obj)
    if not m:
        return []
    return re.findall(r"'([^']*)'", m.group(1))


def _known_cats(src):
    m = re.search(r"const\s+CAT_COLORS\s*=\s*\{(.*?)\}", src, re.DOTALL)
    return set(re.findall(r"'([^']+)'\s*:", m.group(1))) if m else set()


def _dupes(pairs):
    """[(valor, [etiquetes...])] pels valors que surten mes d'una vegada."""
    seen = {}
    for val, who in pairs:
        seen.setdefault(val, []).append(who)
    return [(v, w) for v, w in seen.items() if len(w) > 1]


def db_set_regio(data):
    """data = {canvis:[{id, regio}]}, des de «Qui hi ha». Canvia NOMÉS el camp `regio` de cada
    persona ('' = global, el treu) i committeja db.js. ⚠️ Canviar la regió d'algú que ja hi és
    altera el repte del dia de qui encara no l'ha jugat: aquests pushos, a les 00:10."""
    canvis = data.get("canvis") or []
    if not canvis:
        return {"ok": False, "msg": "Cap canvi"}
    src0 = read(DB_FILE)
    m = re.search(r"const\s+PEOPLE\s*=\s*\[", src0)
    if not m:
        return {"ok": False, "msg": "No trobo PEOPLE a %s" % DB_FILE}
    before, close = count_objects(src0, m.end())
    head, block, tail = src0[:m.end()], src0[m.end():close], src0[close:]
    objs = {_f(o, "id"): o for o, _ in iter_objects(src0, "PEOPLE")}
    noms = []
    for c in canvis:
        pid = c.get("id")
        if pid not in objs:
            return {"ok": False, "msg": "No trobo %r a PEOPLE: no toco res" % pid}
        tria = [r for r in re.split(r"[,\s]+", str(c.get("regio") or "").strip()) if r]
        if any(r not in REGIO_VALORS for r in tria):
            return {"ok": False, "msg": "Regió desconeguda a %r: no toco res" % pid}
        regio = ",".join(r for r in REGIO_VALORS if r in tria)
        o = objs[pid]
        nou = re.sub(r",?\bregio\s*:\s*'[^']*'", "", o, count=1)
        if regio:
            nou = nou[:-1].rstrip() + ",regio:'%s'}" % regio
        if nou != o:
            assert block.count(o) == 1, pid
            block = block.replace(o, nou)
            noms.append("%s → %s" % (_unescape_js_str(_f(o, "name") or pid), regio or "global"))
    if not noms:
        return {"ok": True, "msg": "Res a canviar", "n": 0}
    new_src = head + block + tail
    m2 = re.search(r"const\s+PEOPLE\s*=\s*\[", new_src)
    after, _ = count_objects(new_src, m2.end())
    if after != before:
        return {"ok": False, "msg": "El recompte no quadra (%d -> %d): no toco res" % (before, after)}
    if "\ufffd" in new_src:
        return {"ok": False, "msg": "S'han colat caracters corromputs: no toco res"}
    with open(os.path.join(REPO, DB_FILE), "w", encoding="utf-8") as f:
        f.write(new_src)
    msg = "BD: regió de %d persones (%s)" % (len(noms), "; ".join(noms))
    ok, outc = run(["git", "commit", "-m", msg, "--", DB_FILE])
    return {"ok": True, "n": len(noms),
            "msg": ("%d canviats" % len(noms)) + ("" if ok else " (el commit ha fallat: %s)" % outc[:120])}


def people_state():
    """Qui hi ha a PEOPLE, per a la secció «Qui hi ha» del dashboard (només lectura).
    regio '' = global (a tothom)."""
    out = []
    for o, _ln in iter_objects(read(DB_FILE), "PEOPLE"):
        out.append({
            "id": _f(o, "id") or "",
            "wd": _f(o, "wd") or "",
            "name": _unescape_js_str(_f(o, "name") or ""),
            "name_es": _unescape_js_str(_f(o, "name_es") or ""),
            "birth": _n(o, "birth"),
            "death": _n(o, "death"),
            "cats": _cats(o),
            "regio": _f(o, "regio") or "",
            "sitelinks": _n(o, "sitelinks"),
            "alta": _f(o, "alta") or "",
        })
    return out


def lint_state():
    """
    Diagnosi de la base de dades: incoherencies que la pagina no et dira
    (no petara, simplement pintara alguna cosa rara o no la pintara).
    Retorna [{sev, txt, who}] amb sev = bad (error) | warn (avis) | ok.
    """
    src = read(DB_FILE)
    cats_ok = _known_cats(src)
    now = date.today().year
    out = []

    def bad(txt, who=""):
        out.append({"sev": "bad", "txt": txt, "who": who})

    def warn(txt, who=""):
        out.append({"sev": "warn", "txt": txt, "who": who})

    people = list(iter_objects(src, "PEOPLE"))
    events = list(iter_objects(src, "EVENTS"))
    colls = list(iter_objects(src, "COLLECTIONS"))
    eras = list(iter_objects(src, "ERAS"))

    # --- ids i QIDs duplicats -------------------------------------------
    for const, items in (("PEOPLE", people), ("EVENTS", events),
                         ("COLLECTIONS", colls)):
        for val, who in _dupes([(_f(o, "id"), "línia %d" % ln)
                                for o, ln in items if _f(o, "id")]):
            bad("%s: id duplicat ‘%s’" % (const, val), " · ".join(who))

    for val, who in _dupes([(_f(o, "wd"), _f(o, "name") or "?")
                            for o, _ in people if _f(o, "wd")]):
        bad("PEOPLE: el QID %s surt %d vegades" % (val, len(who)),
            " · ".join(who))

    # --- personatges -----------------------------------------------------
    for obj, ln in people:
        nom = _f(obj, "name") or ("línia %d" % ln)
        b, d = _n(obj, "birth"), _n(obj, "death")
        viu = re.search(r"\bdeath\s*:\s*null", obj) is not None

        if b is None:
            bad("%s: sense any de naixement" % nom, "línia %d" % ln)
        elif d is not None and d < b:
            bad("%s: mor (%d) abans de néixer (%d)" % (nom, d, b),
                "línia %d" % ln)
        elif d is not None and d - b > MAX_AGE:
            warn("%s: %d anys de vida (%d–%d)" % (nom, d - b, b, d),
                 "revisa-ho, o bé és correcte i ja està")
        elif b > now:
            bad("%s: neix l'any %d, que encara no ha arribat" % (nom, b),
                "línia %d" % ln)

        if d is None and not viu:
            bad("%s: sense any de mort ni death:null" % nom, "línia %d" % ln)

        cs = _cats(obj)
        if len(cs) > MAX_CATS:
            warn("%s: %d categories (el disseny en pinta %d)"
                 % (nom, len(cs), MAX_CATS), " · ".join(cs))
        if len(set(cs)) < len(cs):
            bad("%s: categoria repetida" % nom, " · ".join(cs))
        for c in sorted(set(cs) - cats_ok):
            bad("%s: categoria desconeguda ‘%s’" % (nom, c),
                "no és a CAT_COLORS")

        if not _f(obj, "wd"):
            warn("%s: sense QID" % nom,
                 "no es podrà referenciar des d'una col·lecció")
        if not _f(obj, "wiki"):
            warn("%s: sense enllaç a la Viquipèdia" % nom, "línia %d" % ln)
        if not _f(obj, "desc"):
            warn("%s: sense descripció" % nom, "la fitxa sortirà buida")

    # --- events ----------------------------------------------------------
    for obj, ln in events:
        nom = _f(obj, "name") or ("línia %d" % ln)
        if _n(obj, "year") is None:
            bad("%s: sense any" % nom, "línia %d" % ln)
        if _n(obj, "sitelinks") is None and _n(obj, "imp") is None:
            warn("%s: sense sitelinks ni imp" % nom,
                 "el motor de zoom no sabrà quan mostrar-lo")
        if not _f(obj, "desc"):
            warn("%s: sense descripció" % nom, "la fitxa sortirà buida")

    # --- eres i blocs de marc --------------------------------------------
    for obj, ln in eras:
        nom = _f(obj, "name") or ("línia %d" % ln)
        s, e = _n(obj, "start"), _n(obj, "end")
        if s is not None and e is not None and e <= s:
            bad("ERAS · %s: acaba (%d) abans o quan comença (%d)"
                % (nom, e, s), "línia %d" % ln)

    mm = re.search(r"const\s+MARCS\s*=\s*\[", src)
    if mm:
        _, mend = count_objects(src, mm.end())
        for bmm in re.finditer(r"blocks\s*:\s*\[", src[mm.end():mend]):
            off = mm.end() + bmm.end()
            for obj, ln in iter_objects("const X=[" + src[off:mend], "X"):
                s, e = _n(obj, "start"), _n(obj, "end")
                nom = _f(obj, "name") or "bloc sense nom"
                if s is not None and e is not None and e <= s:
                    bad("MARCS · %s: acaba (%d) abans o quan comença (%d)"
                        % (nom, e, s), "dins de blocks")
            break   # iter_objects ja recorre tots els blocs del primer marc

    # --- col·leccions ----------------------------------------------------
    for obj, ln in colls:
        nom = _f(obj, "name") or ("línia %d" % ln)
        wds = re.search(r"\bwds\s*:\s*\[([^\]]*)\]", obj)
        # Els comentaris de dins de wds porten apostrofs rectes («d'Aquino»)
        # que desquadrarien l'extraccio: es treuen abans de llegir els QIDs.
        raw = re.sub(r"//[^\n]*", "", wds.group(1)) if wds else ""
        qids = re.findall(r"'([^']*)'", raw)
        if not qids:
            warn("%s: col·lecció buida" % nom, "línia %d" % ln)
        for q in qids:
            if not re.fullmatch(r"Q\d+", q):
                bad("%s: ‘%s’ no té forma de QID" % (nom, q), "línia %d" % ln)
        dup = _dupes([(q, q) for q in qids])
        if dup:
            warn("%s: QIDs repetits" % nom,
                 " · ".join(v for v, _ in dup))

    # --- integritat del fitxer -------------------------------------------
    if "�" in src:
        n_bad = src.count("�")
        lines = [str(src.count("\n", 0, m.start()) + 1)
                 for m in re.finditer("�", src)]
        bad("%d caràcter%s corromput%s (U+FFFD)"
            % (n_bad, "s" if n_bad != 1 else "", "s" if n_bad != 1 else ""),
            "línies " + ", ".join(lines[:8]))

    if not out:
        out.append({"sev": "ok", "txt": "Cap incoherència a la base de dades",
                    "who": "%d personatges · %d events · %d eres · %d col·leccions"
                           % (len(people), len(events), len(eras), len(colls))})
    return out


# --------------------------------------------------------------------------
# backlog (BACKLOG.md)
# --------------------------------------------------------------------------

BACKLOG_FILE = "BACKLOG.md"


def parse_backlog():
    """Retorna la llista d'ítems oberts de BACKLOG.md (els [TANCAT] s'oculten)."""
    content = read(BACKLOG_FILE)
    items = []
    current_title = None
    current_closed = False
    current_lines = []

    for line in content.splitlines():
        if line.startswith("## "):
            if current_title is not None:
                body = "\n".join(current_lines).strip()
                if not current_closed:
                    items.append({"title": current_title, "body": body})
            title = line[3:].strip()
            current_closed = title.startswith("[TANCAT]")
            if current_closed:
                title = title[len("[TANCAT]"):].strip()
            current_title = title
            current_lines = []
        elif current_title is not None:
            current_lines.append(line)

    if current_title is not None:
        body = "\n".join(current_lines).strip()
        if not current_closed:
            items.append({"title": current_title, "body": body})

    return items


def _backlog_load():
    path = os.path.join(REPO, BACKLOG_FILE)
    with open(path, encoding="utf-8") as f:
        return f.readlines(), path


def _find_section(lines, title):
    """(start, end) de la secció amb aquest títol, o ValueError."""
    start = None
    for i, line in enumerate(lines):
        t = line.rstrip("\n")
        if t in ("## " + title, "## [TANCAT] " + title):
            start = i
            break
    if start is None:
        raise ValueError("Ítem no trobat: " + title)
    end = len(lines)
    for i in range(start + 1, len(lines)):
        if lines[i].startswith("## "):
            end = i
            break
    return start, end


def _save(path, lines):
    """Escriu i normalitza el final del fitxer a UN sol salt de linia: esborrar
    una seccio deixava una linia buida de mes, i cada escriptura n'anava
    acumulant una (es veia al diff, no a la pagina)."""
    text = "".join(lines).rstrip("\n") + "\n"
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def _commit_backlog(msg):
    """Committeja el BACKLOG.md tot sol, perque un item afegit des del dashboard no
    es quedi com un canvi solt que es pot perdre. Path-limited A PROPOSIT: si en
    Bernat te la BD o l'index.html a mig editar, un commit ampli se l'enduria pel mig.
    Si no hi ha res a committejar, git retorna != 0 i ho deixem passar."""
    ok, out = run(["git", "commit", "-m", msg, "--", BACKLOG_FILE])
    return ok, out


def backlog_close(title):
    try:
        lines, path = _backlog_load()
        start, _ = _find_section(lines, title)
        if "[TANCAT]" in lines[start]:
            return False, "Ja estava tancat"
        lines[start] = "## [TANCAT] " + lines[start][3:]
        _save(path, lines)
        _commit_backlog("Backlog: tanca «%s»" % title.strip())
        return True, "Tancat"
    except Exception as e:
        return False, str(e)


def backlog_delete(title):
    try:
        lines, path = _backlog_load()
        start, end = _find_section(lines, title)
        del lines[start:end]
        _save(path, lines)
        _commit_backlog("Backlog: elimina «%s»" % title.strip())
        return True, "Eliminat"
    except Exception as e:
        return False, str(e)


def backlog_annotate(title, note):
    try:
        lines, path = _backlog_load()
        start, end = _find_section(lines, title)
        note_line = "> Nota (%s): %s\n" % (date.today().isoformat(), note.strip())
        insert = end
        while insert > start + 1 and lines[insert - 1].strip() == "":
            insert -= 1
        lines.insert(insert, note_line)
        _save(path, lines)
        _commit_backlog("Backlog: nota a «%s»" % title.strip())
        return True, "Nota afegida"
    except Exception as e:
        return False, str(e)


def backlog_add(title, body):
    try:
        path = os.path.join(REPO, BACKLOG_FILE)
        with open(path, encoding="utf-8") as f:
            content = f.read()
        section = "\n## " + title.strip() + "\n"
        if body and body.strip():
            section += body.strip() + "\n"
        content = content.rstrip("\n") + "\n" + section
        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        _commit_backlog("Backlog: afegeix «%s»" % title.strip())
        return True, "Afegit"
    except Exception as e:
        return False, str(e)


# --------------------------------------------------------------------------
# servidor
# --------------------------------------------------------------------------

class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        # Silenci: nomes ens interessen els errors, no cada GET.
        pass

    def _send(self, code, body, ctype):
        if isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, code, payload):
        self._send(code, json.dumps(payload, ensure_ascii=False), "application/json; charset=utf-8")

    # Les ordres que MUTEN coses (push, add a la BD, clavar un dia, esborrar del
    # backlog, aturar) nomes poden venir del dashboard mateix. Sense aixo, qualsevol
    # pagina oberta al navegador podia enviar-les a localhost:7777: el navegador no
    # la deixa LLEGIR la resposta, pero l'ordre ja s'havia executat, i un git push
    # no necessita resposta. I els noms de les ordres son publics —el dash.py es al
    # repo. Comprovat: una peticio amb Origin d'un altre lloc entrava i s'executava.
    #
    # Origin: en una peticio POST entre orígens el navegador SEMPRE l'envia, aixi que
    # si hi es i no es dels nostres, fora. Si no hi ha ni Origin ni Referer no ve d'un
    # navegador (curl, un script local): es deixa passar, que si no trencariem l'us
    # manual per terminal sense guanyar res.
    #
    # Host: tanca el DNS rebinding (un domini de l'atacant que resol a 127.0.0.1).
    # Alla la peticio arriba amb Host del seu domini, no amb un de loopback.
    ALLOWED_HOSTS = ("127.0.0.1", "localhost", "[::1]", "::1")

    def _same_origin(self):
        host = (self.headers.get("Host") or "").rsplit(":", 1)[0].strip()
        if host not in self.ALLOWED_HOSTS:
            return False, "Host no permes: %r" % host
        origin = (self.headers.get("Origin") or "").strip()
        ok = tuple("http://%s:%d" % (h, PORT) for h in self.ALLOWED_HOSTS)
        if origin:
            return (origin in ok), "Origin no permes: %r" % origin
        ref = (self.headers.get("Referer") or "").strip()
        if ref:
            return any(ref.startswith(o + "/") or ref == o for o in ok), "Referer no permes: %r" % ref
        return True, ""   # ni Origin ni Referer: no ve d'un navegador

    def do_POST(self):
        """Xarxa de seguretat: qualsevol excepcio que s'escapi d'un handler ha de tornar un
        missatge LLEGIBLE, no un 500 pelat.

        El dia que _wd_year() tornava 3 valors en comptes de 4, el dashboard deia nomes
        «error del servidor» i semblava que Wikidata hagues caigut; el traceback anava a la
        consola del servidor, que no mira ningu. Amb aixo, el mateix error hauria dit
        «ValueError: not enough values to unpack» a la pantalla i s'hauria trobat de seguida.
        """
        try:
            self._post_dispatch()
        except Exception as e:
            traceback.print_exc()
            try:
                self._json(500, {"ok": False,
                                 "msg": "El servidor ha petat: %s: %s" % (type(e).__name__, e)})
            except Exception:
                pass   # la connexio ja no hi es: prou feina hem fet

    def _post_dispatch(self):
        ok, why = self._same_origin()
        if not ok:
            self._json(403, {"ok": False, "msg": "Peticio rebutjada (%s)" % why})
            return
        path = self.path.split("?", 1)[0]
        if path in POST_QUE_ESCRIUEN:
            b = branca_actual()
            if b != BRANCA_BD and not (path in POST_LIVEOPS and b in BRANQUES_LIVEOPS):
                self._json(409, {"ok": False, "wrong_branch": True, "branch": b,
                                 "msg": "Ets a «%s». La BD nomes s'edita des de «%s»."
                                        % (b, BRANCA_BD)})
                return
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length) if length > 0 else b""
        try:
            data = json.loads(body) if body else {}
        except Exception:
            data = {}

        if path == "/api/push":
            try:
                p = subprocess.run(
                    ["git", "push"], cwd=REPO, timeout=60,
                    stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                )
                out = (p.stdout + p.stderr).decode("utf-8", "replace").strip()
                self._json(200, {"ok": p.returncode == 0, "output": out})
            except Exception as e:
                self._json(200, {"ok": False, "output": str(e)})
            return

        if path == "/api/shutdown":
            self._json(200, {"ok": True})
            import threading
            threading.Timer(0.3, self.server.shutdown).start()
            return

        if path == "/api/backlog/close":
            title = data.get("title", "").strip()
            if not title:
                self._json(400, {"ok": False, "msg": "Títol obligatori"})
                return
            ok, msg = backlog_close(title)
            self._json(200 if ok else 404, {"ok": ok, "msg": msg})
            return

        if path == "/api/backlog/delete":
            title = data.get("title", "").strip()
            if not title:
                self._json(400, {"ok": False, "msg": "Títol obligatori"})
                return
            ok, msg = backlog_delete(title)
            self._json(200 if ok else 404, {"ok": ok, "msg": msg})
            return

        if path == "/api/backlog/annotate":
            title = data.get("title", "").strip()
            note = data.get("note", "").strip()
            if not title or not note:
                self._json(400, {"ok": False, "msg": "Títol i nota obligatoris"})
                return
            ok, msg = backlog_annotate(title, note)
            self._json(200 if ok else 404, {"ok": ok, "msg": msg})
            return

        if path == "/api/branch/switch":
            ok, msg = canvia_branca(data.get("branch", ""))
            self._json(200 if ok else 409, {"ok": ok, "msg": msg, **branques()})
            return

        if path == "/api/db/resolve":
            self._json(200, resolve_person(data.get("q", ""),
                                           bool(data.get("allow_existing"))))
            return

        if path == "/api/db/add":
            ok, msg = db_add_person(data)
            self._json(200, {"ok": ok, "msg": msg})
            return

        if path == "/api/db/review":
            self._json(200, db_review())
            return

        if path == "/api/db/regio":
            self._json(200, db_set_regio(data))
            return

        if path == "/api/db/review-apply":
            self._json(200, db_review_apply(data))
            return

        if path == "/api/pinned/set":
            ok, msg = pinned_set(data)
            self._json(200, {"ok": ok, "msg": msg})
            return

        if path == "/api/pinned/del":
            ok, msg = pinned_del(data)
            self._json(200, {"ok": ok, "msg": msg})
            return

        if path == "/api/conpinned/set":
            ok, msg = con_pinned_set(data)
            self._json(200, {"ok": ok, "msg": msg})
            return

        if path == "/api/conpinned/eix":
            ok, msg = con_pinned_eix(data)
            self._json(200, {"ok": ok, "msg": msg})
            return

        if path == "/api/conpinned/del":
            ok, msg = con_pinned_del(data)
            self._json(200, {"ok": ok, "msg": msg})
            return

        if path == "/api/avisos/set":
            ok, msg = avis_set(data)
            self._json(200, {"ok": ok, "msg": msg})
            return

        if path == "/api/avisos/del":
            ok, msg = avis_del(data)
            self._json(200, {"ok": ok, "msg": msg})
            return

        if path == "/api/backlog/add":
            title = data.get("title", "").strip()
            if not title:
                self._json(400, {"ok": False, "msg": "Títol obligatori"})
                return
            ok, msg = backlog_add(title, data.get("body", ""))
            self._json(200 if ok else 500, {"ok": ok, "msg": msg})
            return

        self._send(404, "no", "text/plain; charset=utf-8")

    def do_GET(self):
        path = self.path.split("?", 1)[0]

        if path in ("/", "/index.html", "/dashboard.html"):
            html = ""
            try:
                with open(os.path.join(HERE, "dashboard.html"), "rb") as f:
                    html = f.read()
            except Exception:
                self._send(500, "dashboard.html no trobat", "text/plain; charset=utf-8")
                return
            self._send(200, html, "text/html; charset=utf-8")
            return

        if path == "/api/status":
            try:
                payload = {
                    "ci": ci_state(),
                    "db": db_state(),
                    "pd": pd_state(),
                }
                payload.update(git_state())
                self._json(200, payload)
            except Exception as e:
                self._json(500, {"error": str(e)})
            return

        if path == "/api/density":
            try:
                self._json(200, density_state())
            except Exception as e:
                self._json(500, {"error": str(e)})
            return

        if path == "/api/people":
            try:
                self._json(200, people_state())
            except Exception as e:
                self._json(500, {"error": str(e)})
            return

        if path == "/api/lint":
            try:
                self._json(200, lint_state())
            except Exception as e:
                self._json(500, {"error": str(e)})
            return

        if path == "/api/branches":
            self._json(200, branques())
            return

        if path == "/api/backlog":
            try:
                self._json(200, parse_backlog())
            except Exception as e:
                self._json(500, {"error": str(e)})
            return

        if path == "/api/pinned":
            try:
                self._json(200, parse_pinned())
            except Exception as e:
                self._json(500, {"error": str(e)})
            return

        if path == "/api/conpinned":
            try:
                # Tots els jocs amb gent fixada, cada entrada amb el seu «joc» (el dashboard filtra)
                self._json(200, [p for j in FIX_MAX for p in parse_con_pinned(j)])
            except Exception as e:
                self._json(500, {"error": str(e)})
            return

        if path == "/api/avisos":
            try:
                self._json(200, parse_avisos())
            except Exception as e:
                self._json(500, {"error": str(e)})
            return

        # /web/…: el web tal com és al disc (no el publicat), per al «Previsualitza» dels avisos, que així
        # ja llegeix el liveops.js local. Nomes LECTURA, nomes fitxers del web (res que comenci per _ o .,
        # ni tests/node_modules) i sense sortir del repo.
        # El joc demana alguns fitxers amb ruta ABSOLUTA (/stats.json, /personatges.js): també es serveixen.
        if path.startswith("/web/") or path in ("/stats.json", "/personatges.js"):
            rel = urllib.parse.unquote(path[len("/web/"):] if path.startswith("/web/") else path[1:]) or "joc.html"
            parts = [p for p in rel.split("/") if p]
            full = os.path.realpath(os.path.join(REPO, *parts)) if parts else ""
            tipus = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
                     ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
                     ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp"}
            ext = os.path.splitext(full)[1].lower()
            if (not parts or any(p.startswith((".", "_")) or p in ("tests", "node_modules") for p in parts)
                    or not full.startswith(os.path.realpath(REPO) + os.sep) or ext not in tipus
                    or not os.path.isfile(full)):
                self._send(404, "no", "text/plain; charset=utf-8")
                return
            with open(full, "rb") as f:
                self._send(200, f.read(), tipus[ext])
            return

        if path == "/api/dies":
            try:
                self._json(200, dies_state())
            except Exception as e:
                self._json(500, {"error": str(e)})
            return

        if path == "/api/anniversaries":
            try:
                self._json(200, anniv_state())
            except Exception as e:
                self._json(500, {"error": str(e)})
            return

        if path == "/api/ga":
            # Nomes llegeix. Sense clau no peta: la pestanya diu com posar-la.
            if not ga.disponible():
                self._json(200, {"disponible": False, "clau": ga.GA_KEY})
                return
            try:
                d = ga.overview()
                d["disponible"] = True
                self._json(200, d)
            except Exception as e:
                self._json(200, {"disponible": True, "error": str(e)})
            return

        if path in NOT_YET:
            self._json(501, {"implemented": False, "endpoint": path})
            return

        self._send(404, "no", "text/plain; charset=utf-8")


def main():
    if not os.path.isdir(os.path.join(REPO, ".git")):
        sys.exit("ERROR: %s no sembla un repo git." % REPO)
    srv = ThreadingHTTPServer((HOST, PORT), Handler)
    print("Babilinia · Control  ->  http://%s:%d" % (HOST, PORT))
    print("repo: %s" % REPO)
    print("Ctrl+C per aturar.")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nAturat.")
        srv.server_close()


if __name__ == "__main__":
    main()
