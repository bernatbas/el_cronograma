import { test, expect } from '@playwright/test';
import fs from 'fs';

// ─── Helpers ────────────────────────────────────────────────────────────────

// ⚠️ RegExp, NO el glob '**/wikidata.org/**': el glob exigeix la subcadena literal
// `/wikidata.org/`, que NO tenen ni `query.wikidata.org/sparql` ni `www.wikidata.org/w/api.php`
// (el caràcter previ és un punt, no una barra). Amb el glob la intercepció no s'activava mai i
// els tests anaven a la xarxa de debò → fallades intermitents quan la SPARQL trigava >5s.
const WIKIDATA = /wikidata\.org/;
const INDEX = '/index.html';
const JOC   = '/joc.html';

// La guia de benvinguda surt sola a la PRIMERA visita, i cada test arrenca amb el
// localStorage buit: sense això el vel de la guia es menjaria els clics de tots els tests.
// Es marca com a vista abans de cada càrrega (també després dels localStorage.clear()).
// Qui la vulgui provar, fa servir `?guia`, que la força igualment.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try { if (!localStorage.getItem('historiabasica.guia')) localStorage.setItem('historiabasica.guia', 'vista'); } catch (e) {}
  });
});

// Neteja l'estat desat per garantir una vista buida en cada test
async function freshIndex(page) {
  await page.goto(INDEX);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

// Escriu les dades de mode personatge i navega a ?person=
async function goPersonMode(page, qid = 'Q868') {
  await page.goto(INDEX);
  await page.evaluate((q) => {
    localStorage.setItem('hb_view_person', JSON.stringify({
      qid: q, name: 'Aristòtil', birth: -384, death: -322, img: null,
      desc: 'filòsof grec'
    }));
  }, qid);
  await page.goto(`/index.html?person=${qid}`);
}

// Mòbil o no: es pregunta el MATEIX que pregunta l'app (`pointer:coarse`), no l'amplada.
// El landscape del CI fa 851px, prou ample per confondre qualsevol llindar de píxels, però
// és tàctil i per tant no hi ha barra lateral.
async function isCoarse(page) {
  return page.evaluate(() => window.matchMedia('(pointer:coarse)').matches);
}

// ── Helpers de viewport estret ───────────────────────────────────────────────
// Els tres calen perquè al mòbil l'app arrenca en un estat DIFERENT del desktop. No són
// "workarounds": repliquen el que ha de fer un usuari real abans d'arribar al control.

// El popup «Gira el mòbil» (només portrait tàctil) se superposa al canvas i intercepta els
// clics. `checkPortrait()` corre de forma síncrona al boot, així que quan el `goto` ha
// resolt la classe `.on` ja hi és — o no hi serà mai: no cal esperar.
async function dismissRotateHint(page) {
  if (await page.locator('#portraitWall.on').count() === 0) return;
  await page.locator('#rotateDismiss').click();
  await expect(page.locator('#portraitWall.on')).toHaveCount(0);
}

// La sidebar arrenca PLEGADA per sota de 900px (canvi #47) — cosa que afecta portrait (393px)
// i landscape (851px) — i llavors amaga tot el seu contingut
// (`.body.collapsed .sidebar>*{display:none}`). Qualsevol test que hi cliqui a dins l'ha
// d'obrir primer. Tanca l'avís de girar abans, que si no tapa el tirador.
async function openSidebar(page) {
  await dismissRotateHint(page);
  if (await page.locator('.body.collapsed').count()) {
    await page.locator('#sidebarToggle').click();
    await page.waitForTimeout(300);   // animació de width (0.18s)
  }
  await expect(page.locator('.body')).not.toHaveClass(/collapsed/);
}

// Obre el popup de configuració del mòbil (el botó flotant de baix a la dreta). Cal treure
// abans l'avís de girar, que en portrait se superposa al canvas i intercepta el clic.
async function openCfgPopup(page) {
  await dismissRotateHint(page);
  // Idempotent a proposit: el popup es un modal amb scrim a tota la pantalla, o sigui que si ja
  // es obert, el #cfgBtn li queda A SOTA i tornar-hi a clicar falla per clic interceptat.
  if (await page.locator('#cfgwrap').isVisible()) return;
  await page.locator('#cfgBtn').click();
  await expect(page.locator('#cfgwrap')).toBeVisible();
}

// El popup del mobil tapa la pantalla sencera, topbar inclosa. Qualsevol test que despres hagi
// de tocar #reset, la cerca o el canvas l'ha de tancar abans. A l'escriptori no fa res.
async function closeCfgPopup(page) {
  if (!(await page.locator('#cfgwrap').isVisible())) return;
  await page.locator('#cfgClose').click();
  await expect(page.locator('#cfgwrap')).toBeHidden();
}

// Deixa `#collections` a la vista, pel camí que toqui a cada entorn: al mòbil les seccions
// viuen dins del popup i cal triar-ne la pestanya; amb ratolí n'hi ha prou d'obrir la barra.
async function openCollectionsSection(page) {
  if (await isCoarse(page)) {
    await openCfgPopup(page);
    await page.locator('#cfgtabs .cfgtab').nth(1).click();   // 0 Marcs · 1 Col·leccions · 2 Favorits · 3 A la vista
  } else {
    await openSidebar(page);
  }
  await expect(page.locator('[data-col="eticauned"]')).toBeVisible();
}

// Per sota del llindar de plegat (tàctil ≤600px) el menú de seccions viu dins d'un
// desplegable que obre la marca; l'enllaç «Jocs» existeix al DOM però no és visible.
async function openSectionMenu(page) {
  if (await page.locator('.secnav.navcollapsed').count() === 0) return;
  await page.locator('.secnav > .brand').click();
  await expect(page.locator('.modeswitch')).toBeVisible();
}

// Afegeix el primer personatge de la BD local via cerca i retorna el seu nom
async function addFirstPerson(page) {
  const term = await page.evaluate(() => PEOPLE[0]?.name?.slice(0, 5) ?? 'Sòcra');
  await page.locator('#q').fill(term);
  await expect(page.locator('#results.open .row[data-add]')).toBeVisible({ timeout: 3000 });
  const name = await page.locator('#results .row[data-add]').first().textContent();
  await page.locator('#results .row[data-add]').first().click();
  return name.trim();
}

// ─── Càrrega bàsica ──────────────────────────────────────────────────────────

test.describe('Càrrega bàsica', () => {
  test('index.html carrega sense errors JS', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(INDEX);
    await page.waitForLoadState('load');
    expect(errors, `Errors inesperats: ${errors.join('; ')}`).toHaveLength(0);
  });

  test('joc.html carrega sense errors JS', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(JOC);
    await page.waitForLoadState('load');
    expect(errors, `Errors inesperats: ${errors.join('; ')}`).toHaveLength(0);
  });

  test('elements clau existeixen al DOM (index)', async ({ page }) => {
    await page.goto(INDEX);
    await expect(page.locator('#scroll')).toBeAttached();
    await expect(page.locator('.topbar')).toBeVisible();
    await expect(page.locator('#q')).toBeVisible();
    // Des del canvi #141 el control de marcs/colleccions/gent és diferent a cada entorn:
    // amb ratolí, la barra lateral i el seu tirador; en tàctil, el botó flotant i el popup.
    if (await isCoarse(page)) {
      await expect(page.locator('#cfgBtn')).toBeVisible();
      await expect(page.locator('.sidebar')).toBeHidden();
      await expect(page.locator('#cfgwrap')).toBeHidden();   // arrenca tancat
    } else {
      await expect(page.locator('.sidebar')).toBeVisible();
      await expect(page.locator('#sidebarToggle')).toBeVisible();
      await expect(page.locator('#cfgBtn')).toBeHidden();
    }
  });
});

// ─── Topbar / navegació ──────────────────────────────────────────────────────

