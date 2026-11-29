// babilin.js — la mascota de Babilinia (branca `mascota`, 29/11/2026).
// El Babilín és la «I» del logo (el zigurat-columna) amb cara: el fust és el cos i el cap, el capitell
// fa de barret/cella (s'aixeca quan està content, s'inclina quan pensa, baixa quan està trist), el
// quadrat de dalt és el temple. Els braços neixen SOTA la cara (espatlles) i surten per darrere del fust.
//
// babilinSVG(pose, {mirall:true}) → cadena <svg>. Poses: repos, hola, content, pensant, trist,
// assenyala, sorpres. Colors amb variables CSS (--bab-*), amb valor per defecte: el mode fosc les
// redefineix (veure la galeria, _tools/babilin-galeria.html). Sense dependències.
(function(){
  const C={cos:'var(--bab-cos,#B8503C)', base:'var(--bab-base,#A44634)', ma:'var(--bab-ma,#A44634)',
           cara:'var(--bab-cara,#3A1C16)', ombra:'var(--bab-ombra,rgba(0,0,0,.08))'};
  // Braços: [traç, mà x, mà y, davant del cos?]
  const BR={
    repos_e:['M-12 -80 Q-30 -70 -30 -48',-30,-45], repos_d:['M12 -80 Q30 -70 30 -48',30,-45],
    amunt_e:['M-12 -80 Q-34 -84 -38 -108',-39,-112], amunt_d:['M12 -80 Q34 -84 38 -108',39,-112],
    pensa_d:['M12 -80 Q34 -78 30 -94 Q28 -100 22 -96',19,-94,true],
    senyala_d:['M12 -80 Q32 -82 52 -86',56,-87],
    obert_e:['M-12 -80 Q-34 -76 -44 -64',-47,-62], obert_d:['M12 -80 Q34 -76 44 -64',47,-62],
    trist_e:['M-12 -78 Q-24 -66 -24 -46',-24,-43], trist_d:['M12 -78 Q24 -66 24 -46',24,-43]
  };
  const ULLS={
    normal:(dx,dy)=>`<ellipse cx="${-8+dx}" cy="${-106+dy}" rx="3" ry="4.2" fill="${C.cara}"/><ellipse cx="${8+dx}" cy="${-106+dy}" rx="3" ry="4.2" fill="${C.cara}"/>`,
    feliç:()=>`<path d="M-11 -104 Q-8 -109 -5 -104M5 -104 Q8 -109 11 -104" fill="none" stroke="${C.cara}" stroke-width="2.2" stroke-linecap="round"/>`,
    grans:()=>`<circle cx="-8" cy="-107" r="4.4" fill="${C.cara}"/><circle cx="8" cy="-107" r="4.4" fill="${C.cara}"/>`,
    trist:()=>`<ellipse cx="-8" cy="-103" rx="2.6" ry="3.6" fill="${C.cara}"/><ellipse cx="8" cy="-103" rx="2.6" ry="3.6" fill="${C.cara}"/>`
  };
  const BOCA={
    somriu:dx=>`<path d="M${-5+dx} -95 Q${dx} -92 ${5+dx} -95" fill="none" stroke="${C.cara}" stroke-width="2" stroke-linecap="round"/>`,
    riu:()=>`<path d="M-6 -96 Q0 -90 6 -96" fill="none" stroke="${C.cara}" stroke-width="2" stroke-linecap="round"/>`,
    plana:()=>`<path d="M-5 -96 L2 -97" stroke="${C.cara}" stroke-width="2" stroke-linecap="round"/>`,
    trist:()=>`<path d="M-5 -91 Q0 -95 5 -91" fill="none" stroke="${C.cara}" stroke-width="2" stroke-linecap="round"/>`,
    o:()=>`<ellipse cx="0" cy="-94" rx="2.6" ry="3.4" fill="${C.cara}"/>`
  };
  // pose: braços, ulls (+desplaçament de la mirada), boca, capitell (dy o gir), extra
  const POSES={
    repos:    {br:['repos_e','repos_d'],  ulls:['normal',0,0], boca:['somriu',0]},
    hola:     {br:['repos_e','amunt_d'],  ulls:['normal',0,0], boca:['riu'],      cap:{dy:-3}},
    content:  {br:['amunt_e','amunt_d'],  ulls:['feliç'],      boca:['riu'],      cap:{dy:-5}},
    pensant:  {br:['repos_e','pensa_d'],  ulls:['normal',1.5,-2], boca:['plana'], cap:{rot:-9}, extra:'pregunta'},
    trist:    {br:['trist_e','trist_d'],  ulls:['trist'],      boca:['trist'],    cap:{dy:3}},
    assenyala:{br:['repos_e','senyala_d'],ulls:['normal',3,0], boca:['somriu',3]},
    sorpres:  {br:['obert_e','obert_d'],  ulls:['grans'],      boca:['o'],        cap:{dy:-6}}
  };
  function braç(k){ const b=BR[k]; return [`<path d="${b[0]}" fill="none" stroke="${C.cos}" stroke-width="9" stroke-linecap="round"/>`, `<circle cx="${b[1]}" cy="${b[2]}" r="6" fill="${C.ma}"/>`, !!b[3]]; }
  window.babilinSVG=function(pose,o){
    o=o||{}; const P=POSES[pose]||POSES.repos, cap=P.cap||{};
    const dy=cap.dy||0, rot=cap.rot?` transform="rotate(${cap.rot} 0 -130)"`:'';
    const bs=P.br.map(braç);
    let darrere='', davant='';
    bs.forEach(b=>{ if(b[2]){ darrere+=b[0]; davant+=b[1]; } else darrere+=b[0]+b[1]; });
    const extra=P.extra==='pregunta'?`<path d="M24 -166 Q24 -174 31 -174 Q38 -174 38 -168 Q38 -162 31 -160 L31 -155" fill="none" stroke="${C.cos}" stroke-width="3" stroke-linecap="round"/><circle cx="31" cy="-149" r="2" fill="${C.cos}"/>`:'';
    const cos=
      `<ellipse cx="0" cy="3" rx="54" ry="4" fill="${C.ombra}"/>`+
      `<rect x="-48" y="-12" width="96" height="12" rx="2" fill="${C.base}"/><rect x="-33" y="-27" width="66" height="15" rx="2" fill="${C.cos}"/>`+
      darrere+
      `<rect x="-18" y="-124" width="36" height="98" rx="2" fill="${C.cos}"/>`+
      davant+
      `<rect x="-27" y="${-138+dy}" width="54" height="15" rx="2" fill="${C.cos}"${rot}/>`+
      `<rect x="-10.5" y="${-173+dy}" width="21" height="21" rx="2" fill="${C.cos}"/>`+
      ULLS[P.ulls[0]](P.ulls[1]||0,P.ulls[2]||0)+BOCA[P.boca[0]](P.boca[1]||0)+extra;
    const g=o.mirall?`<g transform="scale(-1 1)">${cos}</g>`:cos;
    return `<svg class="babilin" viewBox="-66 -186 132 194" role="img" aria-label="Babilín">${g}</svg>`;
  };
  window.BABILIN_POSES=Object.keys(POSES);
})();
