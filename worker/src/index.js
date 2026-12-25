// Worker de notificacions de Babilinia (PWA, branca `pwa`, 25/12/2026). Veure PWA.md.
//   POST   /sub    {sub, lang, tz}   desa la subscripció (KV, tot a les METADADES: el cron només fa `list`, cap `get`)
//   DELETE /sub    {endpoint}        la treu
//   POST   /jugat  {endpoint, dia}   «avui ja he jugat» (dia local del jugador): aquell dia no se l'avisa
//   POST   /prova  {endpoint}        envia un avís ara mateix (per provar-ho; capçalera X-Prova = secret PROVA_KEY)
//   cron cada hora: a qui són les HORA locals, no ha jugat avui i encara no s'ha avisat avui, li envia l'avís.
// Els avisos van SENSE contingut: així no cal xifrar res. El text el posa el service worker (sw.js) en l'idioma del jugador.
const HORA = 20;
const ORIGENS = [/^https:\/\/(www\.)?babilinia\.com$/, /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/];
const PUSH_HOSTS = [/(^|\.)fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];

const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const txt = (s) => new TextEncoder().encode(s);
async function hash(s) { return b64u(await crypto.subtle.digest('SHA-256', txt(s))).slice(0, 32); }

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return ORIGENS.some((r) => r.test(o)) ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' } : {};
}
const resp = (req, status, body) => new Response(body == null ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...cors(req) } });
function endpointValid(e) { try { if (typeof e !== 'string' || e.length > 1024) return false; const u = new URL(e); return u.protocol === 'https:' && PUSH_HOSTS.some((r) => r.test(u.hostname)); } catch (_) { return false; } }

let clauPriv = null;
async function vapidHeader(endpoint, env) {
  if (!clauPriv) clauPriv = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE_JWK), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const cap = b64u(txt(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const cos = b64u(txt(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://www.babilinia.com' })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, clauPriv, txt(cap + '.' + cos));
  return 'vapid t=' + cap + '.' + cos + '.' + b64u(sig) + ', k=' + env.VAPID_PUBLIC;
}
async function envia(endpoint, env) {
  const r = await fetch(endpoint, { method: 'POST', headers: { Authorization: await vapidHeader(endpoint, env), TTL: '14400', Urgency: 'high', 'Content-Length': '0' } });
  return r.status;
}

function local(tz) {
  const d = new Date();
  try {
    return { hora: +new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(d), dia: new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(d) };
  } catch (_) { return local('Europe/Madrid'); }
}

async function llegeix(req) { try { return await req.json(); } catch (_) { return null; } }

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    if (url.pathname === '/' && req.method === 'GET') return new Response('Babilinia · notificacions');
    const j = await llegeix(req);
    if (url.pathname === '/sub' && req.method === 'POST') {
      const e = j && j.sub && j.sub.endpoint;
      if (!endpointValid(e)) return resp(req, 400, { error: 'endpoint' });
      const k = 's:' + await hash(e), ant = await env.SUBS.getWithMetadata(k);
      const m = Object.assign({ jugat: '', avisat: '' }, ant && ant.metadata, { e, lang: ['ca', 'es', 'en'].includes(j.lang) ? j.lang : 'ca', tz: String(j.tz || 'Europe/Madrid').slice(0, 64) });
      await env.SUBS.put(k, '', { metadata: m });
      return resp(req, 200, { ok: true });
    }
    if (url.pathname === '/sub' && req.method === 'DELETE') {
      if (!j || !endpointValid(j.endpoint)) return resp(req, 400, { error: 'endpoint' });
      await env.SUBS.delete('s:' + await hash(j.endpoint));
      return resp(req, 200, { ok: true });
    }
    if (url.pathname === '/jugat' && req.method === 'POST') {
      if (!j || !endpointValid(j.endpoint) || !/^\d{4}-\d{2}-\d{2}$/.test(j.dia || '')) return resp(req, 400, { error: 'dades' });
      const k = 's:' + await hash(j.endpoint), ant = await env.SUBS.getWithMetadata(k);
      if (!ant || !ant.metadata) return resp(req, 404, { error: 'no subscrit' });
      if (ant.metadata.jugat !== j.dia) await env.SUBS.put(k, '', { metadata: Object.assign({}, ant.metadata, { jugat: j.dia }) });
      return resp(req, 200, { ok: true });
    }
    if (url.pathname === '/prova' && req.method === 'POST') {   // només per a nosaltres: demana la clau (secret PROVA_KEY)
      if (!env.PROVA_KEY || req.headers.get('X-Prova') !== env.PROVA_KEY) return resp(req, 403, { error: 'no' });
      if (!j || !endpointValid(j.endpoint)) return resp(req, 400, { error: 'endpoint' });
      return resp(req, 200, { status: await envia(j.endpoint, env) });
    }
    return resp(req, 404, { error: 'no' });
  },

  async scheduled(event, env) {
    let cursor, enviats = 0, esborrats = 0;
    do {
      const l = await env.SUBS.list({ prefix: 's:', cursor });
      for (const k of l.keys) {
        const m = k.metadata; if (!m || !m.e) continue;
        const ara = local(m.tz);
        if (ara.hora !== HORA || m.jugat === ara.dia || m.avisat === ara.dia) continue;
        const st = await envia(m.e, env).catch(() => 0);
        if (st === 404 || st === 410) { await env.SUBS.delete(k.name); esborrats++; }
        else if (st >= 200 && st < 300) { await env.SUBS.put(k.name, '', { metadata: Object.assign({}, m, { avisat: ara.dia }) }); enviats++; }
      }
      cursor = l.list_complete ? null : l.cursor;
    } while (cursor);
    console.log('avisos enviats', enviats, 'esborrats', esborrats);
  }
};
