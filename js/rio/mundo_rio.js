// O rio em pedaços: monta e solta chão, mata, parede e linha da beira em volta do caiaque, em fatias de poucos milésimos por quadro.
// Tudo sai do lugar (sorteio pela posição): passar de novo pelo mesmo ponto mostra a mesma mata.
import * as THREE from '../three.module.js';
import { RIO_JOGO } from './qual_rio.js';
import * as T from './terreno_rio.js';
import { materialChao, materialParede, ATE } from './chao_rio.js';
import { zona, naBoca, marcas, IGAPO, BARRANCO, JAUARI, PAUS, CAMPO } from './trecho_rio.js';
import { criarCisco, geraCisco, CASA } from './cisco_rio.js';
const H = (i, j, s) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 2246822519 | 0) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 2246822519 | 0); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const TIPOS = ['jauari', 'cortina', 'jovem', 'alta', 'cipo', 'larga', 'sombra', 'emerg', 'angico', 'moita1', 'moita2', 'samam'];
const C = 64, Q = 128, B = 32, FIM = 1600, PERTO = 1500, MIUDO = 122, NB = 1024;
// mesmas camadas da etapa 2 (pedacos_rio.js), para as árvores caírem nos mesmos lugares
const SEM = 20240108, CAM = [[0, 6, 2, 16, .93, .75, 1.3, 0], [0, 10.5, 16, 46, .85, .95, 1.45, 0], [1, 4.6, .8, 7, .75, .6, 1.35, 0], [2, 3.6, .5, 3, .55, .7, 1.25, .48], [4, 22, .6, 5, .6, .7, 1.3, 0]];
// touceiras postas à mão, das fotos: [z, quanto dentro da água, tamanho], na margem oeste
const FIXAS = () => [[134, 1.2, 1.0], [125, 2.2, .85], [66, 1, 1.1], [57, 2, .9], [41, 1, 1.15], [33, 1.6, .95], [12, 1.2, 1.1]].map(([z, q, e]) => { let x = -90; while (x > -200 && T.margem(x, z) < -q) x -= .25; return ['jauari', x, z, z, e, 0]; }).concat([['galho', 18.4, 97.6, 2.5, 1.7, 0]]);
const longeDe = (x, z, X, Z, l) => { const a = Math.max(X - x, 0, x - X - l), b = Math.max(Z - z, 0, z - Z - l); return Math.sqrt(a * a + b * b); };
export function criarMundo({ grupo, tex, verde, renderer: r, beira }) {
  const fixas = FIXAS().concat(marcas()), mC = materialChao(tex), mP = materialParede(), cisco = criarCisco({ grupo });
  // ---------- plantas, parede de um pedaço de 64 m ----------
  function* geraPlantas(c) {
    const X = c.i * C, Z = c.j * C, L = [], mi = [], dc = T.beiraLisa(X + 32, Z + 32); let n = 0; c.V = []; c.mi = []; c.P = null; if (dc > 125 || dc < -70) return;
    const grade = s => { const r = []; for (let j = Math.ceil(Z / s); j * s < Z + C; j++) for (let i = Math.ceil(X / s); i * s < X + C; i++) r.push(i, j); return r; };
    // uma passada por tipo de peça: s = distância entre elas, junto = quanto sai do lugar, f(d, zona, sorteio, x, z, praia) devolve [peça, tamanho] ou nada. d = metros para dentro do mato (negativo: na água)
    const passada = function* (s, k, de, ate, f, l = L, alc = 0) { const g = grade(s); for (let q = 0; q < g.length; q += 2) { if (!(++n & 31)) yield; const i = g[q], j = g[q + 1], x = Math.fround((i + (H(i, j, k) - .5) * .8 + .5 * (j & 1)) * s), z = Math.fround((j + (H(i, j, k + 1) - .5) * .8) * s), d0 = T.beiraLisa(x, z); if (d0 < de - 5 || d0 > ate + 20) continue; const m = T.margem(x, z), pr = T.praia(x, z), d = pr > .02 && m > -.5 ? m - T.areia(x, z) * pr : m; if (d < de || d > ate) continue; const r = f(d, zona(x, z), w => H(i, j, k + 2 + w), x, z, pr); if (r) l.push([r[0], x, z, H(i, j, k + 9) * 6.283, r[1], 0, alc]); } };
    // mata em camadas: fundo alto, frente fechada, arbusto debruçado, palmeira, árvore com o pé na água
    const ma = RIO_JOGO.mata || 1;
    // campo alagado: capim alto até a mata baixa do fundo, com uma árvore aqui e outra ali. Por cima dele se vê longe
    yield* passada(2.6, 320, -.5, 30, (d, zo, h, x, z, pr) => zo !== CAMPO || pr > .1 || h(0) > .93 - .012 * d ? null : ['k1', (.55 + .55 * T.ruido(x * .05, z * .05, 321) + .25 * h(2)) * (d < 2 ? .8 : 1)]);
    yield* passada(5.2, 340, 30, 72, (d, zo, h, x, z) => zo !== CAMPO || h(0) > .9 ? null : ['k1', 1.15 + .5 * h(2)]);
    yield* passada(8.5, 360, 1.5, 60, (d, zo, h, x, z) => zo !== CAMPO || h(0) > .05 + .10 * T.ruido(x * .02, z * .02, 323) ? null : h(1) < .45 ? [h(3) < .5 ? 'a1' : 'a2', .7 + .35 * h(2)] : [['b1', 'b2', 'b3'][h(1) * 30 % 3 | 0], .55 + .45 * h(2)]);
    yield* passada(9, 380, 62, 92, (d, zo, h) => zo !== CAMPO || h(0) > .9 ? null : [['m1', 'm2', 'm4', 'm3'][h(1) * 4 | 0], .42 + .22 * h(2)]);
    yield* passada(9.5, 100, 9, 34, (d, zo, h) => zo === CAMPO || h(0) > .86 ? null : [['m1', 'm2', 'm4', 'm3'][h(1) * 4 | 0], ((h(0) < .16 ? .36 : 0) + 1.08 + .012 * d + .26 * h(2)) * ma]);
    yield* passada(7.2, 120, 2.6, 9, (d, zo, h) => zo === CAMPO || h(0) > .84 ? null : [zo === JAUARI ? (h(1) < .6 ? 'm3' : 'm1') : ['m4', 'm1', 'm2', 'm4', 'm3'][h(1) * 5 | 0], (.74 + .34 * h(2)) * (ma * .5 + .5)]);
    yield* passada(4.0, 140, -.9, 3.2, (d, zo, h, x, z, pr) => pr > .5 && d < .2 || zo === BARRANCO && h(3) < .22 || naBoca(x, z) && d < 0 || h(0) > (zo === CAMPO ? .10 : .88) ? null : [['b1', 'b2', 'b3', 'b1'][h(1) * 4 | 0], .62 + .5 * h(2)]);
    yield* passada(6.5, 160, -1.6, 3.4, (d, zo, h, x, z, pr) => RIO_JOGO.palmeira === 0 || pr > .3 && d < .5 || naBoca(x, z) || zo === BARRANCO && d < 1 || h(0) > (zo === JAUARI ? .42 : .11) ? null : [h(1) < .5 ? 'pal' : 'pa2', .72 + .4 * h(2)]);
    yield* passada(7.5, 180, -7, -1, (d, zo, h, x, z, pr) => pr > .05 || naBoca(x, z) || zo === BARRANCO || h(0) > (zo === IGAPO ? .5 : zo === PAUS ? .24 : .10) ? null : [h(1) < .55 ? 'a1' : 'a2', .6 + .36 * h(2)]);
    yield* passada(6, 200, -4, 1.5, (d, zo, h, x, z, pr) => pr > .1 || naBoca(x, z) || h(0) > (zo === PAUS ? .42 : .09) ? null : ['galho', zo === PAUS ? 2.2 + 3.2 * h(1) * h(1) : 1.5 + 2 * h(1)]);
    // dos dois lados da clareira o mato desce até a água e esconde a quina da areia
    yield* passada(2.6, 280, -.8, 5, (d, zo, h, x, z, pr) => pr < .04 || pr > .72 || naBoca(x, z) || h(0) > .72 ? null : d > 1.5 && h(1) < .4 ? ['b2', .5 + .3 * h(2)] : h(1) < .7 ? ['b3', .36 + .26 * h(2)] : ['t1', 1]);
    // barranco: arbusto baixo agarrado na terra
    yield* passada(3.1, 300, -.6, 2.2, (d, zo, h, x, z, pr) => zo !== BARRANCO || pr > .3 || naBoca(x, z) || h(0) > .8 ? null : [h(1) < .6 ? 'b3' : h(1) < .8 ? 'b1' : 't5', h(1) < .8 ? .34 + .3 * h(2) : .9]);
    // capim fino dentro da água: faixa que engrossa e afina, fecha perto do mato e vai rareando para o rio, com janelas para a isca entrar
    const larg = (x, z, zo) => { const a = T.ruido(x * .055, z * .055, 301), b = T.ruido(x * .16, z * .16, 303); return Math.max(0, (a - .22) * 11 + (b - .5) * 4) * (zo === BARRANCO ? .45 : zo === JAUARI ? .8 : 1); };
    const cap = (d, zo, h, x, z, pr) => { if (naBoca(x, z) || T.beiraLisa(x, z) < -9) return null; const campo = pr > .02 ? Math.min(1, pr * 1.6) : 0; if (h(0) < campo && !(Math.abs(x) > 9 && T.ruido(x * .3, z * .3, 305) > .62)) return null; const W = larg(x, z, zo); if (d > .3) return h(0) < .30 ? [h(1) < .5 ? 't1' : 't6', .7 + .4 * h(2)] : null; const u = -d / Math.max(W, .01), ju = T.ruido(x * .62, z * .62, 307) * .65 + T.ruido(x * 1.7, z * 1.7, 309) * .35; /* nasce em touceira, com água no meio */ if (ju < .40 + .17 * Math.min(1.2, u) || u > 1.35 || h(3) < 1.05 * u * Math.min(u, 1) + (u > 1 ? .12 : 0)) return null; return [u < .3 ? ['t1', 't5', 't6'][h(1) * 3 | 0] : u < .75 ? ['t6', 't2', 't3', 't7'][h(1) * 4 | 0] : ['t3', 't4', 't8', 't7'][h(1) * 4 | 0], (1 - .30 * Math.min(u, 1.2)) * (.50 + .42 * h(2) + .62 * T.ruido(x * .21, z * .21, 311))]; };
    yield* passada(.62, 220, -8, 1.0, cap, mi, 42);
    // a mesma faixa vista de longe: menos peças, cada uma mais larga
    yield* passada(1.7, 240, -8, .8, (...a) => { const q = cap(...a), v = T.ruido(a[3] * .11, a[4] * .11, 313); /* de longe a faixa também sobe, desce e abre */ return q && v > .36 ? ['k1', q[1] * (.40 + 1.05 * v)] : null; }, mi, 118);
    // tufos soltos na frente da faixa, já com água dos dois lados
    yield* passada(1.9, 260, -9.5, -.6, (d, zo, h, x, z, pr) => { if (naBoca(x, z) || pr > .3) return null; const W = larg(x, z, zo), u = -d / Math.max(W, .01); return W < .8 || u < .8 || u > 1.9 || h(0) > .30 ? null : [h(1) < .5 ? 't4' : 't8', .5 + .4 * h(2)]; }, mi, 42);
    // na areia, poucos troncos que a cheia largou
    for (let j = Z / 16; j < Z / 16 + 4; j++) for (let i = X / 16; i < X / 16 + 4; i++) { if (H(i, j, 13) >= .16) continue; const x = (i + H(i, j, 11)) * 16, z = (j + H(i, j, 12)) * 16, d = T.margem(x, z); if (T.praia(x, z) > .8 && d > 1.5 && d < 20) L.push(['galho', x, z, H(i, j, 14) * 6.283, 1.1 + 1.5 * H(i, j, 15), 0]); }
    // cerrado de represa: sem palmeira e sem samambaia, folha mais seca, e uma faixa de barro limpa onde a água já esteve
    const seco = q => { const t = verde.faz(q), a = T.ruido(q[1] * .045, q[2] * .045, 521), k = a > .58 ? 1 : a < .38 ? 0 : (a - .38) / .2, ca = q[0][0] === 'k' || q[0][0] === 't'; t.i = ca ? [t.i[0] * 1.75, t.i[1] * 1.22, t.i[2] * .62] : [t.i[0] * (1.10 + .45 * k), t.i[1] * (.92 + .06 * k), t.i[2] * (.74 - .14 * k)]; return t; };
    // ilha do Paraná: o salgueiro manda
    if (RIO_JOGO.folha === 'ilha') { const TR = { m2: 'm1', m4: 'm3', a1: 'pal', a2: 'pal', b1: 'b3', b2: 'b3' }; for (const q of L) if (TR[q[0]] && H(Math.round(q[1] * 8), Math.round(q[2] * 8), 533) < .68) q[0] = TR[q[0]]; }
    if (RIO_JOGO.cerrado) { const TR = { m1: 'm2', m3: 'm4', b3: 'b2' }, lim = L.filter(q => { if (q[0] === 'galho') return true; const d = T.margem(q[1], q[2]), w = 1.6 + 3.4 * T.ruido(q[1] * .06, q[2] * .06, 523); if (q[0][0] !== 'k' && d < w || d < .4) return false; q[0] = TR[q[0]] || q[0]; const u = H(Math.round(q[1] * 8), Math.round(q[2] * 8), 525); /* mata aberta: árvore solta no lugar de metade dos maciços */ if (q[0][0] === 'm' && u < .5) { q[0] = ['e1', 'a1', 'a2', 'e1'][u * 8 | 0]; q[4] = (q[0] === 'e1' ? .44 : .62) + .5 * u; } return true; }); L.length = 0; L.push(...lim); const g2 = []; yield* passada(1.5, 420, .5, 4.5, (d, zo, h, x, z, pr) => pr > .1 || h(0) > .16 + .5 * Math.max(0, T.ruido(x * .09, z * .09, 529) - .45) * 2 ? null : ['k1', .22 + .26 * h(2)], g2, 90); yield* passada(1.9, 400, 2.2, 15, (d, zo, h, x, z, pr) => pr > .1 || T.ruido(x * .07, z * .07, 527) < .42 || h(0) > .62 ? null : ['k1', .30 + .32 * h(2)], g2, 90); mi.length = 0; mi.push(...g2); }
    yield; for (const q of L) { c.V.push(RIO_JOGO.cerrado ? seco(q) : verde.faz(q)); if (!(++n & 15)) yield; } for (const q of mi) { c.mi.push(RIO_JOGO.cerrado ? seco(q) : verde.faz(q)); if (!(++n & 15)) yield; }
    // parede escura de mata por trás das árvores
    const f = new Float32Array(81); for (let k = 0; k < 81; k++) { const x = X + (k % 9) * 8, z = Z + (k / 9 | 0) * 8; f[k] = T.beiraLisa(x, z) - (T.praia(x, z) > .02 ? T.areia(x, z) * T.praia(x, z) : 0) - (zona(x, z) === CAMPO ? 78 : 13); if (k % 9 === 8) yield; } const P = [];
    for (let b = 0; b < 8; b++) for (let a = 0; a < 8; a++) { const o = b * 9 + a, v = [f[o], f[o + 1], f[o + 10], f[o + 9]]; let k = 0; for (const q of v) k += q > 0; if (!k || k === 4) continue; const x = X + a * 8, z = Z + b * 8, c4 = [[x, z], [x + 8, z], [x + 8, z + 8], [x, z + 8]], e = []; for (let q = 0; q < 4; q++) { const p = v[q], w = v[(q + 1) % 4], q2 = (q + 1) % 4; if (p > 0 !== w > 0) { const t = p / (p - w); e.push([c4[q][0] + (c4[q2][0] - c4[q][0]) * t, c4[q][1] + (c4[q2][1] - c4[q][1]) * t]); } }
      for (let q = 0; q + 1 < e.length; q += 2) for (const [u, w] of [e[q], e[q + 1]]) P.push(u, w, (zona(u, w) === CAMPO ? .5 : ma) * 4.5 + 1.6 * T.ruido(u * .03, w * .03, 5) + 1.4 * T.ruido(u * .11, w * .11, 7)); }
    c.P = P;
  }
  // parede: uma malha só, refeita juntando os pedaços ligados
  const MW = 8000, gP = new THREE.BufferGeometry(), pP = new THREE.BufferAttribute(new Float32Array(MW * 12), 3), pA = new THREE.BufferAttribute(new Float32Array(MW * 8), 2), iP = new Uint16Array(MW * 6); for (let i = 0; i < MW; i++) iP.set([0, 1, 2, 2, 1, 3].map(v => v + i * 4), i * 6); pP.usage = pA.usage = THREE.DynamicDrawUsage; gP.setAttribute('position', pP); gP.setAttribute('aA', pA); gP.setIndex(new THREE.BufferAttribute(iP, 1)); gP.setDrawRange(0, 0);
  const oP = new THREE.Mesh(gP, mP); oP.name = 'parede'; oP.frustumCulled = false; oP.matrixAutoUpdate = false; grupo.add(oP);
  const juntaParede = () => { let n = 0; const p = pP.array, a = pA.array; for (const c of cel.values()) if (c.pronta && c.P) for (let k = 0; k + 5 < c.P.length && n < MW; k += 6) { const P = c.P, o = n * 12, q = n * 8; for (let s = 0; s < 2; s++) { const x = P[k + s * 3], z = P[k + s * 3 + 1], y = P[k + s * 3 + 2]; p[o + s * 6] = p[o + s * 6 + 3] = x; p[o + s * 6 + 1] = 0; p[o + s * 6 + 4] = y; p[o + s * 6 + 2] = p[o + s * 6 + 5] = z; a[q + s * 4] = 0; a[q + s * 4 + 2] = 1; a[q + s * 4 + 1] = a[q + s * 4 + 3] = y; } n++; } gP.setDrawRange(0, n * 6); for (const [b, k] of [[pP, 12], [pA, 8]]) { b.clearUpdateRanges(); b.addUpdateRange(0, n * k); b.needsUpdate = true; } S.parede = n * 2; };
  // ---------- linha da beira para a água: imagem de 1024 m que dá a volta (o que sai de um lado entra do outro) ----------
  const peq = new THREE.DataTexture(new Uint8Array(C * C), C, C, THREE.RedFormat), pos = new THREE.Vector2();
  function* geraBeira(c) { const X = c.i * C, Z = c.j * C, D = c.B = c.B || new Uint8Array(C * C), dc = T.beiraLisa(X + 32, Z + 32); if (dc > 60 || dc < -60) D.fill(dc > 0 ? 255 : 0); else for (let j = 0; j < C; j++) { for (let i = 0; i < C; i++) { const x = X + i + .5, z = Z + j + .5, d0 = T.beiraLisa(x, z), d = d0 > 6 ? 1 : d0 < -7 ? -3 : T.margem(x, z); D[j * C + i] = Math.max(0, Math.min(255, (d + 3) * 63.75)); } if (j % 4 === 3) yield; }
    peq.image.data.set(D); peq.needsUpdate = true; r.copyTextureToTexture(peq, beira, null, pos.set((X + 512) % NB + ((X + 512) % NB < 0 ? NB : 0), (Z + 512) % NB + ((Z + 512) % NB < 0 ? NB : 0))); c.B = null; }
  // ---------- chão ----------
  const RAS = { P: new Float32Array(9e4), N: new Float32Array(9e4), L: new Float32Array(9e4), I: new Uint16Array(2e5) }, HT = new Float32Array(400);
  // um bloco de casas de 8 m; terra e agua: divisões por casa. Devolve a malha e onde começa cada quadro de 32 m
  function* geraChao(X, Z, lado, terra, agua) { const { P, N, L, I } = RAS, partes = []; let v = 0, ni = 0;
    for (let b4 = 0; b4 < lado / B; b4++) for (let a4 = 0; a4 < lado / B; a4++) { const i0 = ni;
      for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const x0 = X + a4 * B + a * 8, z0 = Z + b4 * B + b * 8, dm = T.beiraLisa(x0 + 4, z0 + 4); if (dm < -22 || dm > ATE + 14 * T.praia(x0 + 4, z0 + 4) + 6) continue; const k = dm < -8 || dm > 12 ? agua : terra, s = 8 / k, w = k + 3, v0 = v;
        for (let q = 0; q < w; q++) { for (let p = 0; p < w; p++) HT[q * w + p] = T.altura(x0 + (p - 1) * s, z0 + (q - 1) * s); if (w > 6) yield; }
        for (let q = 0; q < w; q++) for (let p = 0; p < w; p++) { const pc = Math.min(k + 1, Math.max(1, p)), qc = Math.min(k + 1, Math.max(1, q)), saia = pc !== p || qc !== q, x = x0 + (pc - 1) * s, z = z0 + (qc - 1) * s, o = qc * w + pc, nx = HT[o - 1] - HT[o + 1], nz = HT[o - w] - HT[o + w], l = 1 / Math.hypot(nx, 2 * s, nz), j = v * 3; P[j] = x; P[j + 1] = HT[o] - (saia ? .5 : 0); P[j + 2] = z; N[j] = nx * l; N[j + 1] = 2 * s * l; N[j + 2] = nz * l; L[j] = T.praia(x, z); L[j + 1] = T.mato(x, z); L[j + 2] = 0; v++; }
        /* a saia só existe onde o vizinho é diferente: entre quadros iguais ela ficava enterrada */ const igual = (da, db) => { const a2 = a + da, b2 = b + db; if (a2 < 0 || b2 < 0 || a2 > 3 || b2 > 3) return 0; const xx = X + a4 * B + a2 * 8, zz = Z + b4 * B + b2 * 8, e = T.beiraLisa(xx + 4, zz + 4); return !(e < -22 || e > ATE + 14 * T.praia(xx + 4, zz + 4) + 6) && (e < -8 || e > 12 ? agua : terra) === k ? 1 : 0; }, p0 = igual(-1, 0), p1 = w - 1 - igual(1, 0), q0 = igual(0, -1), q1 = w - 1 - igual(0, 1);
        for (let q = q0; q < q1; q++) for (let p = p0; p < p1; p++) { const o = v0 + q * w + p; I[ni++] = o; I[ni++] = o + w; I[ni++] = o + 1; I[ni++] = o + 1; I[ni++] = o + w; I[ni++] = o + w + 1; } yield; }
      partes.push([i0, ni - i0]); }
    if (!ni) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, v * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N.slice(0, v * 3), 3)); g.setAttribute('aL', new THREE.BufferAttribute(L.slice(0, v * 3), 3)); const todo = I.slice(0, ni); g.setIndex(new THREE.BufferAttribute(todo.slice(), 1)); yield; g.computeBoundingSphere(); const o = new THREE.Mesh(g, mC); o.name = 'chao rio'; o.matrixAutoUpdate = false; return { o, todo, partes, ni }; }
  // o chão de longe esconde o quadro de 32 m que já tem malha fina por cima
  const recorta = q => { if (!q.m) return; const { o, todo, partes } = q.m, a = o.geometry.index; let n = 0; for (let k = 0; k < 16; k++) { if (q.esc[k]) continue; const [i, l] = partes[k]; a.array.set(todo.subarray(i, i + l), n); n += l; } o.geometry.setDrawRange(0, n); o.visible = n > 0; a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true; };
  const cel = new Map(), gra = new Map(), fino = new Map(), folhas = new Map(), ch = (i, j) => i * 4096 + j, NIV = [null, [4, 2], [7, 4], [13, 7]];
  const S = { tipos: {}, piorFatia: 0, piorQual: '', parede: 0, fila: 0, atraso: 0 }; let ref = null, fila = [], at = null, sujo = false, foi = null;
  const solta = m => { if (m) { grupo.remove(m.o); m.o.geometry.dispose(); } };
  const pai = f => { const i = Math.floor(f.i / 4), j = Math.floor(f.j / 4); return [gra.get(ch(i, j)), (f.j - j * 4) * 4 + f.i - i * 4]; };
  /** decide o que falta e o que sobra em volta de (x, z) */
  const planeja = (x, z) => { fila = []; let mudou = false;
    for (const c of cel.values()) { const d = c.d = longeDe(x, z, c.i * C, c.j * C, C); if (d > FIM + 80) { if (c.lig) verde.desliga(c.V); if (c.ligM) verde.desliga(c.mi); cel.delete(ch(c.i, c.j)); c.fora = true; mudou = true; } else if (c.pronta) { if (c.lig && d > PERTO + 60) { verde.desliga(c.V); c.lig = false; mudou = true; } if (c.ligM && d > MIUDO + 40) { verde.desliga(c.mi); c.ligM = false; } if (d > 470) c.temB = false; } }
    const n = Math.ceil((FIM + C) / C), ci = Math.floor(x / C), cj = Math.floor(z / C); for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const d = longeDe(x, z, i * C, j * C, C); if (d > FIM) continue; let c = cel.get(ch(i, j)); if (!c) { c = { i, j, d }; cel.set(ch(i, j), c); }
      if (!c.pronta) fila.push({ t: 'mata', d, p: d, c }); else { if (!c.lig && d < PERTO) { verde.liga(c.V); c.lig = true; mudou = true; } if (!c.ligM && d < MIUDO) { verde.liga(c.mi); c.ligM = true; } } if (!c.temB && d < 445) fila.push({ t: 'beira', d, p: d + 40, c }); }
    for (const [k, q] of gra) if (longeDe(x, z, q.i * Q, q.j * Q, Q) > 660) { solta(q.m); gra.delete(k); q.fora = true; }
    { const n = 6, ci = Math.floor(x / Q), cj = Math.floor(z / Q); for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const d = longeDe(x, z, i * Q, j * Q, Q); if (d < 570 && !gra.has(ch(i, j))) fila.push({ t: 'chao longe', d, p: d - 60, i, j }); } }
    for (const [k, f] of fino) { const d = longeDe(x, z, f.i * B, f.j * B, B); if (d > 120) { solta(f.m); fino.delete(k); const [q, s] = pai(f); if (q) { q.esc[s] = 0; recorta(q); } } }
    { const n = 4, ci = Math.floor(x / B), cj = Math.floor(z / B); for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const d = longeDe(x, z, i * B, j * B, B), f = fino.get(ch(i, j)), v = f ? f.v : 0, quer = d < 15 ? 3 : d < 46 ? Math.max(2, v === 3 && d < 26 ? 3 : 2) : d < 100 ? Math.max(1, v >= 2 && d < 60 ? 2 : 1) : v ? 1 : 0; if (quer !== v) fila.push({ t: 'chao perto', d, p: d - 200 + (quer < v ? 150 : 0), i, j, v: quer }); } }
    { let m = false; for (const [k, f] of folhas) if (longeDe(x, z, f.i * CASA, f.j * CASA, CASA) > 32) { folhas.delete(k); m = true; } if (m) cisco.poe([...folhas.values()]); const n = 2, ci = Math.floor(x / CASA), cj = Math.floor(z / CASA); for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const d = longeDe(x, z, i * CASA, j * CASA, CASA); if (d < 22 && !folhas.has(ch(i, j))) { if (T.praia((i + .5) * CASA, (j + .5) * CASA) < .1) folhas.set(ch(i, j), { i, j, F: [], G: [] }); else fila.push({ t: 'folhas', d, p: d - 100, i, j }); } } }
    fila.sort((a, b) => b.p - a.p); if (mudou) sujo = true; };
  function* faz(w) {
    // o plano pode ter pedido duas vezes o que já estava em obra: o segundo pedido não faz nada
    if (w.t === 'mata' ? w.c.pronta || w.c.fora : w.t === 'chao longe' ? gra.has(ch(w.i, w.j)) : w.t === 'folhas' ? folhas.has(ch(w.i, w.j)) : w.t === 'chao perto' && (fino.get(ch(w.i, w.j)) || {}).v === w.v) return;
    if (w.t === 'mata') { yield* geraPlantas(w.c); yield; if (w.c.fora) return; w.c.pronta = true; const d = longeDe(ref[0], ref[1], w.c.i * C, w.c.j * C, C); if (w.c.V.length && d < PERTO) verde.liga(w.c.V); if (d < PERTO) w.c.lig = true; if (d < MIUDO) { verde.liga(w.c.mi); w.c.ligM = true; } if (w.c.V.length || w.c.P) sujo = true; S.atraso = Math.min(S.atraso || 9999, d); }
    else if (w.t === 'beira') { yield* geraBeira(w.c); w.c.temB = true; }
    else if (w.t === 'chao longe') { const q = { i: w.i, j: w.j, esc: new Uint8Array(16), m: null }; q.m = yield* geraChao(w.i * Q, w.j * Q, Q, 3, 1); yield; gra.set(ch(w.i, w.j), q); if (q.m) { q.m.o.layers.set(longeDe(ref[0], ref[1], w.i * Q, w.j * Q, Q) > 130 ? 1 : 0); grupo.add(q.m.o); for (let k = 0; k < 16; k++) if (fino.has(ch(w.i * 4 + (k & 3), w.j * 4 + (k >> 2)))) q.esc[k] = 1; recorta(q); } }
    else if (w.t === 'chao perto') { const [a, b] = NIV[w.v], m = yield* geraChao(w.i * B, w.j * B, B, a, b); yield; const k = ch(w.i, w.j), f = fino.get(k); if (f) solta(f.m); const e = { i: w.i, j: w.j, v: w.v, m }; fino.set(k, e); if (m) grupo.add(m.o); const [q, s] = pai(e); if (q && !q.esc[s]) { q.esc[s] = 1; recorta(q); } }
    else if (w.t === 'folhas') { const q = yield* geraCisco(w.i, w.j); yield; q.i = w.i; q.j = w.j; folhas.set(ch(w.i, w.j), q); cisco.poe([...folhas.values()]); }
    else if (w.t === 'juntar') { juntaParede(); yield; verde.poeFundo([...cel.values()].filter(c => c.pronta && !c.lig).map(c => c.V), ref[0], ref[1], FIM); }
  }
  /** um quadro: gasta até ms milésimos montando. Devolve true se ainda falta */
  const passo = (x, z, ms = 3) => { const t0 = performance.now(); let n = 0; ref = [x, z]; if (!foi || Math.hypot(x - foi[0], z - foi[1]) > 4) { foi = [x, z]; planeja(x, z); }
    for (;;) { const a = performance.now(); if (a - t0 >= ms && n) break; if (!at) { let w = null; if (sujo && !S.espera) { w = { t: 'juntar' }; sujo = false; S.espera = 12; } else w = fila.pop(); if (!w) { S.espera = Math.max(0, (S.espera || 0) - 1); if (sujo) { S.espera = 0; continue; } break; } S.espera = Math.max(0, (S.espera || 0) - 1); at = { w, g: faz(w), t: 0, q: new Set() }; }
      const b = performance.now(), f = at.g.next(), d = performance.now() - b; at.t += d; at.q.add(S.quadro); n++; if (d > S.piorFatia) { S.piorFatia = d; S.piorQual = at.w.t; }
      if (f.done) { const k = S.tipos[at.w.t] = S.tipos[at.w.t] || { n: 0, soma: 0, pior: 0, quadros: 0 }; k.n++; k.soma += at.t; k.pior = Math.max(k.pior, at.t); k.quadros = Math.max(k.quadros, at.q.size); at = null; if (!fila.length) { foi = [x, z]; planeja(x, z); } } }
    S.quadro = (S.quadro || 0) + 1; S.fila = fila.length; const q = performance.now() - t0; S.piorQuadro = Math.max(S.piorQuadro || 0, q); return !!(at || fila.length || sujo); };
  const tudo = (x, z) => { foi = null; let n = 0; while (passo(x, z, 1e9) && n++ < 50); return n; };
  // o reflexo só desenha o chão a menos de 130 m
  const camadas = (x, z, terra = false) => { for (const f of fino.values()) if (f.m) f.m.o.layers.set(terra && f.v === 3 ? 1 : 0); /* em terra firme o espelho não vê a areia do pé */ for (const q of gra.values()) if (q.m) q.m.o.layers.set(longeDe(x, z, q.i * Q, q.j * Q, Q) > 130 ? 1 : 0); };
  const zera = () => { S.tipos = {}; S.piorFatia = S.piorQuadro = 0; S.piorQual = ''; S.atraso = 0; };
  return { passo, tudo, S, zera, camadas, cel, gra, fino, folhas, prontaAte: (x, z) => { let m = 1e9; for (const w of fila) if (w.t === 'mata' && T.beiraLisa(w.c.i * C + 32, w.c.j * C + 32) < 125 && T.beiraLisa(w.c.i * C + 32, w.c.j * C + 32) > -70) m = Math.min(m, longeDe(x, z, w.c.i * C, w.c.j * C, C)); return m; } };
}
