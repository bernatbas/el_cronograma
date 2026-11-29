/* =============================================================================
 * db.js — LA BASE DE DADES. Aquí s'edita el contingut.
 *
 * La carreguen LES DUES pàgines: el cronograma (index.html) i els jocs (joc.html).
 * Abans vivia dins de l'index.html i es copiava a data.js per al joc; aquella còpia
 * s'havia de regenerar a cada canvi i es podia quedar endarrerida. Ara n'hi ha una
 * de sola.
 *
 * ⚠️ És un script CLÀSSIC a posta, no un mòdul i no un JSON: les `const` de dalt de tot
 *    queden visibles per a l'script de la pàgina, i això funciona amb doble clic
 *    (file://), que és com s'obre sovint. Amb `fetch` o `import` el navegador ho
 *    bloquejaria i la pàgina es quedaria sense dades.
 *
 * ⚠️ S'ha de carregar ABANS de l'script de la pàgina. No depèn de res: dins només hi ha
 *    Date, Set, console i mètodes d'array — cap `t()` ni `L()`.
 *
 * El dashboard (_tools/dash.py) escriu aquí. Es pot editar a mà, amb compte amb els
 * apòstrofs (veure CLAUDE.md).
 * ============================================================================= */

// ============================================================
// [1] DATA  —  edit here to add eras, events and people.
// Years: negative = aC. A person with death:null is alive (fades to the future).
// Apostrophes inside these strings MUST be written ' (single-quoted JS literals).
// ============================================================
const CAT_COLORS={
  'philosophy':'#5E9FE8','music':'#BF8EDA','literature':'#DE9255',
  'science':'#72BC8F','politics':'#DF84A8','painting':'#D4A72C','religion':'#A24E5E',
  'sport':'#94AD3C','cinema':'#FF7875','art':'#A29058'
};
const NOW_YEAR=new Date().getFullYear();
// COL·LECCIONS: playlists de persones. Guarden **Q-ids, no persones** — la mateixa referència
// resol a una entrada de PEOPLE si la tenim en local, i es baixa de Wikidata si no, així una
// col·lecció pot incloure qualsevol (aquí Descartes, Camus i Sartre no són a la DB local).
// ── Sostres d'una col·lecció ──────────────────────────────────────────────────
// Dos límits diferents, i el que mana és el primer:
//
// COLL_MAX (60) — límit d'USABILITAT. Els carrils s'apilen en vertical, i quants en
//   surten depèn de com estigui repartida la gent, no només de quanta n'hi hagi:
//   mesurat, 100 persones repartides per 160 anys fan 45 carrils, però els 49 Nobel
//   —que es solapen gairebé tots— ja en fan 39. El pitjor cas és «tothom coincideix»,
//   i allà carrils ≈ persones. Amb 60 això són ~60 carrils ≈ 2.160px ≈ 3 pantalles de
//   scroll vertical, que és el màxim que encara es deixa llegir d'una passada.
//
// WD_IDS_MAX (350) — límit TÈCNIC de byIds(), que envia TOTS els Q-ids en UNA sola
//   consulta SPARQL. Wikidata la talla per llargada d'URL: mesurat, 400 ids van bé
//   (6.281 chars), 600 donen 414 URI Too Long (9.180 chars) i 989 donen 503. 350 deixa
//   marge per si els ids són llargs. Si algun dia cal passar d'aquí, la solució NO és
//   apujar el número sinó partir la petició en trossos dins de byIds().
//
// Passar-se de COLL_MAX no trenca res: el guard de sota talla la llista i ho diu per
// consola. El CI, en canvi, hi peta a propòsit, perquè no arribi mai a producció.
const COLL_MAX=60, WD_IDS_MAX=350;
const COLLECTIONS=[
  // La de la guia de benvinguda (pas 3): poca gent, ~110 anys, tots els noms llegibles a «Vista global».
  {id:'illustracio',name:'La Il·lustració',author:'Babilinia',created:'2026-11-17',updated:'2026-11-17',
   desc:'Els pensadors del segle XVIII que van posar la raó al centre: filosofia, política i economia que encara ens marquen.',
   wds:[
    'Q15975',   // Montesquieu         1689–1755
    'Q9068',    // Voltaire            1694–1778
    'Q37160',   // David Hume          1711–1776
    'Q6527',    // Jean-Jacques Rousseau 1712–1778
    'Q448',     // Denis Diderot       1713–1784
    'Q9381',    // Adam Smith          1723–1790
    'Q9312',    // Immanuel Kant       1724–1804
    'Q101638',  // Mary Wollstonecraft 1759–1797
  ]},
  // Filosofia de la ciència: els autors i els casos històrics de «Què és aquesta cosa anomenada
  // ciència?» (Chalmers), per a l'assignatura de la UNED. Q-ids resolts pel títol de l'article de la
  // Viquipèdia i verificats amb l'any esperat i la mateixa SPARQL que byIds() (16/11/2026).
  {id:'ipcuned',name:'UNED: IPC - 2026',author:'Babilinia',created:'2026-11-16',updated:'2026-11-18',
   desc:'Els autors del temari d’Introducció al Pensament Científic de la UNED (curs 2026).',
   wds:[
    'Q37388',   // Francis Bacon       1561–1626
    'Q37160',   // David Hume          1711–1776
    'Q81244',   // Karl Popper         1902–1994
    'Q184980',  // Thomas Kuhn         1922–1996
    'Q296249',  // Imre Lakatos        1922–1974
    'Q78497',   // Paul Feyerabend     1924–1994
    'Q314172',  // Pierre Duhem        1861–1916
    'Q214969',  // W. V. O. Quine      1908–2000
    'Q208452',  // Thomas Bayes        1702–1761
    'Q16732191',// Deborah Mayo        1953–
    'Q188357',  // Ian Hacking         1936–2023
    'Q809744',  // Bas van Fraassen    1941–
    'Q321606',  // John Worrall        1946–
    'Q619',     // Copèrnic            1473–1543
    'Q36620',   // Tycho Brahe         1546–1601
    'Q8963',    // Kepler              1571–1630
    'Q307',     // Galileu             1564–1642
    'Q935',     // Isaac Newton        1643–1727
    'Q104154',  // Le Verrier          1811–1877
    'Q20015',   // John Couch Adams    1819–1892
    'Q39607',   // Lavoisier           1743–1794
    'Q159636',  // Joseph Priestley    1733–1804
    'Q8750',    // Michael Faraday     1791–1867
    'Q9095',    // James Clerk Maxwell 1831–1879
    'Q41257',   // Heinrich Hertz      1857–1894
    'Q59736',   // Ignaz Semmelweis    1818–1865   (de la col·lecció local d'en Bernat)
    'Q937'      // Albert Einstein     1879–1955
  ]},
  // Ètica: els autors del temari d’Ètica 1 de la UNED. Q-ids resolts pel títol de l'article de la
  // Viquipèdia i verificats amb l'any esperat i la mateixa SPARQL que byIds() (23/11/2026).
  {id:'eticauned',name:'UNED: Ètica 1 - 2026',author:'Babilinia',created:'2026-11-23',updated:'2026-11-23',
   desc:'Els autors del temari d’Ètica 1 de la UNED (curs 2026).',
   wds:[
    'Q913',       // Sòcrates             -470
    'Q859',       // Plató                -428
    'Q868',       // Aristòtil            -384
    'Q43216',     // Epicur               -341
    'Q182128',    // Pico della Mirandola 1463
    'Q37160',     // David Hume           1711
    'Q6527',      // Rousseau             1712
    'Q9312',      // Kant                 1724
    'Q9235',      // Hegel                1770
    'Q6512',      // Kierkegaard          1813
    'Q9358',      // Nietzsche            1844
    'Q9215',      // Freud                1856
    'Q15948',     // Durkheim             1858
    'Q9387',      // Max Weber            1864
    'Q295393',    // Marcel Mauss         1872
    'Q9391',      // Wittgenstein         1889
    'Q123190',    // Piaget               1896
    'Q75812',     // Norbert Elias        1897
    'Q9364',      // Sartre               1905
    'Q128126',    // Lévi-Strauss         1908
    'Q324542',    // Aranguren            1909
    'Q311745',    // Kohlberg             1927
    'Q76357'      // Habermas             1929
  ]},
  {id:'nobel',name:'Il·lustres premis Nobel',author:'Babilinia',created:'2026-09-07',updated:'2026-09-07',
   desc:'Una selecció de guanyadors del Nobel de totes les disciplines. Llista completa a <a href="https://www.nobelprize.org/prizes/lists/all-nobel-prizes/" target="_blank" rel="noopener">nobelprize.org</a>.',
   wds:[
    // Els 8 amb més presència a les Viquipèdies de cada categoria (el mateix senyal de
    // rellevància que fa servir el motor de zoom dels events), més el senyor Nobel obrint
    // la fila. Equilibrat a propòsit: per pur nombre de sitelinks sortien 22 de Literatura
    // i CAP de Medicina ni d’Economia.
    // — qui va crear el premi —
    'Q23810',    // Alfred Nobel               1833–1896 
    // — Física —
    'Q35149',    // Wilhelm Röntgen            1845–1923 
    'Q9021',     // Max Planck                 1858–1947 
    'Q7186',     // Marie Curie                1867–1934  (local) +Química
    'Q937',      // Albert Einstein            1879–1955  (local)
    'Q7085',     // Niels Bohr                 1885–1962 
    'Q9130',     // Erwin Schrödinger          1887–1961 
    'Q8753',     // Enrico Fermi               1901–1954 
    'Q39246',    // Richard Feynman            1918–1988 
    // — Química —
    'Q102822',   // J. H. van ’t Hoff           1852–1911 
    'Q80956',    // Svante August Arrhenius    1859–1927 
    'Q57075',    // Fritz Haber                1868–1934 
    'Q9123',     // Ernest Rutherford          1871–1937 
    'Q57065',    // Otto Hahn                  1879–1968 
    'Q7504',     // Irène Joliot-Curie         1897–1956 
    'Q48983',    // Linus Carl Pauling         1901–1994  +Pau
    'Q7487',     // Dorothy Crowfoot Hodgkin   1910–1994 
    // — Medicina —
    'Q37193',    // Robert Koch                1843–1910 
    'Q42985',    // Ivan Petróvitx Pàvlov      1849–1936 
    'Q102034',   // Ronald Ross                1857–1932 
    'Q37064',    // Alexander Fleming          1881–1955  (local)
    'Q78496',    // Konrad Lorenz              1903–1989 
    'Q185007',   // Rita Levi-Montalcini       1909–2012 
    'Q123280',   // Francis Crick              1916–2004 
    'Q83333',    // James Dewey Watson         1928–2025 
    // — Literatura —
    'Q19185',    // George Bernard Shaw        1856–1950 
    'Q7241',     // Rabindranath Tagore        1861–1941 
    'Q34743',    // Rudyard Kipling            1865–1936 
    'Q8016',     // Winston Churchill          1874–1965  (local)
    'Q23434',    // Ernest Miller Hemingway    1899–1961 
    'Q9364',     // Jean-Paul Sartre           1905–1980 
    'Q34670',    // Albert Camus               1913–1960 
    'Q5878',     // Gabriel García Márquez     1927–2014 
    // — Pau —
    'Q34296',    // Woodrow Wilson             1856–1924 
    'Q33866',    // Theodore Roosevelt         1858–1919 
    'Q30547',    // Teresa de Calcuta          1910–1997 
    'Q8023',     // Nelson Mandela             1918–2013  (local)
    'Q23685',    // James Earl Carter          1924–2024 
    'Q8027',     // Martin Luther King         1929–1968 
    'Q30487',    // Mikhaïl Gorbatxov          1931–2022 
    'Q76',       // Barack Obama               1961–avui 
    // — Economia (Banc de Suècia) —
    'Q1325',     // Friedrich August von Hayek 1899–1992 
    'Q47426',    // Milton Friedman            1912–2006 
    'Q102454',   // Paul Samuelson             1915–2009 
    'Q128736',   // John Forbes Nash           1928–2015 
    'Q132489',   // Amartya Sen                1933–avui 
    'Q153761',   // Elinor Ostrom              1933–2012 
    'Q18430',    // Joseph Eugene Stiglitz     1943–avui 
    'Q131112'    // Paul Krugman               1953–avui 
  ]},

  {id:'calbs',name:'Calbs il·lustres',author:'Babilinia',created:'2026-09-07',updated:'2026-09-21',
   desc:'Personatges històrics que van passar a la història… sense cabell.',
   wds:[
    // Curada A MA i a ull: Wikidata te la calvicie anotada (P1884) a QUATRE persones en
    // total, aixi que aqui no hi ha cap consulta al darrere ni cap check que la validi.
    //
    // El criteri no es «surt calb en una foto» sino «quan hi penses, saps que es calb»:
    // ha de ser part de com te’l imagines. Per aixo en van caure set d’una primera versio:
    // en Connery el recordes de Bond i alla duia perruqui, en Ronaldo amb el tall del 2002,
    // en Samuel L. Jackson amb els rinxols del Pulp Fiction; l’Anthony Hopkins te entrades,
    // no es calb; i en Bunyuel, l’Onassis i en Diaguilev son calbs pero no es aixi com se’ls
    // recorda —el darrer, directament, no es cultura general.
    //
    // ⚠️ Nomes de 1809 enca, i no per mandra: saber si algu era calb demana un retrat
    // REALISTA, i hi ha dos forats insalvables —del 400 al 1400 l’art no es naturalista (la
    // tonsura dels monjos es afaitada, no calvicie) i del 1650 al 1800 tothom porta perruca.
    // Omplir-ho amb romans, que si que estan documentats (Suetoni explica que Domicia va
    // escriure un llibre sobre cura del cabell), donaria un grumoll antic, 1.400 anys de buit
    // i un grumoll modern: la mateixa forma lletja pero amb dos pics.
    'Q1035',     // Charles Robert Darwin       1809–1882    (local)
    'Q8442',     // Otto von Bismarck           1815–1898   
    'Q160278',   // John D. Rockefeller         1839–1937   
    'Q1001',     // Mohandas Gandhi             1869–1948    (local)
    'Q1394',     // Lenin                       1870–1924   
    'Q8016',     // Winston Churchill           1874–1965    (local)
    'Q208537',   // Pau Casals                  1876–1973   
    'Q5593',     // Pablo Picasso               1881–1973    (local)
    'Q23559',    // Benito Mussolini            1883–1945   
    'Q9916',     // Dwight David Eisenhower     1890–1969   
    'Q35314',    // Nikita Khrusxov             1894–1971   
    'Q7374',     // Alfred Hitchcock            1899–1980   
    'Q102813',   // Yul Brynner                 1920–1985   
    'Q209471',   // Telly Savalas               1922–1994   
    'Q44272',    // Michel Foucault             1926–1984   
    'Q30487',    // Mikhaïl Gorbatxov           1931–2022   
    'Q16296',    // Patrick Stewart             1940–avui   
    'Q173158',   // Ben Kingsley                1943–avui   
    'Q26806',    // Danny DeVito                1944–avui   
    'Q2680',     // Bruce Willis                1955–avui   
    'Q19837',    // Steve Jobs                  1955–2011   
    'Q41421',    // Michael Jordan              1963–avui   
    'Q7407',     // Andre Agassi                1970–avui   
    'Q164038',   // Josep Guardiola i Sala      1971–avui   
    'Q1835'      // Zinédine Zidane             1972–avui   
  ]},
  {id:'dones',name:'Dones a la història',author:'Babilinia',created:'2026-09-21',updated:'2026-09-21',
   desc:'Dones que van marcar la seva època en la ciència, la política, l’art i la literatura.',
   wds:[
    // Aqui el contingut tampoc es qui hi ha: es la DENSITAT, i sobretot el que falta.
    // Compta les barres per tram i miralestes d’esquerra a dreta —3 abans de Crist, 2 fins
    // l’any 1000, 4 fins al 1500, 6 fins al 1800 i 16 despres— i tens la forma de la
    // col·leccio: un degoteig que s’espesseix. Aixo NO vol dir que hi hagues menys dones
    // abans; vol dir que se’n va registrar menys. La col·leccio ensenya l’estat de l’ARXIU,
    // no el de la humanitat, i aquesta diferencia es tot el que hi ha per aprendre-hi.
    //
    // Per aixo NO s’ha d’«equilibrar» afegint-ne d’antigues fins que quedi pla: seria
    // maquillar justament el que la fa valer la pena.
    'Q129234',   // Hatxepsut                   -1507–-1458         
    'Q17892',    // Safo de Lesbos              -650–-550           
    'Q635',      // Cleopatra                   -69–-30      (local)
    'Q184634',   // Boudica                     30–61               
    'Q11903',    // Hipàcia                     360–415             
    'Q70991',    // Hildegarda de Bingen        1098–1179           
    'Q178525',   // Elionor d’Aquitània         1124–1204           
    'Q7226',     // Joana d’Arc                 1412–1431    (local)
    'Q45859',    // Isabel I de Castella        1451–1504    (local)
    'Q131552',   // Caterina de Mèdici          1519–1589    (local)
    'Q7207',     // Elisabet I d’Anglaterra     1533–1603           
    'Q212657',   // Artemisia Gentileschi       1593–1653           
    'Q183074',   // Sor Juana Inés              1648–1695           
    'Q101638',   // Mary Wollstonecraft         1759–1797    (local)
    'Q36322',    // Jane Austen                 1775–1817    (local)
    'Q7259',     // Ada Lovelace                1815–1852    (local)
    'Q80137',    // Emily Brontë                1818–1848           
    'Q44520',    // Anne Brontë                 1820–1849           
    'Q37103',    // Florence Nightingale        1820–1910           
    'Q211519',   // Emmeline Pankhurst          1858–1928           
    'Q7186',     // Marie Curie                 1867–1934    (local)
    'Q7231',     // Rosa Luxemburg              1871–1919    (local)
    'Q40909',    // Virginia Woolf              1882–1941    (local)
    'Q60025',    // Hannah Arendt               1906–1975           
    'Q5588',     // Frida Kahlo                 1907–1954    (local)
    'Q7197',     // Simone de Beauvoir          1908–1986    (local)
    'Q41921',    // Rosa Parks                  1913–2005           
    'Q7474',     // Rosalind Franklin           1920–1958           
    'Q4583',     // Anne Frank                  1929–1945    (local)
    'Q133054',   // Sylvia Plath                1932–1963           
    'Q1744'      // Madonna                     1958–avui    (local)
  ]},
  {id:'maricashistoria',name:'Grandes Maricas de la Historia',author:'Babilinia',created:'2026-08-01',updated:'2026-08-01',
   desc:'Personatges LGTBI de la història, a partir del projecte <a href="https://grandesmaricasdelahistoria.es/" target="_blank" rel="noopener">Grandes Maricas de la Historia</a>.',
   wds:[
    'Q1762',  // Heliogàbal          203–222
    'Q762',   // Leonardo da Vinci   1452–1519
    'Q5592',  // Miquel Àngel        1475–1564
    'Q692',   // Shakespeare         1564–1616
    'Q183074',// Sor Juana Inés      1649–1695
    'Q33550', // Frederic II Prússia 1712–1786
    'Q5679',  // Lord Byron          1788–1824
    'Q7315',  // Txaikovski          1840–1893
    'Q30875', // Oscar Wilde         1854–1900
    'Q40909', // Virginia Woolf      1882–1941
    'Q41408', // García Lorca        1898–1936
    'Q7251'   // Alan Turing         1912–1954
  ]}
];