test.describe('Topbar', () => {
  test('botó «Cronograma» marcat, «Jocs» disponible', async ({ page }) => {
    await page.goto(INDEX);
    const nav = page.locator('.modeswitch');
    await expect(nav.locator('[aria-current="page"]')).toContainText('Cronograma');
    await expect(nav.locator('a:not([aria-current])')).toContainText('Jocs');
  });

  test('clicar «Jocs» navega a joc.html', async ({ page }) => {
    await page.goto(INDEX);
    await openSectionMenu(page);   // en portrait el menú està plegat dins la marca
    await page.locator('.modeswitch a:not([aria-current])').click();
    await expect(page).toHaveURL(/joc\.html/);
  });

  test('joc.html: botó «Jocs» marcat, «Cronograma» disponible', async ({ page }) => {
    await page.goto(JOC);
    const nav = page.locator('.modeswitch');
    await expect(nav.locator('[aria-current="page"]')).toContainText('Jocs');
    await expect(nav.locator('a:not([aria-current])')).toContainText('Cronograma');
  });
});

// ─── Sidebar ────────────────────────────────────────────────────────────────

// La barra lateral ÉS del desktop des del canvi #141: en tàctil s'amaga i els seus controls
// passen al popup. Aquests tres tests es salten en tàctil en lloc d'exigir-hi una barra que
// ja no hi ha d'haver (és el que feia petar portrait i landscape).
test.describe('Sidebar (amb ratolí)', () => {
  test('arrenca oberta amb ratolí i plegada en pantalla estreta', async ({ page }) => {
    await freshIndex(page);
    test.skip(await isCoarse(page), 'En tàctil no hi ha barra lateral: veure «Configuració (tàctil)»');
    await expect(page.locator('.sidebar')).toBeVisible();
    if (page.viewportSize().width < 900) {
      await expect(page.locator('.body')).toHaveClass(/collapsed/);
    } else {
      await expect(page.locator('.body')).not.toHaveClass(/collapsed/);
    }
  });

  test('el tirador col·lapsa la sidebar i eixampla el canvas', async ({ page }) => {
    await freshIndex(page);
    test.skip(await isCoarse(page), 'En tàctil no hi ha barra lateral');
    await openSidebar(page);
    const wBefore = await page.locator('#scroll').evaluate(el => el.clientWidth);
    await page.locator('#sidebarToggle').click();
    await page.waitForTimeout(300); // animació CSS 0.18s
    const wAfter = await page.locator('#scroll').evaluate(el => el.clientWidth);
    await expect(page.locator('.body')).toHaveClass(/collapsed/);
    expect(wAfter).toBeGreaterThan(wBefore);
  });

  test('tornar a clicar obre la sidebar i encongeix el canvas', async ({ page }) => {
    await freshIndex(page);
    test.skip(await isCoarse(page), 'En tàctil no hi ha barra lateral');
    await openSidebar(page);
    await page.locator('#sidebarToggle').click();
    await page.waitForTimeout(300);
    const wCollapsed = await page.locator('#scroll').evaluate(el => el.clientWidth);
    await page.locator('#sidebarToggle').click();
    await page.waitForTimeout(300);
    const wOpen = await page.locator('#scroll').evaluate(el => el.clientWidth);
    await expect(page.locator('.body')).not.toHaveClass(/collapsed/);
    expect(wOpen).toBeLessThan(wCollapsed);
  });
});

// ─── Configuració (tàctil) ──────────────────────────────────────────────────
// El substitut de la barra lateral al mòbil: botó flotant + popup de tres pestanyes.

test.describe('Configuració (tàctil)', () => {
  test('arrenca tancada i el botó flotant l\'obre', async ({ page }) => {
    await freshIndex(page);
    test.skip(!(await isCoarse(page)), 'Amb ratolí hi ha la barra lateral');
    await expect(page.locator('#cfgwrap')).toBeHidden();
    await openCfgPopup(page);
    // TOTES les seccions han de ser DINS del popup, no a la barra. La llista es deriva del
    // DOM i no s'escriu a ma: amb ['regions','collections','onview'] clavat, afegir la
    // seccio de Favorits no va fer petar aquest test pero si el de les pestanyes.
    const dins = await page.evaluate(() => {
      const secs = [...document.querySelectorAll('#cfgbody section > div[id]')];
      return secs.length >= 3 && secs.every(d => document.getElementById('cfgbody').contains(d));
    });
    expect(dins).toBe(true);
  });

  test('les pestanyes canvien de secció, una a la vegada', async ({ page }) => {
    await freshIndex(page);
    test.skip(!(await isCoarse(page)), 'Amb ratolí hi ha la barra lateral');
    await openCfgPopup(page);
    // ⚠️ Els ids es llegeixen del DOM, EN ORDRE, i no s'escriuen a ma: les pestanyes es
    // generen de les seccions que hi ha (CFG_SECS), i amb la llista clavada el dia que
    // se n'hi va afegir una (Favorits, 14/11/2026) la pestanya 2 va deixar de ser la que
    // el test es pensava. Si n'hi ha una de nova, aixo segueix valent.
    const ids = await page.evaluate(() =>
      [...document.querySelectorAll('#cfgbody section > div[id]')].map(d => d.id));
    expect(ids.length).toBeGreaterThanOrEqual(3);
    await expect(page.locator('#cfgtabs .cfgtab')).toHaveCount(ids.length);
    for (let i = 0; i < ids.length; i++) {
      await page.locator('#cfgtabs .cfgtab').nth(i).click();
      await expect(page.locator('#' + ids[i])).toBeVisible();
      for (const altre of ids.filter((_, k) => k !== i)) {
        await expect(page.locator('#' + altre)).toBeHidden();
      }
    }
  });

  test('l\'alçada del popup no depèn de la pestanya', async ({ page }) => {
    await freshIndex(page);
    test.skip(!(await isCoarse(page)), 'Amb ratolí hi ha la barra lateral');
    await openCfgPopup(page);
    const altures = [];
    const nTabs = await page.locator('#cfgtabs .cfgtab').count();   // no 3 clavat: n'hi pot haver mes
    for (let i = 0; i < nTabs; i++) {
      await page.locator('#cfgtabs .cfgtab').nth(i).click();
      altures.push(await page.locator('.cfg').evaluate(el => Math.round(el.getBoundingClientRect().height)));
    }
    expect(new Set(altures).size, `alçades: ${altures.join(', ')}`).toBe(1);
  });

  test('la ✕ i el vel el tanquen', async ({ page }) => {
    await freshIndex(page);
    test.skip(!(await isCoarse(page)), 'Amb ratolí hi ha la barra lateral');
    await openCfgPopup(page);
    await page.locator('#cfgClose').click();
    await expect(page.locator('#cfgwrap')).toBeHidden();
    await openCfgPopup(page);
    await page.locator('#cfgscrim').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('#cfgwrap')).toBeHidden();
  });

  test('el botó flotant no tapa els anys de l\'eix', async ({ page }) => {
    await freshIndex(page);
    test.skip(!(await isCoarse(page)), 'Amb ratolí hi ha la barra lateral');
    await dismissRotateHint(page);
    const fab = await page.locator('#cfgBtn').boundingBox();
    const eix = await page.locator('.axis').boundingBox();
    expect(fab.y + fab.height, 'el botó ha de quedar per damunt de l\'eix').toBeLessThanOrEqual(eix.y + 1);
  });
});

// ─── Cerca i personatges ─────────────────────────────────────────────────────

