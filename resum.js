// resum.js — el resum de la Viquipèdia d'una persona, net (01/12/2026). El fan servir el cronograma (la fitxa)
// i els jocs (la pista de l'«Abans o després?»): les MATEIXES regles a tot arreu, com les categories.
// Script clàssic, sense dependències: defineix funcions globals. Es carrega a la capçalera de les dues pàgines.
//
// La descripció de Wikidata només serveix per distingir homònims («Físic francès») i no ensenya res. El resum
// és el primer paràgraf de l'article, demanat en el moment (mesurat: mediana 76 ms, màxim 245 ms). No es desa a
// la BD: sempre al dia i res a mantenir. Llicència CC BY-SA: qui el mostri ha de citar la Viquipèdia.
// Regles revisades amb 521 resums (les 174 persones de la BD en ca/es/en): l'objectiu no és revisar-los un per
// un, sinó que les regles deixin bé la gran majoria, també els de la gent que s'afegeix des del cercador.
const RESUM_CAU=new Map();
const RESUM_ABR=/^(?:aC|dC|a\.C|d\.C|s|St|Sta|Sr|Sra|Dr|c|ca|núm|vol|pàg|p|Jr|Sant|San|Mt|ap|S|[A-Z])$/;
// Neteja provada amb 37 resums en ca/es/en: treu pronunciacions [ˈ…], parèntesis (dates, llocs, altres
// noms), «AFI»/«pronunciació…», espais i comes soltes; i en deixa com a molt 2 frases i ~300 caràcters.
function netejaResum(t,frases,maxc){
  frases=frases||2;maxc=maxc||300;
  t=String(t||'').replace(/\n/g,' ').replace(/\[[^\]]*\]/g,'');
  t=t.replace(/\s*,\s*(?:AFI|IPA)\b[^,.;]*,/gi,'');
  for(let i=0;i<3;i++)t=t.replace(/\([^()]*\)/g,'');
  t=t.replace(/\b(?:AFI|IPA|pronunciació|pronunciación|pronunciation|pron\.)[^,.;)]*[:)]?/gi,'').replace(/[()]/g,'');
  t=t.replace(/\s+/g,' ').replace(/\s+([,.;:])/g,'$1').replace(/,\s*(?:,\s*)+/g,', ').replace(/,(?=[A-Za-zÀ-ÿ])/g,', ').replace(/^[\s,;:]+/,'').trim();
  t=seglesMaj(t);
  // Restes que deixa treure els parèntesis (revisats 70 resums, 01/12/2026):
  t=t.replace(/,\s*(?:en\s+)?[a-zà-ÿ]+:\s+[^,]*?\s+(?=(?:va ser|fou|és|era|fue|es|was|is)\b)/,' ');   // «Semmelweis, hongarès: Ignác Fülöp Semmelweis fou» → «Semmelweis fou»
  t=t.replace(/^([^;,.]{2,80});[^.]*?;\s*(?=(?:va ser|fou|és|era|fue|es|was|is)\b)/,'$1 ');   // «René Descartes; latinización: …; fue» → «René Descartes fue»
  t=t.replace(/^([^,]{2,80}),\s+(?=(?:va ser|fou|és|era|fue|es|was|is)\b)/,'$1 ');                  // «Johannes Kepler, va ser» → sense coma
  t=t.replace(/\s+(?:amb|de|del|dels|en|a|al|per|com|i|o|y|con|el|la|and|of|with|by|the)\.(?=\s|$)/g,'.');   // «la petita noblesa amb.» → «la petita noblesa.»
  const parts=[];let ini=0;const re=/[.!?]\s+(?=[A-ZÀ-ÖØ-Þ«"“])/g;let m;
  while((m=re.exec(t))){const w=(t.slice(ini,m.index).match(/(\S+)$/)||['',''])[1];if(RESUM_ABR.test(w))continue;parts.push(t.slice(ini,m.index+1));ini=m.index+m[0].length;}
  parts.push(t.slice(ini));
  let out='';
  for(let i=0;i<parts.length;i++){if(i>=frases||(out&&out.length+parts[i].length>maxc))break;out=(out+' '+parts[i]).trim();}
  if(out.length>maxc)out=out.slice(0,maxc).replace(/\s+\S*$/,'').replace(/[,;:]$/,'')+'…';
  return out;
}
// Treu els anys entre parèntesis de la descripció curta («filòsof escocès (1711-1776)»): Wikidata n'hi posa
// a vegades i la fitxa ja els diu a dalt. Només parèntesis que són una data o un interval, res més.
function senseAnys(d){
  return String(d||'').replace(/\s*\(\s*(?:c\.\s*|ca\.\s*|n\.\s*|m\.\s*|b\.\s*|d\.\s*)?-?\d{1,4}(?:\s*(?:aC|a\.\s?C\.|dC|d\.\s?C\.|BC|BCE|AD|CE))?(?:\s*[-–—]\s*(?:c\.\s*)?-?\d{0,4}(?:\s*(?:aC|a\.\s?C\.|dC|d\.\s?C\.|BC|BCE|AD|CE))?)?\s*\)/gi,'').trim();
}
// Segles en xifres romanes en majúscula: «segle xviii» → «segle XVIII», «segles xii i xiii», «siglo v a. C.».
// Només els numerals que van DARRERE de segle/siglo (o d'un altre numeral del mateix grup, «xii i xiii»):
// la «i» catalana és també el numeral I, i per això només es tracta com a numeral just després de «segle».
function seglesMaj(t){
  const ROM=/^(?=[ivxlc])c{0,3}(?:xc|xl|l?x{0,3})(?:ix|iv|v?i{0,3})$/i;
  return t.replace(/\b(segles?|siglos?|s\.)((?:\s*(?:[ivxlc]+\b|y\b|al\b|a\b|o\b|el\b|[-–]))+)/gi,(m,w,rest)=>{
    let primer=true;
    return w+rest.replace(/[A-Za-z]+/g,tok=>{
      const es=ROM.test(tok)&&(primer||tok.length>1||/^[vx]$/i.test(tok));   // la «i» sola només just després de «segle»
      primer=false;
      return es?tok.toUpperCase():tok;
    });
  });
}
// resumWiki(url[, lang]): el resum net, o '' si no n'hi ha. Amb `lang`, només si l'article és d'aquell idioma
// (un resum en anglès dins d'una pàgina en català no hi pinta res). Cau en memòria per URL.
function resumWiki(url,lang){
  if(lang&&!String(url||'').startsWith('https://'+lang+'.wikipedia.org/'))return Promise.resolve('');
  const m=/^https?:\/\/([a-z-]+\.wikipedia\.org)\/wiki\/(.+)$/.exec(url||'');
  if(!m)return Promise.resolve('');
  if(RESUM_CAU.has(url))return Promise.resolve(RESUM_CAU.get(url));
  let title=m[2];try{title=encodeURIComponent(decodeURIComponent(title));}catch(_){}
  const ctl=typeof AbortController!=='undefined'?new AbortController():null;const tm=setTimeout(()=>ctl&&ctl.abort(),6000);
  return fetch('https://'+m[1]+'/api/rest_v1/page/summary/'+title,ctl?{signal:ctl.signal}:{})
    .then(r=>r.ok?r.json():null).then(d=>{const v=d&&d.type!=='disambiguation'?netejaResum(d.extract):'';RESUM_CAU.set(url,v);return v;})
    .catch(()=>'').finally(()=>clearTimeout(tm));
}

// Obre la connexió amb la Viquipèdia de l'idioma en carregar la pàgina (preconnect): la PRIMERA petició
// triga ~580 ms només a connectar (mesurat), i les següents ~15 ms. Així el primer resum ja arriba de pressa.
// crossorigin perquè fetch() demana en mode CORS anònim, i el preconnect només serveix si coincideix.
function resumPreconnecta(lang){
  try{
    if(!/^[a-z]{2}$/.test(lang||''))return;
    const l=document.createElement('link');l.rel='preconnect';l.href='https://'+lang+'.wikipedia.org';l.crossOrigin='anonymous';
    document.head.appendChild(l);
  }catch(_){}
}
