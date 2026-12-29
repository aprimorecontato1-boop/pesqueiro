// Botões e avisos da pesca. Não sabe nada do jogo: devolve os toques em `ent` e mostra o que mandarem.
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const HTML = `<div class="p-toque"></div>
<div class="p-anda desc"><i></i></div>
<div class="p-arco"><svg viewBox="-48 -48 96 96" aria-hidden="true"><path class="l"/><path class="f"/><path class="c"/></svg><span></span></div>
<div class="p-topo"><button class="p-isca" aria-label="Trocar isca"><span><b></b><small></small></span><svg viewBox="0 0 24 24"><path d="M4 9h14l-4-4M20 15H6l4 4"/></svg></button><button class="p-som" aria-label="Som"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="o" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"/><path class="x" d="M17 9.500l5 5M22 9.500l-5 5"/></svg></button><button class="p-clima" aria-label="Mudar o tempo" hidden><svg viewBox="0 0 24 24"><g class="auto"><circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/><path d="M12 1.500v2M22.500 12h-2M1.500 12h2"/></g><path class="noite" d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/><g class="sol"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/></g><path class="tarde" d="M3 17h18M6 20.500h12M7 17a5 5 0 0 1 10 0M12 6v2.500M4.500 10l1.800 1.500M19.500 10l-1.800 1.500"/><path class="nevoa" d="M4 8h12M8 12h12M4 16h11M18 16h2"/><g class="chuva"><path d="M7 14a4 4 0 0 1 .4-8 5 5 0 0 1 9.400 1.300A3.400 3.400 0 0 1 17 14z"/><path d="M8.500 17l-1 3M12.500 17l-1 3M16.500 17l-1 3"/></g></svg></button></div>
<div class="p-fim" role="status"><b></b><span></span></div>
<div class="p-dica" role="status"></div><div class="p-mini" role="status"></div>
<div class="p-freio" role="slider" aria-label="Freio" aria-valuemin="1" aria-valuemax="5"><b></b><b></b><b></b><b></b><b></b><span>Freio</span></div>
<button class="p-ceva">Ceva</button>
<button class="p-acao"><svg viewBox="0 0 104 104" aria-hidden="true"><circle class="fu" cx="52" cy="52" r="49"/><circle class="an" cx="52" cy="52" r="49"/></svg><span></span></button>
<div class="p-res"><div><h2></h2><strong></strong><p></p></div><button>Devolver</button></div>`;
export function criarPainel(el) {
  el.innerHTML = HTML; const $ = s => el.querySelector(s), toque = $('.p-toque'), anda = $('.p-anda'), bola = anda.firstChild, acao = $('.p-acao'), an = $('.an'), fre = $('.p-freio'), tr = [...fre.querySelectorAll('b')], arco = $('.p-arco'), dica = $('.p-dica'), fim = $('.p-fim'), res = $('.p-res'), topo = $('.p-topo');
  // o que o jogador está fazendo agora
  const ent = { ax: 0, ay: 0, segura: false, toques: 0, solturas: 0, rapido: false /* dois toques e segura: recolhe rápido */, gx: 0, gy: 0, freio: 2, mexeu: 0 }, P = { ent, el, aoTocar: null, aoIsca: null, aoSom: null, aoDevolver: null, aoFreio: null };
  Object.defineProperty(ent, 'mando', { get: () => idA !== null || !!ent.tv }); /* video: dedo na alavanca, mesmo parado no meio */ let idA = null, idG = null, idB = null, idF = null, oa = [0, 0], og = [0, 0], ob = 0, freiar = false; const RAIO = 52;
  const casa = () => { const h = el.clientHeight; anda.style.transform = `translate(92px,${h - 122}px)`; bola.style.transform = ''; }; casa(); addEventListener('resize', casa);
  const primeiro = () => { ent.mexeu++; P.aoTocar && P.aoTocar(); };
  toque.addEventListener('pointerdown', e => {
    primeiro(); const w = el.clientWidth, h = el.clientHeight; if (e.clientX < w * .5 && e.clientY > h * .34 && idA === null) { idA = e.pointerId; oa = [Math.max(62, e.clientX), Math.min(h - 62, e.clientY)]; anda.style.transform = `translate(${oa[0]}px,${oa[1]}px)`; anda.classList.add('v'); anda.classList.remove('desc'); move(e); }
    else if (idG === null) { idG = e.pointerId; og = [e.clientX, e.clientY]; } try { toque.setPointerCapture(e.pointerId); } catch (x) { /* toque de teste */ } });
  const move = e => { if (e.pointerId === idA) { let dx = e.clientX - oa[0], dy = e.clientY - oa[1]; const m = Math.hypot(dx, dy), k = m > RAIO ? RAIO / m : 1; dx *= k; dy *= k; bola.style.transform = `translate(${dx}px,${dy}px)`; const r = Math.min(1, m / RAIO), z = r < .14 ? 0 : (r - .14) / .86 / Math.max(r, .001); ent.ax = dx / RAIO * z; ent.ay = dy / RAIO * z; } else if (e.pointerId === idG) { ent.gx += e.clientX - og[0]; ent.gy += e.clientY - og[1]; og = [e.clientX, e.clientY]; } };
  toque.addEventListener('pointermove', move);
  const sai = e => { if (e.pointerId === idA) { idA = null; ent.ax = ent.ay = 0; anda.classList.remove('v'); anda.classList.add('desc'); casa(); } if (e.pointerId === idG) idG = null; }; toque.addEventListener('pointerup', sai); toque.addEventListener('pointercancel', sai); toque.addEventListener('lostpointercapture', sai);
  // botão: age no instante em que encosta; na briga, escorregar o polegar para cima ou para baixo muda o freio
  acao.addEventListener('pointerdown', e => { e.preventDefault(); primeiro(); if (idB !== null) return; idB = e.pointerId; ob = e.clientY; ent.segura = true; ent.rapido = e.timeStamp - soltei < 280; ent.toques++; acao.classList.add('ap'); try { acao.setPointerCapture(e.pointerId); } catch (x) { /* toque de teste */ } });
  acao.addEventListener('pointermove', e => { if (e.pointerId !== idB || !freiar) return; const d = ob - e.clientY; if (Math.abs(d) > 40) { ob = e.clientY + Math.sign(d) * 6; P.poeFreio(ent.freio + Math.sign(d), 1); } });
  let soltei = -1e9; const solta = e => { if (e.pointerId !== idB) return; idB = null; soltei = e.timeStamp; ent.rapido = false; ent.segura = false; ent.solturas++; acao.classList.remove('ap'); }; acao.addEventListener('pointerup', solta); acao.addEventListener('pointercancel', solta); acao.addEventListener('lostpointercapture', solta);
  const lin = e => { const r = tr[0].getBoundingClientRect(), k = 4 - Math.floor((e.clientY - r.top) / r.height); P.poeFreio(cl(k, 0, 4), 1); };
  fre.addEventListener('pointerdown', e => { e.preventDefault(); primeiro(); idF = e.pointerId; lin(e); try { fre.setPointerCapture(e.pointerId); } catch (x) { /* toque de teste */ } }); fre.addEventListener('pointermove', e => { if (e.pointerId === idF) lin(e); }); const sf = e => { if (e.pointerId === idF) idF = null; }; fre.addEventListener('pointerup', sf); fre.addEventListener('pointercancel', sf);
  for (const n of ['touchstart', 'touchmove', 'gesturestart', 'dblclick', 'contextmenu']) el.addEventListener(n, e => e.preventDefault(), { passive: false }); // sem lupa, zoom nem menu do Safari
  const tecla = (b, f) => { let id = null; b.addEventListener('pointerdown', e => { id = e.pointerId; primeiro(); }); b.addEventListener('pointerup', e => { if (e.pointerId === id) f(); id = null; }); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }); };
  tecla($('.p-isca'), () => P.aoIsca && P.aoIsca()); tecla($('.p-som'), () => { const m = $('.p-som').classList.toggle('mudo'); P.aoSom && P.aoSom(m); }); tecla($('.p-clima'), () => P.aoClima && P.aoClima()); P.clima = v => { const b = $('.p-clima'); b.hidden = !v; if (v) b.dataset.c = v; el.classList.toggle('palido', v !== 'sol'); };
  tecla(res.querySelector('button'), () => P.aoDevolver && P.aoDevolver());
  // teclado, para testar no computador
  const K = {}; const tk = () => { if (idA === null) { ent.ax = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); ent.ay = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0); } };
  addEventListener('keydown', e => { if (e.repeat || !el.classList.contains('v') || e.target.tagName === 'BUTTON' && e.target !== acao) return; K[e.code] = 1; tk(); if (e.code === 'Space') { e.preventDefault(); primeiro(); ent.segura = true; ent.rapido = e.timeStamp - soltei < 280; ent.toques++; } if (e.code === 'KeyE') P.poeFreio(ent.freio + 1, 1); if (e.code === 'KeyQ') P.poeFreio(ent.freio - 1, 1); }); addEventListener('keyup', e => { K[e.code] = 0; tk(); if (e.code === 'Space' && idB === null) { ent.segura = false; ent.solturas++; } });

  const G = {}, so = (k, v, f) => { if (G[k] !== v) { G[k] = v; f(v); } }, cls = (e, n, v) => e.classList.toggle(n, !!v), VOLTA = 2 * Math.PI * 49;
  P.mostra = v => cls(el, 'v', v);
  tecla($('.p-ceva'), () => P.aoCeva && P.aoCeva()); P.ceva = v => so('cev', !!v, k => cls($('.p-ceva'), 'v', k)); // ceva
  // texto do botão; ja = hora de fisgar; anel 0..1
  P.botao = (txt, { ja = 0, anel = 0 } = {}) => { so('txt', txt || '', v => { cls(acao, 'fora', !v); if (v) acao.querySelector('span').textContent = v; }); so('ja', !!ja, v => cls(acao, 'ja', v)); const a = Math.round(anel * 200) / 200; so('anel', a, v => { cls(an, 'v', v > 0); an.style.strokeDasharray = `${v * VOLTA} ${VOLTA + 9}`; }); };
  P.poeFreio = (k, avisa) => { k = cl(k, 0, 4); if (k === ent.freio && avisa) return; ent.freio = k; tr.forEach((b, i) => cls(b, 'on', 4 - i <= k)); cls(fre, 'forte', k > 2); fre.setAttribute('aria-valuenow', k + 1); if (avisa && P.aoFreio) P.aoFreio(k); }; P.poeFreio(2);
  P.freio = v => { freiar = v; so('fre', v, x => cls(fre, 'v', x)); };
  // arco: 0..1 da tensão, posição na tela, risco 0..1 pinta de laranja
  const ARC = 40, pt = a => [Math.cos(a) * ARC, Math.sin(a) * ARC].map(v => v.toFixed(2)).join(' '), A0 = -Math.PI * .92, A1 = -Math.PI * .08, traco = f => { const b = A0 + (A1 - A0) * cl(f, .004, 1); return `M${pt(A0)}A${ARC} ${ARC} 0 0 1 ${pt(b)}`; }; for (const c of ['.l', '.f']) arco.querySelector(c).setAttribute('d', traco(1)); const cheio = arco.querySelector('.c'), met = arco.querySelector('span');
  P.arco = (v, x, y, ten, risco, metros) => { so('arv', !!v, k => cls(arco, 'v', k)); if (!v) return; arco.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; so('ten', Math.round(cl(ten) * 120), k => cheio.setAttribute('d', traco(k / 120))); so('cor', Math.round(risco * 12), k => { const q = k / 12, m = (a, b) => Math.round(a + (b - a) * q); cheio.style.stroke = `rgb(${m(243, 255)},${m(241, 96)},${m(232, 52)})`; cheio.style.strokeWidth = 3.5 + 2 * q; }); so('met', Math.round(metros), k => { met.textContent = k + ' m'; }); };
  let tD = 0; P.dica = (txt, dur = 0) => { so('dic', txt || '', v => { cls(dica, 'v', v); if (v) dica.textContent = v; }); tD = txt && dur ? dur : 0; };
  // salto: some tudo menos o arco; nas primeiras vezes, uma frase curta ao lado do botão
  const mini = $('.p-mini'); P.salto = (v, txt) => { so('sal', !!v, k => cls(el, 'salto', k)); so('min', v && txt || '', k => { cls(mini, 'v', k); if (k) mini.textContent = k; }); };
  let tF = 0; P.fim = (a, b, dur = 3.6) => { fim.firstChild.textContent = a; fim.lastChild.textContent = b || ''; cls(fim, 'v', a); tF = a ? dur : 0; };
  P.isca = (a, b) => { so('isc', a + b, () => { topo.querySelector('b').textContent = a; topo.querySelector('small').textContent = b; }); }; P.topo = v => so('top', !!v, k => cls(topo, 'fora', !k)); P.anda = v => so('and', !!v, k => { anda.hidden = !k; });
  P.resultado = r => { if (!r) { cls(res, 'v', 0); return; } res.querySelector('h2').textContent = r.nome; res.querySelector('p').textContent = r.linha; P.peso(0); cls(res, 'v', 1); }; P.peso = kg => { /* redondos: miúdo com duas casas (0,15), senão 150 g virava 0,1 */ const t = kg.toFixed(kg < .995 ? 2 : 1).replace('.', ','); so('kg', t, v => { res.querySelector('strong').innerHTML = v + '<small>kg</small>'; }); };
  P.quadro = dt => { if (tD > 0 && (tD -= dt) <= 0) P.dica(''); if (tF > 0 && (tF -= dt) <= 0) cls(fim, 'v', 0); };
  P.arrasto = () => { const r = [ent.gx, ent.gy]; ent.gx = ent.gy = 0; return r; };
  return P;
}