test.describe('Cerca', () => {
  test('el canvas arranca buit', async ({ page }) => {
    await freshIndex(page);
    await expect(page.locator('#barsLayer .bar')).toHaveCount(0);
  });

  test('cercar mostra resultats de la BD local', async ({ page }) => {
    await freshIndex(page);
    await page.locator('#q').fill('Sòcra');
    await expect(page.locator('#results.open .row[data-add]')).toBeVisible({ timeout: 3000 });
  });

  test('afegir un personatge local fa aparèixer una barra', async ({ page }) => {
    await freshIndex(page);
    await addFirstPerson(page);
    await expect(page.locator('#barsLayer .bar')).toHaveCount(1);
  });

  test('la × esborra la cerca i tanca el desplegable', async ({ page }) => {
    await freshIndex(page);
    await page.locator('#q').fill('Sòcra');
    await expect(page.locator('#results.open')).toBeVisible();
    await page.locator('#qclear').click();
    await expect(page.locator('#q')).toHaveValue('');
    await expect(page.locator('#results.open')).toHaveCount(0);
  });
});

// ─── Fitxa de detall ─────────────────────────────────────────────────────────

test.describe('Fitxa de detall', () => {
  test('clicar una barra obre la fitxa', async ({ page }) => {
    await freshIndex(page);
    await addFirstPerson(page);
    await page.locator('#barsLayer .bar').first().click();
    await expect(page.locator('#detail.open')).toBeVisible();
  });

  test('la ✕ de la fitxa la tanca', async ({ page }) => {
    await freshIndex(page);
    await dismissRotateHint(page);   // l'avís de girar tapa la ✕ del bottom-sheet
    await addFirstPerson(page);
    await page.locator('#barsLayer .bar').first().click();
    await expect(page.locator('#detail.open')).toBeVisible();
    await page.locator('#closeDetail').click();
    await expect(page.locator('#detail.open')).toHaveCount(0);
  });

  test('la fitxa conté nom i dates del personatge', async ({ page }) => {
    await freshIndex(page);
    await page.locator('#q').fill('Aristò');
    await expect(page.locator('#results.open .row[data-add]')).toBeVisible({ timeout: 3000 });
    await page.locator('#results .row[data-add]').first().click();
    await page.locator('#barsLayer .bar').first().click();
    const detail = page.locator('#detail.open');
    await expect(detail).toContainText('Aristòtil');
    await expect(detail).toContainText('384');
  });
});

// ─── Col·leccions ────────────────────────────────────────────────────────────

test.describe('Col·leccions', () => {
  test('activar una col·lecció afegeix barres al canvas', async ({ page }) => {
    await freshIndex(page);
    // Intercepta Wikidata per no dependre de xarxa
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await openCollectionsSection(page);   // sidebar + secció de l'acordió
    const btn = page.locator('[data-col="eticauned"]');
    await expect(btn).toBeVisible();
    await btn.click();
    // Membres locals (Sòcrates, Plató, Aristòtil, Kant…) apareixen sense Wikidata
    await expect(page.locator('#barsLayer .bar').first()).toBeVisible({ timeout: 5000 });
    await expect(btn).toHaveClass(/on/);
  });

  test('desactivar la col·lecció buida el canvas', async ({ page }) => {
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await openCollectionsSection(page);
    const btn = page.locator('[data-col="eticauned"]');
    await btn.click();
    await expect(page.locator('#barsLayer .bar').first()).toBeVisible({ timeout: 5000 });
    await btn.click();
    await expect(page.locator('#barsLayer .bar')).toHaveCount(0, { timeout: 3000 });
    await expect(btn).not.toHaveClass(/on/);
  });
});

// ─── Col·leccions pròpies (les que crea l'usuari) ───────────────────────────
// Aquesta part no tenia cap test: es va publicar el 27/09/2026 despres de tres setmanes en
// una branca que el CI no mirava. Els selectors son els de debo, compro­vats al navegador.
//   panell:  [data-newcol] · #newcolin (Enter o [data-newcolok] la crea i n'obre la fitxa)
//   fitxa:   [data-act="addopen"] obre el cercador #collq · [data-addq=QID] afegeix · [data-act="addview"]
//            [data-col="myN"] · [data-collopt="myN"] (obre la fitxa)
//   fitxa:   #collname (nom) · .collrm[data-q=QID] (treu un membre) · [data-act="del"]
//   desades: localStorage['historiabasica.mycolls'] = [{id,name,vis,wds}]
const MYCOLL = 'historiabasica.mycolls';

async function mevesDesades(page) {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '[]'), MYCOLL);
}

// Obre el formulari i crea una col·leccio. En crear-la s'obre la seva fitxa (20/11/2026): `inclou` hi
// prem la drecera «Afegeix els N de la vista» (abans era una casella al formulari). Després la tanca i
// torna a obrir la secció de col·leccions, que és on els tests continuen.
async function creaColleccio(page, nom, inclou = false) {
  await page.locator('[data-newcol]').click();
  const inp = page.locator('#newcolin');
  await expect(inp).toBeVisible();
  await inp.fill(nom);
  await inp.press('Enter');
  if (!nom.trim()) return;                                  // sense nom no es crea: no hi ha fitxa
  await expect(page.locator('#detail.open #collname')).toBeVisible();
  if (inclou) await page.locator('#detail [data-act="addview"]').click();
  await page.locator('#closeDetail').click();
  await openCollectionsSection(page);
}