// Xarxa de seguretat per a l'edicio a ma: una col·leccio que passi de COLL_MAX es talla
// (no es trenca la vista) i es diu per consola. El check del CI hi peta, aixi que en
// condicions normals aixo no s'executa mai.
COLLECTIONS.forEach(c=>{
  if(!Array.isArray(c.wds))
    {console.error('[HB] La col·leccio «'+c.id+'» no te llista de Q-ids');c.wds=[];return;}
  const dup=c.wds.length-new Set(c.wds).size;
  if(dup)console.warn('[HB] La col·leccio «'+c.id+'» te '+dup+' Q-id(s) repetits');
  const mal=c.wds.filter(q=>!/^Q\d+$/.test(q));
  if(mal.length)console.error('[HB] Q-ids amb format incorrecte a «'+c.id+'»: '+mal.join(', '));
  if(c.wds.length>COLL_MAX){
    console.error('[HB] La col·leccio «'+c.id+'» te '+c.wds.length+' persones i el sostre es '
      +COLL_MAX+': es queden les '+COLL_MAX+' primeres. Parteix-la en col·leccions mes petites.');
    c.wds=c.wds.slice(0,COLL_MAX);
  }
});

// ERES: the always-on backbone — the macro-eras that act as the "ruler" of the timeline.
// Not a toggleable marc; rendered as a pale wash spanning the whole eras canvas.
const ERAS_COLOR='#8B93AD';
const ERAS=[
  {name:'Prehistòria',name_es:'Prehistoria',start:-12000,end:-3300},
  {name:'Edat Antiga',name_es:'Edad Antigua',start:-3300,end:476},
  {name:'Edat Mitjana',name_es:'Edad Media',start:476,end:1492},
  {name:'Edat Moderna',name_es:'Edad Moderna',start:1492,end:1789},
  {name:'Edat Contemporània',name_es:'Edad Contemporánea',start:1789,end:NOW_YEAR}
];
// MARCS: toggleable historical frames. Each is a set of period `blocks`, told apart by colour.
// All blocks render identically (same size/shape) and share the same stacking area over the eras.
// Add more frames here later (Amèrica, Àsia…) — each just needs a colour and its blocks.
const MARCS=[
  {id:'west',name:'Occident',name_es:'Occidente',color:'#5E9FE8',blocks:[
    {name:'Paleolític',name_es:'Paleolítico',start:-12000,end:-10000,wiki:'https://ca.wikipedia.org/wiki/Paleolític',wiki_es:'https://es.wikipedia.org/wiki/Paleol%C3%ADtico'},
    {name:'Neolític',name_es:'Neolítico',start:-10000,end:-3000,wiki:'https://ca.wikipedia.org/wiki/Neolític',wiki_es:'https://es.wikipedia.org/wiki/Neol%C3%ADtico'},
    {name:'Edat dels Metalls',name_es:'Edad de los Metales',start:-3000,end:-800,wiki:'https://ca.wikipedia.org/wiki/Edat_dels_metalls',wiki_es:'https://es.wikipedia.org/wiki/Edad_de_los_Metales'},
    {name:'Primeres civilitzacions',name_es:'Primeras civilizaciones',start:-3300,end:-500,wiki:'https://ca.wikipedia.org/wiki/Bressol_de_la_civilització',wiki_es:'https://es.wikipedia.org/wiki/Cuna_de_la_civilizaci%C3%B3n'},
    {name:'Grècia antiga',name_es:'Grecia antigua',start:-800,end:-323,wiki:'https://ca.wikipedia.org/wiki/Antiga_Grècia',wiki_es:'https://es.wikipedia.org/wiki/Antigua_Grecia'},
    {name:'Hel·lenisme',name_es:'Helenismo',start:-323,end:-31,wiki:'https://ca.wikipedia.org/wiki/Hel·lenisme',wiki_es:'https://es.wikipedia.org/wiki/Per%C3%ADodo_helen%C3%ADstico'},
    {name:'República romana',name_es:'República romana',start:-509,end:-27,wiki:'https://ca.wikipedia.org/wiki/República_Romana',wiki_es:'https://es.wikipedia.org/wiki/Rep%C3%BAblica_romana'},
    {name:'Imperi Romà',name_es:'Imperio romano',start:-27,end:476,wiki:'https://ca.wikipedia.org/wiki/Imperi_Romà',wiki_es:'https://es.wikipedia.org/wiki/Imperio_romano'},
    {name:'Alta edat mitjana',name_es:'Alta Edad Media',start:476,end:1000,wiki:'https://ca.wikipedia.org/wiki/Alta_edat_mitjana',wiki_es:'https://es.wikipedia.org/wiki/Alta_Edad_Media'},
    {name:'Plena edat mitjana',name_es:'Plena Edad Media',start:1000,end:1300,wiki:'https://ca.wikipedia.org/wiki/Plena_edat_mitjana',wiki_es:'https://es.wikipedia.org/wiki/Plena_Edad_Media'},
    {name:'Baixa edat mitjana',name_es:'Baja Edad Media',start:1300,end:1492,wiki:'https://ca.wikipedia.org/wiki/Baixa_edat_mitjana',wiki_es:'https://es.wikipedia.org/wiki/Baja_Edad_Media'},
    {name:'Renaixement',name_es:'Renacimiento',start:1400,end:1600,wiki:'https://ca.wikipedia.org/wiki/Renaixement',wiki_es:'https://es.wikipedia.org/wiki/Renacimiento'},
    {name:'Barroc',name_es:'Barroco',start:1600,end:1750,wiki:'https://ca.wikipedia.org/wiki/Barroc',wiki_es:'https://es.wikipedia.org/wiki/Barroco'},
    {name:'Il·lustració',name_es:'Ilustración',start:1685,end:1789,wiki:'https://ca.wikipedia.org/wiki/Il·lustració',wiki_es:'https://es.wikipedia.org/wiki/Ilustraci%C3%B3n'},
    {name:'Romanticisme',name_es:'Romanticismo',start:1800,end:1850,wiki:'https://ca.wikipedia.org/wiki/Romanticisme',wiki_es:'https://es.wikipedia.org/wiki/Romanticismo'},
    {name:'Realisme i positivisme',name_es:'Realismo y positivismo',start:1850,end:1900,wiki:'https://ca.wikipedia.org/wiki/Realisme',wiki_es:'https://es.wikipedia.org/wiki/Realismo_art%C3%ADstico'},
    {name:'Avantguardes',name_es:'Vanguardias',start:1905,end:1945,wiki:'https://ca.wikipedia.org/wiki/Avantguardisme',wiki_es:'https://es.wikipedia.org/wiki/Vanguardismo'},
    {name:'Món contemporani',name_es:'Mundo contemporáneo',start:1945,end:NOW_YEAR,wiki:'https://ca.wikipedia.org/wiki/Edat_contemporània',wiki_es:'https://es.wikipedia.org/wiki/Edad_Contempor%C3%A1nea'}
  ]},
  // Espanya (29/11/2026): comença amb els pobles preromans i no omple el 100% del temps a posta;
  // els blocs es poden encavalcar (al-Àndalus i els regnes cristians, el Segle d’Or) o deixar buits.
  {id:'es',name:'Espanya',name_es:'España',color:'#C2A07C',blocks:[
    {name:'Ibers i celtes',name_es:'Íberos y celtas',start:-600,end:-218,wiki:'https://ca.wikipedia.org/wiki/Ibers',wiki_es:'https://es.wikipedia.org/wiki/Historia_antigua_de_la_pen%C3%ADnsula_ib%C3%A9rica'},
    {name:'Hispània romana',name_es:'Hispania romana',start:-218,end:409,wiki:'https://ca.wikipedia.org/wiki/Hisp%C3%A0nia',wiki_es:'https://es.wikipedia.org/wiki/Hispania_romana'},
    {name:'Regne visigot',name_es:'Reino visigodo',start:418,end:711,wiki:'https://ca.wikipedia.org/wiki/Regne_Visigot',wiki_es:'https://es.wikipedia.org/wiki/Reino_visigodo'},
    {name:'Al-Àndalus',name_es:'Al-Ándalus',start:711,end:1492,wiki:'https://ca.wikipedia.org/wiki/Al-%C3%80ndalus',wiki_es:'https://es.wikipedia.org/wiki/Al-%C3%81ndalus'},
    {name:'Regnes cristians',name_es:'Reinos cristianos',start:722,end:1479,wiki:'https://ca.wikipedia.org/wiki/Conquesta_d%27al-%C3%80ndalus',wiki_es:'https://es.wikipedia.org/wiki/Reconquista'},
    {name:'Reis Catòlics',name_es:'Reyes Católicos',start:1479,end:1516,wiki:'https://ca.wikipedia.org/wiki/Reis_Cat%C3%B2lics',wiki_es:'https://es.wikipedia.org/wiki/Reyes_Cat%C3%B3licos'},
    {name:'Monarquia dels Àustries',name_es:'Monarquía de los Austrias',start:1516,end:1700,wiki:'https://ca.wikipedia.org/wiki/Dinastia_dels_Habsburg',wiki_es:'https://es.wikipedia.org/wiki/Casa_de_Austria'},
    {name:'Segle d’Or',name_es:'Siglo de Oro',start:1492,end:1681,wiki:'https://ca.wikipedia.org/wiki/Segle_d%27or_espanyol',wiki_es:'https://es.wikipedia.org/wiki/Siglo_de_Oro'},
    {name:'Antic Règim borbònic',name_es:'Antiguo Régimen borbónico',start:1700,end:1808,wiki:'https://ca.wikipedia.org/wiki/Antic_R%C3%A8gim',wiki_es:'https://es.wikipedia.org/wiki/Antiguo_R%C3%A9gimen_de_Espa%C3%B1a'},
    {name:'Construcció de l’estat liberal a Espanya',name_es:'Construcción del Estado liberal en España',start:1808,end:1874,wiki:'https://ca.wikipedia.org/wiki/Construcci%C3%B3_de_l%27estat_liberal_a_Espanya',wiki_es:'https://es.wikipedia.org/wiki/Configuraci%C3%B3n_del_Estado_liberal_en_Espa%C3%B1a_(1833-1868)'},
    {name:'Restauració',name_es:'Restauración',start:1874,end:1931,wiki:'https://ca.wikipedia.org/wiki/Restauració_borbònica',wiki_es:'https://es.wikipedia.org/wiki/Restauraci%C3%B3n_borb%C3%B3nica_en_Espa%C3%B1a'},
    {name:'II República',name_es:'II República',start:1931,end:1936,wiki:'https://ca.wikipedia.org/wiki/Segona_Rep%C3%BAblica_Espanyola',wiki_es:'https://es.wikipedia.org/wiki/Segunda_Rep%C3%BAblica_espa%C3%B1ola'},
    {name:'Guerra Civil',name_es:'Guerra Civil',start:1936,end:1939,wiki:'https://ca.wikipedia.org/wiki/Guerra_Civil_espanyola',wiki_es:'https://es.wikipedia.org/wiki/Guerra_civil_espa%C3%B1ola'},
    {name:'Franquisme',name_es:'Franquismo',start:1939,end:1975,wiki:'https://ca.wikipedia.org/wiki/Franquisme',wiki_es:'https://es.wikipedia.org/wiki/Dictadura_de_Francisco_Franco'},
    {name:'Transició',name_es:'Transición',start:1975,end:1982,wiki:'https://ca.wikipedia.org/wiki/Transici%C3%B3_democr%C3%A0tica_espanyola',wiki_es:'https://es.wikipedia.org/wiki/Transici%C3%B3n_espa%C3%B1ola'},
    {name:'Democràcia',name_es:'Democracia',start:1982,end:NOW_YEAR,wiki:'https://ca.wikipedia.org/wiki/Constituci%C3%B3_espanyola_de_1978',wiki_es:'https://es.wikipedia.org/wiki/Constituci%C3%B3n_espa%C3%B1ola_de_1978'}
  ]}
];
const EVENTS=[
  {id:'agricultura',name:'Revolució agrícola',name_es:'Revolución agrícola',year:-10000,wiki:'https://ca.wikipedia.org/wiki/Neol%C3%ADtic',wiki_es:'https://es.wikipedia.org/wiki/Neol%C3%ADtico',sitelinks:128,desc:'Transició dels grups humans de la caça i la recol·lecció a l’agricultura sedentària; origen de les primeres civilitzacions.',desc_es:'Transición de los grupos humanos de la caza y la recolección a la agricultura sedentaria; origen de las primeras civilizaciones.'},
  {id:'roda',name:'Invenció de la roda',name_es:'Invención de la rueda',year:-3500,wiki:'https://ca.wikipedia.org/wiki/Roda',wiki_es:'https://es.wikipedia.org/wiki/Rueda',sitelinks:180,desc:'La roda i l’eix apareixen a la Mesopotàmia, transformant el transport, la manufactura i la guerra.',desc_es:'La rueda y el eje aparecen en Mesopotamia y transforman el transporte, la manufactura y la guerra.'},
  {id:'escriptura',name:'Invenció de l’escriptura',name_es:'Invención de la escritura',year:-3300,wiki:'https://ca.wikipedia.org/wiki/Hist%C3%B2ria_de_l%27escriptura',wiki_es:'https://es.wikipedia.org/wiki/Historia_de_la_escritura',sitelinks:42,desc:'Els sumeris inventen els primers sistemes d’escriptura cuneïforme, marcant el pas de la Prehistòria a l’Edat Antiga.',desc_es:'Los sumerios inventan los primeros sistemas de escritura cuneiforme y marcan el paso de la Prehistoria a la Edad Antigua.'},
  {id:'piramide',name:'Construcció de la Gran Piràmide de Gizeh',name_es:'Construcción de la Gran Pirámide de Guiza',year:-2560,wiki:'https://ca.wikipedia.org/wiki/Pir%C3%A0mide_de_Qu%C3%A8ops',wiki_es:'https://es.wikipedia.org/wiki/Gran_Pir%C3%A1mide_de_Guiza',sitelinks:122,desc:'La tomba del faraó Kheops, l’única de les set meravelles del món antic que encara es dreta.',desc_es:'La tumba del faraón Keops, la única de las siete maravillas del mundo antiguo que sigue en pie.'},
  {id:'hammurabi',name:'Codi d’Hammurabi',name_es:'Código de Hammurabi',year:-1754,wiki:'https://ca.wikipedia.org/wiki/Estela_d%27Hammurabi',wiki_es:'https://es.wikipedia.org/wiki/C%C3%B3digo_de_Hammurabi',sitelinks:86,desc:'El rei de Babilònia fa gravar en pedra un dels primers reculls de lleis escrites, el de l’«ull per ull».',desc_es:'El rey de Babilonia hace grabar en piedra una de las primeras recopilaciones de leyes escritas, la del «ojo por ojo».'},
  {id:'olimpics',name:'Primers Jocs Olímpics',name_es:'Primeros Juegos Olímpicos',year:-776,wiki:'https://ca.wikipedia.org/wiki/Jocs_Ol%C3%ADmpics_de_l%27antiguitat',wiki_es:'https://es.wikipedia.org/wiki/Juegos_Ol%C3%ADmpicos_en_la_Antig%C3%BCedad',sitelinks:68,desc:'A Olímpia, en honor de Zeus, se celebren els primers jocs dels quals tenim registre.',desc_es:'En Olimpia, en honor a Zeus, se celebran los primeros juegos de los que tenemos registro.'},
  {id:'romaFund',name:'Fundació de Roma',name_es:'Fundación de Roma',year:-753,wiki:'https://ca.wikipedia.org/wiki/Fundaci%C3%B3_de_Roma',wiki_es:'https://es.wikipedia.org/wiki/Fundaci%C3%B3n_de_Roma',sitelinks:45,desc:'Fundació llegendària de Roma per Ròmul, origen d’una de les civilitzacions més influents de la història occidental.',desc_es:'Fundación legendaria de Roma por Rómulo, origen de una de las civilizaciones más influyentes de la historia occidental.'},
  {id:'democracia',name:'Naixement de la democràcia a Atenes',name_es:'Nacimiento de la democracia en Atenas',year:-508,wiki:'https://ca.wikipedia.org/wiki/Democr%C3%A0cia_atenesa',wiki_es:'https://es.wikipedia.org/wiki/Democracia_ateniense',sitelinks:52,desc:'Clístenes reorganitza Atenes perquè els ciutadans decideixin en assemblea: és l’origen de la democràcia.',desc_es:'Clístenes reorganiza Atenas para que los ciudadanos decidan en asamblea: es el origen de la democracia.'},
  {id:'assassinatcesar',name:'Assassinat de Juli Cèsar',name_es:'Asesinato de Julio César',year:-44,wiki:'https://ca.wikipedia.org/wiki/Assassinat_de_Juli_C%C3%A8sar',wiki_es:'https://en.wikipedia.org/wiki/Assassination_of_Julius_Caesar',sitelinks:32,desc:'Un grup de senadors mata Cèsar per salvar la República («Tu també, Brutus?»), i acaba precipitant-ne la fi i el naixement de l’Imperi.',desc_es:'Un grupo de senadores mata a César para salvar la República («¿Tú también, Bruto?»), y acaba precipitando su fin y el nacimiento del Imperio.'},
  {id:'caigudaimp',name:'Caiguda de l’Imperi Romà',name_es:'Caída del Imperio romano',year:476,wiki:'https://ca.wikipedia.org/wiki/Caiguda_de_l%27Imperi_Rom%C3%A0_d%27Occident',wiki_es:'https://es.wikipedia.org/wiki/Ca%C3%ADda_del_Imperio_romano_de_Occidente',sitelinks:56,desc:'Odoacre deposa l’últim emperador romà d’Occident. Marca l’inici convencional de l’Edat Mitjana.',desc_es:'Odoacro depone al último emperador romano de Occidente. Marca el inicio convencional de la Edad Media.'},
  {id:'hegira',name:'Hègira de Mahoma',name_es:'Hégira de Mahoma',year:622,wiki:'https://ca.wikipedia.org/wiki/H%C3%A8gira',wiki_es:'https://es.wikipedia.org/wiki/H%C3%A9gira',sitelinks:93,desc:'Mahoma emigra de la Meca a Medina; inici del calendari islàmic i d’una expansió que transformarà el Mediterrani i l’Orient Pròxim.',desc_es:'Mahoma emigra de La Meca a Medina; inicio del calendario islámico y de una expansión que transformará el Mediterráneo y Oriente Próximo.'},
  {id:'coronaciocarlemany',name:'Coronació de Carlemany',name_es:'Coronación de Carlomagno',year:800,wiki:'https://ca.wikipedia.org/wiki/Carlemany',wiki_es:'https://es.wikipedia.org/wiki/Carlomagno',sitelinks:169,imp:78,desc:'El Papa corona Carlemany emperador a Roma el dia de Nadal: torna a haver-hi un imperi a Occident.',desc_es:'El papa corona a Carlomagno emperador en Roma el día de Navidad: vuelve a haber un imperio en Occidente.'},
  {id:'croada',name:'Primera Croada',name_es:'Primera Cruzada',year:1096,wiki:'https://ca.wikipedia.org/wiki/Primera_Croada',wiki_es:'https://es.wikipedia.org/wiki/Primera_cruzada',sitelinks:84,desc:'Exèrcits cristians d’Europa marxen cap a Terra Santa i conquereixen Jerusalem. Comencen dos segles de croades.',desc_es:'Ejércitos cristianos de Europa marchan hacia Tierra Santa y conquistan Jerusalén. Empiezan dos siglos de cruzadas.'},
  {id:'cartamagna',name:'Carta Magna',name_es:'Carta Magna',year:1215,wiki:'https://ca.wikipedia.org/wiki/Carta_Magna',wiki_es:'https://es.wikipedia.org/wiki/Carta_Magna',sitelinks:97,desc:'Els barons anglesos obliguen el rei Joan a acceptar per escrit que el seu poder té límits; el primer document d’aquesta mena a Europa.',desc_es:'Los barones ingleses obligan al rey Juan a aceptar por escrito que su poder tiene límites; el primer documento de este tipo en Europa.'},
  {id:'pestaNegra',name:'Pesta Negra',name_es:'Peste Negra',year:1347,wiki:'https://ca.wikipedia.org/wiki/Pesta_negra',wiki_es:'https://es.wikipedia.org/wiki/Peste_negra',sitelinks:127,desc:'Epidèmia de pesta bubònica que mata entre un terç i la meitat de la població europea, accelerant la fi del feudalisme medieval.',desc_es:'Epidemia de peste bubónica que mata a entre un tercio y la mitad de la población europea y acelera el fin del feudalismo medieval.'},
  {id:'impremta',name:'Invenció de la impremta',name_es:'Invención de la imprenta',year:1440,wiki:'https://ca.wikipedia.org/wiki/Impremta',wiki_es:'https://es.wikipedia.org/wiki/Imprenta',sitelinks:79,desc:'Gutenberg combina tipus mòbils, tinta grassa i premsa: un llibre deixa de ser un objecte únic i el coneixement es pot copiar barat.',desc_es:'Gutenberg combina tipos móviles, tinta grasa y prensa: un libro deja de ser un objeto único y el conocimiento se puede copiar barato.'},
  {id:'constantinoble',name:'Caiguda de Constantinoble',name_es:'Caída de Constantinopla',year:1453,wiki:'https://ca.wikipedia.org/wiki/Caiguda_de_Constantinoble',wiki_es:'https://es.wikipedia.org/wiki/Ca%C3%ADda_de_Constantinopla',sitelinks:79,desc:'Els otomans prenen la capital de l’Imperi Romà d’Orient. S’acaba l’últim tros de Roma, 1.480 anys després de la seva fundació.',desc_es:'Los otomanos toman la capital del Imperio romano de Oriente. Se acaba el último pedazo de Roma, 1.480 años después de su fundación.'},
  {id:'descamerica',name:'Descobriment d’Amèrica',name_es:'Descubrimiento de América',year:1492,wiki:'https://ca.wikipedia.org/wiki/Descoberta_d%27Am%C3%A8rica',wiki_es:'https://es.wikipedia.org/wiki/Descubrimiento_de_Am%C3%A9rica',sitelinks:48,desc:'Cristòfor Colom arriba a les Amèriques el 12 d’octubre, obrint l’era dels grans imperis colonials. Inici convencional de l’Edat Moderna.',desc_es:'Cristóbal Colón llega a las Américas el 12 de octubre y abre la era de los grandes imperios coloniales. Inicio convencional de la Edad Moderna.'},
  {id:'reformaprot',name:'Reforma Protestant',name_es:'Reforma protestante',year:1517,wiki:'https://ca.wikipedia.org/wiki/Reforma_protestant',wiki_es:'https://es.wikipedia.org/wiki/Reforma_protestante',sitelinks:154,desc:'Martí Luter publica les 95 tesis, trencant la unitat del cristianisme occidental i desencadenant guerres religioses arreu d’Europa.',desc_es:'Martín Lutero publica las 95 tesis, rompe la unidad del cristianismo occidental y desencadena guerras religiosas por toda Europa.'},
  {id:'voltamon',name:'Primera volta al món',name_es:'Primera vuelta al mundo',year:1519,wiki:'https://ca.wikipedia.org/wiki/Expedici%C3%B3_de_Magalh%C3%A3es-Elcano',wiki_es:'https://es.wikipedia.org/wiki/Expedici%C3%B3n_de_Magallanes_y_Elcano',sitelinks:30,desc:'Surt de Sevilla l’expedició de Magallanes; tres anys després, Elcano hi torna amb una sola nau.',desc_es:'Sale de Sevilla la expedición de Magallanes; tres años después, Elcano vuelve con una sola nave.'},
  {id:'heliocentrisme',name:'Model heliocèntric de Copèrnic',name_es:'Modelo heliocéntrico de Copérnico',year:1543,wiki:'https://ca.wikipedia.org/wiki/Model_helioc%C3%A8ntric',wiki_es:'https://es.wikipedia.org/wiki/Teor%C3%ADa_helioc%C3%A9ntrica',sitelinks:81,desc:'Copèrnic publica que la Terra gira al voltant del Sol, i no al revés. Comença la Revolució Científica.',desc_es:'Copérnico publica que la Tierra gira alrededor del Sol, y no al revés. Empieza la Revolución científica.'},
  {id:'armadainvencible',name:'Derrota de l’Armada Invencible',name_es:'Derrota de la Armada Invencible',year:1588,wiki:'https://ca.wikipedia.org/wiki/Armada_Invencible',wiki_es:'https://es.wikipedia.org/wiki/Armada_Invencible',sitelinks:68,desc:'La gran flota de Felip II, enviada a envair Anglaterra, és derrotada. Anglaterra comença a dominar els mars.',desc_es:'La gran flota de Felipe II, enviada a invadir Inglaterra, es derrotada. Inglaterra empieza a dominar los mares.'},
  {id:'segadors',name:'Guerra dels Segadors',name_es:'Guerra de los Segadores',year:1640,wiki:'https://ca.wikipedia.org/wiki/Guerra_dels_Segadors',wiki_es:'https://es.wikipedia.org/wiki/Sublevaci%C3%B3n_de_Catalu%C3%B1a',sitelinks:26,desc:'Catalunya s’alça contra Felip IV. Dotze anys de guerra, i el 1659 se’n perd el Rosselló.',desc_es:'Cataluña se alza contra Felipe IV. Doce años de guerra, y en 1659 se pierde el Rosellón.',regio:'cat'},
  {id:'gravitacio',name:'Newton formula la llei de la gravitació',name_es:'Newton formula la ley de la gravitación',year:1687,wiki:'https://ca.wikipedia.org/wiki/Philosophiae_Naturalis_Principia_Mathematica',wiki_es:'https://es.wikipedia.org/wiki/Philosophi%C3%A6_naturalis_principia_mathematica',sitelinks:73,desc:'Newton explica amb una sola llei per què cau una poma i per què la Lluna gira al voltant de la Terra.',desc_es:'Newton explica con una sola ley por qué cae una manzana y por qué la Luna gira alrededor de la Tierra.'},
  {id:'onzesetembre',name:'Caiguda de Barcelona (11 de setembre)',name_es:'Caída de Barcelona (11 de septiembre)',year:1714,wiki:'https://ca.wikipedia.org/wiki/Setge_de_Barcelona_(1713-1714)',wiki_es:'https://es.wikipedia.org/wiki/Sitio_de_Barcelona_(1713-1714)',sitelinks:19,desc:'Barcelona cau després de catorze mesos de setge. La Nova Planta acaba amb les institucions catalanes. És l’origen de la Diada.',desc_es:'Barcelona cae tras catorce meses de asedio. La Nueva Planta acaba con las instituciones catalanas. Es el origen de la Diada.',regio:'cat'},
  {id:'revolindust',name:'Revolució Industrial',name_es:'Revolución industrial',year:1760,wiki:'https://ca.wikipedia.org/wiki/Revoluci%C3%B3_Industrial',wiki_es:'https://es.wikipedia.org/wiki/Revoluci%C3%B3n_Industrial',sitelinks:161,desc:'L’aparició de la màquina de vapor a Anglaterra transforma l’economia, la societat i el paisatge urbà del món.',desc_es:'La aparición de la máquina de vapor en Inglaterra transforma la economía, la sociedad y el paisaje urbano del mundo.'},
  {id:'independenciaeua',name:'Declaració d’Independència dels EUA',name_es:'Declaración de Independencia de EE. UU.',year:1776,wiki:'https://ca.wikipedia.org/wiki/Declaraci%C3%B3_d%27Independ%C3%A8ncia_dels_Estats_Units_d%27Am%C3%A8rica',wiki_es:'https://es.wikipedia.org/wiki/Declaraci%C3%B3n_de_Independencia_de_los_Estados_Unidos',sitelinks:94,desc:'Tretze colònies es declaren independents de la Gran Bretanya i funden la primera república moderna, tretze anys abans de la Revolució Francesa.',desc_es:'Trece colonias se declaran independientes de Gran Bretaña y fundan la primera república moderna, trece años antes de la Revolución francesa.'},
  {id:'revfr',name:'Revolució Francesa',name_es:'Revolución francesa',year:1789,wiki:'https://ca.wikipedia.org/wiki/Revoluci%C3%B3_Francesa',wiki_es:'https://es.wikipedia.org/wiki/Revoluci%C3%B3n_francesa',sitelinks:193,desc:'Procés revolucionari que va enderrocar l’Antic Règim a França i va escampar per Europa els ideals de llibertat, igualtat i fraternitat.',desc_es:'Proceso revolucionario que derribó el Antiguo Régimen en Francia y extendió por Europa los ideales de libertad, igualdad y fraternidad.'},
  {id:'vacuna',name:'Primera vacuna',name_es:'Primera vacuna',year:1796,wiki:'https://ca.wikipedia.org/wiki/Edward_Jenner',wiki_es:'https://es.wikipedia.org/wiki/Edward_Jenner',sitelinks:102,imp:72,desc:'Edward Jenner protegeix un nen contra la verola inoculant-li la verola de les vaques.',desc_es:'Edward Jenner protege a un niño contra la viruela inoculándole la viruela de las vacas.'},
  {id:'dosdemaig',name:'Aixecament del Dos de Maig',name_es:'Levantamiento del Dos de Mayo',year:1808,wiki:'https://ca.wikipedia.org/wiki/Aixecament_del_dos_de_maig',wiki_es:'https://es.wikipedia.org/wiki/Levantamiento_del_2_de_Mayo',sitelinks:31,desc:'Madrid s’alça contra les tropes de Napoleó. És l’inici de la Guerra del Francès.',desc_es:'Madrid se levanta contra las tropas de Napoleón. Es el inicio de la Guerra de la Independencia.',regio:'es'},
  {id:'cadis',name:'Constitució de Cadis',name_es:'Constitución de Cádiz',year:1812,wiki:'https://ca.wikipedia.org/wiki/Constituci%C3%B3_espanyola_de_1812',wiki_es:'https://es.wikipedia.org/wiki/Constituci%C3%B3n_espa%C3%B1ola_de_1812',sitelinks:30,desc:'En plena guerra contra Napoleó, les Corts aproven la primera constitució espanyola: sobirania nacional i divisió de poders.',desc_es:'En plena guerra contra Napoleón, las Cortes aprueban la primera constitución española: soberanía nacional y división de poderes.',regio:'es'},
  {id:'waterloo',name:'Batalla de Waterloo',name_es:'Batalla de Waterloo',year:1815,wiki:'https://ca.wikipedia.org/wiki/Batalla_de_Waterloo',wiki_es:'https://es.wikipedia.org/wiki/Batalla_de_Waterloo',sitelinks:94,desc:'Derrota definitiva de Napoleó davant britànics i prussians. S’acaba l’època napoleònica.',desc_es:'Derrota definitiva de Napoleón ante británicos y prusianos. Se acaba la época napoleónica.'},
  {id:'manifestcomunista',name:'Marx i Engels publiquen el Manifest Comunista',name_es:'Marx y Engels publican el Manifiesto comunista',year:1848,wiki:'https://ca.wikipedia.org/wiki/El_manifest_comunista',wiki_es:'https://es.wikipedia.org/wiki/Manifiesto_del_Partido_Comunista',sitelinks:108,imp:75,desc:'El text que acaba amb la crida «Proletaris de tots els països, uniu-vos!».',desc_es:'El texto que termina con el llamamiento «¡Proletarios de todos los países, uníos!».'},
  {id:'trenmataro',name:'Primer tren de la península: Barcelona–Mataró',name_es:'Primer tren de la península: Barcelona–Mataró',year:1848,wiki:'https://ca.wikipedia.org/wiki/Companyia_dels_Camins_de_Ferro_de_Barcelona_a_Matar%C3%B3',wiki_es:'https://es.wikipedia.org/wiki/Compa%C3%B1%C3%ADa_del_Camino_de_Hierro_de_Barcelona_a_Matar%C3%B3',sitelinks:3,desc:'S’inaugura la primera línia de ferrocarril de la península Ibèrica, entre Barcelona i Mataró.',desc_es:'Se inaugura la primera línea de ferrocarril de la península ibérica, entre Barcelona y Mataró.',regio:'cat'},
  {id:'origenespecies',name:'Darwin publica L’origen de les espècies',name_es:'Darwin publica El origen de las especies',year:1859,wiki:'https://ca.wikipedia.org/wiki/L%27origen_de_les_esp%C3%A8cies',wiki_es:'https://es.wikipedia.org/wiki/El_origen_de_las_especies',sitelinks:78,desc:'Darwin explica l’evolució per selecció natural, una idea que canvia per sempre la biologia.',desc_es:'Darwin explica la evolución por selección natural, una idea que cambia para siempre la biología.'},
  {id:'telefon',name:'Invenció del telèfon',name_es:'Invención del teléfono',year:1876,wiki:'https://ca.wikipedia.org/wiki/Tel%C3%A8fon',wiki_es:'https://es.wikipedia.org/wiki/Tel%C3%A9fono',sitelinks:189,imp:76,desc:'Graham Bell patenta el telèfon: per primera vegada la veu viatja per un cable.',desc_es:'Graham Bell patenta el teléfono: por primera vez la voz viaja por un cable.'},
  {id:'radio',name:'Primera emissió de ràdio',name_es:'Primera emisión de radio',year:1895,wiki:'https://ca.wikipedia.org/wiki/R%C3%A0dio_(mitj%C3%A0_de_comunicaci%C3%B3)',wiki_es:'https://es.wikipedia.org/wiki/Radio_(medio_de_comunicaci%C3%B3n)',sitelinks:49,desc:'Marconi aconsegueix enviar senyals sense fils a distància, el primer pas de la ràdio.',desc_es:'Marconi consigue enviar señales inalámbricas a distancia, el primer paso de la radio.'},
  {id:'cinema',name:'Primera projecció de cinema',name_es:'Primera proyección de cine',year:1895,wiki:'https://ca.wikipedia.org/wiki/Germans_Lumi%C3%A8re',wiki_es:'https://es.wikipedia.org/wiki/Hermanos_Lumi%C3%A8re',sitelinks:78,imp:72,desc:'Els germans Lumière fan a París la primera projecció de cinema davant d’un públic que paga entrada.',desc_es:'Los hermanos Lumière hacen en París la primera proyección de cine ante un público que paga entrada.'},
  {id:'fcbarcelona',name:'Fundació del FC Barcelona',name_es:'Fundación del FC Barcelona',year:1899,wiki:'https://ca.wikipedia.org/wiki/Futbol_Club_Barcelona',wiki_es:'https://es.wikipedia.org/wiki/F%C3%BAtbol_Club_Barcelona',sitelinks:155,imp:55,desc:'Joan Gamper i un grup d’aficionats funden el club, que amb els anys serà «més que un club».',desc_es:'Joan Gamper y un grupo de aficionados fundan el club, que con los años será «más que un club».',regio:'cat'},
  {id:'primervol',name:'Primer vol dels germans Wright',name_es:'Primer vuelo de los hermanos Wright',year:1903,wiki:'https://ca.wikipedia.org/wiki/Germans_Wright',wiki_es:'https://es.wikipedia.org/wiki/Hermanos_Wright',sitelinks:117,imp:80,desc:'Els germans Wright fan volar el primer avió amb motor i controlat. El vol dura dotze segons.',desc_es:'Los hermanos Wright hacen volar el primer avión con motor y controlado. El vuelo dura doce segundos.'},
  {id:'relativitat',name:'Teoria de la relativitat',name_es:'Teoría de la relatividad',year:1905,wiki:'https://ca.wikipedia.org/wiki/Teoria_de_la_relativitat',wiki_es:'https://es.wikipedia.org/wiki/Teor%C3%ADa_de_la_relatividad',sitelinks:120,desc:'Einstein publica la relativitat especial: el temps i l’espai deixen de ser absoluts i passen a dependre de qui els mesura.',desc_es:'Einstein publica la relatividad especial: el tiempo y el espacio dejan de ser absolutos y pasan a depender de quién los mide.'},
  {id:'titanic',name:'Enfonsament del Titanic',name_es:'Hundimiento del Titanic',year:1912,wiki:'https://ca.wikipedia.org/wiki/Enfonsament_del_Titanic',wiki_es:'https://es.wikipedia.org/wiki/Hundimiento_del_RMS_Titanic',sitelinks:37,desc:'El vaixell més gran del món s’enfonsa en el seu primer viatge després de xocar amb un iceberg.',desc_es:'El barco más grande del mundo se hunde en su primer viaje tras chocar con un iceberg.'},
  {id:'wwi',name:'Inici de la Primera Guerra Mundial',name_es:'Inicio de la Primera Guerra Mundial',year:1914,wiki:'https://ca.wikipedia.org/wiki/Primera_Guerra_Mundial',wiki_es:'https://es.wikipedia.org/wiki/Primera_Guerra_Mundial',sitelinks:264,desc:'Esclat del primer conflicte a escala global, que va redibuixar el mapa polític i social del segle XX.',desc_es:'Estalla el primer conflicto a escala global, que redibujó el mapa político y social del siglo XX.'},
  {id:'revoluciorussa',name:'Revolució Russa',name_es:'Revolución rusa',year:1917,wiki:'https://ca.wikipedia.org/wiki/Revoluci%C3%B3_Russa',wiki_es:'https://es.wikipedia.org/wiki/Revoluci%C3%B3n_rusa',sitelinks:117,desc:'Cau el tsarisme i els bolxevics prenen el poder: neix el primer estat comunista i amb ell mig segle de món partit en dos.',desc_es:'Cae el zarismo y los bolcheviques toman el poder: nace el primer Estado comunista y, con él, medio siglo de mundo partido en dos.'},
  {id:'penicilina',name:'Descoberta de la penicil·lina',name_es:'Descubrimiento de la penicilina',year:1928,wiki:'https://ca.wikipedia.org/wiki/Penicil%C2%B7lina',wiki_es:'https://es.wikipedia.org/wiki/Penicilina',sitelinks:114,desc:'Fleming veu que un fong ha matat els bacteris d’un cultiu oblidat. És el primer antibiòtic: abans, una infecció petita et podia matar.',desc_es:'Fleming ve que un hongo ha matado las bacterias de un cultivo olvidado. Es el primer antibiótico: antes, una infección pequeña te podía matar.'},
  {id:'segonarepublica',name:'Proclamació de la Segona República',name_es:'Proclamación de la Segunda República',year:1931,wiki:'https://ca.wikipedia.org/wiki/Proclamaci%C3%B3_de_la_Segona_Rep%C3%BAblica_Espanyola',wiki_es:'https://es.wikipedia.org/wiki/Proclamaci%C3%B3n_de_la_Segunda_Rep%C3%BAblica_espa%C3%B1ola',sitelinks:5,desc:'Després de les eleccions municipals, Alfons XIII marxa a l’exili i es proclama la República.',desc_es:'Tras las elecciones municipales, Alfonso XIII marcha al exilio y se proclama la República.',regio:'es'},
  {id:'guerracivil',name:'Inici de la Guerra Civil espanyola',name_es:'Inicio de la Guerra Civil española',year:1936,wiki:'https://ca.wikipedia.org/wiki/Guerra_Civil_espanyola',wiki_es:'https://es.wikipedia.org/wiki/Guerra_civil_espa%C3%B1ola',sitelinks:119,desc:'Un cop d’estat fracassa a mitges i parteix el país en dos. Tres anys de guerra i quaranta de dictadura.',desc_es:'Un golpe de Estado fracasa a medias y parte el país en dos. Tres años de guerra y cuarenta de dictadura.'},
  {id:'wwii',name:'Inici de la Segona Guerra Mundial',name_es:'Inicio de la Segunda Guerra Mundial',year:1939,wiki:'https://ca.wikipedia.org/wiki/Segona_Guerra_Mundial',wiki_es:'https://es.wikipedia.org/wiki/Segunda_Guerra_Mundial',sitelinks:292,desc:'El conflicte més devastador de la història, amb 70-85 milions de víctimes. Acabà amb la creació de l’ONU i l’ordre bipolar de la Guerra Freda.',desc_es:'El conflicto más devastador de la historia, con 70-85 millones de víctimas. Terminó con la creación de la ONU y el orden bipolar de la Guerra Fría.'},
  {id:'figuerracivil',name:'Final de la Guerra Civil espanyola',name_es:'Fin de la Guerra Civil española',year:1939,wiki:'https://ca.wikipedia.org/wiki/Guerra_Civil_espanyola',wiki_es:'https://es.wikipedia.org/wiki/Guerra_civil_espa%C3%B1ola',sitelinks:128,imp:55,desc:'Franco guanya la guerra. Comencen trenta-sis anys de dictadura i l’exili de centenars de milers de persones.',desc_es:'Franco gana la guerra. Empiezan treinta y seis años de dictadura y el exilio de cientos de miles de personas.',regio:'es'},
  {id:'normandia',name:'Desembarcament de Normandia',name_es:'Desembarco de Normandía',year:1944,wiki:'https://ca.wikipedia.org/wiki/Desembarcament_de_Normandia',wiki_es:'https://es.wikipedia.org/wiki/Desembarco_de_Normandia',sitelinks:71,desc:'El dia D, les tropes aliades desembarquen a França i obren el front occidental contra l’Alemanya nazi.',desc_es:'El día D, las tropas aliadas desembarcan en Francia y abren el frente occidental contra la Alemania nazi.'},
  {id:'hiroshima',name:'Bombardejos d’Hiroshima i Nagasaki',name_es:'Bombardeos de Hiroshima y Nagasaki',year:1945,wiki:'https://ca.wikipedia.org/wiki/Bombardejos_at%C3%B2mics_d%27Hiroshima_i_Nagasaki',wiki_es:'https://es.wikipedia.org/wiki/Bombardeos_at%C3%B3micos_de_Hiroshima_y_Nagasaki',sitelinks:93,desc:'Els Estats Units llancen dues bombes atòmiques sobre el Japó. Única vegada que s’han fet servir armes nuclears en una guerra.',desc_es:'Estados Unidos lanza dos bombas atómicas sobre Japón. Única vez que se han usado armas nucleares en una guerra.'},
  {id:'onu',name:'Fundació de l’ONU',name_es:'Fundación de la ONU',year:1945,wiki:'https://ca.wikipedia.org/wiki/Organitzaci%C3%B3_de_les_Nacions_Unides',wiki_es:'https://es.wikipedia.org/wiki/Organizaci%C3%B3n_de_las_Naciones_Unidas',sitelinks:298,imp:50,desc:'Després de la Segona Guerra Mundial, 51 països creen les Nacions Unides per mantenir la pau.',desc_es:'Tras la Segunda Guerra Mundial, 51 países crean las Naciones Unidas para mantener la paz.'},
  {id:'independenciaindia',name:'Independència de l’Índia',name_es:'Independencia de la India',year:1947,wiki:'https://ca.wikipedia.org/wiki/Moviment_d%27independ%C3%A8ncia_de_l%27%C3%8Dndia',wiki_es:'https://es.wikipedia.org/wiki/Movimiento_de_independencia_de_la_India',sitelinks:65,desc:'L’Índia s’independitza del Regne Unit després de la lluita no violenta liderada per Gandhi.',desc_es:'La India se independiza del Reino Unido tras la lucha no violenta liderada por Gandhi.'},
  {id:'dretshumans',name:'Declaració Universal dels Drets Humans',name_es:'Declaración Universal de los Derechos Humanos',year:1948,wiki:'https://ca.wikipedia.org/wiki/Declaraci%C3%B3_Universal_dels_Drets_Humans',wiki_es:'https://es.wikipedia.org/wiki/Declaraci%C3%B3n_Universal_de_los_Derechos_Humanos',sitelinks:178,desc:'Tres anys després de la guerra, l’ONU escriu què es deu a qualsevol persona pel simple fet de ser-ho.',desc_es:'Tres años después de la guerra, la ONU escribe lo que se le debe a cualquier persona por el simple hecho de serlo.'},
  {id:'adn',name:'Descoberta de l’estructura de l’ADN',name_es:'Descubrimiento de la estructura del ADN',year:1953,wiki:'https://ca.wikipedia.org/wiki/%C3%80cid_desoxiribonucleic',wiki_es:'https://es.wikipedia.org/wiki/%C3%81cido_desoxirribonucleico',sitelinks:175,desc:'Watson i Crick descriuen la doble hèlix, amb les dades de Rosalind Franklin. Darwin havia explicat l’evolució; això n’explica el mecanisme.',desc_es:'Watson y Crick describen la doble hélice, con los datos de Rosalind Franklin. Darwin había explicado la evolución; esto explica su mecanismo.'},
  {id:'vostok',name:'Primer home a l’espai',name_es:'Primer hombre en el espacio',year:1961,wiki:'https://ca.wikipedia.org/wiki/Vostok_1',wiki_es:'https://es.wikipedia.org/wiki/Vostok_1',sitelinks:65,desc:'El soviètic Iuri Gagarin fa una volta a la Terra a bord de la Vostok 1.',desc_es:'El soviético Yuri Gagarin da una vuelta a la Tierra a bordo de la Vostok 1.'},
  {id:'cubamissils',name:'Crisi dels míssils de Cuba',name_es:'Crisis de los misiles de Cuba',year:1962,wiki:'https://ca.wikipedia.org/wiki/Crisi_dels_m%C3%ADssils_de_Cuba',wiki_es:'https://es.wikipedia.org/wiki/Crisis_de_los_misiles_de_Cuba',sitelinks:87,desc:'Els EUA descobreixen míssils nuclears soviètics a Cuba, i durant tretze dies el món és a tocar d’una guerra nuclear.',desc_es:'EE. UU. descubre misiles nucleares soviéticos en Cuba, y durante trece días el mundo está al borde de una guerra nuclear.'},
  {id:'kennedy',name:'Assassinat de Kennedy',name_es:'Asesinato de Kennedy',year:1963,wiki:'https://ca.wikipedia.org/wiki/Atemptat_contra_John_F._Kennedy',wiki_es:'https://es.wikipedia.org/wiki/Asesinato_de_John_F._Kennedy',sitelinks:59,desc:'El president dels EUA, John F. Kennedy, és assassinat a trets a Dallas.',desc_es:'El presidente de EE. UU., John F. Kennedy, es asesinado a tiros en Dallas.'},
  {id:'apollo11',name:'Apollo 11',name_es:'Apolo 11',year:1969,wiki:'https://ca.wikipedia.org/wiki/Apollo_11',wiki_es:'https://es.wikipedia.org/wiki/Apolo_11',sitelinks:106,desc:'Armstrong i Aldrin caminen per la Lluna. Sis-cents milions de persones ho miren en directe.',desc_es:'Armstrong y Aldrin caminan por la Luna. Seiscientos millones de personas lo ven en directo.'},
  {id:'mortfranco',name:'Mort de Franco',name_es:'Muerte de Franco',year:1975,wiki:'https://ca.wikipedia.org/wiki/Francisco_Franco_Bahamonde',wiki_es:'https://es.wikipedia.org/wiki/Francisco_Franco',sitelinks:134,imp:55,desc:'Mor el dictador després de gairebé quaranta anys al poder. Comença la Transició cap a la democràcia.',desc_es:'Muere el dictador tras casi cuarenta años en el poder. Empieza la Transición hacia la democracia.',regio:'es'},
  {id:'23f',name:'Cop d’estat del 23-F',name_es:'Golpe de Estado del 23-F',year:1981,wiki:'https://ca.wikipedia.org/wiki/Cop_d%27estat_del_23_de_febrer_de_1981',wiki_es:'https://es.wikipedia.org/wiki/Golpe_de_Estado_en_Espa%C3%B1a_de_1981',sitelinks:32,desc:'Guàrdies civils armats assalten el Congrés. El cop fracassa en una nit i la democràcia en surt reforçada.',desc_es:'Guardias civiles armados asaltan el Congreso. El golpe fracasa en una noche y la democracia sale reforzada.',regio:'es'},
  {id:'txernobil',name:'Accident de Txernòbil',name_es:'Accidente de Chernóbil',year:1986,wiki:'https://ca.wikipedia.org/wiki/Accident_de_Txorn%C3%B2bil',wiki_es:'https://es.wikipedia.org/wiki/Accidente_de_Chern%C3%B3bil',sitelinks:112,desc:'Explota un reactor de la central nuclear de Txernòbil, a Ucraïna. És el pitjor accident nuclear de la història.',desc_es:'Explota un reactor de la central nuclear de Chernóbil, en Ucrania. Es el peor accidente nuclear de la historia.'},
  {id:'murberlin',name:'Caiguda del Mur de Berlín',name_es:'Caída del Muro de Berlín',year:1989,wiki:'https://ca.wikipedia.org/wiki/Caiguda_del_mur_de_Berl%C3%ADn',wiki_es:'https://es.wikipedia.org/wiki/Ca%C3%ADda_del_Muro_de_Berl%C3%ADn',sitelinks:38,desc:'El novembre de 1989 cau el símbol de la Guerra Freda, obrint camí a la reunificació alemanya i la dissolució del bloc soviètic.',desc_es:'En noviembre de 1989 cae el símbolo de la Guerra Fría y se abre el camino a la reunificación alemana y a la disolución del bloque soviético.'},
  {id:'simpson',name:'Primer episodi dels Simpson',name_es:'Primer episodio de Los Simpson',year:1989,wiki:'https://ca.wikipedia.org/wiki/Els_Simpson',wiki_es:'https://es.wikipedia.org/wiki/Los_Simpson',sitelinks:186,imp:65,desc:'La Fox emet el primer episodi dels Simpson, que es convertirà en la sèrie d’animació més llarga de la televisió.',desc_es:'La Fox emite el primer episodio de Los Simpson, que se convertirá en la serie de animación más larga de la televisión.'},
  {id:'fiurss',name:'Dissolució de la Unió Soviètica',name_es:'Disolución de la Unión Soviética',year:1991,wiki:'https://ca.wikipedia.org/wiki/Dissoluci%C3%B3_de_la_Uni%C3%B3_Sovi%C3%A8tica',wiki_es:'https://es.wikipedia.org/wiki/Disoluci%C3%B3n_de_la_Uni%C3%B3n_Sovi%C3%A9tica',sitelinks:85,desc:'L’URSS s’acaba i la Guerra Freda amb ella. El món deixa de tenir dos centres.',desc_es:'La URSS se acaba y, con ella, la Guerra Fría. El mundo deja de tener dos centros.'},
  {id:'www',name:'Naixement de la World Wide Web',name_es:'Nacimiento de la World Wide Web',year:1991,wiki:'https://ca.wikipedia.org/wiki/World_Wide_Web',wiki_es:'https://es.wikipedia.org/wiki/World_Wide_Web',sitelinks:154,desc:'Tim Berners-Lee obre el primer web al públic. El canvi més gran en la difusió del saber des de la impremta.',desc_es:'Tim Berners-Lee abre la primera web al público. El mayor cambio en la difusión del saber desde la imprenta.'},
  {id:'jjoobarcelona',name:'Jocs Olímpics de Barcelona',name_es:'Juegos Olímpicos de Barcelona',year:1992,wiki:'https://ca.wikipedia.org/wiki/Jocs_Ol%C3%ADmpics_d%27Estiu_de_1992',wiki_es:'https://es.wikipedia.org/wiki/Juegos_Ol%C3%ADmpicos_de_Barcelona_1992',sitelinks:91,desc:'Barcelona acull els Jocs i es transforma: s’obre al mar i es fa coneguda arreu del món.',desc_es:'Barcelona acoge los Juegos y se transforma: se abre al mar y se da a conocer en todo el mundo.',regio:'cat'},
  {id:'s11',name:'Atemptats de l’11 de setembre',name_es:'Atentados del 11 de septiembre',year:2001,wiki:'https://ca.wikipedia.org/wiki/Atemptats_de_l%2711_de_setembre_de_2001',wiki_es:'https://es.wikipedia.org/wiki/Atentados_del_11_de_septiembre_de_2001',sitelinks:149,desc:'Dos avions tomben les torres de Nova York. Marca l’inici polític del segle XXI.',desc_es:'Dos aviones derriban las torres de Nueva York. Marca el inicio político del siglo XXI.'},
  {id:'euro',name:'Arribada de l’euro',name_es:'Llegada del euro',year:2002,wiki:'https://ca.wikipedia.org/wiki/Euro',wiki_es:'https://es.wikipedia.org/wiki/Euro',sitelinks:217,imp:72,desc:'Les monedes i els bitllets d’euro entren en circulació i substitueixen les monedes de dotze països.',desc_es:'Las monedas y los billetes de euro entran en circulación y sustituyen a las monedas de doce países.'},
  {id:'mundial2010',name:'Espanya guanya el seu primer Mundial',name_es:'España gana su primer Mundial',year:2010,wiki:'https://ca.wikipedia.org/wiki/Copa_del_M%C3%B3n_de_Futbol_de_2010',wiki_es:'https://es.wikipedia.org/wiki/Copa_Mundial_de_F%C3%BAtbol_de_2010',sitelinks:137,imp:55,desc:'A Sud-àfrica, un gol d’Iniesta a la pròrroga dona a Espanya la primera Copa del Món de la seva història.',desc_es:'En Sudáfrica, un gol de Iniesta en la prórroga da a España la primera Copa del Mundo de su historia.',regio:'es'},
  {id:'referendum1o',name:'Referèndum de l’1 d’octubre',name_es:'Referéndum del 1 de octubre',year:2017,wiki:'https://ca.wikipedia.org/wiki/Refer%C3%A8ndum_sobre_la_independ%C3%A8ncia_de_Catalunya_de_2017',wiki_es:'https://es.wikipedia.org/wiki/Refer%C3%A9ndum_de_independencia_de_Catalu%C3%B1a_de_2017',sitelinks:61,desc:'Catalunya vota sobre la independència en un referèndum que l’Estat havia prohibit, amb càrregues policials.',desc_es:'Cataluña vota sobre la independencia en un referéndum que el Estado había prohibido, con cargas policiales.',regio:'cat'},
  {id:'covid',name:'Inici de la pandèmia de COVID-19',name_es:'Inicio de la pandemia de COVID-19',year:2020,wiki:'https://ca.wikipedia.org/wiki/Pand%C3%A8mia_de_COVID-19',wiki_es:'https://es.wikipedia.org/wiki/Pandemia_de_COVID-19',sitelinks:170,desc:'Un coronavirus atura mig món durant mesos. El primer esdeveniment global viscut en directe per tothom.',desc_es:'Un coronavirus paraliza medio mundo durante meses. El primer acontecimiento global vivido en directo por todos.'},
  {id:'delt',name:'Fundació de DELT',name_es:'Fundación de DELT',year:2022,wiki:'https://deltproject.com/',wiki_es:'https://deltproject.com/',sitelinks:0,imp:8,desc:'Projecte sense ànim de lucre que combina intel·ligència artificial i drons per ajudar organitzacions de conservació de fauna, sobretot la detecció i protecció de tortugues marines davant la caça furtiva.',desc_es:'Proyecto sin ánimo de lucro que combina inteligencia artificial y drones para ayudar a organizaciones de conservación de fauna, sobre todo en la detección y protección de tortugas marinas frente a la caza furtiva.'}
];
// Importance metric is DERIVED from sitelinks/imp and never persisted. Compute it ONCE here at load
// (in RAM, as ev._m) instead of on every render — it only depends on the event's own static data.
// Change the formula in one place and every _m refreshes on the next page load; zero staleness risk.
const IMP_REF=Math.log(300);   // reference: ~300 Wikidata languages ≈ score 100
function metricOf(ev){return typeof ev.imp==='number'?ev.imp:((ev.sitelinks||0)>1?Math.round(100*Math.log(ev.sitelinks)/IMP_REF):0);}
EVENTS.forEach(ev=>{ev._m=metricOf(ev);});
// Stable label LAYOUT for the semantic zoom, precomputed ONCE here (zoom-independent), like _m above.

