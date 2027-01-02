// O jogo inteiro guardado no aparelho, para abrir sem internet. Quem baixa tudo é js/offline.js; aqui só se entrega o que está guardado.
// - lista.json (lista.py, a cada subida) diz o hash de cada arquivo. Cada arquivo é guardado pelo hash: versão velha e nova nunca se confundem.
// - Só se abre pela cópia uma versão COMPLETA. Enquanto não houver uma, tudo passa direto pela internet, como se este arquivo não existisse.
// - Com internet, ao abrir, pergunta a lista de agora. Mudou pouco: baixa o que mudou, confere e abre a nova. Mudou muito, ou a internet está ruim: abre a completa que já tem, e js/offline.js baixa a nova para a próxima vez.
// - Cada página aberta usa uma lista só, do começo ao fim.
// - Voltar atrás: lista.json com "desliga" e desliga.json com {"desliga": true} apagam as cópias e tiram este arquivo do aparelho. O caderno (recordes) não é tocado.
const CX = 'pesqueiro-jogo', RAIZ = new URL('./', self.location.href).href, ESPERA = 4000, PRAZO = 7000, POUCO = 6e6;
const TIPO = { js: 'text/javascript', css: 'text/css', html: 'text/html; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', mp3: 'audio/mpeg', mp4: 'video/mp4', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', webmanifest: 'application/manifest+json' };
const chave = h => RAIZ + '__f/' + h, daLista = v => RAIZ + '__l/' + v, doCliente = id => RAIZ + '__c/' + id, ATUAL = RAIZ + '__atual' /* a última aberta ('' = pela internet) */, COMPLETA = RAIZ + '__completa';
const donos = new Map(), nascidos = new Map(), listas = new Map(), dorme = ms => new Promise(r => setTimeout(r, ms));
self.addEventListener('install', () => self.skipWaiting()); // quem está jogando agora não muda em nada: só a próxima abertura passa por aqui
// aparelho cheio ou ocupado: a leitura do cofre pode falhar uma vez e dar certo logo depois. Tenta de novo antes de desistir
const firme = async f => { for (const ms of [50, 150, 400, 1000]) try { return await f(); } catch (e) { await dorme(ms); } return f(); };
const cofre = () => caches.open(CX), le = k => firme(async () => { const r = await (await cofre()).match(k); return r ? r.json() : null; }), poe = async (k, v) => (await cofre()).put(k, new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json' } }));
const pegaLista = async v => { if (!v) return null; if (!listas.get(v)) { const l = await le(daLista(v)); if (l) listas.set(v, l); return l; } return listas.get(v); };
// arquivo do cofre, lido até o fim e com o tamanho conferido; null = não está lá de verdade. Leitura quebrada não apaga nada
const arquivo = (h, tam) => firme(async () => { const c = await cofre(); let r = await c.match(chave(h)); if (!r) { await dorme(80); r = await c.match(chave(h)); } if (!r) return null; const b = await r.arrayBuffer(); if (tam && b.byteLength !== tam) throw new Error('leitura pela metade'); return new Response(b, { headers: r.headers }); });
const hash = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
// baixa, confere e guarda. A internet pode entregar a cópia velha por alguns minutos: insiste com endereço próprio; não bateu, não vale
async function baixa(nome, h) {
  for (const [u, o] of [[nome, {}], [nome + '?v=' + h, { cache: 'reload' }]]) { const r = await fetch(RAIZ + u, o); if (!r.ok) throw new Error(r.status); const b = await r.arrayBuffer(); if (await hash(b) !== h) continue; await (await cofre()).put(chave(h), new Response(b, { headers: { 'content-type': TIPO[nome.split('.').pop()] || 'application/octet-stream', 'content-length': String(b.byteLength) } })); return; }
  throw new Error('mudou');
}
async function desliga() { for (const n of await caches.keys()) if (/^pesqueiro-/.test(n)) await caches.delete(n); listas.clear(); donos.clear(); await self.registration.unregister(); }
async function daInternet(u) { const ct = new AbortController(), rel = setTimeout(() => ct.abort(), ESPERA); try { const r = await fetch(RAIZ + u + '?t=' + Date.now(), { cache: 'no-store', signal: ct.signal }); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(rel); } }
// a versão que esta abertura vai usar; null = tudo pela internet
async function qualLista() {
  const tem = await pegaLista(await le(COMPLETA)), nova = await daInternet('lista.json');
  if (nova && nova.desliga) { const d = await daInternet('desliga.json'); if (d && d.desliga === true) { await desliga(); return null; } }
  if (!tem || !nova || !nova.arq || nova.versao === tem.versao) return tem;
  const guardados = new Set((await (await cofre()).keys()).map(k => k.url)), temLago = Object.entries(tem.arq).some(([n, h]) => /^lagos\//.test(n) && guardados.has(chave(h))) /* lago2: a represa só se renova sozinha em quem já a guardou */, falta = Object.entries(nova.arq).filter(([n, h]) => !guardados.has(chave(h)) && (temLago || !/^lagos\//.test(n))); if (falta.reduce((a, [n]) => a + (nova.tam[n] || 0), 0) > POUCO) return tem;
  let i = 0; const tudo = Promise.all(Array.from({ length: 6 }, async () => { while (i < falta.length) await baixa(...falta[i++]); })).then(() => 1, () => 0); if (!await Promise.race([tudo, dorme(PRAZO).then(() => 0)])) { i = falta.length; return tem; }
  try { await poe(daLista(nova.versao), nova); await poe(COMPLETA, nova.versao); } catch (e) { return tem; } listas.set(nova.versao, nova); return nova;
}
// o Safari pede som em pedaços e exige resposta 206
async function emPedaco(r, faixa) { const m = /bytes=(\d*)-(\d*)/.exec(faixa || ''); if (!m) return r; const b = await r.arrayBuffer(), n = b.byteLength, a = m[1] ? +m[1] : Math.max(0, n - +m[2]), z = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1; if (a >= n || a > z) return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + n } }); return new Response(b.slice(a, z + 1), { status: 206, headers: { 'content-type': r.headers.get('content-type'), 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${z}/${n}`, 'content-length': String(z - a + 1) } }); }
// a internet caiu antes de o jogo baixar inteiro: em vez do erro do navegador, espera e volta sozinho
const ESPERE = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Fish Simulator</title><body style="margin:0;min-height:100vh;display:grid;align-content:center;gap:12px;padding:24px;box-sizing:border-box;background:#10160f;color:#f3f1e8;font:500 17px/1.4 Barlow,sans-serif"><b style="font-size:44px;line-height:1;font-weight:300">Fish Simulator</b><p id="espere" role="status" style="margin:0;max-width:34ch">Sem internet agora, e o jogo ainda não baixou inteiro. Deixe esta tela aberta: ele continua sozinho de onde parou quando ela voltar.</p><script>setInterval(async()=>{try{const r=await fetch('lista.json?t='+Date.now(),{cache:'no-store'});if(r.ok)location.reload()}catch(e){}},4000)</script>`;
async function abre(e, q) { let L = null; try { L = await qualLista(); const v = L ? L.versao : '', id = e.resultingClientId, r = L && await arquivo(L.arq['index.html'], L.tam['index.html']); if (L && !r) L = null; if (id) { donos.set(id, L ? v : ''); nascidos.set(id, Date.now()); } if (await cofreExiste()) { /* sem espaço para anotar: abre assim mesmo */ if (id) await poe(doCliente(id), L ? v : '').catch(() => {}); await poe(ATUAL, L ? v : '').catch(() => {}); } if (r) return r; } catch (x) { /* sem espaço ou sem cópia: pela internet */ } try { return await fetch(q); } catch (x) { return new Response(ESPERE, { headers: { 'content-type': 'text/html; charset=utf-8' } }); } }
const cofreExiste = () => caches.has(CX); // depois do desliga não cria a caixa de novo
async function versaoDe(id) { if (id && donos.has(id)) return donos.get(id); if (!await cofreExiste()) return ''; let v = id ? await le(doCliente(id)) : null; if (v === null) return null; if (id) donos.set(id, v); return v; }
// página sem anotação (faltou espaço e este arquivo foi reiniciado): só vale o arquivo que é o mesmo em todas as versões que ela pode estar usando
async function semDono(nome) { const a = await le(ATUAL), c = await le(COMPLETA), V = [...new Set([a, c].filter(Boolean))]; if (!a) return { livre: 1 }; const L = await Promise.all(V.map(pegaLista)); if (L.some(l => !l)) throw new Error('lista'); if (L.some(l => l.arq[nome] !== L[0].arq[nome])) throw new Error('versão incerta'); return { L: L[0] }; }
async function entrega(e, q, nome) { let r = null; try { const v = await versaoDe(e.clientId); let L = v === null ? (await semDono(nome)).L : await pegaLista(v); if (v && !L) throw new Error('lista'); /* sabe a versão e não achou a lista dela: pela internet podia vir outra */ const h = L && L.arq[nome], tam = h && L.tam[nome]; if (h) r = await arquivo(h, tam).catch(() => null); if (h && !r) { await baixa(nome, h); r = await arquivo(h, tam); } if (r) return await emPedaco(r, q.headers.get('range')); if (h) return Response.error(); } catch (x) { return Response.error(); /* melhor falhar e tentar de novo do que misturar versões */ } return fetch(q); }
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return;
  const u = q.url.split(/[?#]/)[0]; if (!u.startsWith(RAIZ) || /[?&]direto=/.test(q.url)) return; const nome = decodeURIComponent(u.slice(RAIZ.length)) || 'index.html'; if (/^(lista|desliga)\.json$|^sw\.js$/.test(nome)) return;
  e.respondWith(q.mode === 'navigate' && nome === 'index.html' ? abre(e, q) : entrega(e, q, nome));
});
// js/offline.js avisa que terminou: joga fora o que nenhuma versão aberta usa mais
self.addEventListener('message', e => { if (e.data && e.data.limpa) e.waitUntil((async () => {
  const c = await cofre(), vivos = new Set((await self.clients.matchAll({ includeUncontrolled: true })).map(k => k.id)), agora = Date.now(), vale = new Set([await le(COMPLETA), await le(ATUAL)]), ks = (await c.keys()).map(k => k.url);
  for (const k of ks) if (k.startsWith(RAIZ + '__c/')) { const id = k.slice((RAIZ + '__c/').length); if (vivos.has(id) || agora - (nascidos.get(id) || 0) < 6e5 /* ainda abrindo: não aparece na conta das vivas */) vale.add(await le(k)); else { await c.delete(k); donos.delete(id); } }
  const usa = new Set(); for (const v of vale) { const l = await pegaLista(v); if (v && !l) return; /* não deu para ler a lista: não apaga nada */ if (l) for (const h of Object.values(l.arq)) usa.add(chave(h)); }
  for (const k of ks) if (k.startsWith(RAIZ + '__f/') && !usa.has(k) || k.startsWith(RAIZ + '__l/') && !vale.has(k.slice((RAIZ + '__l/').length))) await c.delete(k);
})()); });