test.describe('Col·leccions pròpies', () => {
  test('se\'n pot crear una encara que la vista sigui buida', async ({ page }) => {
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await openCollectionsSection(page);
    await expect(page.locator('#barsLayer .bar')).toHaveCount(0);   // vista buida a proposit
    await creaColleccio(page, 'Buida de prova');

    const btn = page.locator('[data-col^="my"]');
    await expect(btn).toHaveCount(1);
    await expect(btn.locator('.cname')).toHaveText('Buida de prova');
    await expect(btn.locator('.cnt')).toHaveText('0');
    expect(await mevesDesades(page)).toHaveLength(1);
  });

  test('sense nom no se\'n desa cap', async ({ page }) => {
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await openCollectionsSection(page);
    await creaColleccio(page, '   ');   // nomes espais

    await expect(page.locator('[data-col^="my"]')).toHaveCount(0);
    expect(await mevesDesades(page)).toHaveLength(0);
  });

  test('la drecera «afegeix els de la vista» hi posa els que hi ha', async ({ page }) => {
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await addFirstPerson(page);
    await expect(page.locator('#barsLayer .bar')).toHaveCount(1);
    await openCollectionsSection(page);
    await creaColleccio(page, 'Amb la vista', true);

    await expect(page.locator('[data-col^="my"] .cnt')).toHaveText('1');
    const desades = await mevesDesades(page);
    expect(desades[0].wds).toHaveLength(1);
  });

  test('el cercador de la fitxa hi afegeix gent i es queda obert', async ({ page }) => {
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"results":{"bindings":[]}}', contentType: 'application/json' }));
    await openCollectionsSection(page);
    await page.locator('[data-newcol]').click();
    await page.locator('#newcolin').fill('Amb cercador');
    await page.locator('#newcolin').press('Enter');
    await page.locator('#detail.open [data-act="addopen"]').click();
    const camp = page.locator('#collq');
    await expect(camp).toBeFocused();
    await camp.pressSequentially('Plat');                     // Plató és a la BD local
    const fila = page.locator('#collres [data-addq]').first();
    await fila.click();
    await expect(page.locator('#detail .collrm')).toHaveCount(1);
    await expect(camp).toHaveValue('');                       // la cerca es buida per afegir el següent
    await expect(page.locator('#collres [data-addq]')).toHaveCount(0);
    await expect(camp).toBeFocused();                         // el camp no s'ha refet (al mòbil, el teclat)
    expect((await mevesDesades(page))[0].wds).toHaveLength(1);
  });

  test('sobreviu a una recàrrega', async ({ page }) => {
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await openCollectionsSection(page);
    await creaColleccio(page, 'Persistent');
    await expect(page.locator('[data-col^="my"]')).toHaveCount(1);

    await page.reload();
    await openCollectionsSection(page);
    await expect(page.locator('[data-col^="my"] .cname')).toHaveText('Persistent');
  });

  test('canviar-li el nom des de la fitxa es desa', async ({ page }) => {
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await openCollectionsSection(page);
    await creaColleccio(page, 'Nom vell');
    await page.locator('[data-collopt^="my"]').click();

    // Es teclega de debo en comptes de fer fill(): el nom d'una colleccio que JA existeix no es
    // desa a cada lletra sino amb el `change` en sortir del camp (Enter fa blur). El `change`
    // nomes salta si el camp esta marcat com a brut, cosa que assignar-li el valor no fa.
    const camp = page.locator('#collname');
    await expect(camp).toBeVisible();
    await camp.selectText();
    await camp.pressSequentially('Nom nou');
    await camp.press('Enter');
    await page.locator('#closeDetail').click();
    await openCollectionsSection(page);   // al mobil, obrir la fitxa ha tancat el popup

    await expect(page.locator('[data-col^="my"] .cname')).toHaveText('Nom nou');
    const desades = await mevesDesades(page);
    expect(desades[0].name).toBe('Nom nou');
  });

  test('treure un membre des de la fitxa baixa el compte', async ({ page }) => {
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await addFirstPerson(page);
    await openCollectionsSection(page);
    await creaColleccio(page, 'Per buidar', true);
    await expect(page.locator('[data-col^="my"] .cnt')).toHaveText('1');

    await page.locator('[data-collopt^="my"]').click();
    await expect(page.locator('#detail.open .collrm')).toHaveCount(1);
    await page.locator('#detail.open .collrm').first().click();
    await page.locator('#closeDetail').click();
    await openCollectionsSection(page);   // al mobil, obrir la fitxa ha tancat el popup

    await expect(page.locator('[data-col^="my"] .cnt')).toHaveText('0');
  });

  test('esborrar-la la treu del panell i de les desades', async ({ page }) => {
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await openCollectionsSection(page);
    await creaColleccio(page, 'Per esborrar');
    await expect(page.locator('[data-col^="my"]')).toHaveCount(1);

    await page.locator('[data-collopt^="my"]').click();
    await page.locator('#detail.open [data-act="del"]').click();

    await expect(page.locator('[data-col^="my"]')).toHaveCount(0);
    expect(await mevesDesades(page)).toHaveLength(0);
  });

  // Hauria d'atrapat el bug del teclat del mobil (27/09/2026): el camp del nom es tornava a
  // crear a cada render(), i al mobil obrir el teclat canvia el viewport → resize →
  // scheduleSettle() → render() → innerHTML nou → l'element enfocat mor i el teclat es
  // tanca. Des del portatil no es veia: nomes es notava amb un teclat de debo pel mig.
  // El resize es dispara a ma perque cap dels tres viewports del CI en te, de teclat.
  test('el camp del nom aguanta el focus si el viewport canvia', async ({ page }) => {
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await openCollectionsSection(page);
    await page.locator('[data-newcol]').click();
    await expect(page.locator('#newcolin')).toBeFocused();

    await page.locator('#newcolin').pressSequentially('A mig escriure');
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await page.waitForTimeout(400);   // scheduleSettle: ara, al frame seguent i als 180ms

    await expect(page.locator('#newcolin')).toBeFocused();
    await expect(page.locator('#newcolin')).toHaveValue('A mig escriure');
  });

  test('activar-la pinta les seves barres', async ({ page }) => {
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await addFirstPerson(page);
    await openCollectionsSection(page);
    await creaColleccio(page, 'Per activar', true);

    // Es treu qui hi ha a la vista i s'activa la col·leccio: ha de tornar a sortir
    await closeCfgPopup(page);   // el #reset viu a la topbar, que al mobil queda sota el scrim
    await page.locator('#reset').click();
    await expect(page.locator('#barsLayer .bar')).toHaveCount(0);
    await openCollectionsSection(page);
    const btn = page.locator('[data-col^="my"]');
    await btn.click();
    await expect(page.locator('#barsLayer .bar')).toHaveCount(1, { timeout: 5000 });
    await expect(btn).toHaveClass(/on/);
  });
});

// ─── Barra lateral: seccions plegables i comptadors ─────────────────────────
// Nomes amb ratolí: al mobil les seccions son pestanyes del popup i els titols s'amaguen.

test.describe('Barra lateral: seccions plegables', () => {
  test('plegar amaga el cos, es recorda en recarregar, i el comptador segueix visible', async ({ page }) => {
    await freshIndex(page);
    test.skip(await isCoarse(page), 'Al mobil les seccions son pestanyes');
    await openSidebar(page);
    const titol = page.locator('.sidebar h3.sech[data-sec="collections"]');
    await expect(titol).toContainText('(0)');                  // cap col·leccio activada
    await expect(page.locator('#collections')).toBeVisible();

    await titol.click();
    await expect(page.locator('#collections')).toBeHidden();
    await expect(titol).toHaveAttribute('aria-expanded', 'false');
    await expect(titol).toContainText('(0)');                  // el titol i el comptador es queden

    await page.reload();
    await openSidebar(page);
    await expect(page.locator('#collections')).toBeHidden();   // recordat
    await page.locator('.sidebar h3.sech[data-sec="collections"]').click();
    await expect(page.locator('#collections')).toBeVisible();
  });

  test('el comptador de «A la vista» puja en afegir algu', async ({ page }) => {
    await freshIndex(page);
    test.skip(await isCoarse(page), 'Al mobil les seccions son pestanyes');
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await openSidebar(page);
    const titol = page.locator('.sidebar h3.sech[data-sec="onview"]');
    await expect(titol).toContainText('(0)');
    await addFirstPerson(page);
    await expect(titol).toContainText('(1)');
  });
});

// ─── Persistència d'estat ────────────────────────────────────────────────────

test.describe('Persistència', () => {
  test('un personatge afegit es recupera en recarregar', async ({ page }) => {
    await freshIndex(page);
    await addFirstPerson(page);
    await page.reload();
    await expect(page.locator('#barsLayer .bar')).toHaveCount(1);
  });
});

// ─── Mode ?person=QID ────────────────────────────────────────────────────────

test.describe('Mode personatge (?person=QID)', () => {
  test('la personbar apareix amb el nom i les dades', async ({ page }) => {
    await goPersonMode(page);
    await expect(page.locator('#personbar.on')).toBeVisible();
    await expect(page.locator('#personbar')).toContainText('Aristòtil');
  });

  test('la ✕ treu ?person= de la URL i amaga la personbar', async ({ page }) => {
    await goPersonMode(page);
    await page.locator('#personbar .pback').click();
    await expect(page).not.toHaveURL(/person=/);
    await expect(page.locator('#personbar.on')).toHaveCount(0);
  });

  test('la ✕ restaura les col·leccions actives prèvies', async ({ page }) => {
    // La col·lecció s'activa per la INTERFÍCIE, no injectant localStorage: en navegar,
    // el `beforeunload` fa `saveNow()` amb l'estat EN MEMÒRIA i sobreescriuria qualsevol
    // cosa que haguéssim escrit a mà a localStorage.
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await openCollectionsSection(page);   // sota 900px: sidebar plegada + acordió tancat
    await page.locator('[data-col="eticauned"]').click();
    await expect(page.locator('[data-col="eticauned"].on')).toBeVisible();
    // Entra en mode personatge
    await page.evaluate((q) => {
      localStorage.setItem('hb_view_person', JSON.stringify({
        qid: q, name: 'Aristòtil', birth: -384, death: -322, img: null, desc: 'filòsof grec'
      }));
    }, 'Q868');
    await page.goto('/index.html?person=Q868');
    // Surt del mode
    await page.locator('#personbar .pback').click();
    // La col·lecció ha de quedar activada. S'afirma sobre la CLASSE i no sobre la
    // visibilitat: al mòbil l'acordió de la sidebar torna a «A la vista» en recarregar,
    // així que el botó és correctament `.on` però queda dins d'una secció tancada.
    await expect(page.locator('[data-col="eticauned"]')).toHaveClass(/on/, { timeout: 3000 });
  });

  test('QID invàlid no trenca la pàgina', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/index.html?person=invalid-qid');
    await expect(page.locator('#scroll')).toBeAttached();
    expect(errors).toHaveLength(0);
  });

  // Hauria d'haver atrapat el bug del TDZ (#49): si l'script peta durant el boot, no apareix
  // cap barra. La dada ve del localStorage (img:null), no de Wikidata, així que no cal mock.
  test('el personatge apareix com a barra al canvas', async ({ page }) => {
    await goPersonMode(page);
    await expect(page.locator('#barsLayer .bar').first()).toBeVisible({ timeout: 5000 });
  });

  // Hauria d'haver atrapat el bug del display:none (#51): en portrait (<=430px) la regla
  // @media amagava .personbar .pimg, que ara fa 26x26px en lloc de desaparèixer.
  // Corre als tres viewports: portrait és el cas crític, els altres passen igualment.
  test('la foto de la personbar no és oculta per cap media query', async ({ page }) => {
    await goPersonMode(page);
    await expect(page.locator('#personbar.on')).toBeVisible();
    const display = await page.locator('#personbar .pimg').evaluate(
      el => window.getComputedStyle(el).display
    );
    expect(display).not.toBe('none');
  });
});