// Descripcions de PEOPLE: venen de Wikidata (en català), netejades com fa el dashboard. Aquesta
// és la data de l'última vegada que el dashboard les va revisar totes («Actualitza les
// descripcions»). Les que Wikidata no té en català es queden com estan.
const DESC_SYNC='2026-11-22';
const PEOPLE=[
  {id:'socrates',wd:'Q913',name:'Sòcrates',name_es:'Sócrates',birth:-470,death:-399,cats:['philosophy'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Sòcrates',wiki_es:'https://es.wikipedia.org/wiki/S%C3%B3crates',desc:'Filòsof grec',desc_es:'Filósofo griego clásico ateniense',sitelinks:278},
  {id:'plato',wd:'Q859',name:'Plató',name_es:'Platón',birth:-428,death:-348,cats:['philosophy'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Plató',wiki_es:'https://es.wikipedia.org/wiki/Plat%C3%B3n',desc:'Filòsof grec',desc_es:'Filósofo griego clásico',approx:'aprox',sitelinks:304},
  {id:'diogenes',wd:'Q59180',name:'Diògenes',name_es:'Diógenes de Sinope',birth:-412,death:-323,cats:['philosophy'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Diògenes_de_Sinope',wiki_es:'https://es.wikipedia.org/wiki/Di%C3%B3genes_de_Sinope',desc:'Filòsof cínic grec del segle IV aC',desc_es:'Filósofo griego',approx:'disputada',sitelinks:122,approx_on:'naix'},
  {id:'aristotil',wd:'Q868',name:'Aristòtil',name_es:'Aristóteles',birth:-384,death:-322,cats:['philosophy','science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Aristòtil',wiki_es:'https://es.wikipedia.org/wiki/Arist%C3%B3teles',desc:'Filòsof i erudit grec',desc_es:'Filósofo griego',sitelinks:320},
  {id:'alexandre',wd:'Q8409',name:'Alexandre el Gran',name_es:'Alejandro Magno',birth:-356,death:-323,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Alexandre_el_Gran',wiki_es:'https://es.wikipedia.org/wiki/Alejandro_Magno',desc:'Rei de Macedònia del 336 al 323 aC',desc_es:'Rey de Macedonia y conquistador de la Persia aqueménida',sitelinks:266},
  {id:'epicur',wd:'Q43216',name:'Epicur',name_es:'Epicuro',birth:-341,death:-270,cats:['philosophy'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Epicur',wiki_es:'https://es.wikipedia.org/wiki/Epicuro',desc:'Filòsof grec',desc_es:'Filósofo griego',sitelinks:151},
  {id:'cesar',wd:'Q1048',name:'Juli Cèsar',name_es:'Julio César',birth:-100,death:-44,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Juli_Cèsar',wiki_es:'https://es.wikipedia.org/wiki/Julio_C%C3%A9sar',desc:'Dictador romà de 49 a 44 aC',desc_es:'Político y militar romano del siglo I a. C.',sitelinks:285},
  {id:'cleopatra',wd:'Q635',name:'Cleòpatra',name_es:'Cleopatra',birth:-69,death:-30,cats:['politics'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Cleòpatra',wiki_es:'https://es.wikipedia.org/wiki/Cleopatra',desc:'Reina del Regne Ptolemaic d’Egipte del 51 al 30 aEC',desc_es:'Faraona del Antiguo Egipto',sitelinks:175},
  {id:'jesucrist',wd:'Q302',name:'Jesús de Natzaret',name_es:'Jesús de Nazaret',birth:-4,death:30,cats:['religion'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Jesús_de_Natzaret',wiki_es:'https://es.wikipedia.org/wiki/Jes%C3%BAs_de_Nazaret',desc:'Figura central del cristianisme i profeta a l’Islam',desc_es:'Predicador judío del siglo I y principal figura del cristianismo',approx:'aprox_disputada',sitelinks:347},
  {id:'gengiskhan',wd:'Q720',name:'Genguis Kan',name_es:'Gengis Kan',birth:1162,death:1227,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Genguis_Kan',wiki_es:'https://es.wikipedia.org/wiki/Gengis_Kan',desc:'Fundador de l’Imperi Mongol',desc_es:'Primer gran kan del Imperio mongol',sitelinks:212},
  {id:'gutenberg',wd:'Q8958',name:'Johannes Gutenberg',name_es:'Johannes Gutenberg',birth:1400,death:1468,cats:['science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Johannes_Gutenberg',wiki_es:'https://es.wikipedia.org/wiki/Johannes_Gutenberg',desc:'Inventor i artesà alemany',desc_es:'Orfebre alemán, inventor de la imprenta de tipos móviles moderna',sitelinks:184},
  {id:'joanadarc',wd:'Q7226',name:'Joana d’Arc',name_es:'Juana de Arco',birth:1412,death:1431,cats:['politics'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Joana_d\u0027Arc',wiki_es:'https://es.wikipedia.org/wiki/Juana_de_Arco',desc:'Heroïna popular francesa i santa catòlica',desc_es:'Heroína, militar y santa francesa',sitelinks:198},
  {id:'davinci',wd:'Q762',name:'Leonardo da Vinci',name_es:'Leonardo da Vinci',birth:1452,death:1519,cats:['painting','science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Leonardo_da_Vinci',wiki_es:'https://es.wikipedia.org/wiki/Leonardo_da_Vinci',desc:'Polímata italià',desc_es:'Polímata italiano',sitelinks:309},
  {id:'copernic',wd:'Q619',name:'Nicolau Copèrnic',name_es:'Nicolás Copérnico',birth:1473,death:1543,cats:['science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Nicolau_Copèrnic',wiki_es:'https://es.wikipedia.org/wiki/Nicol%C3%A1s_Cop%C3%A9rnico',desc:'Matemàtic i astrònom polonès',desc_es:'Matemático y astrónomo polaco',sitelinks:215},
  {id:'miquelangel',wd:'Q5592',name:'Miquel Àngel',name_es:'Miguel Ángel',birth:1475,death:1564,cats:['art','painting'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Michelangelo_Buonarroti',wiki_es:'https://es.wikipedia.org/wiki/Miguel_%C3%81ngel',desc:'Artista del Renaixement',desc_es:'Pintor, escultor y arquitecto italiano',sitelinks:260},
  {id:'galileu',wd:'Q307',name:'Galileu Galilei',name_es:'Galileo Galilei',birth:1564,death:1642,cats:['science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Galileo_Galilei',wiki_es:'https://es.wikipedia.org/wiki/Galileo_Galilei',desc:'Científic florentí',desc_es:'Astrónomo, filósofo, matemático y físico italiano',sitelinks:271},
  {id:'shakespeare',wd:'Q692',name:'William Shakespeare',name_es:'William Shakespeare',birth:1564,death:1616,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/William_Shakespeare',wiki_es:'https://es.wikipedia.org/wiki/William_Shakespeare',desc:'Dramaturg i poeta anglès',desc_es:'Dramaturgo y poeta inglés',sitelinks:336},
  {id:'newton',wd:'Q935',name:'Isaac Newton',name_es:'Isaac Newton',birth:1643,death:1727,cats:['science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Isaac_Newton',wiki_es:'https://es.wikipedia.org/wiki/Isaac_Newton',desc:'Físic i matemàtic anglès',desc_es:'Físico y matemático inglés',sitelinks:305},
  {id:'bach',wd:'Q1339',name:'J.S. Bach',name_es:'Johann Sebastian Bach',birth:1685,death:1750,cats:['music'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Johann_Sebastian_Bach',wiki_es:'https://es.wikipedia.org/wiki/Johann_Sebastian_Bach',desc:'Compositor alemany',desc_es:'Compositor alemán',sitelinks:259},
  {id:'voltaire',wd:'Q9068',name:'Voltaire',name_es:'Voltaire',birth:1694,death:1778,cats:['philosophy','literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Voltaire',wiki_es:'https://es.wikipedia.org/wiki/Voltaire',desc:'Escriptor i filòsof francès',desc_es:'Escritor, historiador, filósofo, poeta, dramaturgo y abogado francés',sitelinks:258},
  {id:'franklin',wd:'Q34969',name:'Benjamin Franklin',name_es:'Benjamin Franklin',birth:1706,death:1790,cats:['science','politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Benjamin_Franklin',wiki_es:'https://es.wikipedia.org/wiki/Benjamin_Franklin',desc:'Polímata estatunidenc',desc_es:'Político, científico e inventor estadounidense',sitelinks:218},
  {id:'mozart',wd:'Q254',name:'Mozart',name_es:'Wolfgang Amadeus Mozart',birth:1756,death:1791,cats:['music'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Wolfgang_Amadeus_Mozart',wiki_es:'https://es.wikipedia.org/wiki/Wolfgang_Amadeus_Mozart',desc:'Compositor austríac',desc_es:'Compositor austríaco del período clásico',sitelinks:275},
  {id:'wollstonecraft',wd:'Q101638',name:'Mary Wollstonecraft',name_es:'Mary Wollstonecraft',birth:1759,death:1797,cats:['philosophy','literature'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Mary_Wollstonecraft',wiki_es:'https://es.wikipedia.org/wiki/Mary_Wollstonecraft',desc:'Escriptora i filòsofa anglesa',desc_es:'Escritora, traductora, filósofa',sitelinks:132},
  {id:'napoleon',wd:'Q517',name:'Napoleó Bonaparte',name_es:'Napoleón Bonaparte',birth:1769,death:1821,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Napoleó_Bonaparte',wiki_es:'https://es.wikipedia.org/wiki/Napole%C3%B3n_Bonaparte',desc:'Militar i emperador de França',desc_es:'Político y militar francés',sitelinks:289},
  {id:'austen',wd:'Q36322',name:'Jane Austen',name_es:'Jane Austen',birth:1775,death:1817,cats:['literature'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Jane_Austen',wiki_es:'https://es.wikipedia.org/wiki/Jane_Austen',desc:'Novel·lista anglesa',desc_es:'Escritora inglesa',sitelinks:206},
  {id:'darwin',wd:'Q1035',name:'Charles Darwin',name_es:'Charles Darwin',birth:1809,death:1882,cats:['science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Charles_Robert_Darwin',wiki_es:'https://es.wikipedia.org/wiki/Charles_Darwin',desc:'Naturalista i biòleg anglès',desc_es:'Naturalista inglés',sitelinks:281},
  {id:'lovelace',wd:'Q7259',name:'Ada Lovelace',name_es:'Ada Lovelace',birth:1815,death:1852,cats:['science'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Ada_Lovelace',wiki_es:'https://es.wikipedia.org/wiki/Ada_Lovelace',desc:'Matemàtica anglesa',desc_es:'Matemática y escritora británica, la primera persona programadora de la historia y emprendedora',sitelinks:137},
  {id:'marx',wd:'Q9061',name:'Karl Marx',name_es:'Karl Marx',birth:1818,death:1883,cats:['philosophy','politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Karl_Marx',wiki_es:'https://es.wikipedia.org/wiki/Karl_Marx',desc:'Filòsof i socialista alemany',desc_es:'Filósofo, economista, sociólogo, historiador, periodista, intelectual y revolucionario comunista alemán',sitelinks:314},
  {id:'vangogh',wd:'Q5582',name:'Vincent van Gogh',name_es:'Vincent van Gogh',birth:1853,death:1890,cats:['painting'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Vincent_van_Gogh',wiki_es:'https://es.wikipedia.org/wiki/Vincent_van_Gogh',desc:'Pintor neerlandès',desc_es:'Pintor neerlandés',sitelinks:268},
  {id:'curie',wd:'Q7186',name:'Marie Curie',name_es:'Marie Curie',birth:1867,death:1934,cats:['science'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Marie_Curie',wiki_es:'https://es.wikipedia.org/wiki/Marie_Curie',desc:'Física polonesa-francesa',desc_es:'Física y química polaca nacionalizada francesa',sitelinks:252},
  {id:'gandhi',wd:'Q1001',name:'Mahatma Gandhi',name_es:'Mahatma Gandhi',birth:1869,death:1948,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Mohandas_Gandhi',wiki_es:'https://es.wikipedia.org/wiki/Mahatma_Gandhi',desc:'Independentista indi',desc_es:'Líder político e insurgente indio',sitelinks:287},
  {id:'einstein',wd:'Q937',name:'Albert Einstein',name_es:'Albert Einstein',birth:1879,death:1955,cats:['science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Albert_Einstein',wiki_es:'https://es.wikipedia.org/wiki/Albert_Einstein',desc:'Físic teòric nascut a Alemanya',desc_es:'Físico alemán',sitelinks:323},
  {id:'picasso',wd:'Q5593',name:'Pablo Picasso',name_es:'Pablo Picasso',birth:1881,death:1973,cats:['painting'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Pablo_Picasso',wiki_es:'https://es.wikipedia.org/wiki/Pablo_Picasso',desc:'Pintor i escultor andalús',desc_es:'Artista español',sitelinks:266},
  {id:'frida',wd:'Q5588',name:'Frida Kahlo',name_es:'Frida Kahlo',birth:1907,death:1954,cats:['painting'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Frida_Kahlo',wiki_es:'https://es.wikipedia.org/wiki/Frida_Kahlo',desc:'Pintora mexicana',desc_es:'Pintora y activista mexicana',sitelinks:201},
  {id:'mandela',wd:'Q8023',name:'Nelson Mandela',name_es:'Nelson Mandela',birth:1918,death:2013,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Nelson_Mandela',wiki_es:'https://es.wikipedia.org/wiki/Nelson_Mandela',desc:'10è President de Sud-àfrica',desc_es:'Político y activista sudafricano, presidente de Sudáfrica',sitelinks:298},
  {id:'bernat',wd:'',name:'Bernat B.',name_es:'Bernat B.',birth:1991,death:null,cats:[],gender:'',wiki:'',wiki_es:'',desc:'Neix el 1991.<br>Crea aquesta pàgina el 2026.<br>Encara no ha mort.',desc_es:'Nace en 1991.<br>Crea esta página en 2026.<br>Todavía no ha muerto.'},
  {id:'lordbyron',wd:'Q5679',name:'Lord Byron',name_es:'George Gordon Byron',birth:1788,death:1824,cats:['literature'],wiki:'https://ca.wikipedia.org/wiki/Lord_Byron',wiki_es:'https://es.wikipedia.org/wiki/Lord_Byron',desc:'Poeta anglès',desc_es:'Poeta inglés',gender:'M',sitelinks:220},
  {id:'rosaluxemburg',wd:'Q7231',name:'Rosa Luxemburg',name_es:'Rosa Luxemburgo',birth:1871,death:1919,cats:['politics','philosophy'],wiki:'https://ca.wikipedia.org/wiki/Rosa_Luxemburg',wiki_es:'https://es.wikipedia.org/wiki/Rosa_Luxemburgo',desc:'Marxista revolucionària polonesa-alemanya',desc_es:'Revolucionaria y teórica marxista de origen polaco',gender:'F',sitelinks:193},
  {id:'confuci',wd:'Q4604',name:'Confuci',name_es:'Confucio',birth:-551,death:-479,cats:['philosophy'],wiki:'https://ca.wikipedia.org/wiki/Confuci',wiki_es:'https://es.wikipedia.org/wiki/Confucio',desc:'Filòsof xinès',desc_es:'Filósofo chino',gender:'M',sitelinks:316},
  {id:'patrickkluivert',wd:'Q189686',name:'Patrick Kluivert',name_es:'Patrick Kluivert',birth:1976,death:null,cats:['sport'],wiki:'https://ca.wikipedia.org/wiki/Patrick_Kluivert',wiki_es:'https://es.wikipedia.org/wiki/Patrick_Kluivert',desc:'Futbolista neerlandès',desc_es:'Futbolista neerlandés',gender:'M',sitelinks:62},
  {id:'ansufati',wd:'Q66743376',name:'Ansu Fati',name_es:'Ansu Fati',birth:2002,death:null,cats:['sport'],wiki:'https://ca.wikipedia.org/wiki/Ansu_Fati',wiki_es:'https://es.wikipedia.org/wiki/Ansu_Fati',desc:'Futbolista català',desc_es:'Futbolista español',gender:'M',sitelinks:66,regio:'cat'},
  {id:'madonna',wd:'Q1744',name:'Madonna',name_es:'Madonna',birth:1958,death:null,cats:['music'],wiki:'https://ca.wikipedia.org/wiki/Madonna',wiki_es:'https://es.wikipedia.org/wiki/Madonna',desc:'Cantant estatunidenca',desc_es:'Cantante, compositora y actriz estadounidense',gender:'F',sitelinks:195},
  {id:'chetbaker',wd:'Q2274',name:'Chet Baker',name_es:'Chet Baker',birth:1929,death:1988,cats:['music'],wiki:'https://ca.wikipedia.org/wiki/Chet_Baker',wiki_es:'https://es.wikipedia.org/wiki/Chet_Baker',desc:'Trompetista i cantant americà de jazz',desc_es:'Trompetista y cantante estadounidense de jazz',gender:'M',sitelinks:55},
  {id:'isaacasimov',wd:'Q34981',name:'Isaac Asimov',name_es:'Isaac Asimov',birth:1920,death:1992,cats:['literature'],wiki:'https://ca.wikipedia.org/wiki/Isaac_Asimov',wiki_es:'https://es.wikipedia.org/wiki/Isaac_Asimov',desc:'Escriptor estatunidenc',desc_es:'Escritor estadounidense de origen ruso',gender:'M',sitelinks:163},
  {id:'martinscorsese',wd:'Q41148',name:'Martin Scorsese',name_es:'Martin Scorsese',birth:1942,death:null,cats:['cinema'],wiki:'https://ca.wikipedia.org/wiki/Martin_Scorsese',wiki_es:'https://es.wikipedia.org/wiki/Martin_Scorsese',desc:'Director de cinema estatunidenc',desc_es:'Director de cine, guionista, productor y actor estadounidense',gender:'M',sitelinks:114},
  {id:'epictet',wd:'Q183144',name:'Epictet',name_es:'Epicteto',birth:50,death:138,cats:['philosophy'],wiki:'https://ca.wikipedia.org/wiki/Epictet',wiki_es:'https://es.wikipedia.org/wiki/Epicteto',desc:'Filòsof grec',desc_es:'Filósofo estoico griego',gender:'M',approx:'disputada',sitelinks:118,approx_on:'mort'},
  {id:'tomasdaquino',wd:'Q9438',name:'Tomàs d’Aquino',name_es:'Tomás de Aquino',birth:1225,death:1274,cats:['philosophy'],wiki:'https://ca.wikipedia.org/wiki/Tom%C3%A0s_d%27Aquino',wiki_es:'https://es.wikipedia.org/wiki/Tom%C3%A1s_de_Aquino',desc:'Frare i filòsof italià',desc_es:'Fraile dominico, filósofo y teólogo italiano (1225–1274), doctor de la Iglesia y santo católico',gender:'M',sitelinks:209},
  {id:'migueldecervantessaave',wd:'Q5682',name:'Miguel de Cervantes Saavedra',name_es:'Miguel de Cervantes',birth:1547,death:1616,cats:['literature'],wiki:'https://ca.wikipedia.org/wiki/Miguel_de_Cervantes_Saavedra',wiki_es:'https://es.wikipedia.org/wiki/Miguel_de_Cervantes',desc:'Escriptor castellà',desc_es:'Escritor español',gender:'M',sitelinks:251},
  {id:'ramonllull',wd:'Q193660',name:'Ramon Llull',name_es:'Raimundo Lulio',birth:1232,death:1316,cats:['philosophy'],wiki:'https://ca.wikipedia.org/wiki/Ramon_Llull',wiki_es:'https://es.wikipedia.org/wiki/Ramon_Llull',desc:'Escriptor i filòsof mallorquí',desc_es:'Filósofo, poeta, místico, teólogo y misionero español',gender:'M',sitelinks:75,regio:'cat'},
  {id:'caterinademedici',wd:'Q131552',name:'Caterina de Mèdici',name_es:'Catalina de Médici',birth:1519,death:1589,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Caterina_de_M%C3%A8dici',wiki_es:'https://es.wikipedia.org/wiki/Catalina_de_M%C3%A9dici',desc:'Reina consort de França de 1547 a 1559',desc_es:'Reina consorte de Francia',gender:'F',sitelinks:91},
  {id:'nero',wd:'Q1413',name:'Neró',name_es:'Nerón',birth:37,death:68,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Ner%C3%B3',wiki_es:'https://es.wikipedia.org/wiki/Ner%C3%B3n',desc:'Emperador romà del 54 al 68',desc_es:'Emperador romano',gender:'M',sitelinks:138},
  {id:'stephenhawking',wd:'Q17714',name:'Stephen Hawking',name_es:'Stephen Hawking',birth:1942,death:2018,cats:['science'],wiki:'https://ca.wikipedia.org/wiki/Stephen_Hawking',wiki_es:'https://es.wikipedia.org/wiki/Stephen_Hawking',desc:'Físic teòric anglès',desc_es:'Físico teórico y cosmólogo británico',gender:'M',sitelinks:203},
  {id:'ludwigvanbeethoven',wd:'Q255',name:'Ludwig van Beethoven',name_es:'Ludwig van Beethoven',birth:1770,death:1827,cats:['music'],wiki:'https://ca.wikipedia.org/wiki/Ludwig_van_Beethoven',wiki_es:'https://es.wikipedia.org/wiki/Ludwig_van_Beethoven',desc:'Compositor alemany',desc_es:'Compositor y pianista alemán',gender:'M',sitelinks:275},
  {id:'giuseppeverdi',wd:'Q7317',name:'Giuseppe Verdi',name_es:'Giuseppe Verdi',birth:1813,death:1901,cats:['music'],wiki:'https://ca.wikipedia.org/wiki/Giuseppe_Verdi',wiki_es:'https://es.wikipedia.org/wiki/Giuseppe_Verdi',desc:'Compositor italià',desc_es:'Compositor italiano',gender:'M',sitelinks:181},
  {id:'ricardcordelleo',wd:'Q42305',name:'Ricard Cor de Lleó',name_es:'Ricardo I de Inglaterra',birth:1157,death:1199,cats:['literature'],wiki:'https://ca.wikipedia.org/wiki/Ricard_Cor_de_Lle%C3%B3',wiki_es:'https://es.wikipedia.org/wiki/Ricardo_I_de_Inglaterra',desc:'Rei d’Anglaterra de 1189 a 1199',desc_es:'Rey de Inglaterra',gender:'M',sitelinks:113},
  {id:'isabelidecastella',wd:'Q45859',name:'Isabel I de Castella',name_es:'Isabel I de Castilla',birth:1451,death:1504,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Isabel_I_de_Castella',wiki_es:'https://es.wikipedia.org/wiki/Isabel_I_de_Castilla',desc:'Reina de Castella i Lleó de 1474 a 1504',desc_es:'Reina de Castilla y reina consorte de Sicilia y Aragón',gender:'F',sitelinks:105},
  {id:'annefrank',wd:'Q4583',name:'Anne Frank',name_es:'Ana Frank',birth:1929,death:1945,cats:['literature'],wiki:'https://ca.wikipedia.org/wiki/Anne_Frank',wiki_es:'https://es.wikipedia.org/wiki/Ana_Frank',desc:'Diarista nascuda a Alemanya i víctima de l’Holocaust',desc_es:'Víctima del Holocausto, autora de un diario',gender:'F',sitelinks:172},
  {id:'plutarcdequeronea',wd:'Q41523',name:'Plutarc de Queronea',name_es:'Plutarco',birth:40,death:120,cats:['philosophy'],wiki:'https://ca.wikipedia.org/wiki/Plutarc_de_Queronea',wiki_es:'https://es.wikipedia.org/wiki/Plutarco',desc:'Historiador grec',desc_es:'Historiador griego',approx:'aprox_disputada',gender:'M',sitelinks:163},
  {id:'marcaureli',wd:'Q1430',name:'Marc Aureli',name_es:'Marco Aurelio',birth:121,death:180,cats:['politics','philosophy'],wiki:'https://ca.wikipedia.org/wiki/Marc_Aureli',wiki_es:'https://es.wikipedia.org/wiki/Marco_Aurelio',desc:'Filòsof estoic, emperador romà del 161 al 180',desc_es:'Emperador romano',gender:'M',sitelinks:178},
  {id:'virginiawoolf',wd:'Q40909',name:'Virginia Woolf',name_es:'Virginia Woolf',birth:1882,death:1941,cats:['literature'],wiki:'https://ca.wikipedia.org/wiki/Virginia_Woolf',wiki_es:'https://es.wikipedia.org/wiki/Virginia_Woolf',desc:'Escriptora modernista anglesa',desc_es:'Escritora inglesa',gender:'F',sitelinks:177},
  {id:'franzkafka',wd:'Q905',name:'Franz Kafka',name_es:'Franz Kafka',birth:1883,death:1924,cats:['literature'],wiki:'https://ca.wikipedia.org/wiki/Franz_Kafka',wiki_es:'https://es.wikipedia.org/wiki/Franz_Kafka',desc:'Escriptor austríac i txec',desc_es:'Escritor nacido en Bohemia que escribió en alemán',gender:'M',sitelinks:242},
  {id:'mahoma',wd:'Q9458',name:'Mahoma',name_es:'Mahoma',birth:571,death:632,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Mahoma',wiki_es:'https://es.wikipedia.org/wiki/Mahoma',desc:'Fundador de l’islam',desc_es:'Profeta y líder político árabe, fundador del Islam',gender:'M',sitelinks:293},
  {id:'carlemany',wd:'Q3044',name:'Carlemany',name_es:'Carlomagno',birth:748,death:814,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Carlemany',wiki_es:'https://es.wikipedia.org/wiki/Carlomagno',desc:'Emperador carolingi del 800 al 814',desc_es:'Rey de los francos desde 768 y emperador de Occidente desde 800 hasta su muerte',gender:'M',approx:'disputada',sitelinks:191,approx_on:'naix'},
  {id:'ramsesii',wd:'Q1523',name:'Ramsès II',name_es:'Ramsés II',birth:-1303,death:-1213,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Rams%C3%A8s_II',wiki_es:'https://es.wikipedia.org/wiki/Rams%C3%A9s_II',desc:'Tercer faraó de la dinastia XIX d’Egipte',desc_es:'Tercer faraón de la Dinastía XIX de Egipto',gender:'M',sitelinks:105},
  {id:'erasmederotterdam',wd:'Q43499',name:'Erasme de Rotterdam',name_es:'Erasmo de Róterdam',birth:1466,death:1536,cats:['philosophy'],wiki:'https://ca.wikipedia.org/wiki/Erasme_de_Rotterdam',wiki_es:'https://es.wikipedia.org/wiki/Erasmo_de_R%C3%B3terdam',desc:'Humanista i teòleg neerlandès',desc_es:'Filósofo, filólogo y teólogo neerlandés',approx:'disputada',gender:'M',sitelinks:156,approx_on:'naix'},
  {id:'paracels',wd:'Q83428',name:'Paracels',name_es:'Theophrastus Bombastus von Hohenheim',birth:1493,death:1541,cats:['science'],wiki:'https://ca.wikipedia.org/wiki/Paracels',wiki_es:'https://es.wikipedia.org/wiki/Paracelso',desc:'Metge, filòsof, teòleg i alquimista suís',desc_es:'Médico, teólogo, filósofo, alquimista y astrólogo suizo',gender:'M',sitelinks:107},
  {id:'atila',wd:'Q36724',name:'Àtila',name_es:'Atila',birth:406,death:453,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/%C3%80tila',wiki_es:'https://es.wikipedia.org/wiki/Atila',desc:'Governant de l’Imperi Hunnic del 434 al 453',desc_es:'Rey de los hunos',approx:'aprox_disputada',gender:'M',sitelinks:118,approx_on:'naix'},
  {id:'elcid',wd:'Q43958',name:'El Cid',name_es:'Rodrigo Díaz de Vivar',birth:1048,death:1099,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/El_Cid',wiki_es:'https://es.wikipedia.org/wiki/Rodrigo_D%C3%ADaz_de_Vivar',desc:'Cavaller castellà del segle XI',desc_es:'Militar castellano',gender:'M',approx:'disputada',sitelinks:81,regio:'es',approx_on:'naix'},
  {id:'moctezumaii',wd:'Q141791',name:'Moctezuma II',name_es:'Motecuhzoma Xocoyotzin',birth:1466,death:1520,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Moctezuma_II',wiki_es:'https://es.wikipedia.org/wiki/Moctezuma_Xocoyotzin',desc:'Emperador de l’Imperi Asteca de 1502 o 1503 a 1520',desc_es:'9.º Huey Tlatoani del Imperio Mexica',gender:'M',sitelinks:68},
  {id:'homer',wd:'Q6691',name:'Homer',name_es:'Homero',birth:-750,death:-650,cats:['literature'],wiki:'https://ca.wikipedia.org/wiki/Homer',wiki_es:'https://es.wikipedia.org/wiki/Homero',desc:'Poeta de l’Antiga Grècia',desc_es:'Aedo griego, autor de la Ilíada y la Odisea',approx:'aprox',gender:'M',sitelinks:274},
  {id:'cristoforcolom',wd:'Q7322',name:'Cristòfor Colom',name_es:'Cristóbal Colón',birth:1451,death:1506,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Crist%C3%B2for_Colom',wiki_es:'https://es.wikipedia.org/wiki/Crist%C3%B3bal_Col%C3%B3n',desc:'Navegant i explorador genovès',desc_es:'Navegante, cartógrafo y almirante al servicio de Castilla',gender:'M',sitelinks:244},
  {id:'martiluter',wd:'Q9554',name:'Martí Luter',name_es:'Martín Lutero',birth:1483,death:1546,cats:['religion'],wiki:'https://ca.wikipedia.org/wiki/Mart%C3%AD_Luter',wiki_es:'https://es.wikipedia.org/wiki/Mart%C3%ADn_Lutero',desc:'Sacerdot, teòleg i escriptor alemany',desc_es:'Teólogo y fraile alemán',gender:'M',sitelinks:261},
  {id:'renedescartes',wd:'Q9191',name:'René Descartes',name_es:'René Descartes',birth:1596,death:1650,cats:['philosophy','science'],wiki:'https://ca.wikipedia.org/wiki/Ren%C3%A9_Descartes',wiki_es:'https://es.wikipedia.org/wiki/Ren%C3%A9_Descartes',desc:'Polímata francès',desc_es:'Filósofo, matemático y físico francés',gender:'M',sitelinks:257},
  {id:'immanuelkant',wd:'Q9312',name:'Immanuel Kant',name_es:'Immanuel Kant',birth:1724,death:1804,cats:['philosophy'],wiki:'https://ca.wikipedia.org/wiki/Immanuel_Kant',wiki_es:'https://es.wikipedia.org/wiki/Immanuel_Kant',desc:'Filòsof prussià',desc_es:'Filósofo prusiano',gender:'M',sitelinks:257},
  {id:'adamsmith',wd:'Q9381',name:'Adam Smith',name_es:'Adam Smith',birth:1723,death:1790,cats:['philosophy','politics'],wiki:'https://ca.wikipedia.org/wiki/Adam_Smith',wiki_es:'https://es.wikipedia.org/wiki/Adam_Smith',desc:'Economista i filòsof escocès',desc_es:'Filósofo y economista escocés',gender:'M',sitelinks:227},
  {id:'alexanderfleming',wd:'Q37064',name:'Alexander Fleming',name_es:'Alexander Fleming',birth:1881,death:1955,cats:['science'],wiki:'https://ca.wikipedia.org/wiki/Alexander_Fleming',wiki_es:'https://es.wikipedia.org/wiki/Alexander_Fleming',desc:'Metge i microbiòleg escocès',desc_es:'Científico y médico británico',gender:'M',sitelinks:137},
  {id:'louispasteur',wd:'Q529',name:'Louis Pasteur',name_es:'Louis Pasteur',birth:1822,death:1895,cats:['science'],wiki:'https://ca.wikipedia.org/wiki/Louis_Pasteur',wiki_es:'https://es.wikipedia.org/wiki/Louis_Pasteur',desc:'Microbiòleg i químic francès',desc_es:'Químico y microbiólogo francés',gender:'M',sitelinks:216},
  {id:'fiodordostoievski',wd:'Q991',name:'Fiódor Dostoievski',name_es:'Fiódor Dostoyevski',birth:1821,death:1881,cats:['literature'],wiki:'https://ca.wikipedia.org/wiki/Fi%C3%B3dor_Dostoievski',wiki_es:'https://es.wikipedia.org/wiki/Fi%C3%B3dor_Dostoyevski',desc:'Novel·lista rus',desc_es:'Escritor ruso',gender:'M',sitelinks:258},
  {id:'friedrichwilhelmnietzs',wd:'Q9358',name:'Friedrich Wilhelm Nietzsche',name_es:'Friedrich Nietzsche',birth:1844,death:1900,cats:['philosophy'],wiki:'https://ca.wikipedia.org/wiki/Friedrich_Wilhelm_Nietzsche',wiki_es:'https://es.wikipedia.org/wiki/Friedrich_Nietzsche',desc:'Filòsof alemany',desc_es:'Filósofo, escritor, músico y filólogo alemán',gender:'M',sitelinks:257},
  {id:'sigmundfreud',wd:'Q9215',name:'Sigmund Freud',name_es:'Sigmund Freud',birth:1856,death:1939,cats:['science','philosophy'],wiki:'https://ca.wikipedia.org/wiki/Sigmund_Freud',wiki_es:'https://es.wikipedia.org/wiki/Sigmund_Freud',desc:'Neuròleg austríac i fundador de la psicoanàlisi',desc_es:'Neurólogo austriaco fundador del psicoanálisis',gender:'M',sitelinks:254},
  {id:'nikolatesla',wd:'Q9036',name:'Nikola Tesla',name_es:'Nikola Tesla',birth:1856,death:1943,cats:['science'],wiki:'https://ca.wikipedia.org/wiki/Nikola_Tesla',wiki_es:'https://es.wikipedia.org/wiki/Nikola_Tesla',desc:'Enginyer i inventor serbo-estatunidenc',desc_es:'Inventor serbio-estadounidense',gender:'M',sitelinks:221},
  {id:'winstonchurchill',wd:'Q8016',name:'Winston Churchill',name_es:'Winston Churchill',birth:1874,death:1965,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Winston_Churchill',wiki_es:'https://es.wikipedia.org/wiki/Winston_Churchill',desc:'61è i 63è Primer ministre del Regne Unit',desc_es:'Primer ministro del Reino Unido',gender:'M',sitelinks:266},
  {id:'adolfhitler',wd:'Q352',name:'Adolf Hitler',name_es:'Adolf Hitler',birth:1889,death:1945,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Adolf_Hitler',wiki_es:'https://es.wikipedia.org/wiki/Adolf_Hitler',desc:'Dictador d’Alemanya de 1933 a 1945',desc_es:'Dictador de Alemania de 1933 a 1945',gender:'M',sitelinks:329},
  {id:'maozedong',wd:'Q5816',name:'Mao Zedong',name_es:'Mao Zedong',birth:1893,death:1976,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Mao_Zedong',wiki_es:'https://es.wikipedia.org/wiki/Mao_Zedong',desc:'Líder de la Xina de 1949 a 1976',desc_es:'Primer presidente del Partido Comunista de China',gender:'M',sitelinks:236},
  {id:'alanturing',wd:'Q7251',name:'Alan Turing',name_es:'Alan Turing',birth:1912,death:1954,cats:['science'],wiki:'https://ca.wikipedia.org/wiki/Alan_Turing',wiki_es:'https://es.wikipedia.org/wiki/Alan_Turing',desc:'Pioner de la informàtica anglès',desc_es:'Matemático, filósofo y criptógrafo británico',gender:'M',sitelinks:193},
  {id:'simonedebeauvoir',wd:'Q7197',name:'Simone de Beauvoir',name_es:'Simone de Beauvoir',birth:1908,death:1986,cats:['philosophy','literature'],wiki:'https://ca.wikipedia.org/wiki/Simone_de_Beauvoir',wiki_es:'https://es.wikipedia.org/wiki/Simone_de_Beauvoir',desc:'Filòsofa, teòrica social i activista francesa',desc_es:'Escritora, intelectual, filósofa, existencialista, activista política, feminista y teórica social francesa',gender:'F',sitelinks:190},
  {id:'charleschaplin',wd:'Q882',name:'Charles Chaplin',name_es:'Charles Chaplin',birth:1889,death:1977,cats:['cinema'],wiki:'https://ca.wikipedia.org/wiki/Charles_Chaplin',wiki_es:'https://es.wikipedia.org/wiki/Charles_Chaplin',desc:'Actor i cineasta anglès',desc_es:'Actor, cómico, compositor, productor, director y escritor británico',gender:'M',sitelinks:265},
  {id:'safo',wd:'Q17892',name:'Safo de Lesbos',name_es:'Safo',birth:-630,death:-570,cats:['literature'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Safo',wiki_es:'https://es.wikipedia.org/wiki/Safo',desc:'Poetessa lírica grega',desc_es:'Poetisa griega',approx:'aprox_disputada',sitelinks:151},
  {id:'laozi',wd:'Q9333',name:'Laozi',name_es:'Laozi',birth:-604,death:-531,cats:['philosophy'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Laozi',wiki_es:'https://es.wikipedia.org/wiki/Lao-Tse',desc:'Filòsof xinès semillegendari, fundador del taoisme',desc_es:'Figura china semilegendaria, atribuido al siglo VI, considerado autor del Tao Te Ching y fundador del taoísmo',approx:'aprox_disputada',sitelinks:218},
  {id:'seneca',wd:'Q2054',name:'Sèneca',name_es:'Séneca',birth:-4,death:65,cats:['philosophy','literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/S%C3%A8neca',wiki_es:'https://es.wikipedia.org/wiki/S%C3%A9neca',desc:'Filòsof, estadista i dramaturg estoic romà',desc_es:'Filósofo, político, orador y escritor hispano',approx:'aprox',sitelinks:160,approx_on:'naix'},
  {id:'buda',wd:'Q9441',name:'Buda',name_es:'Buda Gautama',birth:-563,death:-483,cats:['religion'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Siddharta_Gautama',wiki_es:'https://es.wikipedia.org/wiki/Buda_Gautama',desc:'El Buda, fundador del budisme (Segle VI o V aEC)',desc_es:'Fundador del budismo',approx:'aprox_disputada',sitelinks:279},
  {id:'mahavira',wd:'Q9422',name:'Mahavira',name_es:'Mahavira',birth:-599,death:-527,cats:['religion'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Mahavira',wiki_es:'https://es.wikipedia.org/wiki/Mahavira',desc:'Religiós i filòsof jainista s. XI ac',desc_es:'Santo indio, iniciador del jainismo',approx:'disputada',sitelinks:93},
  {id:'johancruyff',wd:'Q17163',name:'Johan Cruyff',name_es:'Johan Cruyff',birth:1947,death:2016,cats:['sport'],wiki:'https://ca.wikipedia.org/wiki/Johan_Cruyff',wiki_es:'https://es.wikipedia.org/wiki/Johan_Cruyff',desc:'Jugador i entrenador de futbol neerlandès',desc_es:'Futbolista y entrenador neerlandés',gender:'M',sitelinks:128},
  {id:'charlesdickens',wd:'Q5686',name:'Charles Dickens',name_es:'Charles Dickens',birth:1812,death:1870,cats:['literature'],wiki:'https://ca.wikipedia.org/wiki/Charles_Dickens',wiki_es:'https://es.wikipedia.org/wiki/Charles_Dickens',desc:'Escriptor anglès',desc_es:'Escritor inglés',gender:'M',sitelinks:251},
  {id:'edwardsmith',wd:'Q215786',name:'Edward Smith',name_es:'Edward Smith',birth:1850,death:1912,cats:[],wiki:'https://ca.wikipedia.org/wiki/Edward_John_Smith',wiki_es:'https://es.wikipedia.org/wiki/Edward_Smith',desc:'Capità del Titanic',desc_es:'Marino británico',gender:'M',sitelinks:54},
  {id:'franciscodegoyaylucien',wd:'Q5432',name:'Francisco de Goya y Lucientes',name_es:'Francisco de Goya',birth:1746,death:1828,cats:['painting'],wiki:'https://ca.wikipedia.org/wiki/Francisco_de_Goya_y_Lucientes',wiki_es:'https://es.wikipedia.org/wiki/Francisco_de_Goya',desc:'Pintor i gravador aragonés',desc_es:'Pintor español',gender:'M',sitelinks:189},
  {id:'luisdeleon',wd:'Q450246',name:'Luis de León',name_es:'Fray Luis de León',birth:1527,death:1591,cats:['literature'],wiki:'https://ca.wikipedia.org/wiki/Luis_de_Le%C3%B3n',wiki_es:'https://es.wikipedia.org/wiki/Luis_de_Le%C3%B3n',desc:'Poeta espanyol',desc_es:'Humanista agustino español',gender:'M',sitelinks:38,regio:'es'},
  {id:'diegoarmandomaradona',wd:'Q17515',name:'Diego Armando Maradona',name_es:'Diego Maradona',birth:1960,death:2020,cats:['sport'],wiki:'https://ca.wikipedia.org/wiki/Diego_Armando_Maradona',wiki_es:'https://es.wikipedia.org/wiki/Diego_Maradona',desc:'Futbolista argentí',desc_es:'Futbolista y entrenador argentino',gender:'M',sitelinks:176},
  {id:'antonigaudiicornet',wd:'Q25328',name:'Antoni Gaudí i Cornet',name_es:'Antoni Gaudí',birth:1852,death:1926,cats:['art'],wiki:'https://ca.wikipedia.org/wiki/Antoni_Gaud%C3%AD_i_Cornet',wiki_es:'https://es.wikipedia.org/wiki/Antoni_Gaud%C3%AD',desc:'Arquitecte català',desc_es:'Arquitecto español',gender:'M',sitelinks:131},
  {id:'paulcezanne',wd:'Q35548',name:'Paul Cézanne',name_es:'Paul Cézanne',birth:1839,death:1906,cats:['painting'],wiki:'https://ca.wikipedia.org/wiki/Paul_C%C3%A9zanne',wiki_es:'https://es.wikipedia.org/wiki/Paul_C%C3%A9zanne',desc:'Pintor francès',desc_es:'Pintor francés posimpresionista',gender:'M',sitelinks:143},
  {id:'antoniovivaldi',wd:'Q1340',name:'Antonio Vivaldi',name_es:'Antonio Vivaldi',birth:1678,death:1741,cats:['music'],wiki:'https://ca.wikipedia.org/wiki/Antonio_Vivaldi',wiki_es:'https://es.wikipedia.org/wiki/Antonio_Vivaldi',desc:'Compositor i violinista italià',desc_es:'Compositor y sacerdote italiano',gender:'M',sitelinks:170},
  {id:'henrimatisse',wd:'Q5589',name:'Henri Matisse',name_es:'Henri Matisse',birth:1869,death:1954,cats:['painting'],wiki:'https://ca.wikipedia.org/wiki/Henri_Matisse',wiki_es:'https://es.wikipedia.org/wiki/Henri_Matisse',desc:'Artista francès',desc_es:'Pintor francés',gender:'M',sitelinks:183},
  {id:'marcopolo',wd:'Q6101',name:'Marco Polo',name_es:'Marco Polo',birth:1254,death:1324,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Marco_Polo',wiki_es:'https://es.wikipedia.org/wiki/Marco_Polo',desc:'Mercader i explorador venecià',desc_es:'Mercader y viajero veneciano',gender:'M',sitelinks:215},
  {id:'friedrichengels',wd:'Q34787',name:'Friedrich Engels',name_es:'Friedrich Engels',birth:1820,death:1895,cats:['philosophy'],wiki:'https://ca.wikipedia.org/wiki/Friedrich_Engels',wiki_es:'https://es.wikipedia.org/wiki/Friedrich_Engels',desc:'Filòsof i socialista alemany',desc_es:'Filósofo y economista alemán',gender:'M',sitelinks:201},
  {id:'robertcharlton',wd:'Q171583',name:'Robert (Bobby) Charlton',name_es:'Bobby Charlton',birth:1937,death:2023,cats:['sport'],wiki:'https://ca.wikipedia.org/wiki/Robert_Charlton',wiki_es:'https://es.wikipedia.org/wiki/Bobby_Charlton',desc:'Futbolista anglès',desc_es:'Futbolista británico',gender:'M',sitelinks:83},
  {id:'lluisxvidefranca',wd:'Q7732',name:'Lluís XVI de França',name_es:'Luis XVI',birth:1754,death:1793,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Llu%C3%ADs_XVI_de_Fran%C3%A7a',wiki_es:'https://es.wikipedia.org/wiki/Luis_XVI_de_Francia',desc:'Rei de França de 1774 a 1792',desc_es:'Rey de Francia y de Navarra (1774-1791), luego rey de los Franceses',gender:'M',sitelinks:126},
  {id:'abrahamlincoln',wd:'Q91',name:'Abraham Lincoln',name_es:'Abraham Lincoln',birth:1809,death:1865,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Abraham_Lincoln',wiki_es:'https://es.wikipedia.org/wiki/Abraham_Lincoln',desc:'16è president dels Estats Units d’Amèrica',desc_es:'16.º presidente de los Estados Unidos',gender:'M',sitelinks:297},
  {id:'georgewashington',wd:'Q23',name:'George Washington',name_es:'George Washington',birth:1732,death:1799,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/George_Washington',wiki_es:'https://es.wikipedia.org/wiki/George_Washington',desc:'1r President dels Estats Units',desc_es:'Militar, plantador esclavista y primer presidente de los Estados Unidos',gender:'M',sitelinks:275},
  {id:'mariaantonietadaustria',wd:'Q47365',name:'Maria Antonieta d’Àustria',name_es:'María Antonieta de Austria',birth:1755,death:1793,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Maria_Antonieta_d%27%C3%80ustria',wiki_es:'https://es.wikipedia.org/wiki/Mar%C3%ADa_Antonieta_de_Austria',desc:'Reina consort de França de 1774 a 1792',desc_es:'Reina consorte de Francia',gender:'F',sitelinks:136},
  {id:'gilbertogil',wd:'Q221479',name:'Gilberto Gil',name_es:'Gilberto Gil',birth:1942,death:null,cats:['music'],wiki:'https://ca.wikipedia.org/wiki/Gilberto_Gil',wiki_es:'https://es.wikipedia.org/wiki/Gilberto_Gil',desc:'Cantant, Brasil',desc_es:'Cantante, compositor y político brasileño',gender:'M',sitelinks:49},
  {id:'juanluisguerra',wd:'Q158753',name:'Juan Luis Guerra',name_es:'Juan Luis Guerra',birth:1957,death:null,cats:['music'],wiki:'https://ca.wikipedia.org/wiki/Juan_Luis_Guerra',wiki_es:'https://es.wikipedia.org/wiki/Juan_Luis_Guerra',desc:'Cantautor i productor musical dominicà',desc_es:'Cantautor y músico dominicano',gender:'M',sitelinks:31},
  {id:'rubenblades',wd:'Q474980',name:'Rubén Blades',name_es:'Rubén Blades',birth:1948,death:null,cats:['music'],wiki:'https://ca.wikipedia.org/wiki/Rub%C3%A9n_Blades',wiki_es:'https://es.wikipedia.org/wiki/Rub%C3%A9n_Blades',desc:'Cantant i actor panameny',desc_es:'Músico panameño',gender:'M',sitelinks:34},
  {id:'danielrabinovich',wd:'Q8353654',name:'Daniel Rabinovich',name_es:'Daniel Rabinovich',birth:1943,death:2015,cats:['music'],wiki:'https://ca.wikipedia.org/wiki/Daniel_Rabinovich',wiki_es:'https://es.wikipedia.org/wiki/Daniel_Rabinovich',desc:'Actor, músic, i humorista argentí',desc_es:'Músico, actor y humorista argentino',gender:'M',sitelinks:7},
  {id:'nefertiti',wd:'Q40930',name:'Nefertiti',name_es:'Nefertiti',birth:-1370,death:-1330,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Nefertiti',wiki_es:'https://es.wikipedia.org/wiki/Nefertiti',desc:'Gran esposa reial d’Akhenaton i reina d’Egipte',desc_es:'Reina egipcia',gender:'F',sitelinks:108},
  {id:'hatxepsut',wd:'Q129234',name:'Hatxepsut',name_es:'Hatshepsut',birth:-1507,death:-1458,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Hatxepsut',wiki_es:'https://es.wikipedia.org/wiki/Hatshepsut',desc:'Faraona d’Egipte del 1479 al 1458 aC',desc_es:'Reina-faraón de la dinastía XVIII de Egipto',approx:'disputada',gender:'F',sitelinks:99,approx_on:'naix'},
  {id:'felipeiideespana',wd:'Q34417',name:'Felip II de Castella',name_es:'Felipe II de España',birth:1527,death:1598,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Felip_II_de_Castella',wiki_es:'https://es.wikipedia.org/wiki/Felipe_II_de_Espa%C3%B1a',desc:'Rei d’Espanya de 1556 a 1598',desc_es:'Rey de España y Portugal, así como de Inglaterra e Irlanda por matrimonio',gender:'M',sitelinks:111},
  {id:'muhammadibnmussaalkhwa',wd:'Q9038',name:'Muhàmmad ibn Mussa al-Khwarazmí',name_es:'Al-Juarismi',birth:780,death:850,cats:['science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Muh%C3%A0mmad_ibn_Mussa_al-Khwarazm%C3%AD',wiki_es:'https://es.wikipedia.org/wiki/Al-Juarismi',desc:'Matemàtic islàmic',desc_es:'Matemático, astrónomo y geógrafo persa musulmán',approx:'disputada',sitelinks:167},
  {id:'ciril',wd:'Q351026',name:'Ciril',name_es:'Cirilo',birth:827,death:869,cats:['religion','literature'],gender:'M',wiki_es:'https://en.wikipedia.org/wiki/Cyril_the_Philosopher',desc:'Missioner bizantí als pobles eslaus; amb el seu germà Metodi va crear el primer alfabet eslau.',desc_es:'Apóstol de los eslavos, proveniente de Tesalónica',sitelinks:31},
  {id:'carleselcalb',wd:'Q71231',name:'Carles el Calb',name_es:'Carlos el Calvo',birth:823,death:877,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Carles_el_Calb',wiki_es:'https://es.wikipedia.org/wiki/Carlos_el_Calvo',desc:'Rei de Frància Occidental de 843 a 877 i emperador carolingi de 875 a 877',desc_es:'Rey de Francia Occidental (843-877) y Emperador Carolingio (875-877).',sitelinks:86},
  {id:'abbasibnfirnas',wd:'Q305975',name:'Abbàs ibn Firnàs',name_es:'Abbás Ibn Firnás',birth:810,death:887,cats:['science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Abb%C3%A0s_ibn_Firn%C3%A0s',wiki_es:'https://es.wikipedia.org/wiki/Abb%C3%A1s_Ibn_Firn%C3%A1s',desc:'Erudit andalusí de Còrdova; va provar de volar amb unes ales i va sobreviure a l’intent.',desc_es:'Científico y químico andalusí',sitelinks:57},
  {id:'johanneskepler',wd:'Q8963',name:'Johannes Kepler',name_es:'Johannes Kepler',birth:1571,death:1630,cats:['science'],wiki:'https://ca.wikipedia.org/wiki/Johannes_Kepler',wiki_es:'https://es.wikipedia.org/wiki/Johannes_Kepler',desc:'Astrònom i matemàtic alemany',desc_es:'Astrónomo y matemático alemán',gender:'M',sitelinks:188},
  {id:'pelaidasturies',wd:'Q14655',name:'Pelai d’Astúries',name_es:'Pelayo',birth:685,death:737,cats:[],wiki:'https://ca.wikipedia.org/wiki/Pelai_d%27Ast%C3%BAries',wiki_es:'https://es.wikipedia.org/wiki/Don_Pelayo',desc:'Primer rei d’Astúries',desc_es:'Rey de Asturias',approx:'disputada',gender:'M',sitelinks:55,regio:'es',approx_on:'naix'},
  {id:'ignazsemmelweis',wd:'Q59736',name:'Ignaz Semmelweis',name_es:'Ignaz Semmelweis',birth:1818,death:1865,cats:['science'],wiki:'https://ca.wikipedia.org/wiki/Ignaz_Semmelweis',wiki_es:'https://es.wikipedia.org/wiki/Ignaz_Semmelweis',desc_es:'Médico cirujano húngaro',gender:'M',sitelinks:80},
  {id:'johnlennon',wd:'Q1203',name:'John Lennon',name_es:'John Lennon',birth:1940,death:1980,cats:['music'],wiki:'https://ca.wikipedia.org/wiki/John_Lennon',wiki_es:'https://es.wikipedia.org/wiki/John_Lennon',desc:'Músic i activista anglès',desc_es:'Músico británico',gender:'M',sitelinks:186},
  {id:'neilarmstrong',wd:'Q1615',name:'Neil Armstrong',name_es:'Neil Armstrong',birth:1930,death:2012,cats:['science'],wiki:'https://ca.wikipedia.org/wiki/Neil_Armstrong',wiki_es:'https://es.wikipedia.org/wiki/Neil_Armstrong',desc:'Astronauta estatunidenc',desc_es:'Astronauta estadounidense',gender:'M',sitelinks:221},
  {id:'vassilikandinski',wd:'Q61064',name:'Vassili Kandinski',name_es:'Vasili Kandinski',birth:1866,death:1944,cats:['painting'],wiki:'https://ca.wikipedia.org/wiki/Vassili_Kandinski',wiki_es:'https://es.wikipedia.org/wiki/Vasili_Kandinski',desc:'Pintor rus i teòric de l’art',desc_es:'Pintor ruso',gender:'M',sitelinks:103},
  {id:'elisabetiidelregneunit',wd:'Q9682',name:'Elisabet II del Regne Unit',name_es:'Isabel II del Reino Unido',birth:1926,death:2022,cats:['politics'],wiki:'https://ca.wikipedia.org/wiki/Elisabet_II_del_Regne_Unit',wiki_es:'https://es.wikipedia.org/wiki/Isabel_II_del_Reino_Unido',desc:'Reina del Regne Unit i altres reialmes de la Commonwealth de 1952 a 2022',desc_es:'Reina del Reino Unido',gender:'F',sitelinks:256},
  {id:'howardcarter',wd:'Q133682',name:'Howard Carter',name_es:'Howard Carter',birth:1874,death:1939,cats:['painting'],wiki:'https://ca.wikipedia.org/wiki/Howard_Carter',wiki_es:'https://es.wikipedia.org/wiki/Howard_Carter',desc:'Arqueòleg i Egiptòleg anglès',desc_es:'Arqueólogo y egiptólogo británico',gender:'M',sitelinks:87},
  // Personatges LOCALS de Catalunya (regio:'cat', 29/11/2026): no entren als jocs i a «Mostra context»
  // només surten a la plaça local, a qui té el web en català o en castellà.
  {id:'abatoliba',wd:'Q1974868',name:'Abat Oliba',name_es:'Abad Oliba',birth:972,death:1046,cats:['religion'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Abat_Oliba',wiki_es:'https://es.wikipedia.org/wiki/Abad_Oliva',desc:'Abat, bisbe i comte català',desc_es:'Abad, obispo y conde',sitelinks:28,regio:'cat'},
  {id:'jaumei',wd:'Q212052',name:'Jaume el Conqueridor',name_es:'Jaime I de Aragón',birth:1208,death:1276,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Jaume_el_Conqueridor',wiki_es:'https://es.wikipedia.org/wiki/Jaime_I_de_Arag%C3%B3n',desc:'Rei d’Aragó, de Mallorca, de València i comte de Barcelona',desc_es:'Rey de Aragón',sitelinks:56,regio:'cat'},
  {id:'arnaudevilanova',wd:'Q356568',name:'Arnau de Vilanova',name_es:'Arnau de Vilanova',birth:1240,death:1311,cats:['philosophy','science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Arnau_de_Vilanova',wiki_es:'https://es.wikipedia.org/wiki/Arnau_de_Vilanova',desc:'Metge i alquimista del Regne de València',desc_es:'Médico, alquimista y escritor español',approx:'disputada',sitelinks:36,regio:'cat',approx_on:'naix'},
  {id:'pereelcerimonios',wd:'Q336823',name:'Pere el Cerimoniós',name_es:'Pedro IV de Aragón',birth:1319,death:1387,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Pere_el_Cerimoni%C3%B3s',wiki_es:'https://es.wikipedia.org/wiki/Pedro_IV_de_Arag%C3%B3n',desc:'Rei d’Aragó i de València i comte de Barcelona',desc_es:'Rey de Aragón',sitelinks:40,regio:'cat'},
  {id:'ausiasmarch',wd:'Q465675',name:'Ausiàs March',name_es:'Ausiàs March',birth:1400,death:1459,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Ausi%C3%A0s_March',wiki_es:'https://es.wikipedia.org/wiki/Ausi%C3%A0s_March',desc:'Escriptor i cavaller valencià',desc_es:'Poeta español',sitelinks:34,regio:'cat'},
  {id:'joanotmartorell',wd:'Q363836',name:'Joanot Martorell',name_es:'Joanot Martorell',birth:1413,death:1465,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Joanot_Martorell',wiki_es:'https://es.wikipedia.org/wiki/Joanot_Martorell',desc:'Escriptor i cavaller valencià',desc_es:'Escritor y caballero valenciano',approx:'disputada',sitelinks:39,regio:'cat',approx_on:'naix'},
  {id:'pauclaris',wd:'Q2532926',name:'Pau Claris i Casademunt',name_es:'Pau Claris',birth:1586,death:1641,cats:['religion','politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Pau_Claris_i_Casademunt',wiki_es:'https://es.wikipedia.org/wiki/Pau_Claris',desc:'Polític i eclesiàstic català, 94è president de la Generalitat',desc_es:'Político español',sitelinks:26,regio:'cat'},
  {id:'rafaelcasanova',wd:'Q2749514',name:'Rafael Casanova i Comes',name_es:'Rafael Casanova',birth:1660,death:1743,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Rafael_Casanova_i_Comes',wiki_es:'https://es.wikipedia.org/wiki/Rafael_Casanova',desc:'Advocat i polític català',desc_es:'Abogado y político español',sitelinks:29,regio:'cat'},
  {id:'cerda',wd:'Q547440',name:'Ildefons Cerdà i Sunyer',name_es:'Ildefonso Cerdá',birth:1815,death:1876,cats:['science','art'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Ildefons_Cerd%C3%A0_i_Sunyer',wiki_es:'https://es.wikipedia.org/wiki/Ildefonso_Cerd%C3%A1',desc:'Urbanista i enginyer català',desc_es:'Ingeniero (urbanismo), jurista, economista y político español',sitelinks:38,regio:'cat'},
  {id:'monturiol',wd:'Q713959',name:'Narcís Monturiol i Estarriol',name_es:'Narciso Monturiol',birth:1819,death:1885,cats:['science','literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Narc%C3%ADs_Monturiol_i_Estarriol',wiki_es:'https://es.wikipedia.org/wiki/Narciso_Monturiol',desc:'Enginyer i polític espanyol',desc_es:'Ingeniero español, pionero de los submarinos',sitelinks:27,regio:'cat'},
  {id:'verdaguer',wd:'Q379290',name:'Jacint Verdaguer i Santaló',name_es:'Jacinto Verdaguer',birth:1845,death:1902,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Jacint_Verdaguer_i_Santal%C3%B3',wiki_es:'https://es.wikipedia.org/wiki/Jacinto_Verdaguer',desc:'Poeta i escriptor català',desc_es:'Poeta español',sitelinks:37,regio:'cat'},
  {id:'pompeufabra',wd:'Q379785',name:'Pompeu Fabra i Poch',name_es:'Pompeu Fabra',birth:1868,death:1948,cats:['science','literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Pompeu_Fabra_i_Poch',wiki_es:'https://es.wikipedia.org/wiki/Pompeu_Fabra',desc:'Lingüista català',desc_es:'Lingüista e ingeniero catalán',sitelinks:57,regio:'cat'},
  {id:'macia',wd:'Q1806213',name:'Francesc Macià i Llussà',name_es:'Francesc Macià Llussà',birth:1859,death:1933,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Francesc_Maci%C3%A0_i_Lluss%C3%A0',wiki_es:'https://es.wikipedia.org/wiki/Francesc_Maci%C3%A0',desc:'122è President de la Generalitat de Catalunya',desc_es:'Político y militar catalán, President de la Generalitat de Catalunya',sitelinks:47,regio:'cat'},
  {id:'companys',wd:'Q7981',name:'Lluís Companys i Jover',name_es:'Lluís Companys',birth:1882,death:1940,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Llu%C3%ADs_Companys_i_Jover',wiki_es:'https://es.wikipedia.org/wiki/Llu%C3%ADs_Companys',desc:'123è President de la Generalitat de Catalunya',desc_es:'Ministro español y presidente de la Generalitat de Cataluña',sitelinks:50,regio:'cat'},
  {id:'paucasals',wd:'Q208537',name:'Pau Casals i Defilló',name_es:'Pau Casals',birth:1876,death:1973,cats:['music'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Pau_Casals_i_Defill%C3%B3',wiki_es:'https://es.wikipedia.org/wiki/Pau_Casals',desc:'Violoncel·lista i director d’orquestra català',desc_es:'Violonchelista, director de orquesta y compositor español',sitelinks:64,regio:'cat'},
  {id:'rodoreda',wd:'Q234663',name:'Mercè Rodoreda i Gurguí',name_es:'Mercè Rodoreda',birth:1908,death:1983,cats:['literature'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Merc%C3%A8_Rodoreda_i_Gurgu%C3%AD',wiki_es:'https://es.wikipedia.org/wiki/Merc%C3%A8_Rodoreda',desc:'Escriptora catalana',desc_es:'Escritora española',sitelinks:60,regio:'cat'},
  {id:'joanfuster',wd:'Q561147',name:'Joan Fuster i Ortells',name_es:'Joan Fuster Ortells',birth:1922,death:1992,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Joan_Fuster_i_Ortells',wiki_es:'https://es.wikipedia.org/wiki/Joan_Fuster',desc:'Escriptor valencià',desc_es:'Escritor español',sitelinks:95,regio:'cat'},
  {id:'caballe',wd:'Q151435',name:'Montserrat Caballé i Folch',name_es:'Montserrat Caballé',birth:1933,death:2018,cats:['music'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Montserrat_Caball%C3%A9_i_Folch',wiki_es:'https://es.wikipedia.org/wiki/Montserrat_Caball%C3%A9',desc:'Cantant d’òpera catalana',desc_es:'Soprano española',sitelinks:87,regio:'cat,es'},
  // Personatges LOCALS d'Espanya (regio:'es', 29/11/2026): no entren als jocs i a «Mostra context»
  // només surten a la plaça local, a qui té el web en castellà.
  {id:'elcano',wd:'Q201510',name:'Juan Sebastián Elcano',name_es:'Juan Sebastián Elcano',birth:1486,death:1526,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Juan_Sebasti%C3%A1n_Elcano',wiki_es:'https://es.wikipedia.org/wiki/Juan_Sebasti%C3%A1n_Elcano',desc:'Circumnavegador basc',desc_es:'Marinero español',sitelinks:65,regio:'es'},
  {id:'garcilaso',wd:'Q311405',name:'Garcilaso de la Vega',name_es:'Garcilaso de la Vega',birth:1503,death:1536,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Garcilaso_de_la_Vega',wiki_es:'https://es.wikipedia.org/wiki/Garcilaso_de_la_Vega',desc:'Poeta castellà del Renaixement',desc_es:'Poeta y militar español',sitelinks:57,regio:'es'},
  {id:'gongora',wd:'Q219744',name:'Luis de Góngora y Argote',name_es:'Luis de Góngora',birth:1561,death:1627,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Luis_de_G%C3%B3ngora_y_Argote',wiki_es:'https://es.wikipedia.org/wiki/Luis_de_G%C3%B3ngora',desc:'Poeta i dramaturg espanyol, màxim exponent del culteranisme del Segle d’or espanyol',desc_es:'Poeta y dramaturgo español',sitelinks:64,regio:'es'},
  {id:'quevedo',wd:'Q201315',name:'Francisco de Quevedo',name_es:'Francisco de Quevedo',birth:1584,death:1645,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Francisco_de_Quevedo',wiki_es:'https://es.wikipedia.org/wiki/Francisco_de_Quevedo',desc:'Escriptor espanyol',desc_es:'Escritor español del Siglo de Oro',approx:'disputada',sitelinks:83,regio:'es',approx_on:'naix'},
  {id:'jovellanos',wd:'Q282498',name:'Gaspar Melchor de Jovellanos',name_es:'Gaspar Melchor de Jovellanos',birth:1744,death:1811,cats:['politics','literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Gaspar_Melchor_de_Jovellanos',wiki_es:'https://es.wikipedia.org/wiki/Gaspar_Melchor_de_Jovellanos',desc:'Polític i escriptor il·lustrat',desc_es:'Escritor, jurista, político e intelectual ilustrado español',sitelinks:31,regio:'es'},
  {id:'isabelii',wd:'Q183085',name:'Isabel II d’Espanya',name_es:'Isabel II de España',birth:1830,death:1904,cats:['politics'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Isabel_II_d%27Espanya',wiki_es:'https://es.wikipedia.org/wiki/Isabel_II_de_Espa%C3%B1a',desc:'Reina d’Espanya entre 1833 i 1868',desc_es:'Reina de España',sitelinks:78,regio:'es'},
  {id:'becquer',wd:'Q203715',name:'Gustavo Adolfo Bécquer',name_es:'Gustavo Adolfo Bécquer',birth:1836,death:1870,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Gustavo_Adolfo_B%C3%A9cquer',wiki_es:'https://es.wikipedia.org/wiki/Gustavo_Adolfo_B%C3%A9cquer',desc:'Poeta espanyol',desc_es:'Poeta y narrador español',sitelinks:76,regio:'es'},
  {id:'rosaliadecastro',wd:'Q464264',name:'Rosalía de Castro',name_es:'Rosalía de Castro',birth:1837,death:1885,cats:['literature'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Rosal%C3%ADa_de_Castro',wiki_es:'https://es.wikipedia.org/wiki/Rosal%C3%ADa_de_Castro',desc:'Poetessa gallega',desc_es:'Poetisa y novelista española',sitelinks:59,regio:'es'},
  {id:'galdos',wd:'Q189869',name:'Benito Pérez Galdós',name_es:'Benito Pérez Galdós',birth:1843,death:1920,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Benito_P%C3%A9rez_Gald%C3%B3s',wiki_es:'https://es.wikipedia.org/wiki/Benito_P%C3%A9rez_Gald%C3%B3s',desc:'Escriptor espanyol',desc_es:'Escritor español',sitelinks:73,regio:'es'},
  {id:'ramonycajal',wd:'Q150526',name:'Santiago Ramón y Cajal',name_es:'Santiago Ramón y Cajal',birth:1852,death:1934,cats:['science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Santiago_Ram%C3%B3n_y_Cajal',wiki_es:'https://es.wikipedia.org/wiki/Santiago_Ram%C3%B3n_y_Cajal',desc:'Neurocientífic espanyol',desc_es:'Neurocientífico español',sitelinks:94,regio:'es'},
  {id:'unamuno',wd:'Q185085',name:'Miguel de Unamuno y Jugo',name_es:'Miguel de Unamuno',birth:1864,death:1936,cats:['literature','philosophy'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Miguel_de_Unamuno_y_Jugo',wiki_es:'https://es.wikipedia.org/wiki/Miguel_de_Unamuno',desc:'Escriptor, filòsof i acadèmic basc',desc_es:'Filósofo, escritor y poeta español',sitelinks:93,regio:'es'},
  {id:'machado',wd:'Q243771',name:'Antonio Machado Ruiz',name_es:'Antonio Machado',birth:1875,death:1939,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Antonio_Machado_Ruiz',wiki_es:'https://es.wikipedia.org/wiki/Antonio_Machado',desc:'Poeta espanyol',desc_es:'Poeta y pensador español',sitelinks:70,regio:'es'},
  {id:'azana',wd:'Q203708',name:'Manuel Azaña Díaz',name_es:'Manuel Azaña',birth:1880,death:1940,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Manuel_Aza%C3%B1a_D%C3%ADaz',wiki_es:'https://es.wikipedia.org/wiki/Manuel_Aza%C3%B1a',desc:'2n president de la II República Espanyola',desc_es:'Político, escritor y periodista español, jefe de Estado de España',sitelinks:65,regio:'es'},
  {id:'campoamor',wd:'Q3321142',name:'Clara Campoamor Rodríguez',name_es:'Clara Campoamor',birth:1888,death:1972,cats:['politics'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Clara_Campoamor_Rodr%C3%ADguez',wiki_es:'https://es.wikipedia.org/wiki/Clara_Campoamor',desc:'Política feminista espanyola',desc_es:'Abogada y política, impulsora del voto femenino en España',sitelinks:35,regio:'es'},
  {id:'alberti',wd:'Q118936',name:'Rafael Alberti Merello',name_es:'Rafael Alberti',birth:1902,death:1999,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Rafael_Alberti_Merello',wiki_es:'https://es.wikipedia.org/wiki/Rafael_Alberti',desc:'Poeta espanyol',desc_es:'Poeta español',sitelinks:49,regio:'es'},
  {id:'severoochoa',wd:'Q233957',name:'Severo Ochoa de Albornoz',name_es:'Severo Ochoa',birth:1905,death:1993,cats:['science'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Severo_Ochoa_de_Albornoz',wiki_es:'https://es.wikipedia.org/wiki/Severo_Ochoa',desc:'Bioquímic espanyol',desc_es:'Bioquímico español',sitelinks:61,regio:'es'},
  {id:'lopedevega',wd:'Q165257',name:'Lope de Vega',name_es:'Lope de Vega',birth:1562,death:1635,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Lope_de_Vega',wiki_es:'https://es.wikipedia.org/wiki/Lope_de_Vega',desc:'Dramaturg i poeta castellà',desc_es:'Sacerdote, poeta y dramaturgo español del Siglo de Oro',sitelinks:125,regio:'es'},
  {id:'garcialorca',wd:'Q41408',name:'Federico García Lorca',name_es:'Federico García Lorca',birth:1898,death:1936,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Federico_Garc%C3%ADa_Lorca',wiki_es:'https://es.wikipedia.org/wiki/Federico_Garc%C3%ADa_Lorca',desc:'Poeta i dramaturg andalús',desc_es:'Escritor español',sitelinks:144,regio:'es'},
  {id:'velazquez',wd:'Q297',name:'Diego Velázquez',name_es:'Diego Velázquez',birth:1599,death:1660,cats:['painting'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Diego_Vel%C3%A1zquez',wiki_es:'https://es.wikipedia.org/wiki/Diego_Vel%C3%A1zquez',desc:'Pintor castellà',desc_es:'Pintor español',sitelinks:169,regio:'es'},
  {id:'hernancortes',wd:'Q7326',name:'Hernán Cortés',name_es:'Hernán Cortés',birth:1485,death:1547,cats:['politics'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Hern%C3%A1n_Cort%C3%A9s',wiki_es:'https://es.wikipedia.org/wiki/Hern%C3%A1n_Cort%C3%A9s',desc:'Colonitzador castellà d’Amèrica',desc_es:'Militar, explorador y escritor español',sitelinks:173},
  {id:'rembrandt',wd:'Q5598',name:'Rembrandt',name_es:'Rembrandt',birth:1606,death:1669,cats:['painting'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Rembrandt_van_Rijn',wiki_es:'https://es.wikipedia.org/wiki/Rembrandt',desc:'Pintor i gravador neerlandès',desc_es:'Pintor y grabador neerlandés',sitelinks:207,alta:'2026-11-29'},
  {id:'caravaggio',wd:'Q42207',name:'Caravaggio',name_es:'Caravaggio',birth:1571,death:1610,cats:['painting'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Caravaggio',wiki_es:'https://es.wikipedia.org/wiki/Caravaggio',desc:'Pintor italià',desc_es:'Pintor italiano',sitelinks:117,alta:'2026-11-29'},
  {id:'moliere',wd:'Q687',name:'Molière',name_es:'Molière',birth:1622,death:1673,cats:['literature'],gender:'M',wiki:'https://ca.wikipedia.org/wiki/Moli%C3%A8re',wiki_es:'https://es.wikipedia.org/wiki/Moli%C3%A8re',desc:'Dramaturg i actor francès',desc_es:'Dramaturgo y actor francés',sitelinks:227,alta:'2026-11-29'},
  {id:'sorjuana',wd:'Q183074',name:'Sor Juana Inés de la Cruz',name_es:'Sor Juana Inés de la Cruz',birth:1651,death:1695,cats:['literature'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Juana_In%C3%A9s_de_la_Cruz',wiki_es:'https://es.wikipedia.org/wiki/Juana_In%C3%A9s_de_la_Cruz',desc:'Poeta i monja de la Nova Espanya',desc_es:'Poeta y monja novohispana',approx:'disputada',sitelinks:76,approx_on:'naix',alta:'2026-11-29'},
  {id:'chanel',wd:'Q45661',name:'Coco Chanel',name_es:'Coco Chanel',birth:1883,death:1971,cats:['art'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Coco_Chanel',wiki_es:'https://es.wikipedia.org/wiki/Coco_Chanel',desc:'Dissenyadora de moda francesa',desc_es:'Diseñadora de moda francesa',sitelinks:127,alta:'2026-11-29'},
  {id:'marilyn',wd:'Q4616',name:'Marilyn Monroe',name_es:'Marilyn Monroe',birth:1926,death:1962,cats:['cinema'],gender:'F',wiki:'https://ca.wikipedia.org/wiki/Marilyn_Monroe',wiki_es:'https://es.wikipedia.org/wiki/Marilyn_Monroe',desc:'Actriu estatunidenca',desc_es:'Actriz estadounidense',sitelinks:244,alta:'2026-11-29'},
  {id:'miquelmartiipol',wd:'Q2915938',name:'Miquel Martí i Pol',name_es:'Miquel Martí i Pol',birth:1929,death:2003,cats:['literature'],wiki:'https://ca.wikipedia.org/wiki/Miquel_Mart%C3%AD_i_Pol',wiki_es:'https://es.wikipedia.org/wiki/Miquel_Mart%C3%AD_i_Pol',desc:'Poeta català',desc_es:'Poeta, escritor y traductor español',alta:'2026-11-29',sitelinks:16,regio:'cat'},
];

// Els jocs només necessiten PEOPLE i EVENTS, i els llegeixen com a window.HB_DATA.
// Es manté el nom perquè joc.html ja hi parlava així quan això era data.js.
// Dos filtres (29/11/2026):
//  - els LOCALS (`regio`) SÍ que hi entren, però només per a la seva regió: el filtre el fa joc.html
//    (regioJoc / buildPool), que és qui sap l'idioma. Aquí es deixen passar tots;
//  - el que s'ha donat d'ALTA avui (`alta`, el posen el dashboard i _tools/bd.py) tampoc, fins demà: el repte
//    del dia es construeix amb la BD, i una persona nova a mig dia el canviaria a qui encara no l'ha jugat.
//    Al cronograma, en canvi, surt al moment. Sense `alta` (tot el d'abans), sempre hi entra.
//    `avui` en hora LOCAL, com el todayStr() dels jocs.
(function(){
  const d=new Date(), p=n=>String(n).padStart(2,'0'), avui=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
  const alJoc=o=>!o.alta||o.alta<avui;
  window.HB_DATA={PEOPLE:PEOPLE.filter(alJoc),EVENTS:EVENTS.filter(alJoc)};
})();
