/* =============================================================================
 * liveops.js — EL CALENDARI DELS JOCS: què té d'especial cada dia (8/12/2026).
 *
 * L'escriu el DASHBOARD (_tools/dash.py, pestanyes «Personatge del dia» i «Gent fixada»):
 * no cal tocar el codi del joc per clavar un dia. Abans vivia dins de joc.html (PD_PINNED i
 * CON_PINNED). Es pot editar a mà, amb compte amb els apòstrofs (veure CLAUDE.md).
 *
 * Una llista per joc, una entrada per línia, ordenada per data:
 *   dia    AAAA-MM-DD (hora local)
 *   regio  OPCIONAL. Sense = per a tothom. 'cat' o 'es' = només per a aquella regió (la de l'idioma:
 *          ca → cat, es → es), i aquell dia hi MANA sobre l'entrada per a tothom. La mateixa data pot
 *          sortir un cop per regió: una per a tothom i una per a Catalunya, per exemple.
 *
 *   pd   Personatge del dia: qid = qui surt. nota = per a qui edita (nom — motiu), no surt enlloc.
 *   con  Contemporanis: GENT FIXADA (fase 3, 8/12/2026): fins a 10 per dia (5 parelles), una entrada per persona.
 *        Porta les dades a sobre (anys, noms, descripcions) perquè el joc arrenca síncron i no pot anar a Wikidata.
 *        by = any de naixement · dy = any de mort, o null si és viu · approx = codi de data dubtosa
 *        (approx_on = quina punta, com a db.js) · tags = els fets del Bingo (com a db.js).
 *   ord  Ordena la línia, fins a 5 · ad Abans o després, fins a 5 (són les primeres cartes) · mem Memory, fins a 5
 *        (només cal el qid: la foto és de Wikidata) · bin Bingo, fins a 9 (una per casella; surten primer a la baralla).
 *        Mateixa forma que `con`. La resta de la partida la tria l'algoritme, i si no hi caben tots (mateix any, data
 *        dubtosa, sense foto…) el joc en descarta els MÍNIMS i no peta: el dashboard ho diu en fixar-los.
 *
 *   avisos  (fase 2, 8/12/2026) Popup als jocs, a la portada o en tancar un resultat. No és un dia sinó un
 *        tram: des..fins (inclosos, hora local). id = únic, [a-z0-9-] (es recorda com a vist a hb_avis_<id>).
 *        tit/txt/btn = títol, text i botó en català; _es i _en, en castellà i anglès. Un avís sense títol i
 *        text en l'idioma de qui juga NO li surt. emoji (opcional; sense, la icona del joc de destí).
 *        desti = id d'un joc, 'cronograma' o res (llavors sense botó). regio, com a dalt (sense = tothom).
 *        Si n'hi ha més d'un alhora, surt el primer de la llista. Ordenada per `des`.
 *
 * ⚠️ Canviar un dia que ja s'ha jugat canvia el repte a qui encara no l'ha fet: el dashboard només
 *    deixa tocar d'avui endavant. Ha de ser publicat ABANS de les 00:00 del dia.
 * ⚠️ És un script CLÀSSIC, com db.js, i es carrega abans de l'script del joc.
 * ============================================================================= */