// ─── Mòbil: portrait ─────────────────────────────────────────────────────────

test.describe('Mòbil portrait', () => {
  test('surt el popup de girar el telèfon', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-portrait', 'Només mobile-portrait');
    await freshIndex(page);
    await expect(page.locator('#portraitWall.on')).toBeVisible({ timeout: 2000 });
  });

  test('la ✕ del popup el tanca i no torna a sortir', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-portrait', 'Només mobile-portrait');
    await freshIndex(page);
    await expect(page.locator('#portraitWall.on')).toBeVisible();
    await page.locator('#rotateDismiss').click();
    await expect(page.locator('#portraitWall.on')).toHaveCount(0);
  });

  test('la topbar és compacta (≤50px)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-portrait', 'Només mobile-portrait');
    await page.goto(INDEX);
    const h = await page.locator('.topbar').evaluate(el => el.getBoundingClientRect().height);
    expect(h).toBeLessThanOrEqual(50);
  });
});

// ─── Mòbil: cap ⋮ a les barres ──────────────────────────────────────────────

test.describe('Mòbil: botó ⋮', () => {
  test('el ⋮ no és visible en cap barra en tàctil', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'desktop', 'Només mòbil');
    await freshIndex(page);
    await addFirstPerson(page);
    // En tàctil el ⋮ ha de tenir display:none (regla CSS amb !important)
    const visible = await page.locator('#barsLayer .bar .menu').evaluate(
      el => window.getComputedStyle(el).display
    );
    expect(visible).toBe('none');
  });
});

// ─── Mòbil: fitxa com a bottom-sheet ────────────────────────────────────────

test.describe('Mòbil: bottom-sheet', () => {
  test('la fitxa puja des de baix en obrir-se', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'desktop', 'Només mòbil');
    await freshIndex(page);
    await addFirstPerson(page);
    await page.locator('#barsLayer .bar').first().click();
    const detail = page.locator('#detail.open');
    await expect(detail).toBeVisible();
    const box = await detail.boundingBox();
    const viewport = page.viewportSize();
    // La fitxa ha de tenir el seu costat inferior prop del final de la pantalla
    expect(box.y + box.height).toBeGreaterThan(viewport.height * 0.7);
  });
});

// ─── Abans o després? ────────────────────────────────────────────────────────
// Per poder fallar (o encertar) a posta cal saber la resposta ABANS de girar la carta. El hook
// __AD exposa el pool del dia, i en un dia cada persona hi surt un sol cop: el nom n'és la clau.

async function respostaBona(page) {
  return page.evaluate(() => {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    const avui = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    const perNom = {}; window.__AD.pool(avui).forEach(it => { perNom[it.name] = it; });
    const ref = perNom[document.querySelector('.cards2 .itemcard.ref .nm').textContent];
    const cand = perNom[document.querySelector('#candslot .nm').textContent];
    return cand.year < ref.year ? 'abans' : 'despres';
  });
}
async function obreAbansDespres(page) {
  await page.goto(JOC);
  await page.evaluate(() => localStorage.clear());
  await page.goto(JOC + '#/abansdespres');
  await dismissRotateHint(page);
  await expect(page.locator('.glives .heart')).toHaveCount(2);
  await expect(page.locator('.glives .heart.empty')).toHaveCount(0);
}
const contraria = a => (a === 'abans' ? 'despres' : 'abans');

test.describe('Abans o després?', () => {
  test('el comodí mostra la resposta, la pinta de verd i no suma punt', async ({ page }) => {
    await obreAbansDespres(page);
    const bona = await respostaBona(page);
    await page.locator('[data-x="skip"]').click();
    await expect(page.locator('#candslot .yr')).not.toContainText('?');          // carta girada
    await expect(page.locator(`.choice[data-a="${bona}"]`)).toHaveClass(/answer/); // el bo, en verd
    await expect(page.locator('#scoren .v')).toHaveText('0');
    await expect(page.locator('[data-x="skip"]')).toBeDisabled();                // un cop per partida
  });

  test('un error buida un cor i el joc segueix; el segon l’acaba', async ({ page }) => {
    await obreAbansDespres(page);
    await page.locator(`.choice[data-a="${contraria(await respostaBona(page))}"]`).click();
    await expect(page.locator('.glives .heart.empty')).toHaveCount(1);
    // queda un cor: torna una pregunta nova en lloc de la pantalla final
    await expect(page.locator('.choice').first()).toBeEnabled({ timeout: 5000 });
    await expect(page.locator('.gameover')).toHaveCount(0);

    await page.locator(`.choice[data-a="${contraria(await respostaBona(page))}"]`).click();
    await expect(page.locator('#app .gameover')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('.jres')).toBeVisible();   // marc nou: el resultat surt sol en un popup en acabar
  });

  test('la descripció de la carta de la pregunta surt amb els anys tapats', async ({ page }) => {
    await obreAbansDespres(page);
    const t = await page.evaluate(() => window.__AD.tapa(
      'Rei d’Anglaterra de 1189 a 1199, mort als 41 anys. Segle XII, segles XV i XVI, s. IV. Felip II i Lluís XIV no.'));
    expect(t).toBe('Rei d’Anglaterra de ···· a ····, mort als ···· anys. Segle ···, segles ···, s. ···. Felip II i Lluís XIV no.');
    // i el nom de la carta de referència obre el globus, que es tanca amb la ✕. (Una persona de la
    // BD no té descripció: si el dia la posa de referència, aquesta part no s'hi pot provar.)
    const nom = page.locator('.cards2 .itemcard.ref .nm[data-desc]');
    if (await nom.count()) {
      await nom.click();
      await expect(page.locator('.descpop')).toBeVisible();
      await page.locator('.descpop .descx').click();
      await expect(page.locator('.descpop')).toHaveCount(0);
    }
  });

  test('fletxa amunt = comodí, i lliscar la carta respon', async ({ page }) => {
    await obreAbansDespres(page);
    const barra = page.locator('.gprog > i');
    await expect(barra).toHaveAttribute('style', /width:\s*0%/);

    await page.keyboard.press('ArrowUp');
    await expect(page.locator('[data-x="skip"]')).toBeDisabled();
    await expect(page.locator('.choice.answer')).toHaveCount(1);
    await expect(barra).toHaveAttribute('style', /width:\s*5%/);

    // Arrossegar la carta cap a l'esquerra = «Abans». Pointer Events: el ratolí val igual que el dit.
    await expect(page.locator('.choice').first()).toBeEnabled({ timeout: 5000 });
    const caixa = await page.locator('#candslot .itemcard').boundingBox();
    const x = caixa.x + caixa.width / 2, y = caixa.y + caixa.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 60, y, { steps: 4 });
    await page.mouse.move(x - 140, y, { steps: 4 });
    await page.mouse.up();
    await expect(page.locator('.choice').first()).toBeDisabled();
    await expect(barra).toHaveAttribute('style', /width:\s*10%/);
  });
});

