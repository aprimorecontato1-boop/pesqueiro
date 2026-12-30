// Jogar sem internet: baixa o jogo inteiro para o aparelho, começando já na abertura. Fechou no meio, continua de onde parou. Quem entrega depois é sw.js.
// "Pronto" só aparece depois de conferir que todos os arquivos da lista estão guardados, com o tamanho certo.
// Onde o navegador não deixa guardar (página dentro de outra, aba anônima), nada aparece e o jogo segue pela internet.
const CX = 'pesqueiro-jogo', RAIZ = new URL('./', location.href.split(/[?#]/)[0]).href, chave = h => RAIZ + '__f/' + h, COMPLETA = RAIZ + '__completa', ATUAL = RAIZ + '__atual', dorme = ms => new Promise(r => setTimeout(r, ms));
const hash = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
const TIPO = { js: 'text/javascript', css: 'text/css', html: 'text/html; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', mp3: 'audio/mpeg', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', webmanifest: 'application/manifest+json' };
const guarda = (c, k, v) => c.put(k, new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json' } })), le = async (c, k) => { const r = await c.match(k); return r ? r.json() : null; };
// no Safari do iPhone, a cópia da aba e a do ícone da tela de início são separadas
const aba = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches;
const EXTRA = /^lagos\//, QUIS = 'pesqueiro.lagos', quis = () => { try { return !!localStorage.getItem(QUIS); } catch (e) { return false; } }, querTudo = () => estado.pressa || globalThis.LAGO === 'represa' || quis(), da = L => { if (querTudo()) return L.arq; return Object.fromEntries(Object.entries(L.arq).filter(([n]) => !EXTRA.test(n))); }; // lago2: os arquivos da represa (lagos/) só vêm quando ela foi escolhida ou quando a pessoa pediu
let extraMB = 0; // o que ainda falta do lago novo, para o botão
export const estado = { fase: 'espera', parte: 0, versao: '', nova: false, pressa: false }; let trava = null, rodando = 0, volta = 0;

// ---------- aviso na abertura (com botão) e, menor, no alto da tela da tralha ----------
const frase = () => { const n = Math.min(99, Math.floor(estado.parte * 100)); switch (estado.fase) {
  case 'baixa': return (estado.nova ? 'Baixando a versão nova: ' : 'Baixando para jogar sem internet: ') + n + '%. Deixe esta tela aberta.';
  case 'confere': return 'Conferindo os arquivos. Deixe esta tela aberta.';
  case 'pronto': return estado.nova ? 'Versão nova pronta: feche o jogo e abra de novo' : aba ? 'Pronto nesta aba. Para jogar pelo ícone da tela de início, abra por ele e espere este aviso.' : 'Pronto para jogar sem internet';
  case 'caiu': return `A internet falhou em ${n}%. Continua sozinho quando ela voltar.`;
  case 'cheio': return 'Falta espaço no aparelho para jogar sem internet. Libere espaço e toque no botão.'; default: return ''; } };
function pinta() {
  const t = frase(), pe = document.querySelector('#abre2 .pe'), nv = document.querySelector('#cabana .c-nv');
  if (pe && pe.querySelector('.menu')) { let el = pe.querySelector('.off'); if (!el) { el = document.createElement('div'); el.className = 'off'; el.innerHTML = '<p role="status"></p><button class="a-op">Baixar para jogar sem internet</button>'; const b = el.querySelector('button'); b.onclick = () => { estado.pressa = true; try { localStorage.setItem(QUIS, 1); } catch (e) { /* sem caderno */ } if (estado.fase !== 'baixa') estado.fase = 'baixa'; pinta(); baixaTudo(); }; pe.append(el); }
    const p = el.querySelector('p'), b = el.querySelector('button'); if (p.textContent !== t) p.textContent = t; p.hidden = !t; const sobra = estado.fase === 'pronto' && extraMB > 0 && !querTudo() && !estado.nova; /* lago2 */ { const n = sobra ? `Guardar também a Represa (${Math.ceil(extraMB)} MB)` : 'Baixar para jogar sem internet'; if (b.textContent !== n) b.textContent = n; } b.hidden = estado.fase === 'nao' || estado.fase === 'pronto' && !sobra || estado.fase === 'confere' || estado.fase === 'baixa' && estado.pressa; b.style.display = b.hidden ? 'none' : ''; el.style.display = b.hidden && !t ? 'none' : ''; }
  if (nv) { let s = nv.querySelector('.off'); if (!s) { s = document.createElement('span'); s.className = 'off'; s.style.cssText = 'display:block;margin-top:7px;max-width:210px'; nv.append(s); } if (s.textContent !== t) s.textContent = t; s.style.display = t ? 'block' : 'none'; }
}
// em pé: entre o menu e o rodapé da data. Deitado: ao lado do menu, na mesma linha de baixo, para não empurrar o menu contra o título
const estilo = document.createElement('style'); estilo.textContent = '#abre2 .off{display:grid;gap:10px;width:min(100%,420px)}#abre2 .off button{padding:14px 10px;font-size:17px;min-width:0}@media (orientation:landscape){#abre2 .off{position:absolute;right:calc(100% + 24px);bottom:0;width:min(38vw,340px)}}'; document.head.append(estilo);
const mostra = (fase, parte = estado.parte) => { estado.fase = fase; estado.parte = parte; pinta(); };

// ---------- conferência ----------
// funda: relê e confere o conteúdo de cada um (ao terminar de baixar). Ao abrir, só olha se estão lá, sem reler 48 MB enquanto o lago carrega.
// Uma leitura que falha não quer dizer que o arquivo estragou: tenta de novo, e só apaga o que está errado de verdade e dá para baixar de novo.
const firme = async f => { for (const ms of [50, 150, 400, 1000]) try { return await f(); } catch (e) { await dorme(ms); } return f(); };
async function confere(c, L, funda = false) { const falta = [], T = Object.entries(da(L)); if (!querTudo()) extraMB = Object.keys(L.arq).filter(n => EXTRA.test(n)).reduce((a, n) => a + L.tam[n], 0) / 1e6; else extraMB = 0; for (let i = 0; i < T.length; i += 25) await Promise.all(T.slice(i, i + 25).map(async ([n, h]) => { const r = await firme(() => c.match(chave(h))); if (!r) { falta.push([n, h]); return; } if (!funda) { if (+r.headers.get('content-length') !== L.tam[n]) falta.push([n, h]); return; } const b = await firme(async () => { const b = await (await c.match(chave(h))).arrayBuffer(); if (b.byteLength !== L.tam[n]) throw new Error('leitura pela metade ' + n); return b; }).catch(() => null); if (!b || await hash(b) !== h) { await c.delete(chave(h)); falta.push([n, h]); } })); return falta; } // 25 por vez: um a um, o aviso esperava o lago carregar

// ---------- download ----------
async function baixaTudo() {
  if (rodando || estado.fase === 'pronto' && !navigator.onLine) return; /* completo e sem internet: não gasta bateria perguntando */ rodando = 1; clearTimeout(volta); try {
    const rl = await fetch('lista.json?t=' + Date.now(), { cache: 'no-store' }); if (rl.status === 404) { if (estado.fase !== 'pronto') mostra('nao'); return; } if (!rl.ok) throw new Error('lista'); const L = await rl.json();
    if (L.desliga) { const d = await fetch('desliga.json?t=' + Date.now(), { cache: 'no-store' }); if (d.ok && (await d.json()).desliga === true) { for (const n of await caches.keys()) if (/^pesqueiro-/.test(n)) await caches.delete(n); for (const r of await navigator.serviceWorker.getRegistrations()) if (r.scope === RAIZ) await r.unregister(); } mostra('nao'); return; }
    try { await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); } catch (e) { if (navigator.onLine && /Security|NotSupported|Type/.test(e.name) && !navigator.serviceWorker.controller) { mostra('nao'); return; } throw e; }
    const c = await caches.open(CX), dono = !!navigator.serviceWorker.controller, usando = dono ? await le(c, ATUAL) : ''; estado.versao = L.versao; estado.nova = !!usando && usando !== L.versao;
    if (estado.fase === 'pronto' && !estado.nova && await le(c, COMPLETA) === L.versao) return; // já conferido nesta abertura
    const tem = new Set((await c.keys()).map(k => k.url)), AQ = da(L), falta = Object.entries(AQ).filter(([, h]) => !tem.has(chave(h))), cheio = Object.keys(AQ).reduce((a, n) => a + L.tam[n], 0); let feito = cheio - falta.reduce((a, [n]) => a + L.tam[n], 0), erro = null;
    const um = async ([n, h]) => { // o que a página acabou de usar costuma estar na memória do navegador: tenta de lá primeiro. Arquivo velho na internet: insiste com endereço próprio
      for (const [u, o] of [[`${n}${dono ? '?direto=' + h : ''}`, {}], [`${n}?direto=${h}`, { cache: 'reload' }]]) { const ct = new AbortController(), rel = setTimeout(() => ct.abort(), 90000); let b; try { const r = await fetch(u, { ...o, signal: ct.signal, ...(estado.pressa ? {} : { priority: 'low' }) }); if (!r.ok) throw new Error(n + ' ' + r.status); b = await r.arrayBuffer(); } finally { clearTimeout(rel); }
        if (await hash(b) !== h) continue; await c.put(chave(h), new Response(b, { headers: { 'content-type': TIPO[n.split('.').pop()] || 'application/octet-stream', 'content-length': String(b.byteLength) } })); feito += L.tam[n]; if (!erro) mostra('baixa', feito / cheio); return; } throw new Error('mudou ' + n); };
    const proximo = () => { const ja = new Set(performance.getEntriesByType('resource').map(r => r.name)), k = falta.findIndex(([n]) => ja.has(RAIZ + n)); return falta.splice(Math.max(0, k), 1)[0]; };
    if (falta.length) { mostra('baixa', feito / cheio); if (navigator.storage && navigator.storage.persist && !/Firefox/.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); /* pede ao aparelho para não apagar sozinho */
      if (navigator.wakeLock) navigator.wakeLock.request('screen').then(t => { trava = t; if (!rodando) t.release(); }, () => {}); // tela acesa enquanto baixa
      const pronto = () => window.PV && window.PV.pronto, vagas = () => estado.pressa ? 6 : pronto() ? 2 : 1; /* sem pedir: devagar, para não atrasar a abertura do lago */
      await Promise.all([0, 1, 2, 3, 4, 5].map(async k => { while (falta.length && !erro) { if (k >= vagas()) { await dorme(250); continue; } const q = proximo(); try { await um(q); } catch (e) { erro = erro || e; } if (!estado.pressa) await dorme(30); } })); if (erro) throw erro; }
    mostra('confere', 1); if ((await confere(c, L, true)).length) throw new Error('faltou');
    const sw = await Promise.race([navigator.serviceWorker.ready, dorme(20000)]); if (!sw || !sw.active) throw new Error('sw');
    await guarda(c, RAIZ + '__l/' + L.versao, L); await guarda(c, COMPLETA, L.versao); mostra('pronto', 1); sw.active.postMessage({ limpa: 1 });
  } catch (e) { if (e && e.name === 'QuotaExceededError') { mostra('cheio'); return; } if (estado.nova && estado.fase !== 'pronto') { estado.nova = false; mostra('pronto', 1); /* a versão que ele já tem continua inteira */ } else if (estado.fase !== 'pronto') mostra('caiu'); if (estado.fase !== 'pronto') volta = setTimeout(baixaTudo, 8000); /* internet caiu ou a subida ainda está chegando: continua de onde parou */ }
  finally { rodando = 0; if (trava) { trava.release().catch(() => {}); trava = null; } }
}

// ---------- começo ----------
async function comeca() {
  try { if (/[#&?](passo|direto)\b/.test(location.href) || !('serviceWorker' in navigator) || !isSecureContext || !self.caches) return; await caches.has(CX); } catch (e) { return; }
  const olha = new MutationObserver(() => { if (document.querySelector('#abre2 .menu') && !document.querySelector('#abre2 .off') || document.querySelector('#cabana .c-nv') && !document.querySelector('#cabana .off')) pinta(); }); olha.observe(document.body, { childList: true, subtree: true }); setTimeout(() => olha.disconnect(), 180000);
  try { if (await caches.has(CX)) { const c = await caches.open(CX), v = await le(c, COMPLETA), L = v && await le(c, RAIZ + '__l/' + v); if (L) { const f = await confere(c, L); if (!f.length) mostra('pronto', 1); else if (f.some(([n]) => !EXTRA.test(n))) /* lago2: se só falta a represa, a cópia do jogo continua valendo */ { /* falta arquivo: só larga a cópia se a internet responder, porque sem ela a cópia é tudo o que há */ const r = await fetch('lista.json?t=' + Date.now(), { cache: 'no-store' }).catch(() => null); if (r && r.ok) { await c.delete(COMPLETA); await c.delete(ATUAL); } } } } } catch (e) { /* começa do zero */ }
  addEventListener('online', baixaTudo); document.addEventListener('visibilitychange', () => { if (!document.hidden && estado.fase !== 'pronto' && estado.fase !== 'nao') baixaTudo(); }); setTimeout(baixaTudo, 1500);
}
window.OFF = estado; comeca();