const LIVEOPS={
  pd:[
    {dia:'2026-08-19',qid:'Q733621',nota:'Juan Tamariz — mag, mort el 18/08/2026'},
    {dia:'2026-09-02',qid:'Q1523',nota:'Ramsès II — Tercer faraó de la dinastia XIX d’Egipte'},
    {dia:'2026-10-27',qid:'Q969725',nota:'Harry Kane — Futbolista anglès'},
    {dia:'2026-12-02',qid:'Q123351',nota:'Michael Caine — Actor anglès'},
    {dia:'2026-12-03',qid:'Q310539',nota:'Don Omar — Músic porto-riqueny'},
    {dia:'2026-12-24',qid:'Q43203',nota:'Clint Eastwood'},
    {dia:'2026-12-25',qid:'Q935',nota:'Isaac Newton'},
  ],
  con:[
    {dia:'2026-10-27',qid:'Q37181',name:'Luiz Inácio Lula da Silva',name_es:'Luiz Inácio Lula da Silva',by:1945,dy:null,desc:'35è i 39è president del Brasil',desc_es:'35.º y 39.º presidente de la República Federativa del Brasil',name_en:'Luiz Inácio Lula da Silva',desc_en:'35th and 39th president of Brazil'},
    {dia:'2026-10-28',qid:'Q210735',name:'Tomás de Torquemada',name_es:'Tomás de Torquemada',by:1420,dy:1498,desc:'Frare dominic i inquisidor castellà',desc_es:'Fraile dominico e inquisidor general castellano',name_en:'Tomás de Torquemada',desc_en:'Castilian Dominican friar and inquisitor'},
    {dia:'2026-11-13',qid:'Q464300',name:'Eva Gonzalès',name_es:'Eva Gonzalès',by:1849,dy:1883,desc:'Pintora francesa',desc_es:'Pintora francesa',name_en:'Eva Gonzalès',desc_en:'French painter'},
    {dia:'2026-11-27',qid:'Q969423',name:'Keylor Navas',name_es:'Keylor Navas',by:1986,dy:null,desc:'Futbolista costa-riqueny',desc_es:'Futbolista costarricense',name_en:'Keylor Navas',desc_en:'Costa Rican footballer'},
    {dia:'2026-12-03',qid:'Q969423',name:'Keylor Navas',name_es:'Keylor Navas',by:1986,dy:null,desc:'Futbolista costa-riqueny',desc_es:'Futbolista costarricense',name_en:'Keylor Navas',desc_en:'Costa Rican footballer'},
    {dia:'2026-12-24',qid:'Q302',name:'Jesús de Natzaret',name_es:'Jesús de Nazaret',by:-5,dy:30,eix:1,approx:'aprox_disputada',tags:['mort_executat','naix_asia'],desc:'Figura central del cristianisme i profeta a l’Islam',desc_es:'Predicador judío del siglo I y principal figura del cristianismo',name_en:'Jesus Christ',desc_en:'Central figure of Christianity'},
    {dia:'2026-12-24',qid:'Q1405',name:'August',name_es:'Augusto',by:-63,dy:14,tags:['monarca','mort_natural','naix_europa'],desc:'Emperador romà del 27 aC al 14 dC',desc_es:'Primer emperador romano',name_en:'Augustus',desc_en:'First emperor of the Roman Empire and founder of the Julio-Claudian dynasty'},
    {dia:'2026-12-24',qid:'Q1409',name:'Calígula',name_es:'Calígula',by:12,dy:41,tags:['monarca','mort_assassinat','naix_europa'],desc:'Emperador romà del 37 al 41',desc_es:'Emperador romano',name_en:'Caligula',desc_en:'Third Roman emperor'},
    {dia:'2026-12-24',qid:'Q1048',name:'Juli Cèsar',name_es:'Julio César',by:-100,dy:-44,tags:['mort_assassinat'],desc:'Dictador romà de 49 a 44 aC',desc_es:'Político y militar romano del siglo I a. C.',name_en:'Julius Caesar',desc_en:'Roman general and dictator'},
    {dia:'2026-12-24',qid:'Q635',name:'Cleòpatra',name_es:'Cleopatra',by:-69,dy:-30,tags:['monarca','mort_suicidi','naix_africa'],desc:'Reina del Regne Ptolemaic d’Egipte del 51 al 30 aEC',desc_es:'Faraona del Antiguo Egipto',name_en:'Cleopatra',desc_en:'Queen of Ptolemaic Kingdom of Egypt from 51 to 30 BCE'},
    {dia:'2026-12-24',qid:'Q1413',name:'Neró',name_es:'Nerón',by:37,dy:68,tags:['monarca','naix_europa'],desc:'Emperador romà del 54 al 68',desc_es:'Emperador romano',name_en:'Nero',desc_en:'Fifth and last Roman Emperor of Julio-Claudian dynasty'},
    {dia:'2026-12-25',qid:'Q3056247',name:'Eric Christmas',name_es:'Eric Christmas',by:1916,dy:2000,tags:['naix_europa'],desc:'Actor britànic',desc_es:'Actor británico',name_en:'Eric Christmas',desc_en:'British actor'},
    {dia:'2027-01-01',qid:'Q82984',name:'Pierre de Coubertin',name_es:'Pierre de Coubertin',by:1863,dy:1937,tags:['naix_europa'],desc:'Pedagog i historiador francès, fundador dels Jocs Olímpics Moderns',desc_es:'Pedagogo e historiador francés, fundador de los Juegos Olímpicos modernos y del pentatlón moderno',name_en:'Pierre de Coubertin',desc_en:'Founder of modern Olympic Games, pedagogue and historian'},
    {dia:'2027-01-06',qid:'Q2929242',name:'Bárbara Rey',name_es:'Bárbara Rey',by:1950,dy:null,tags:['naix_europa'],desc:'Actriu i presentadora espanyola',desc_es:'Vedette y personaje mediático española',name_en:'Bárbara Rey',desc_en:'Spanish vedette'},
  ],
  ord:[
    {dia:'2026-12-25',qid:'Q28558',name:'Patricia Navidad',name_es:'Patricia Navidad',by:1973,dy:null,tags:['naix_america'],desc:'Actriu i cantant mexicana',desc_es:'Actriz y cantante mexicana',name_en:'Patricia Navidad',desc_en:'Mexican actress and singer'},
    {dia:'2027-01-01',qid:'Q11264',name:'Triomf de la Revolució Cubana',name_es:'Triunfo de la Revolución cubana',by:1959,dy:1959,desc_es:'',name_en:'Triumph of the Cuban Revolution',desc_en:''},
    {dia:'2027-01-06',qid:'Q8027',name:'Martin Luther King',name_es:'Martin Luther King',by:1929,dy:1968,tags:['mort_assassinat','naix_america','nobel'],desc:'Activista pels drets civils estatunidenc',desc_es:'Clérigo y activista estadounidense',name_en:'Martin Luther King Jr.',desc_en:'American Baptist minister and civil rights leader'},
  ],
  ad:[
    {dia:'2026-12-24',qid:'Q214957',name:'Thomas Nast',name_es:'Thomas Nast',by:1840,dy:1902,pos:14,tags:['mort_natural','naix_europa'],desc_es:'Caricaturista estadounidense',name_en:'Thomas Nast',desc_en:'American cartoonist'},
    {dia:'2026-12-25',qid:'Q16222582',name:'Suzanne Noël',name_es:'Suzanne Noël',by:1878,dy:1954,pos:5,tags:['naix_europa'],desc_es:'Cirujana plástica francesa',name_en:'Suzanne Noël',desc_en:'French plastic surgeon'},
    {dia:'2026-12-25',qid:'Q311200',name:'Miquel Àngel Nadal Homar',name_es:'Miguel Ángel Nadal',by:1966,dy:null,pos:15,tags:['naix_europa'],desc:'Futbolista mallorquí',desc_es:'Futbolista español',name_en:'Miguel Ángel Nadal',desc_en:'Spanish footballer'},
    {dia:'2027-01-01',qid:'Q79904',name:'Jerome David Salinger',name_es:'J. D. Salinger',by:1919,dy:2010,pos:12,tags:['naix_america'],desc:'Escriptor estatunidenc',desc_es:'Escritor estadounidense',name_en:'J. D. Salinger',desc_en:'American author'},
    {dia:'2027-01-01',qid:'Q4916',name:'Arribada de l’euro',name_es:'Llegada del euro',by:2002,dy:2002,pos:4,desc_es:'',name_en:'Arrival of the euro',desc_en:''},
    {dia:'2027-01-06',qid:'Q282498',name:'Gaspar Melchor de Jovellanos',name_es:'Gaspar Melchor de Jovellanos',by:1744,dy:1811,pos:4,tags:['naix_europa'],desc:'(1744-1811) polític i escriptor il·lustrat',desc_es:'Escritor, jurista, político e intelectual ilustrado español',name_en:'Gaspar Melchor de Jovellanos',desc_en:'Spanish neoclassical statesman, author, philosopher'},
    {dia:'2027-01-06',qid:'Q64773',name:'Johann Samuel König',name_es:'Johann Samuel König',by:1712,dy:1757,pos:12,tags:['naix_europa'],desc:'Matemàtic alemany',desc_es:'Matemático alemán',name_en:'Johann Samuel König',desc_en:'German mathematician'},
  ],
  mem:[
    {dia:'2026-12-24',qid:'Q44269',name:'Nicolau de Mira',name_es:'Nicolás de Bari',by:250,dy:350,approx:'aprox_disputada',desc:'Bisbe paleocristià de Pàtara a Anatòlia',desc_es:'Santo católico',name_en:'Saint Nicholas',desc_en:'4th-century Christian bishop and saint'},
    {dia:'2026-12-24',qid:'Q1035',name:'Charles Robert Darwin',name_es:'Charles Darwin',by:1809,dy:1882,tags:['naix_europa'],desc:'Naturalista i biòleg anglès',desc_es:'Naturalista inglés',name_en:'Charles Darwin',desc_en:'English naturalist and biologist'},
    {dia:'2026-12-24',qid:'Q81438',name:'Walt Whitman',name_es:'Walt Whitman',by:1819,dy:1892,tags:['mort_natural','naix_america'],desc:'Poeta estatunidenc',desc_es:'Poeta, enfermero voluntario, ensayista, periodista y humanista estadounidense',name_en:'Walt Whitman',desc_en:'American poet, essayist and journalist'},
    {dia:'2026-12-24',qid:'Q7243',name:'Lev Tolstoi',name_es:'León Tolstói',by:1828,dy:1910,tags:['mort_natural','naix_europa'],desc:'Escriptor rus',desc_es:'Escritor ruso',name_en:'Leo Tolstoy',desc_en:'Russian author'},
    {dia:'2026-12-24',qid:'Q9061',name:'Karl Marx',name_es:'Karl Marx',by:1818,dy:1883,tags:['mort_natural','naix_europa'],desc:'Filòsof i socialista alemany',desc_es:'Filósofo, economista, sociólogo, historiador, periodista, intelectual y revolucionario comunista alemán',name_en:'Karl Marx',desc_en:'German-born philosopher'},
    {dia:'2026-12-25',qid:'Q167281',name:'Antonio Di Natale',name_es:'Antonio Di Natale',by:1977,dy:null,tags:['naix_europa'],desc:'Futbolista italià',desc_es:'Futbolista italiano',name_en:'Antonio Di Natale',desc_en:'Italian association football player'},
    {dia:'2027-01-01',qid:'Q45789',name:'Satyendra Nath Bose',name_es:'Satyendra Nath Bose',by:1894,dy:1974,tags:['naix_asia'],desc:'Físic teòric indi',desc_es:'Físico y matemático indio',name_en:'Satyendra Nath Bose',desc_en:'Indian Bengali physicist and polymath'},
    {dia:'2027-01-06',qid:'Q1389229',name:'King África',name_es:'King África',by:null,dy:null,desc_es:'',name_en:'King Africa',desc_en:''},
  ],
  bin:[
    {dia:'2026-12-25',qid:'Q10132',name:'Rafael Nadal i Parera',name_es:'Rafael Nadal',by:1986,dy:null,pos:9,tags:['naix_europa'],desc:'Tennista mallorquí',desc_es:'Tenista español',name_en:'Rafael Nadal',desc_en:'Spanish tennis player'},
    {dia:'2026-12-25',qid:'Q211856',name:'Philip Noel-Baker',name_es:'Philip J. Noel-Baker',by:1889,dy:1982,pos:16,tags:['naix_europa','nobel'],desc:'Atleta, polític i diplomàtic britànic',desc_es:'Atleta, diplomático y político inglés. Premio Nobel de la Paz',name_en:'Philip Noel-Baker, Baron Noel-Baker',desc_en:'British athlete, politician, Cabinet minister, life peer and Nobel Peace Prize winner'},
    {dia:'2027-01-01',qid:'Q334180',name:'Xavier Cugat i Mingall',name_es:'Xavier Cugat',by:1900,dy:1990,pos:5,tags:['mort_natural','naix_europa'],desc:'Músic i artista català que va popularitzar la música llatina als Estats Units',desc_es:'Músico español',name_en:'Xavier Cugat',desc_en:'Spanish-Cuban musician and bandleader'},
    {dia:'2027-01-01',qid:'Q234952',name:'Betsy Ross',name_es:'Betsy Ross',by:1752,dy:1836,pos:14,tags:['naix_america'],desc_es:'Mujer estadounidense a quien se atribuye el diseño de la bandera de Estados Unidos',name_en:'Betsy Ross',desc_en:'American upholsterer who was credited by her relatives with making the first American flag'},
    {dia:'2027-01-06',qid:'Q39829',name:'Stephen King',name_es:'Stephen King',by:1947,dy:null,pos:5,tags:['naix_america'],desc:'Escriptor estatunidenc',desc_es:'Escritor estadounidense',name_en:'Stephen King',desc_en:'American novelist and writer'},
    {dia:'2027-01-06',qid:'Q276399',name:'José Antonio Reyes Calderón',name_es:'José Antonio Reyes',by:1983,dy:2019,pos:14,tags:['mort_accident','naix_europa'],desc:'Futbolista espanyol',desc_es:'Futbolista español',name_en:'José Antonio Reyes',desc_en:'Spanish footballer'},
  ],
  avisos:[
    {id:'bingo',des:'2026-12-04',fins:'2026-12-05',desti:'bingo',tit:'Oju! Ara també pots jugar al Bingo!',txt:'La història avança ràpid i nosaltres intentem estar al dia. Seguim treballant per millorar, perquè aprenguis i demostris el que saps.',btn:'Prova’l',tit_es:'¡Ojo! ¡Ahora también puedes jugar al Bingo!',txt_es:'La historia avanza rápido y nosotros intentamos estar al día. Seguimos trabajando para mejorar, para que aprendas y demuestres lo que sabes.',btn_es:'Pruébalo',tit_en:'Heads up! You can now play Bingo too!',txt_en:'History moves fast and we try to keep up. We keep working to improve, so you can learn and show what you know.',btn_en:'Try it'},
    {id:'prenadal-2026',des:'2026-12-24',fins:'2026-12-24',emoji:'🎄',tit:'Oju, s’acosta el Nadal!',txt:'Escalfem motors: posa a prova els teus coneixements nadalencs.',tit_es:'¡Ojo, se acerca la Navidad!',txt_es:'Calentamos motores: pon a prueba tus conocimientos navideños.',tit_en:'Heads up, Christmas is coming!',txt_en:'Warming up: put your Christmas knowledge to the test.'},
    {id:'prenadal-2026-aod',des:'2026-12-24',fins:'2026-12-24',emoji:'🎨',joc:'abansdespres',tit:'Saps qui és Thomas Nast?',txt:'Thomas Nast va ser el dibuixant del Pare Noel tal i com el coneixem avui dia. Està amagat entre les cartes, a veure si aconsegueixes arribar-hi!',btn:'Juga',tit_es:'¿Conoces a Thomas Nast?',txt_es:'Thomas Nast fue el dibujante de Santa Claus tal y como lo conocemos a día de hoy. Está escondido entre las cartas, ¡a ver si consigues llegar hasta él!',btn_es:'Juega',tit_en:'Do you know Thomas Nast?',txt_en:'Thomas Nast was the cartoonist who drew Santa Claus as we know him today. He is hidden among the cards: let’s see if you can reach him!',btn_en:'Play'},
    {id:'prenadal-2026-contemporanis',des:'2026-12-24',fins:'2026-12-24',emoji:'✞',joc:'contemporanis',tit:'Jesucrist',txt:'Falten poques hores per al naixement de Jesucrist. Saps amb qui va coincidir en vida?\n(I sí, Jesús va néixer cap a l’any 4 aC.)',btn:'Juga',tit_es:'Jesucristo',txt_es:'Faltan pocas horas para el nacimiento de Jesucristo. ¿Sabes con quién coincidió en vida?\n(Y sí, Jesús nació hacia el año 4 a. C.)',btn_es:'Juega',tit_en:'Jesus Christ',txt_en:'We are a few hours away from the birth of Jesus Christ. Do you know who lived at the same time as him?\n(And yes, Jesus was born around 4 BC.)',btn_en:'Play'},
    {id:'prenadal-2026-memory',des:'2026-12-24',fins:'2026-12-24',emoji:'🎅🏽',joc:'memory',tit:'Pare Noel',txt:'Pots distingir el verdader Pare Noel dels impostors?',btn:'Juga',tit_es:'Santa Claus',txt_es:'¿Puedes distinguir al verdadero Santa Claus de los impostores?',btn_es:'Juega',tit_en:'Santa Claus',txt_en:'Can you distinguish the real Santa Claus from the impostors?',btn_en:'Play'},
    {id:'prenadal-2026-pdd',des:'2026-12-24',fins:'2026-12-24',emoji:'🎬',joc:'personatgedia',tit:'Adéu, Clint',txt:'No és nadalenc, però aquesta setmana ens ha deixat Clint Eastwood i avui li volíem guardar el seu espai.',btn:'Descobreix',tit_es:'Adiós, Clint',txt_es:'No es navideño, pero esta semana nos ha dejado Clint Eastwood y hoy queríamos guardarle su espacio.',btn_es:'Descubre',tit_en:'Goodbye, Clint',txt_en:'It’s not Christmassy, but Clint Eastwood passed away this week and today we wanted to save him a spot.',btn_en:'Discover'},
    {id:'nadal-2026',des:'2026-12-25',fins:'2026-12-25',emoji:'🎄',tit:'Bon Nadal!',txt:'Ens ha quedat el Nadal escampat pels jocs. Recull-lo i completa’l abans que s’acabi el dia!',tit_es:'¡Feliz Navidad!',txt_es:'Se nos ha quedado la Navidad esparcida por los juegos. ¡Recógela y complétala antes de que acabe el día!',tit_en:'Merry Christmas!',txt_en:'We’ve left Christmas scattered across the games. Gather it up and complete it before the day is over!'},
    {id:'capdany-2027',des:'2027-01-01',fins:'2027-01-01',emoji:'🗓️',tit:'Bon any nou!',txt:'Saps què més ha passat un 1 de gener? Troba-ho abans que s’acabi el dia!',tit_es:'¡Feliz año nuevo!',txt_es:'¿Sabes qué más ha pasado un 1 de enero? ¡Descúbrelo antes de que acabe el día!',tit_en:'Happy New Year!',txt_en:'Do you know what else happened on a January 1st? Find out before the day is over!'},
    {id:'reis-2027',des:'2027-01-06',fins:'2027-01-06',emoji:'👑',tit:'Bon dia de Reis!',txt:'Els Reis han passat per Babilinia i s’han deixat alguna cosa pels jocs. La trobaràs?',tit_es:'¡Feliz día de Reyes!',txt_es:'Los Reyes han pasado por Babilinia y se han dejado algo por los juegos. ¿Lo encontrarás?',tit_en:'Happy Three Kings’ Day!',txt_en:'The Three Kings have passed through Babilinia and left something behind in the games. Will you find it?'},
  ]
};