// ─── Contemporanis: dies clavats ─────────────────────────────────────────────
// El calendari (liveops.js, llista `con`: data → algu que ha de sortir si o si) s'exposa al hook de
// depuracio, aixi que el test NO depen de qui hi hagi clavat: recorre el que hi ha. pin(ds) ja tria
// l'entrada que toca a la regio del test (la d'una altra regio no hi compta).
// Es compara per QID i no per nom, perque si l'homenatjat ja es a la nostra BD la ronda
// fa servir la seva entitat de la BD, amb el nom de la BD i no el del calendari.

// Gent fixada (liveops fase 3, 8/12/2026): fins a 10 al Contemporanis, 5 a l'Ordena i a l'Abans o després, 9 al
// Bingo. El test s'inventa un dia (no toca liveops.js): hi posa gent de la BD i dos impossibles (mateixos anys, dates
// dubtoses), i mira que el joc NO peti, que tots els bons hi surtin i que el diagnòstic (.tema) quadri.
test.describe('Gent fixada', () => {
  test('cada joc hi posa els fixats i, si no hi caben, en descarta els mínims sense petar', async ({ page }) => {
    await page.goto(JOC);
    const r = await page.evaluate(() => {
      const ds = '2031-06-15';   // lluny: cap dia real
      const P = HB_DATA.PEOPLE.filter(p => p.wd && !p.approx && typeof p.birth === 'number' && typeof p.death === 'number');
      const ent = p => ({ dia: ds, qid: p.wd, name: p.name, by: p.birth, dy: p.death });
      const dolents = [{ dia: ds, qid: 'Q990001', name: 'X', by: 1700, dy: 1750 }, { dia: ds, qid: 'Q990002', name: 'Y', by: 1700, dy: 1750 },
                       { dia: ds, qid: 'Q990003', name: 'Z', by: 1700, dy: 1750 }];
      const out = {};
      LIVEOPS.con = (LIVEOPS.con || []).concat(P.slice(0, 10).map(ent));
      const rc = window.__CON.round(ds), qc = rc ? rc.flatMap(p => [p.a, p.b]).map(b => b.crono && b.crono.qid) : [];
      out.con = { ok: !!rc, tema: rc && rc.tema, falten: P.slice(0, 10).filter(p => !qc.includes(p.wd)).length };
      const lluny = P.filter(p => p.birth > 1850);   // lluny dels 1700–1750 dels dolents
      LIVEOPS.ord = lluny.slice(0, 2).map(ent).concat(dolents);
      const ro = window.__ORD.five(ds);
      out.ord = { ok: !!ro && ro.length === 5, tema: ro && ro.tema };
      LIVEOPS.ad = P.slice(30, 35).map(ent);
      const ra = window.__AD.sim(ds), nA = ra.tema.posats.length, qa = LIVEOPS.ad.map(e => e.qid);
      out.ad = { n: nA, primers: ra.slice(0, nA).every(c => qa.includes(c.wd)) };
      LIVEOPS.bin = P.filter(p => p.tags && p.tags.length).slice(0, 5).map(ent);
      const rb = window.__BINGO.gen(ds), qb = LIVEOPS.bin.map(e => e.qid);
      out.bin = { ok: !!rb, n: rb ? rb.tema.posats.length : 0, primers: !!rb && rb.deck.slice(0, rb.tema.posats.length).every(d => qb.includes(d.p.wd)) };
      return out;
    });
    expect(r.con.ok, 'el Contemporanis amb 10 fixats no ha fet ronda').toBe(true);
    expect(r.con.falten, 'algun fixat del Contemporanis no hi surt').toBe(0);
    expect(r.con.tema.descartats).toEqual([]);
    expect(r.ord.ok, "l'Ordena amb fixats impossibles ha petat").toBe(true);
    expect(r.ord.tema.posats.length, "a l'Ordena hi caben els 2 bons i 2 dels 3 iguals").toBe(4);
    expect(r.ord.tema.descartats.map(d => d.motiu)).toEqual(['xoca']);
    expect(r.ad.n, "a l'Abans o després hi han de cabre gairebé tots").toBeGreaterThanOrEqual(4);
    expect(r.ad.primers, "a l'Abans o després els fixats són les primeres cartes").toBe(true);
    expect(r.bin.ok, 'el Bingo amb fixats ha petat').toBe(true);
    expect(r.bin.n, 'al Bingo no hi ha entrat cap fixat').toBeGreaterThan(0);
    expect(r.bin.primers, 'al Bingo els fixats surten primer a la baralla').toBe(true);
  });

  test("Contemporanis amb eix: les 5 parelles van contra l'eix, encara que tingui data dubtosa", async ({ page }) => {
    await page.goto(JOC);
    const r = await page.evaluate(() => {
      const ds = '2031-06-16';   // lluny: cap dia real
      const E = HB_DATA.PEOPLE.find(p => p.wd && p.approx && typeof p.birth === 'number' && typeof p.death === 'number');
      const P = HB_DATA.PEOPLE.filter(p => p.wd && !p.approx && typeof p.birth === 'number' && typeof p.death === 'number'
        && Math.min(p.death, E.death) - Math.max(p.birth, E.birth) !== 0);
      // 3 a prop de l'eix (on el marge de 60 anys les hauria excloses) i l'algoritme n'omple 2
      const prop = P.filter(p => Math.abs(p.birth - E.birth) < 120 && p.wd !== E.wd).slice(0, 3);
      LIVEOPS.con = [{ dia: ds, qid: E.wd, name: E.name, by: E.birth, dy: E.death, approx: E.approx, eix: 1 }]
        .concat(prop.map(p => ({ dia: ds, qid: p.wd, name: p.name, by: p.birth, dy: p.death })));
      const ro = window.__CON.round(ds);
      return { n: prop.length, ok: !!ro && ro.length === 5, totsEix: !!ro && ro.every(p => p.a.crono && p.a.crono.qid === E.wd),
               posats: ro && ro.tema.posats.length, eix: ro && ro.tema.eix, nom: E.name };
    });
    expect(r.n, 'la BD no té prou gent a prop de l\'eix per provar-ho').toBe(3);
    expect(r.ok, 'el Contemporanis amb eix no ha fet ronda').toBe(true);
    expect(r.totsEix, "alguna parella no porta l'eix a l'esquerra").toBe(true);
    expect(r.posats, "l'eix i els 3 fixats hi han de ser tots").toBe(4);
    expect(r.eix).toBe(r.nom);
  });
});

