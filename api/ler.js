// Abre uma pagina publica a pedido do visitante e devolve o codigo dela para as ferramentas de /ferramentas.
// Nada e guardado. So http/https, portas padrao e enderecos publicos da internet.
const http = require('http'), https = require('https'), dns = require('dns'), net = require('net'), zlib = require('zlib');
const MAX = 3 * 1024 * 1024, PRAZO = 9000, SALTOS = 5;

const nao = new net.BlockList();
[['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]].forEach(([a, n]) => nao.addSubnet(a, n, 'ipv4'));
const global6 = new net.BlockList(); global6.addSubnet('2000::', 3, 'ipv6');
[['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]].forEach(([a, n]) => nao.addSubnet(a, n, 'ipv6'));
const publico = ip => net.isIP(ip) === 4 ? !nao.check(ip, 'ipv4') : net.isIP(ip) === 6 ? global6.check(ip, 'ipv6') && !nao.check(ip, 'ipv6') : false;

class Erro extends Error { constructor(tipo, extra) { super(tipo); this.tipo = tipo; this.extra = extra; } }

// O endereco conferido aqui e o mesmo usado na conexao
function procura(host, op, cb) {
  dns.lookup(host, { all: true, verbatim: false }, (e, l) => {
    if (e) return cb(new Erro('nao_existe'));
    if (!l.length || l.some(x => !publico(x.address))) return cb(new Erro('endereco'));
    op && op.all ? cb(null, l) : cb(null, l[0].address, l[0].family);
  });
}
function confere(texto) {
  let u; try { u = new URL(texto); } catch { throw new Erro('endereco'); }
  const h = u.hostname.replace(/^\[|\]$/g, '');
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port || !h) throw new Erro('endereco');
  if (net.isIP(h) ? !publico(h) : !h.includes('.')) throw new Erro('endereco');
  u.hash = ''; return u;
}
function pede(u, fim, livre) {
  return new Promise((ok, ruim) => {
    const falta = fim - Date.now(); if (falta <= 0) return ruim(new Erro('demorou'));
    const r = (u.protocol === 'https:' ? https : http).request(u, { lookup: procura, agent: false, headers: {
      'user-agent': 'Mozilla/5.0 (compatible; FerramentasPedroLima/1.0; +https://portfolio-pedro-lima.vercel.app/ferramentas)',
      accept: livre ? '*/*' : 'text/html,application/xhtml+xml', 'accept-language': 'pt-BR,pt;q=0.9,en;q=0.5', 'accept-encoding': 'gzip, br, deflate' } });
    const t = setTimeout(() => r.destroy(new Erro('demorou')), falta);
    r.on('close', () => clearTimeout(t));
    r.on('error', e => ruim(e instanceof Erro ? e : new Erro(/CERT|SSL|TLS|certificate/i.test(e.code + e.message) ? 'certificado' : 'conexao')));
    r.on('response', s => {
      const c = s.statusCode, h = s.headers;
      if (c >= 300 && c < 400 && h.location) { r.destroy(); return ok({ vai: h.location }); }
      if (c >= 400) { r.destroy(); return ruim(new Erro([401, 403, 429, 503].includes(c) ? 'bloqueou' : c === 404 || c === 410 ? 'nao_achou' : 'resposta', c)); }
      if (!livre && h['content-type'] && !/html/i.test(h['content-type'])) { r.destroy(); return ruim(new Erro('nao_html')); }
      const cod = (h['content-encoding'] || '').toLowerCase();
      const d = cod === 'br' ? zlib.createBrotliDecompress() : cod === 'gzip' || cod === 'x-gzip' ? zlib.createGunzip() : cod === 'deflate' ? zlib.createInflate() : null;
      const f = d ? s.pipe(d) : s, p = []; let n = 0;
      s.on('error', () => ruim(new Erro('conexao')));
      f.on('error', () => ruim(new Erro('conexao')));
      f.on('data', b => { n += b.length; if (n > MAX) { r.destroy(); ruim(new Erro('grande')); } else p.push(b); });
      f.on('end', () => ok({ corpo: Buffer.concat(p), h, c, cod }));
    });
    r.end();
  });
}
function texto(b, tipo) {
  const c = (/charset=["']?([\w-]+)/i.exec(tipo || '') || /<meta[^>]+charset=["']?\s*([\w-]+)/i.exec(b.subarray(0, 4096).toString('latin1')) || [])[1] || 'utf-8';
  try { return new TextDecoder(c).decode(b); } catch { return new TextDecoder('utf-8').decode(b); }
}
async function segue(endereco, fim, livre) {
  let u = confere(endereco);
  for (let i = 0; i <= SALTOS; i++) {
    const r = await pede(u, fim, livre);
    if (!r.vai) return { ...r, u, saltos: i };
    let v; try { v = new URL(r.vai, u).href; } catch { throw new Erro('endereco'); }
    u = confere(v);
  }
  throw new Erro('voltas');
}
// robots.txt, mapa do site e troca de http por https: so para a auditoria de SEO
async function entorno(u, fim) {
  const tenta = p => p.then(x => x, e => ({ erro: e.tipo || 'conexao', status: e.extra }));
  const [rb, hp] = await Promise.all([tenta(segue(u.origin + '/robots.txt', fim, true)), u.protocol === 'https:' ? tenta(pede(confere('http://' + u.host + '/'), fim, true)) : null]);
  const html = x => /^\s*(<!doctype|<html)/i.test(x);
  let robots = rb.erro ? null : texto(rb.corpo, rb.h['content-type']).slice(0, 500000); if (robots !== null && html(robots)) robots = null;
  const citado = robots && (/^\s*sitemap:\s*(\S+)/im.exec(robots) || [])[1];
  let mapa = { url: citado || u.origin + '/sitemap.xml', citado: !!citado };
  const m = await tenta((async () => segue(mapa.url, fim, true))());
  if (m.erro) mapa.erro = m.erro; else {
    let b = m.corpo; if (b[0] === 0x1f && b[1] === 0x8b) try { b = zlib.gunzipSync(b, { maxOutputLength: MAX }); } catch {}
    const x = texto(b, m.h['content-type']), l = [...x.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)/gi)].map(y => y[1].replace(/&amp;/g, '&')), n = y => y.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    if (!/<(urlset|sitemapindex)/i.test(x)) mapa.erro = 'formato'; else { mapa.indice = /<sitemapindex/i.test(x); mapa.total = l.length; mapa.tem = l.some(y => n(y) === n(u.href)); if (!mapa.indice) mapa.lista = l.slice(0, 200); }
  }
  return { robotsTxt: robots, robotsStatus: rb.status || (rb.c || 0), robotsErro: rb.erro || '', mapa, httpVai: hp && (hp.erro ? 'erro' : hp.vai ? (/^https:/i.test(hp.vai) ? 'https' : 'outro') : 'fica') };
}
async function ler(endereco, seo) {
  const ini = Date.now(), fim = ini + PRAZO, r = await segue(endereco, fim), ms = Date.now() - ini;
  // Tela de verificacao contra robos nao e a pagina: avisa em vez de analisar errado
  const cod = texto(r.corpo, r.h['content-type']);
  if (r.h['cf-mitigated'] || r.c === 202 || (cod.length < 60000 && /<title>\s*(?:just a moment|attention required|one moment, please|checking your browser|um momento)/i.test(cod.slice(0, 6000)))) throw new Erro('bloqueou', r.c);
  const o = { url: r.u.href, status: r.c, robots: String(r.h['x-robots-tag'] || ''), saltos: r.saltos, ms, bytes: r.corpo.length, comprime: !!r.cod, seguranca: ['strict-transport-security', 'x-content-type-options', 'content-security-policy', 'referrer-policy', 'x-frame-options'].filter(k => r.h[k]), html: cod };
  if (seo) try { o.entorno = await entorno(r.u, fim); } catch { o.entorno = null; }
  return o;
}

const usos = new Map();
function demais(ip) {
  const a = Date.now(); if (usos.size > 5000) usos.clear();
  const l = (usos.get(ip) || []).filter(t => a - t < 600000); l.push(a); usos.set(ip, l); return l.length > 160;
}
module.exports = async (req, res) => {
  const manda = (c, o) => { res.statusCode = c; res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('x-robots-tag', 'noindex'); res.end(JSON.stringify(o)); };
  if (req.method !== 'GET') return manda(405, { erro: 'metodo' });
  // So atende as paginas deste site
  const s = req.headers['sec-fetch-site']; let daqui = s === 'same-origin';
  if (!s) try { daqui = new URL(req.headers.referer).host === req.headers.host; } catch {}
  if (!daqui) return manda(403, { erro: 'origem' });
  if (demais(String(req.headers['x-forwarded-for'] || '').split(',')[0].trim())) return manda(429, { erro: 'muitas' });
  try {
    const v = new URL(req.url, 'http://x').searchParams, q = v.get('url') || '';
    if (!q || q.length > 2000) throw new Erro('endereco');
    manda(200, await ler(q, v.get('seo') === '1'));
  } catch (e) { manda(e instanceof Erro ? 422 : 500, { erro: e.tipo || 'conexao', status: e.extra }); }
};
module.exports.ler = ler; module.exports.publico = publico;