// ===== METAJOC (metajoc, 23/12/2026) =====
// Fora del bloc de dalt A POSTA: el dashboard reescriu `const LIVEOPS={…}` sencer i se la menjaria. S'edita a mà.
// Com muntar-ne una: ESTRATEGIA_JOC.md, «Metajoc». Camps: id, des, fins (AAAA-MM-DD), emoji, n (caselles de la barra),
// q (QIDs que compten: s'amaguen fixant-los als jocs com qualsevol gent fixada), trobat (missatge, {nom} = qui),
// tit / txt / btn (popup de celebració en arribar a n), compartir (text del botó Comparteix), premi_fins + premi (l’emoji
// al costat del títol de la portada fins aquell dia, i el seu globus), desc ({QID: frase} de la targeta). Textos amb germans _es i _en.
LIVEOPS.meta=[
  // Reis 2027 (1/1/2027): gent que es diu «Rei» en algun idioma (King, Rey, Reyes, König) i Gaspar Melchor de Jovellanos,
  // 7 amagats per a 5 caselles. Textos validats per en Bernat (1/1/2027). On és cadascú (gent fixada del 6):
  // Ordena: Martin Luther King · Contemporanis: Bárbara Rey · Memory: King África · Abans o després: Jovellanos (carta 4),
  // J. S. König (carta 12) · Bingo: Stephen King (carta 5), José Antonio Reyes (carta 14).
  {id:'reis-2027',des:'2027-01-06',fins:'2027-01-06',emoji:'👑',n:5,
   avis:'reis-2027',
   push:'Els Reis s’han deixat alguna cosa pels jocs. Encara hi ets a temps!',push_es:'Los Reyes se han dejado algo por los juegos. ¡Aún estás a tiempo!',push_en:'The Three Kings left something in the games. There’s still time!',   // text de l’avís de les 20 h (esborrany)
   premi_fins:'2027-01-10',   // la corona, fins al diumenge
   tit:'Has trobat els Reis!',txt:'Has trobat els Reis amagats pels jocs. Aquest any t’has portat bé!',btn:'Gràcies!',
   compartir:'He trobat els Reis a Babilinia!',premi:'Has trobat els Reis',
   tit_es:'¡Has encontrado a los Reyes!',txt_es:'Has encontrado a los Reyes escondidos por los juegos. ¡Este año te has portado bien!',btn_es:'¡Gracias!',
   compartir_es:'¡He encontrado a los Reyes en Babilinia!',premi_es:'Has encontrado a los Reyes',
   tit_en:'You found the Kings!',txt_en:'You found the Kings hidden in the games. You’ve been good this year!',btn_en:'Thanks!',
   compartir_en:'I found the Kings on Babilinia!',premi_en:'You found the Kings',
   tit_tots:'Has trobat la corona d’or!',txt_tots:'Has trobat tots els Reis amagats pels jocs. La corona d’or és teva fins diumenge!',
   compartir_tots:'He trobat la corona d’or a Babilinia!',
   tit_tots_es:'¡Has encontrado la corona de oro!',txt_tots_es:'Has encontrado a todos los Reyes escondidos por los juegos. ¡La corona de oro es tuya hasta el domingo!',
   compartir_tots_es:'¡He encontrado la corona de oro en Babilinia!',
   tit_tots_en:'You found the golden crown!',txt_tots_en:'You found every King hidden in the games. The golden crown is yours until Sunday!',
   compartir_tots_en:'I found the golden crown on Babilinia!',
   q:['Q8027','Q39829','Q276399','Q282498','Q2929242','Q1389229','Q64773'],
   desc:{Q8027:'Líder del moviment pels drets civils als EUA, premi Nobel de la Pau el 1964.',
     Q39829:'El rei del terror: autor de Carrie, El resplendor i It.',
     Q276399:'Futbolista d’Utrera, campió de lliga amb l’Arsenal i el Madrid.',
     Q282498:'Il·lustrat asturià que porta dos Reis al nom: Gaspar i Melchor.',
     Q2929242:'Actriu i vedet de la televisió espanyola dels anys setanta.',
     Q1389229:'Cantant argentí, el de «La bomba».',
     Q64773:'Matemàtic alemany: König vol dir «rei».'},
   desc_es:{Q8027:'Líder del movimiento por los derechos civiles en EE. UU., premio Nobel de la Paz en 1964.',
     Q39829:'El rey del terror: autor de Carrie, El resplandor e It.',
     Q276399:'Futbolista de Utrera, campeón de liga con el Arsenal y el Madrid.',
     Q282498:'Ilustrado asturiano que lleva dos Reyes en el nombre: Gaspar y Melchor.',
     Q2929242:'Actriz y vedette de la televisión española de los años setenta.',
     Q1389229:'Cantante argentino, el de «La bomba».',
     Q64773:'Matemático alemán: König significa «rey».'},
   desc_en:{Q8027:'Leader of the US civil rights movement, Nobel Peace Prize winner in 1964.',
     Q39829:'The king of horror: author of Carrie, The Shining and It.',
     Q276399:'Spanish footballer from Utrera, league champion with Arsenal and Real Madrid.',
     Q282498:'Spanish Enlightenment thinker with two of the Three Kings in his name: Gaspar and Melchor.',
     Q2929242:'Spanish actress and showgirl, a TV star of the seventies.',
     Q1389229:'Argentine singer, the voice of «La bomba».',
     Q64773:'German mathematician: König means «king».'}},
  // Cap d'Any 2027 (31/12/2026): gent i fets de l'1 de gener, 7 amagats per a 5 caselles. Textos d'en Bernat (31/12/2026).
  // Ordena: Revolució Cubana · Contemporanis: Coubertin · Memory: Bose · Abans o després: l'euro (carta 4), Salinger (carta 12)
  // · Bingo: Cugat (carta 5), Betsy Ross (carta 14). Els dos esdeveniments es troben a EVENTS pel seu `wd`.
  {id:'capdany-2027',des:'2027-01-01',fins:'2027-01-01',emoji:'🗓️',n:5,
   avis:'capdany-2027',
   push:'L’1 de gener s’amaga pels jocs. Encara hi ets a temps de trobar-lo! 🎄',push_es:'El 1 de enero se esconde por los juegos. ¡Aún estás a tiempo de encontrarlo! 🎄',push_en:'January 1st is hiding in the games. There’s still time to find it! 🎄',   // text de l’avís de les 20 h (esborrany)
   premi_fins:'2027-01-06',
   tit:'Has començat bé l’any!',txt:'Has trobat els protagonistes de l’1 de gener amagats pels jocs. Bon any nou!',btn:'Gràcies!',
   compartir:'He començat bé l’any a Babilinia!',premi:'Has començat bé l’any',
   tit_es:'¡Has empezado bien el año!',txt_es:'Has encontrado a los protagonistas del 1 de enero escondidos por los juegos. ¡Feliz año nuevo!',btn_es:'¡Gracias!',
   compartir_es:'¡He empezado bien el año en Babilinia!',premi_es:'Has empezado bien el año',
   tit_en:'You started the year right!',txt_en:'You found the January 1st stars hidden in the games. Happy New Year!',btn_en:'Thanks!',
   compartir_en:'I started the year right on Babilinia!',premi_en:'You started the year right',
   tit_tots:'Has començat l’any d’or!',txt_tots:'Has trobat tots els protagonistes de l’1 de gener amagats pels jocs. Bon any nou!',
   compartir_tots:'He començat l’any d’or a Babilinia!',
   tit_tots_es:'¡Has empezado el año de oro!',txt_tots_es:'Has encontrado a todos los protagonistas del 1 de enero escondidos por los juegos. ¡Feliz año nuevo!',
   compartir_tots_es:'¡He empezado el año de oro en Babilinia!',
   tit_tots_en:'You started a golden year!',txt_tots_en:'You found every January 1st star hidden in the games. Happy New Year!',
   compartir_tots_en:'I started a golden year on Babilinia!',
   q:['Q79904','Q82984','Q45789','Q334180','Q234952','Q11264','Q4916'],
   desc:{Q79904:'Autor d’El vigilant en el camp de sègol. Va néixer l’1 de gener de 1919.',
     Q82984:'Pare dels Jocs Olímpics moderns. Va néixer l’1 de gener de 1863.',
     Q45789:'Físic indi: d’ell ve el nom del bosó. Va néixer l’1 de gener de 1894.',
     Q334180:'Músic gironí, el rei del mambo a Hollywood. Va néixer l’1 de gener de 1900.',
     Q234952:'Segons la tradició, va cosir la primera bandera dels EUA. Va néixer l’1 de gener de 1752.',
     Q11264:'L’1 de gener de 1959, Batista fuig de Cuba i triomfa la Revolució.',
     Q4916:'L’1 de gener de 2002, les monedes i els bitllets d’euro entren en circulació.'},
   desc_es:{Q79904:'Autor de El guardián entre el centeno. Nació el 1 de enero de 1919.',
     Q82984:'Padre de los Juegos Olímpicos modernos. Nació el 1 de enero de 1863.',
     Q45789:'Físico indio: de él viene el nombre del bosón. Nació el 1 de enero de 1894.',
     Q334180:'Músico gerundense, el rey del mambo en Hollywood. Nació el 1 de enero de 1900.',
     Q234952:'Según la tradición, cosió la primera bandera de EE. UU. Nació el 1 de enero de 1752.',
     Q11264:'El 1 de enero de 1959, Batista huye de Cuba y triunfa la Revolución.',
     Q4916:'El 1 de enero de 2002, las monedas y los billetes de euro entran en circulación.'},
   desc_en:{Q79904:'Author of The Catcher in the Rye. Born on January 1st, 1919.',
     Q82984:'Father of the modern Olympic Games. Born on January 1st, 1863.',
     Q45789:'Indian physicist: the boson is named after him. Born on January 1st, 1894.',
     Q334180:'Catalan musician, Hollywood’s king of mambo. Born on January 1st, 1900.',
     Q234952:'By tradition, she sewed the first US flag. Born on January 1st, 1752.',
     Q11264:'On January 1st, 1959, Batista flees Cuba and the Revolution triumphs.',
     Q4916:'On January 1st, 2002, euro coins and banknotes enter circulation.'}},
  // Nadal 2026: gent que es diu «Nadal» en diferents idiomes, 7 amagats per a 5 caselles. On és cadascú (gent fixada del 25):
  // Ordena: Navidad · Contemporanis: Christmas · Memory: Di Natale · Abans o després: S. Noël (carta 5), M. À. Nadal (carta 15)
  // · Bingo: Rafael Nadal (carta 9), Noel-Baker (carta 16).
  {id:'nadal-2026',des:'2026-12-25',fins:'2026-12-25',emoji:'🎄',n:5,
   avis:'nadal-2026',   // OBLIGATORI: l'avís de portada que explica el metajoc (el CI peta si falta o no el cobreix)
   premi_fins:'2027-01-06',   // el 🎄 de premi a la portada, fins a Reis
   tit:'Has completat el Nadal!',txt:'Has trobat 5 Nadals amagats pels jocs. L’arbre t’acompanyarà totes les festes. Bon Nadal!',btn:'Gràcies!',
   compartir:'He completat el Nadal a Babilinia!',premi:'Has completat el Nadal',
   tit_es:'¡Has completado la Navidad!',txt_es:'Has encontrado 5 Nadal escondidos por los juegos. El árbol te acompañará todas las fiestas. ¡Feliz Navidad!',btn_es:'¡Gracias!',
   compartir_es:'¡He completado la Navidad en Babilinia!',premi_es:'Has completado la Navidad',
   tit_en:'You completed Christmas!',txt_en:'You found 5 Christmases hidden in the games. The tree will stay with you all through the holidays. Merry Christmas!',btn_en:'Thanks!',
   compartir_en:'I completed Christmas on Babilinia!',premi_en:'You completed Christmas',
   // Si els troba TOTS (els 7): la mateixa celebració, amb l'arbre daurat (i una 🌟 a cada punta en compartir)
   tit_tots:'Has completat el Nadal d’or!',txt_tots:'Has trobat tots els Nadals amagats pels jocs. L’arbre daurat t’acompanyarà totes les festes. Bon Nadal!',
   compartir_tots:'He completat el Nadal d’or a Babilinia!',
   tit_tots_es:'¡Has completado la Navidad de oro!',txt_tots_es:'Has encontrado todos los Nadal escondidos por los juegos. El árbol dorado te acompañará todas las fiestas. ¡Feliz Navidad!',
   compartir_tots_es:'¡He completado la Navidad de oro en Babilinia!',
   tit_tots_en:'You completed golden Christmas!',txt_tots_en:'You found every Christmas hidden in the games. The golden tree will stay with you all through the holidays. Merry Christmas!',
   compartir_tots_en:'I completed golden Christmas on Babilinia!',
   q:['Q28558','Q3056247','Q167281','Q16222582','Q311200','Q10132','Q211856'],
   // Frases de la targeta (validades per en Bernat el 23/12/2026)
   desc:{Q28558:'Actriu i cantant mexicana, estrella de les telenovel·les.',
     Q3056247:'Actor britànic de cinema i televisió.',
     Q167281:'Davanter italià, golejador llegendari de l’Udinese.',
     Q16222582:'Cirurgiana francesa, pionera de la cirurgia estètica i feminista.',
     Q311200:'Defensa mallorquí del Dream Team del Barça, i oncle de Rafa Nadal.',
     Q10132:'Tennista mallorquí, guanyador de 14 Roland Garros.',
     Q211856:'Atleta olímpic i diplomàtic britànic, premi Nobel de la Pau el 1959.'},
   desc_es:{Q28558:'Actriz y cantante mexicana, estrella de las telenovelas.',
     Q3056247:'Actor británico de cine y televisión.',
     Q167281:'Delantero italiano, goleador legendario del Udinese.',
     Q16222582:'Cirujana francesa, pionera de la cirugía estética y feminista.',
     Q311200:'Defensa mallorquín del Dream Team del Barça y tío de Rafa Nadal.',
     Q10132:'Tenista mallorquín, ganador de 14 Roland Garros.',
     Q211856:'Atleta olímpico y diplomático británico, premio Nobel de la Paz en 1959.'},
   desc_en:{Q28558:'Mexican actress and singer, a telenovela star.',
     Q3056247:'British film and television actor.',
     Q167281:'Italian striker, Udinese’s legendary goalscorer.',
     Q16222582:'French surgeon, a pioneer of cosmetic surgery and a feminist.',
     Q311200:'Mallorcan defender in Barça’s Dream Team, and Rafa Nadal’s uncle.',
     Q10132:'Mallorcan tennis player, winner of 14 French Opens.',
     Q211856:'British Olympic athlete and diplomat, Nobel Peace Prize winner in 1959.'}},
];