test.describe('Contemporanis: dies clavats', () => {
  test('cada dia clavat porta el seu homenatjat a la ronda', async ({ page }) => {
    await page.goto(JOC);
    const dies = await page.evaluate(() => [...new Set((window.__CON && window.__CON.dies()) || [])]);
    test.skip(dies.length === 0, 'no hi ha cap dia clavat al calendari');

    for (const d of dies) {
      const r = await page.evaluate((ds) => {
        const pin = window.__CON.pin(ds), ronda = window.__CON.round(ds);
        return { qid: pin && pin.qid, qids: ronda ? ronda.flatMap(p => [p.a, p.b]).map(b => (b.crono && b.crono.qid) || null) : null };
      }, d);
      if (!r.qid) continue;   // nomes d'una altra regio: aquest dia, aqui, va com sempre
      expect(r.qids, `la ronda del ${d} no s'ha pogut construir`).not.toBeNull();
      expect(r.qids, `el dia clavat ${d} no porta ${r.qid}`).toContain(r.qid);
    }
  });

  test('un dia sense clavar no canvia, i la ronda és determinista', async ({ page }) => {
    await page.goto(JOC);
    const r = await page.evaluate(() => {
      // el primer dia sense ningú clavat a partir del 2031 (abans era el 25/12/2026 a mà, i es va clavar per Nadal)
      const dies = window.__CON.dies(); let d = new Date(Date.UTC(2031, 0, 1)), lliure;
      while (dies.includes(lliure = d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() + 1);
      const key = x => x.map(p => p.a.name + '|' + p.b.name).join('//');
      const a = window.__CON.round(lliure), b = window.__CON.round(lliure);
      return { hiEs: window.__CON.dies().includes(lliure), a: a && key(a), b: b && key(b) };
    });
    expect(r.hiEs, 'tria un dia que no sigui al calendari per a aquest test').toBe(false);
    expect(r.a).not.toBeNull();
    expect(r.a).toBe(r.b);
  });
});

// ─── Integració joc → index ──────────────────────────────────────────────────

// ── Bingo ───────────────────────────────────────────────────────────────────
// El cartró i la baralla surten del dia i de la regió: el test en treu la solució amb el mateix
// generador (window.__BINGO.gen) i juga com ho faria algú que se la sap.
async function obreBingo(page, lang) {
  await page.goto(JOC);
  await page.evaluate(() => localStorage.clear());
  await page.goto(JOC + (lang ? '?lang=' + lang : '') + '#/bingo');
  await dismissRotateHint(page);
  await expect(page.locator('.game.bin .binboard .bcell').first()).toBeVisible();
}
const baralla = page => page.evaluate(() => window.__BINGO.gen().deck.map(d => d.p.id).join(','));

test.describe('Bingo', () => {
  test('es juga fins al final: bingo, popup de resultat i queda desat', async ({ page }) => {
    test.setTimeout(60_000);
    await obreBingo(page);
    const G = await page.evaluate(() => { const g = window.__BINGO.gen(); return { n: g.cells.length, sol: g.sol, primer: g.deck[0].p.curt || g.deck[0].p.name }; });   // a la franja surt el nom curt (db.js `curt`) si en té
    await expect(page.locator('.binboard .bcell')).toHaveCount(G.n);
    await expect(page.locator('.binhead .nm')).toHaveText(G.primer);   // el generador del test és el del joc
    const ultim = Math.max(...G.sol);
    for (let pos = 0; pos <= ultim; pos++) {
      const ci = G.sol.indexOf(pos);
      const abans = await page.locator('.binn').textContent();
      if (ci >= 0) await page.locator(`.binboard .bcell[data-c="${ci}"]`).click();
      else await page.locator('.binskip').click();
      if (pos < ultim) {
        await expect(page.locator('.binn')).not.toHaveText(abans);
        await page.waitForTimeout(320);   // el joc es bloqueja 280ms després de cada jugada (doble toc)
      }
    }
    await expect(page.locator('.jres')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('.game.bin.fi .binpunts')).toHaveText(`${G.n}/${G.n}`);
    const desat = await page.evaluate(() => JSON.parse(localStorage.getItem('hb_bin_daily')));
    expect(desat.placed.every(x => x >= 0)).toBe(true);
    expect(await page.evaluate(() => localStorage.getItem('hb_bin_prog'))).toBeNull();
    // Tornar-hi el mateix dia: el cartró acabat, sense popup.
    await page.reload();
    await expect(page.locator('.game.bin.fi .binpunts')).toHaveText(`${G.n}/${G.n}`);
    await expect(page.locator('.jres')).toHaveCount(0);
  });

  test('canviar d’idioma a mitja partida no canvia el cartró ni perd el que hi has posat', async ({ page }) => {
    await obreBingo(page, 'ca');
    const ca = await baralla(page);
    const reg = await page.evaluate(() => JSON.parse(localStorage.getItem('hb_bin_prog')).reg);   // desat ja en començar
    expect(reg).toBe('cat');
    const inici = await page.locator('.binn').textContent();
    await page.locator('.binskip').click();
    await expect(page.locator('.binn')).not.toHaveText(inici);
    const queden = await page.locator('.binn').textContent();
    await page.goto(JOC + '?lang=es#/bingo');
    await dismissRotateHint(page);
    await expect(page.locator('.binn')).toHaveText(queden);
    expect(await baralla(page)).toBe(ca);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('hb_bin_prog')).reg)).toBe('cat');
  });
});

// Els avisos (LIVEOPS.avisos, liveops.js) no surten mai als tests (navigator.webdriver) si no es forcen amb ?avis=<id>.
// 'bingo' és el primer avís que hi va haver (ja caducat): forçat, surt igualment, que és com el previsualitza el dashboard.
test('avís: amb ?avis=bingo surt a la portada i el botó porta al joc', async ({ page }) => {
  await page.goto(JOC);
  await expect(page.locator('.jpop.javis')).toHaveCount(0);
  await page.goto(JOC + '?avis=bingo');
  await dismissRotateHint(page);
  await expect(page.locator('.jpop.javis')).toBeVisible();
  await page.locator('.javis [data-x="ves"]').click();
  await expect(page).toHaveURL(/#\/bingo$/);
  await expect(page.locator('.jpop')).toHaveCount(0);
});

test.describe('Integració joc → index', () => {
  test('hb_view_person escrit des del joc es llegeix a l\'index', async ({ page }) => {
    await page.goto(JOC);
    await page.evaluate(() => {
      localStorage.setItem('hb_view_person', JSON.stringify({
        qid: 'Q868', name: 'Aristòtil', birth: -384, death: -322,
        img: null, desc: 'filòsof grec'
      }));
    });
    await page.goto('/index.html?person=Q868');
    await expect(page.locator('#personbar.on')).toBeVisible();
    await expect(page.locator('#personbar')).toContainText('Aristòtil');
  });

  test('l\'estat de l\'index sobreviu el viatge joc → index → ✕', async ({ page }) => {
    // Prepara un estat a l'index activant la col·lecció per la interfície (vegeu la nota
    // del test anterior: injectar localStorage no serveix, el `beforeunload` el sobreescriu).
    await freshIndex(page);
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"entities":{}}', contentType: 'application/json' }));
    await openCollectionsSection(page);   // sota 900px: sidebar plegada + acordió tancat
    await page.locator('[data-col="eticauned"]').click();
    await expect(page.locator('[data-col="eticauned"].on')).toBeVisible();
    // El joc escriu el personatge del dia i navega
    await page.goto(JOC);
    await page.evaluate(() => {
      localStorage.setItem('hb_view_person', JSON.stringify({
        qid: 'Q868', name: 'Aristòtil', birth: -384, death: -322, img: null, desc: ''
      }));
    });
    await page.goto('/index.html?person=Q868');
    // Surt del mode personatge
    await page.locator('#personbar .pback').click();
    // La col·lecció ha de seguir activa (classe, no visibilitat: vegeu el test de dalt)
    await expect(page.locator('[data-col="eticauned"]')).toHaveClass(/on/, { timeout: 3000 });
  });
});

// ─── Guia de benvinguda ─────────────────────────────────────────────────────
// Només escriptori (al mòbil encara no surt). Recorre els sis passos amb les fletxes, comprova
// que el pas 1 posa Shakespeare si no n'hi ha cap i que la X la deixa marcada com a vista.
test('Guia: sis passos amb fletxes i la X la tanca per sempre', async ({ page }) => {
  await page.goto(INDEX + '?guia');
  test.skip(await isCoarse(page), 'la guia encara és només per a escriptori');
  const g = page.locator('.guia.on');
  await expect(g).toBeVisible({ timeout: 5000 });
  await expect(g.locator('h4')).not.toHaveText('');
  await expect(g.locator('.gprev')).toBeDisabled();
  for (let i = 1; i <= 5; i++) {
    await g.locator('.gnext').click();
    await expect(g.locator('.gdots span').nth(i)).toHaveClass(/on/);
    // pas 2: la fletxa del pas 1 hi ha posat Shakespeare; pas 3: la línia es buida per a les col·leccions
    if (i === 2) await expect(page.locator('.bar[data-id="shakespeare"]')).toHaveCount(1);
    if (i === 3) await expect(page.locator('.bar[data-id="shakespeare"]')).toHaveCount(0);
  }
  await expect(g.locator('.gnext')).toHaveCount(0);       // l'últim pas: enrere i «Finalitza»
  await g.locator('.gfi').click();                         // fa el mateix que la X
  await expect(page.locator('.guia.on')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('historiabasica.guia'))).toBe('vista');
});

