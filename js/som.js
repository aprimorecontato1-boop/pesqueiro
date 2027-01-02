import { rajadaEm, G as GL } from './glob.js';
// Som do pesqueiro: gravações livres (CC0) da pasta som/ + o que não existe gravado (catraca em cinco velocidades, linha rangendo, linha cortando a água), montado aqui.
const VOLTA = { dia: 13.8, tarde: 13.8, lago: 7.7337, vento: 13.8, manivela: 2 }; // volta exata de cada som contínuo
const SOLTOS = ['agua1', 'agua2', 'agua3', 'aguao', 'aguao2', 'plop', 'bolha', 'guizo', 'arremesso', 'puxao', 'estouro', 'mad0', 'mad1', 'mad2', 'mato0', 'mato1', 'mato2', 'ave1', 'ave2', 'ave3', 'sapo1', 'sapo2', 'toque', 'sino', 'freio'];
SOLTOS.push('racao'); // ceva
const CLIQUES = [9, 18, 34, 58, 92]; // batidas da catraca por segundo em cada nível do freio
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, rnd = (a, b) => a + Math.random() * (b - a), um = (...L) => L[Math.random() * L.length | 0], ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function criarSom() {
  const S = { pronto: false, mudo: false, ultimo: 0 }, B = {}, A = {}, crus = {}, ouv = { x: 0, z: 0, r: 0 }; let c = null, filtro = null, geral, fundo, perto, passo = 0, proxBicho = 3, proxAgua = 2, venta = .5, ventaQ = .5, abafa = 0, ranger = 0, pia = null;
  // baixa antes do toque; só decodifica quando o iPhone libera o áudio
  const nomes = [...Object.keys(VOLTA), ...SOLTOS]; const baixando = Promise.all(nomes.map(async n => { try { crus[n] = await (await fetch('som/' + n + '.mp3')).arrayBuffer(); } catch (e) { crus[n] = null; } }));
  const novo = (s, f) => { const b = c.createBuffer(1, Math.round(s * c.sampleRate), c.sampleRate), d = b.getChannelData(0); f(d, c.sampleRate); return b; };
  const laco = (n, buf, saida, ini = 0, fim = buf.duration) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.loop = true; s.loopStart = ini; s.loopEnd = fim; g.gain.value = 0; s.connect(g); g.connect(saida); s.start(0, ini + Math.random() * (fim - ini)); A[n] = { g: g.gain, r: s.playbackRate, v: 0 }; return A[n]; };

  function catracas() { // tira batidas soltas da gravação do freio e remonta no ritmo de cada nível: subir de nível muda o ritmo sem afinar o som
    const src = B.freio.getChannelData(0), sr = c.sampleRate, w = Math.round(sr * .017), G = []; let mx = 0; for (const v of src) mx = Math.max(mx, Math.abs(v)); for (let i = Math.round(sr * .12); i < src.length - w * 2 && G.length < 14; i++) if (Math.abs(src[i]) > mx * .42) { G.push(i - Math.round(sr * .0015)); i += w; }
    CLIQUES.forEach((hz, k) => { const n = Math.max(12, Math.round(hz * 1.6)), dur = n / hz; laco('cat' + k, novo(dur, (d, sr) => { for (let j = 0; j < n; j++) { const at = Math.round((j + rnd(-.05, .05)) / hz * sr), g = G[Math.random() * G.length | 0], v = rnd(.72, 1) * (j % 2 ? .86 : 1) / mx, L = Math.min(w, Math.round(sr / hz * 1.7)); for (let i = 0; i < L; i++) d[(at + i + d.length) % d.length] += src[g + i] * v * (1 - (i / L) ** 2); } }), perto); });
  }
  function fabrica() {
    // linha cortando a água: chiado que ondula
    laco('risca', novo(2.4, (d, sr) => { let a = 0, b = 0; const N = d.length; for (let i = 0; i < N; i++) { const t = i / N, w = Math.random() * 2 - 1; a += (w - a) * .42; b += (a - b) * .06; d[i] = (a - b) * (.55 + .28 * Math.sin(t * 6.2832 * 7) + .17 * Math.sin(t * 6.2832 * 19 + 1)) * .8; } for (let i = 0; i < 900; i++) { const k = i / 900; d[i] = d[i] * k + d[N - 900 + i] * (1 - k); } }), perto, 0, 2.4 - 900 / c.sampleRate);
    // linha no limite: náilon que gruda e solta, com a vara estalando por baixo
    B.range = [0, 1, 2].map(k => novo(.62 + k * .16, (d, sr) => { const N = d.length; let f = 52 + k * 13, fase = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0; for (let i = 0; i < N; i++) { const t = i / N; f += (rnd(-1, 1) * 260 + (74 + k * 22 + 46 * Math.sin(t * 5 + k) - f) * 9) / sr; fase += f / sr; let e = 0; if (fase > 1) { fase -= 1; e = rnd(.4, 1); } const w1 = 2 * Math.cos(6.2832 * (1250 + 380 * t + 170 * k) / sr), w2 = 2 * Math.cos(6.2832 * (420 + 60 * k) / sr); const a = e + w1 * .986 * y1 - .972 * y2; y2 = y1; y1 = a; const b = e + w2 * .994 * z1 - .988 * z2; z2 = z1; z1 = b; d[i] = (a * .1 + b * .045) * Math.sin(Math.PI * Math.min(1, t * 6) / 2) * (1 - t) ** .7; } }));
    // chuva: chiado largo na água e na mata, mais milhares de gotas curtas; e os pingos perto, na aba do boné e nas tábuas
    laco('chuva', novo(4.3, (d, sr) => { const N = d.length; let a = 0, b = 0, g = 0; for (let i = 0; i < N; i++) { const w = Math.random() * 2 - 1; a += (w - a) * .55; b += (a - b) * .09; g += (w - g) * .02; d[i] = (a - b) * .26 + g * .5; } const m = 900; for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * k + d[N - m + i] * (1 - k); }
      for (let j = 0; j < 3800; j++) { const at = Math.random() * N | 0, f = 6.2832 * rnd(1400, 6200) / sr, v = .34 * Math.random() ** 3, L = Math.round(sr * rnd(.002, .007)); for (let i = 0; i < L; i++) d[(at + i) % N] += Math.sin(f * i) * v * (1 - i / L) ** 2; } }), fundo, 0, 4.3 - 900 / c.sampleRate);
    laco('pingos', novo(5.1, (d, sr) => { const N = d.length; for (let j = 0; j < 150; j++) { const at = Math.random() * N | 0, oco = Math.random() < .4, f = 6.2832 * (oco ? rnd(240, 520) : rnd(900, 2300)) / sr, v = (oco ? .5 : .28) * (.25 + .75 * Math.random() ** 2), L = Math.round(sr * (oco ? .034 : .014)); for (let i = 0; i < L; i++) d[(at + i) % N] += (Math.sin(f * i) + (i < 40 ? (Math.random() * 2 - 1) * .8 : 0)) * v * (1 - i / L) ** 3; } }), perto);
    // lance: linha saindo do carretel solto, um zumbido de voltas rápidas com o chiado do fio nos passadores
    laco('zune', novo(1.5, (d, sr) => { const N = d.length; let a = 0, b = 0; for (let i = 0; i < N; i++) { const t = i / sr, w = Math.random() * 2 - 1; a += (w - a) * .5; b += (a - b) * .12; let v = 0; for (let k = 1; k < 7; k++) v += Math.sin(6.2832 * 124 * k * t + k * k) / (k + 1); d[i] = v * .10 * (.75 + .25 * Math.sin(6.2832 * 22 * t)) + (a - b) * .34; } for (let i = 0; i < 700; i++) { const k = i / 700; d[i] = d[i] * k + d[N - 700 + i] * (1 - k); } }), perto, 0, 1.5 - 700 / c.sampleRate);
    // mar: quatro ondas de tamanhos diferentes. Cada uma cresce num ronco, quebra num estouro largo e recua chiando na areia
    if (globalThis.LAGO === 'cabo') laco('mar', novo(26.7, (d, sr) => { const N = d.length, W = [[0, 1], [6.5, .62], [13.6, .9], [20, .7]]; let a = 0, b = 0, g = 0, h = 0; for (let i = 0; i < N; i++) { const t = i / sr, w = Math.random() * 2 - 1; let ro = .10, es = .03, ch = .05; for (const [q, f] of W) { let u = t - q; if (u < -3.2) u += 26.7; if (u > 23.5) u -= 26.7; if (u < -3.2 || u > 7) continue; ro += f * (u < 0 ? .5 * ((u + 3.2) / 3.2) ** 2 : .62 * Math.exp(-u * 1.1)); es += f * (u < 0 ? .25 * Math.max(0, 1 + u / .5) ** 2 : .9 * Math.exp(-u * 1.5) * Math.min(1, .28 + u * 4)); ch += f * (u < .3 ? 0 : .5 * Math.min(1, (u - .3) / .9) * Math.exp(-(u - .3) * .62)); } g += (w - g) * .018; h += (g - h) * .018; a += (w - a) * .22; b += (a - b) * .03; d[i] = (h * 9 * ro + (a - b) * .62 * es + (w - a) * .15 * ch) * .8; } const m = 2400; for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * k + d[N - m + i] * (1 - k); } }), fundo, 0, 26.7 - 2400 / c.sampleRate);
    // linha tensa cantando no vento
    laco('canta', novo(2.5, (d, sr) => { const N = d.length, L = [418, 421.2, 836.4, 1257]; for (let i = 0; i < N; i++) { const t = i / sr; let v = 0; L.forEach((f, k) => { v += Math.sin(6.2832 * Math.round(f * 2.5) / 2.5 * t + k) * [.5, .4, .2, .1][k]; }); d[i] = v * .3 * (.7 + .3 * Math.sin(t * 6.2832 * 2)); } }), perto);
  }
  S.iniciar = async () => {
    if (c) { if (c.state !== 'running') c.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* navegador antigo */ }
    c = new AC({ latencyHint: 'interactive' }); { const b = c.createBufferSource(); b.buffer = c.createBuffer(1, 1, c.sampleRate); b.connect(c.destination); b.start(0); } c.resume(); // o iPhone só libera se algo tocar dentro do toque
    geral = c.createGain(); geral.gain.value = S.mudo ? 0 : 1.15; const cp = c.createDynamicsCompressor(); cp.threshold.value = -13; cp.ratio.value = 4; cp.attack.value = .004; cp.release.value = .18; filtro = c.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 19000; filtro.Q.value = .5; geral.connect(filtro); filtro.connect(cp); cp.connect(c.destination); fundo = c.createGain(); perto = c.createGain(); fundo.connect(geral); perto.connect(geral);
    await baixando; await Promise.all(nomes.map(n => crus[n] && new Promise(ok => { c.decodeAudioData(crus[n], b => { B[n] = b; crus[n] = null; ok(); }, ok); })));
    for (const n in VOLTA) if (B[n]) laco(n, B[n], n === 'manivela' ? perto : fundo, .1, .1 + VOLTA[n]); if (B.freio) catracas(); fabrica(); S.pronto = true;
  };
  // câmera lenta do salto: o mundo fica longe e abafado; volta de uma vez para a pancada na água
  S.lento = k => { if (!c || !S.pronto) return; const a = c.currentTime; if (k > 0) toca('arremesso', .5 * k, .42, { grave: 420 }); filtro.frequency.setTargetAtTime(k > 0 ? 19000 * Math.pow(520 / 19000, k) : 19000, a, k > 0 ? .07 : .018); if (!S.mudo) geral.gain.setTargetAtTime(k > 0 ? 1.15 * (1 - .5 * k) : 1.15, a, k > 0 ? .08 : .018); };
  S.acorda = () => { if (c && c.state !== 'running') c.resume(); };
  S.calar = v => { S.mudo = v; if (c) geral.gain.setTargetAtTime(v ? 0 : 1.15, c.currentTime, .05); };
  S.pausar = v => { if (c) v ? c.suspend() : c.resume(); };
  // solta um som; com {x,z} ele vem do lugar certo e mais baixo de longe
  const toca = (n, vol = 1, taxa = 1, { at = 0, x, z, lado = 0, grave = 0, saida } = {}) => {
    const b = typeof n === 'string' ? B[n] : n; if (!c || !b || !S.pronto) return; let atraso = at; if (x !== undefined) { const dx = x - ouv.x, dz = z - ouv.z, d = Math.hypot(dx, dz); vol *= 1 / (1 + d * .055); lado = cl(Math.sin(Math.atan2(dx, -dz) - ouv.r) * .85, -.8, .8); atraso += d / 343; }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = taxa; g.gain.value = vol; s.connect(g); let u = g; if (grave) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = grave; u.connect(f); u = f; } if (lado && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = lado; u.connect(p); u = p; } u.connect(saida || perto); s.start(c.currentTime + atraso); S.ultimo = c.currentTime;
  };
  S.toca = toca;
  S.oficina = () => c && S.pronto ? { c, fundo, perto, novo, laco, vai, A } : null; // chuva.js: peças para montar e misturar os sons da chuva
  // ---- água: cada coisa tem a sua
  S.isca = (x, z, f = .5) => { toca('plop', .5 + f * .4, rnd(.95, 1.15), { x, z }); toca('agua3', .25 + f * .3, rnd(1, 1.2), { x, z, at: .03 }); };
  S.belisca = (x, z, f = .4) => { toca('plop', .55 * f + .12, rnd(1.35, 1.7), { x, z }); };
  S.rebojo = (x, z, f = .5) => { toca('aguao', .5 + .7 * f, rnd(.5, .6) - .08 * f, { x, z, grave: 900 }); toca('bolha', .5 * f, rnd(.55, .7), { x, z, at: .16, grave: 1400 }); toca('bolha', .35 * f, rnd(.6, .85), { x, z, at: .34, grave: 1600 }); };
  S.rabada = (x, z, f = .5) => { toca(um('agua1', 'agua2'), .35 + .75 * f, rnd(.82, 1.05) - .15 * f, { x, z }); if (f > .45) toca('aguao2', .6 * f, rnd(.8, .95), { x, z }); };
  S.sai = (x, z, f = .6) => { toca('aguao2', .7 + .7 * f, rnd(1.02, 1.14) - .2 * f, { x, z }); toca('agua1', .5 + .3 * f, rnd(1.05, 1.2), { x, z }); toca('agua2', .35, rnd(1.2, 1.4), { x, z, at: .22 }); };
  S.cai = (x, z, f = .7) => { toca('aguao', .8 + 1.1 * f, rnd(.92, 1.02) - .24 * f, { x, z }); toca('estouro', .25 + .5 * f, .5, { x, z, grave: 700 }); toca('aguao2', .6 + .6 * f, rnd(.62, .72), { x, z, at: .015 }); for (let i = 0; i < 4; i++) toca(um('agua1', 'agua2', 'agua3'), rnd(.12, .3) * (.6 + f), rnd(1, 1.35), { x, z, at: .32 + i * rnd(.09, .16) }); };
  S.respira = (x, z) => { toca('aguao2', .5, .72, { x, z, grave: 1500 }); toca('bolha', .7, .5, { x, z, at: .3 }); toca('agua3', .3, .8, { x, z, at: .12 }); };
  S.pinga = (f = 1) => { for (let i = 0; i < 5; i++) toca(um('plop', 'agua3'), .1 * f, rnd(1.5, 2.1), { at: i * rnd(.08, .2) }); };
  // ---- vara, linha e pescador
  S.carrega = () => toca('puxao', .16, .8); S.lanca = f => { toca('arremesso', .45 + .4 * f, 1.02 + .2 * f); toca('puxao', .22, 1.3, { at: .03 }); };
  S.fisgada = f => { toca('puxao', .85, .85); toca('arremesso', .28, 1.8); toca('estouro', .25 * f, .7, { grave: 900 }); };
  S.arrebenta = () => { toca('estouro', 1.1, 1.45); toca('puxao', .5, 1.35, { at: .03 }); toca('arremesso', .3, 2, { at: .02 }); };
  S.solta = () => { toca('puxao', .35, 1.5); }; S.clique = () => toca('toque', .28, 1.25); S.ponto = () => toca('toque', .2, 1.7); S.ok = () => toca('sino', .16, 1);
  S.passo = (mad, f = 1) => { passo = (passo + 1 + (Math.random() * 2 | 0)) % 3; toca((mad ? 'mad' : 'mato') + passo, (mad ? .4 : .24) * f, rnd(.9, 1.08)); };
  const vai = (n, v, t = .3) => { const a = A[n]; if (a && Math.abs(a.v - v) > .002) { a.v = v; a.g.setTargetAtTime(v, c.currentTime, t); } };
  // a cada quadro. e: { cam:{x,z,r}, solta m/s, puxa m/s, tensao 0..1, briga, beira 0..1 (água debaixo do píer), quieto, risca 0..1 }
  const lerpTarde = el => el == null ? .5 : el > 32 ? .18 : el > 20 ? .5 - (el - 20) * .027 : .5; // tempo: o som de fim de tarde some com o sol alto
  S.quadro = (dt, e) => {
    if (!c || !S.pronto) return; Object.assign(ouv, e.cam); const agora = c.currentTime;
    abafa += ((e.briga ? .52 : e.quieto ? .72 : 1) - abafa) * Math.min(1, dt * 2.5); fundo.gain.setTargetAtTime(abafa, agora, .1); venta = (.05 + .32 * rajadaEm(e.cam ? e.cam.x : 0, e.cam ? e.cam.z : 0)) * GL.uVento.value; // a mesma rajada que verga o capim
    const ch = cl(e.chuva || 0), ne = cl(e.nevoa || 0); const nt = S.noite || 0; vai('dia', .62 * (1 - .92 * nt) * (1 - .8 * ch) * (1 - .45 * ne), 1); vai('tarde', (GL.uSolV.value > .5 ? lerpTarde(S.elSol) : .16) * (1 - .7 * nt) * (1 - .6 * ch), 1); vai('vento', venta * (1 - .6 * ne) + .12 * ch, 1); if (!S.chuvaDeFora) { vai('chuva', .85 * Math.pow(ch, .8), .8); vai('pingos', .5 * ch * ch, .8); } /* chuva.js mistura a chuva pelo lugar */ vai('lago', .12 + .3 * (e.beira || 0), .6);
    if (A.mar) { const q = globalThis.COSTA ? Math.abs(globalThis.COSTA(ouv.x, ouv.z)) : 8; vai('mar', .10 + .62 * Math.exp(-Math.max(0, q - 4) / 26), .8); vai('dia', 0, 1); vai('tarde', 0, 1); proxBicho = 9; }
    // freio: cinco velocidades de catraca, uma passa para a outra
    const v = e.solta || 0, hz = v < .05 ? 0 : 7 + v * 24, T = cl(e.tensao || 0); for (let k = 0; k < 5; k++) { const ant = k ? CLIQUES[k - 1] : 4, pos = CLIQUES[k + 1] || 200, q = hz <= 0 ? 0 : hz < CLIQUES[k] ? ss(ant, CLIQUES[k], hz) : k === 4 ? 1 : 1 - ss(CLIQUES[k], pos, hz); vai('cat' + k, q * (.34 + .3 * T + k * .05), hz ? .03 : .05); if (A['cat' + k] && q > .01) A['cat' + k].r.setTargetAtTime(cl(hz / CLIQUES[k], .75, 1.3), agora, .04); }
    const p = e.puxa || 0; vai('manivela', p > .04 ? .16 + .2 * cl(p) : 0, .05); if (A.manivela) A.manivela.r.setTargetAtTime(cl(.55 + p * .55, .5, 1.6), agora, .06);
    vai('zune', e.sai > .02 ? .05 + .20 * e.sai : 0, e.sai > .02 ? .04 : .05); if (A.zune) A.zune.r.setTargetAtTime(.45 + 1.1 * (e.sai || 0), agora, .05); // lance
    vai('risca', (e.risca || 0) * .5, .08); if (A.risca) A.risca.r.setTargetAtTime(.8 + .5 * (e.risca || 0), agora, .1); vai('canta', ss(.30, .9, T) * .13, .07); if (A.canta) A.canta.r.setTargetAtTime(.72 + .75 * T, agora, .05); /* pesca75: a linha canta com o peso do peixe e sobe de tom com ele; antes só acima de 50% da força, quase sem volume */
    ranger -= dt; if (T > .62 && ranger < 0) { const f = ss(.62, 1, T); toca(B.range[Math.random() * 3 | 0], .16 + .55 * f, .85 + .4 * f + rnd(-.06, .06)); ranger = rnd(.75, 1.1) - .5 * f; }
    proxBicho -= dt * (e.briga ? .5 : 1); if (proxBicho < 0) { proxBicho = rnd(2.6, 7.5); const s = Math.max(rnd(0, 1), ch > .3 || nt > .5 ? .72 : 0); /* na chuva as aves calam e os sapos cantam */ if (s < .72) toca(um('ave1', 'ave2', 'ave3'), rnd(.05, .17), rnd(.9, 1.1), { lado: rnd(-.8, .8), saida: fundo }); else if (s < .86) toca(um('sapo1', 'sapo2'), rnd(.04, .1), rnd(.85, 1.1), { lado: rnd(-.8, .8), saida: fundo }); else toca(um('agua1', 'agua2'), rnd(.05, .12), rnd(.8, 1.1), { lado: rnd(-.7, .7), grave: 2200, saida: fundo }); }
    proxAgua -= dt; if (e.beira > .3 && proxAgua < 0) { proxAgua = rnd(1.4, 4); toca(um('bolha', 'plop', 'agua3'), rnd(.04, .1) * e.beira, rnd(.55, .9), { lado: rnd(-.4, .4), grave: 1500, saida: fundo }); }
  };
  S.dados = () => ({ estado: c && c.state, sons: Object.keys(B).length, lacos: Object.fromEntries(Object.entries(A).map(([k, a]) => [k, +a.v.toFixed(2)])) });
  return S;
}
