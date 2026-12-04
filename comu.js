// comu.js — el que comparteixen index.html i joc.html (29/11/2026). Abans era COPIAT al final de
// l'script de cada pàgina; ara viu aquí un sol cop.
// ⚠️ Es carrega a la CAPÇALERA i només DEFINEIX comuInicia(); cada pàgina la crida al final del seu
// script, just on hi havia el bloc. Així corre exactament quan corria abans: amb els textos ja posats
// (applyI18nStatic) i abans del primer pintat. Carregat al final del <body> (primera versió), el
// navegador podia pintar un fotograma amb la topbar sense plegar mentre el baixava.
// És autosuficient: no fa servir res de la pàgina, ho llegeix tot del DOM (l'idioma, de <html lang>).
function comuInicia(){
// ===== BLOC COMPARTIT (index.html / joc.html): compressió de la topbar =====
// Escala: 1) tot sencer · 2) es plega el menú (la marca obre un desplegable) · 3) botons d'acció
// a icones (CSS) · 4) la marca passa a «HB» · 5) últim recurs, el cercador baixa del seu mínim.
// El cercador ha de poder mostrar «Cercant a Wikidata…» en una línia (180px mesurats), per això
// és l'últim que es toca.
//
// Els llindars són una FÓRMULA que no depèn del contingut de la pàgina, a propòsit: així
// l'index i el joc es plegan a la mateixa amplada. Si cada pàgina es mesurés a si mateixa, el
// joc (que no té cercador ni quatre botons) es quedaria desplegat molt més avall i navegar
// d'una pàgina a l'altra faria un canvi estrany.
// Ha de ser byte-idèntic als dos fitxers.
(function(){
  const sec=document.querySelector('.secnav');
  const brand=sec&&sec.querySelector('.brand');
  const nav=sec&&sec.querySelector('.modeswitch');
  const tb=document.querySelector('.topbar');
  const search=document.querySelector('.topbar-right .search');
  if(!sec||!brand||!nav||!tb)return;
  const tanca=()=>{sec.classList.remove('open');tb.classList.remove('navopen');brand.setAttribute('aria-expanded','false');};
  function fitSecnav(){
    const coarse=window.matchMedia('(pointer:coarse)').matches, w=window.innerWidth;
    const plega = coarse ? w<=600 : w<=900;   // en tàctil tot ja és més compacte: aguanta més
    const hb    = coarse ? w<=430 : w<=560;   // amb els botons d'accio quadrats el nom sencer hi cap fins a ~545
    sec.classList.toggle('navcollapsed',plega);
    sec.classList.toggle('hb',plega&&hb);
    // Separador: només quan l'aire entre el menú i el cercador s'ha esgotat. Es mesura SEMPRE
    // sense la barreta posada, perquè la barreta viu dins de .secnav i si no es reduiria l'aire
    // a si mateixa (bucle). Sense cercador (pàgina de jocs) no hi ha res a separar: mai surt.
    sec.classList.remove('sep');
    if(search&&!plega){
      const aire=search.getBoundingClientRect().left-sec.getBoundingClientRect().right;
      if(aire<40)sec.classList.add('sep');
    }
    if(!plega)tanca();
  }
  brand.addEventListener('click',e=>{
    if(!sec.classList.contains('navcollapsed'))return;   // en vista ampla la marca és text inert
    e.stopPropagation();
    const obert=sec.classList.toggle('open');
    tb.classList.toggle('navopen',obert);
    brand.setAttribute('aria-expanded',obert?'true':'false');
  });
  document.addEventListener('click',e=>{if(!sec.contains(e.target))tanca();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')tanca();});
  // Igual que amb floorH: en creuar el llindar de (pointer:coarse) el primer càlcul encara
  // llegeix l'estat antic. Es reavalua al frame següent i un cop assentat.
  let t;
  function reavalua(){fitSecnav();requestAnimationFrame(fitSecnav);clearTimeout(t);t=setTimeout(fitSecnav,300);}
  reavalua();
  // resize dispara amb dimensions antigues en iOS quan es gira — esperem un frame + 300ms per llegir les dimensions reals
  window.addEventListener('resize',()=>{requestAnimationFrame(reavalua);});
  if(screen&&screen.orientation)screen.orientation.addEventListener('change',()=>setTimeout(reavalua,350));   // en girar el mòbil screen.orientation.change dona temps al viewport d'assentar-se abans de mesurar
  const MQ=window.matchMedia('(pointer:coarse)');
  if(MQ.addEventListener)MQ.addEventListener('change',reavalua);   // el llindar tàctil pot canviar sense que el resize arribi a temps
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(reavalua);   // Oswald canvia l'amplada de la marca
  window.addEventListener('pageshow',e=>{if(e.persisted)reavalua();});   // bfcache: el back-button restaura la pàgina sense re-executar el JS; reavalua garanteix que la barreta es recalculi
})();
// --- Selector d'idioma (22/11/2026). Autosuficient a posta: al joc aquest bloc viu FORA del mòdul
// on hi ha LANG, així que llegeix l'idioma actiu de <html lang> (el posen totes dues
// pàgines) i, en triar-ne un, el desa a hb_lang (la clau compartida), oblida el ?lang de la sessió
// i recarrega: el contingut es tradueix NOMÉS en arrencar (localitza()).
(function(){
  const ls=document.querySelector('.langsel');
  if(!ls)return;
  const btn=ls.querySelector('.langbtn'), cur=ls.querySelector('.langcur');
  const act=(document.documentElement.lang||'ca').slice(0,2);
  if(cur)cur.textContent=act.toUpperCase();
  ls.querySelectorAll('.langopt').forEach(o=>{
    const on=o.dataset.lang===act;
    o.classList.toggle('on',on);o.setAttribute('aria-checked',on?'true':'false');
    o.addEventListener('click',e=>{
      e.stopPropagation();
      if(on){tanca();return;}
      try{localStorage.setItem('hb_lang',o.dataset.lang);sessionStorage.removeItem('hb_lang_sessio');}catch(_){}
      const u=new URL(location.href);u.searchParams.delete('lang');u.pathname=u.pathname.replace(/^\/[a-z]{2}\//,'/');
      // ⚠️ Si l'adreça nova és IDÈNTICA a l'actual i porta # (un joc: joc.html#/ordena), replace() només
      // salta a l'àncora i NO recarrega: el selector no feia res a mig joc (29/11/2026). Llavors, reload().
      if(u.toString()===location.href)location.reload();else location.replace(u.toString());
    });
  });
  function tanca(){ls.classList.remove('open');btn.setAttribute('aria-expanded','false');}
  btn.addEventListener('click',e=>{e.stopPropagation();const o=ls.classList.toggle('open');btn.setAttribute('aria-expanded',o?'true':'false');});
  document.addEventListener('click',e=>{if(!ls.contains(e.target))tanca();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')tanca();});
  // Coherència entre pàgines: l'idioma és UN per a tota l'experiència (hb_lang és compartit). Però el
  // botó enrere (i el «← Al joc», que fa history.back()) restaura la pàgina de la memòria del navegador
  // (bfcache) TAL COM ERA, sense tornar-la a carregar: si mentrestant s'ha canviat l'idioma a l'altra
  // pàgina, tornaria en l'idioma vell. Si no quadra, es recarrega (sense el ?lang de l'adreça, que és
  // vell: el que mana ara és la tria de l'usuari).
  window.addEventListener('pageshow',e=>{
    if(!e.persisted)return;
    let vol=null;try{vol=sessionStorage.getItem('hb_lang_sessio')||localStorage.getItem('hb_lang');}catch(_){}
    if(vol&&vol!==act){const u=new URL(location.href);u.searchParams.delete('lang');u.pathname=u.pathname.replace(/^\/[a-z]{2}\//,'/');location.replace(u.toString());}
  });
})();
// ===== fi del bloc compartit =====
}

// ===== Toast (index.html / joc.html, 4/12/2026) =====
// Avís curt a baix al centre. Abans només era a l'index; ara el fa servir també el joc (favorits del PdD).
// Si la pàgina no porta el <div class="toast" id="toast">, el crea.
let toastTimer=null;
function toastEl(){let el=document.getElementById('toast');if(!el){el=document.createElement('div');el.className='toast';el.id='toast';document.body.appendChild(el);}return el;}
function showToast(msg){const el=toastEl();el.textContent=msg;el.classList.remove('accio');el.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('on'),2200);}
// Amb un botó (29/11/2026, «+8 contemporanis · Mostra'n més»): dura més i accepta clics.
function showToastAccio(msg,etiqueta,fn){
  const el=toastEl();
  el.textContent='';
  const sp=document.createElement('span');sp.textContent=msg;
  const b=document.createElement('button');b.type='button';b.className='tbtn';b.textContent=etiqueta;
  b.onclick=()=>{el.classList.remove('on');fn();};
  el.append(sp,b);el.classList.add('on','accio');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('on'),6000);
}