// La guia queda PENDENT fins que s'obre de debò (11/12/2026): una primera visita que entra per un enllaç de
// col·lecció no la mostra, però la visita següent sí (i la de després, ja no).
test('Guia: si la primera visita no la mostra, surt a la següent', async ({ page }) => {
  await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"results":{"bindings":[]}}', contentType: 'application/json' }));
  // el beforeEach la marca com a vista: aquí, la primera càrrega ha de ser una primera visita de debò
  await page.addInitScript(() => {
    try { if (!sessionStorage.getItem('t_guia')) { sessionStorage.setItem('t_guia', '1');
      localStorage.removeItem('historiabasica.guia'); localStorage.removeItem('historiabasica.state.v1'); } } catch (e) {}
  });
  await page.goto(INDEX + '?col=eticauned');
  test.skip(await isCoarse(page), 'al mòbil la guia espera l\'avís de girar el mòbil');
  await page.waitForTimeout(1500);
  await expect(page.locator('.guia.on')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('historiabasica.guia'))).toBe('pendent');
  await page.goto(INDEX);
  await expect(page.locator('.guia.on')).toBeVisible({ timeout: 5000 });
  expect(await page.evaluate(() => localStorage.getItem('historiabasica.guia'))).toBe('vista');
  await page.goto(INDEX);
  await page.waitForTimeout(1500);
  await expect(page.locator('.guia.on')).toHaveCount(0);
});

// ─── Compartir col·leccions (?col=) ─────────────────────────────────────────
// L'enllaç que es comparteix és /?col=<id>. Ha d'activar la col·lecció, deixar l'adreça neta (si no,
// en recarregar la tornaria a activar/desactivar) i no posar-hi la guia de benvinguda.
test('?col= activa la col·lecció compartida i neteja l\'adreça', async ({ page }) => {
  await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"results":{"bindings":[]}}', contentType: 'application/json' }));
  await page.goto(INDEX + '?col=eticauned');
  await expect.poll(() => page.evaluate(() => [...state.collections].includes('eticauned')), { timeout: 8000 }).toBe(true);
  expect(await page.evaluate(() => location.search)).toBe('');
  await expect(page.locator('.guia.on')).toHaveCount(0);
});

test('la fitxa d\'una col·lecció del catàleg comparteix l\'enllaç sense activar-la', async ({ page }) => {
  test.skip(await (async () => { await page.goto(INDEX); return isCoarse(page); })(), 'al mòbil obre el menú de compartir del sistema');
  await page.evaluate(() => { window.__copiat = null; navigator.clipboard.writeText = async t => { window.__copiat = t; }; });
  await openCollectionsSection(page);
  await page.locator('[data-collopt="eticauned"]').click();                 // el ⋮ obre la fitxa (ara a TOTES)
  await expect(page.locator('#detail.open .colldesc')).toBeVisible();       // la del catàleg porta descripció
  await page.locator('#detail [data-act="share"]').click();
  await expect.poll(() => page.evaluate(() => window.__copiat)).toMatch(/\/\?col=eticauned$/);
  expect(await page.evaluate(() => [...state.collections].includes('eticauned'))).toBe(false);
});

// ─── Guia de benvinguda: que cada globus apunti on toca ─────────────────────
// Recorre els sis passos com ho faria algú (clicant de debò) als TRES dispositius del CI i, a cada
// pas, comprova la geometria amb tests/guia-geo.js: globus/tira dins la pantalla i sense tapar res,
// halo envoltant l'element, punta sobre l'element. Si un dia es mou un botó o canvia la BD i la guia
// queda desfasada, aquest test peta (en vermell, a posta: és un error, no un avís).
const GUIA_GEO = fs.readFileSync('tests/guia-geo.js', 'utf8');   // relatiu a l'arrel: el CI hi corre «npx playwright test»

test('Guia: a cada pas, globus i halo apunten on toquen', async ({ page }) => {
  test.setTimeout(60_000);
  await page.route(WIKIDATA, route => route.fulfill({ status: 200, contentType: 'application/json',
    body: '{"search":[],"query":{"search":[]},"results":{"bindings":[]},"entities":{}}' }));
  await page.goto(INDEX + '?guia');
  await dismissRotateHint(page);                                 // en vertical, la guia espera l'avís de girar
  const g = page.locator('.guia.on');
  await expect(g).toBeVisible({ timeout: 6000 });
  await page.addScriptTag({ content: GUIA_GEO });
  const ok = async (on) => expect.poll(() => page.evaluate(() => guiaGeo()), { message: on, timeout: 4000 }).toEqual([]);
  const mobil = await isCoarse(page);

  await ok('benvinguda');
  await g.locator('.gnext').click();
  await ok('pas 1: el cercador');
  await g.locator('.gchip').click();
  await expect(page.locator('#results.open')).toBeVisible();
  await ok('pas 1: amb els resultats oberts');
  await page.locator('#results .row[data-add="shakespeare"]').click();
  await expect(g.locator('.gdots span').nth(2)).toHaveClass(/on/);
  await ok('pas 2: la barra de Shakespeare');
  await page.locator('#barsLayer .bar[data-id="shakespeare"]').click();
  await expect(page.locator('#detail.open [data-act="context"]')).toBeVisible();
  await ok('pas 2: «Mostra context» a la fitxa');
  await page.locator('#detail [data-act="context"]').click();
  await ok('pas 2: amb el context fet');
  await g.locator('.gnext').click();
  await ok('pas 3: col·leccions');
  if (mobil) {
    await page.locator('#cfgBtn').click();
    await ok('pas 3: el popup de configuració obert');
  }
  await page.locator('#collections .colitem[data-col="illustracio"]').click();
  await expect(page.locator('#collections .colitem[data-col="illustracio"]')).toHaveClass(/on/);
  await ok('pas 3: amb La Il·lustració activada');
  await g.locator('.gnext').click();
  await ok('pas 4: moure\'s');
  await g.locator('.gnext').click();
  await ok('pas 5: jocs');
});

// El text del pas 2 diu que Galileu i Cervantes vivien alhora que Shakespeare. Si algun dia el seu
// context (que surt de la BD) ja no els porta, el text mentiria. EN CADA IDIOMA (29/11/2026): en català i
// castellà hi ha una plaça local que en podria desplaçar un, i la guia es tradueix (els tres han de ser
// GLOBALS, sense `regio`: ho comprova també el check del CI «Guia: personatges globals»).
for (const lang of ['ca', 'es', 'en']) {
  test(`Guia (${lang}): el context de Shakespeare continua portant Galileu i Cervantes`, async ({ page }) => {
    await page.route(WIKIDATA, route => route.fulfill({ status: 200, body: '{"results":{"bindings":[]}}', contentType: 'application/json' }));
    await page.goto(INDEX + '?lang=' + lang);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const ids = await page.evaluate(() => {
      state.pinned.add('shakespeare'); recomputePresent(); showContext('shakespeare');
      return PEOPLE.filter(p => state.present.has(p.id)).map(p => p.id);
    });
    expect(ids).toContain('galileu');
    expect(ids).toContain('migueldecervantessaave');
    expect(ids.length).toBeLessThanOrEqual(15);                    // un context petit: es llegeix d'una mirada
  });
}

