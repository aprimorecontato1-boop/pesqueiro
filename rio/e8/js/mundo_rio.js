// O rio em pedaços: monta e solta chão, mata, parede e linha da beira em volta do caiaque, em fatias de poucos milésimos por quadro.
// Tudo sai do lugar (sorteio pela posição): passar de novo pelo mesmo ponto mostra a mesma mata.
import * as THREE from '/pesqueiro/js/three.module.js';
import * as T from '/pesqueiro/rio/e8/js/terreno_rio.js';
import { materialChao, materialParede, ATE } from './chao_rio.js';
import { zona, naBoca, marcas, IGAPO, BARRANCO, JAUARI, PAUS } from './trecho_rio.js';
import { criarCisco, geraCisco, CASA } from './cisco_rio.js';
const H = (i, j, s) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 2246822519 | 0) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 2246822519 | 0); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const TIPOS = ['jauari', 'cortina', 'jovem', 'alta', 'cipo', 'larga', 'sombra', 'emerg', 'angico', 'moita1', 'moita2', 'samam'];
const C = 64, Q = 128, B = 32, FIM = 1600, PERTO = 548, MIUDO = 125, NB = 1024;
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
    const grade = (s, f, g = 0) => { const r = []; for (let j = Math.ceil((Z - g) / s); j * s < Z + C + g; j++) for (let i = Math.ceil((X - g) / s); i * s < X + C + g; i++) r.push(i, j); return r; };
    // touceiras de jauari primeiro: as outras árvores abrem espaço para elas
    const J = fixas.filter(q => q[0] === 'jauari' && longeDe(q[1], q[2], X, Z, C) < 5).slice(); for (const q of fixas) if (q[1] >= X && q[1] < X + C && q[2] >= Z && q[2] < Z + C) L.push(q);
    { const s = 5.2, g = grade(s, 0, 5); for (let k = 0; k < g.length; k += 2) { if (!(++n & 31)) yield; const i = g[k], j = g[k + 1]; if (H(i, j, 33) > .62) continue; const x = (i + (H(i, j, 31) - .5) * .8) * s, z = (j + (H(i, j, 32) - .5) * .8) * s, d0 = T.beiraLisa(x, z); if (d0 < -6 || d0 > 6 || T.praia(x, z) > .3) continue; const zo = zona(x, z); if (zo === BARRANCO || T.ruido(x * .03, z * .03, 91) < (zo === JAUARI ? .22 : .46)) continue; const d = T.margem(x, z); if (d < -2.6 || d > 3.5) continue; const q = ['jauari', x, z, H(i, j, 34) * 6.283, .78 + .45 * H(i, j, 35), 0]; J.push(q); if (i * s >= X && i * s < X + C && j * s >= Z && j * s < Z + C) L.push(q); } }
    const poe = (l, q, d) => { if (d < 1.5) for (const p of J) if (Math.hypot(p[1] - q[1], p[2] - q[2]) < (l === mi || q[0].startsWith('moita') ? 1.2 : 4.2)) return; l.push(q); };
    for (let m = 0; m < CAM.length; m++) { const [t, s, de, ate, ch, e0, e1, mo] = CAM[m], sm = SEM + m * 101, g = grade(s); for (let k = 0; k < g.length; k += 2) { if (!(++n & 31)) yield; const i = g[k], j = g[k + 1]; if (H(i, j, sm) >= ch) continue; const x = Math.fround((i + (H(i, j, sm + 1) - .5) * .95 + .5 * (j & 1)) * s), z = Math.fround((j + (H(i, j, sm + 2) - .5) * .95) * s), d1 = T.beiraLisa(x, z); if (d1 < -4 || d1 > ate + 29) continue;
      const d0 = T.margem(x, z), pr = T.praia(x, z), d = d0 - 24 * pr; if (d0 <= 0 || d < de || d >= ate || (mo && T.ruido(x * .045, z * .045, 61 + m) < mo)) continue; const w = H(i, j, sm + 3) * 6.283, e = e0 + (e1 - e0) * H(i, j, sm + 4), b = H(i, j, sm + 6), zo = zona(x, z); let a = H(i, j, sm + 5);
      if (zo === BARRANCO && d < 7.5 && t < 4) { if (t === 0 ? d < 4.6 : H(i, j, sm + 7) < .72) continue; } // o barranco fica à mostra
      if (zo === JAUARI && t === 0 && b < .30) a = d < 6 ? .05 : .08; if (zo === IGAPO && t === 0 && d < 6 && H(i, j, sm + 8) < .4) a = a < .5 ? .15 : .7;
      if (t === 0) { if (d > 30) continue; if (d < 6) poe(L, [a < .10 ? 'jauari' : a < .24 ? 'cortina' : a < .42 ? 'jovem' : a < .62 ? 'alta' : a < .78 ? 'cipo' : a < .90 ? 'larga' : 'sombra', x, z, w, e * (a < .10 ? 1.05 : a < .24 ? .85 + .5 * b : a < .42 ? 1.15 : a < .62 ? .95 + .3 * b : .82 + .2 * b), 0], d0);
        else L.push([a < .055 ? 'emerg' : a < .11 ? 'jauari' : a < .30 ? 'angico' : a < .48 ? 'larga' : a < .68 ? 'alta' : a < .84 ? 'cipo' : 'sombra', x, z, w, a < .055 ? 1.10 + .38 * b : a < .11 ? 1.25 + .3 * b : Math.min(1.5, e * (.72 + .75 * b)), 0]); }
      else if (t === 1) poe(a < .5 ? L : mi, [a < .5 ? 'moita1' : 'moita2', x, z, w, e * 1.25, 0, a < .5 ? 0 : MIUDO], d0);
      else if (t === 2) poe(mi, ['samam', x, z, w, e * 1.1, 0, 38], d0);
      else if (pr < .3) L.push(['galho', x, z, w, e * (zo === PAUS ? 4.6 : 2.6), 0]); } }
    // igapó: árvore com o pé dentro da água, em manchas, e galhada caída
    { const s = 2.9, g = grade(s); for (let k = 0; k < g.length; k += 2) { if (!(++n & 31)) yield; const i = g[k], j = g[k + 1], x = (i + (H(i, j, 1) - .5) * .9) * s, z = (j + (H(i, j, 2) - .5) * .9) * s, d0 = T.beiraLisa(x, z); if (d0 > 1 || d0 < -16 || T.praia(x, z) > .12) continue; const d = T.margem(x, z); if (d > -.4) continue; const zo = zona(x, z); if (zo === BARRANCO || naBoca(x, z) || T.satelite(x, z) > 2 && (d < -1.7 || H(i, j, 7) < .4)) continue; // a boca do igarapé fica livre para entrar remando
      const man = T.ruido(x * .021, z * .021, 71), larg = zo === IGAPO ? 6 + 10 * man : (2.5 + 14 * Math.max(0, man - .34) / .62) * (zo === JAUARI ? .5 : 1); if (-d > larg) continue; const a = zo === PAUS ? .30 + H(i, j, 3) * .62 : zo === IGAPO ? H(i, j, 3) * .72 : H(i, j, 3) * .92, b = H(i, j, 4), w = H(i, j, 5) * 6.283;
      if (a < .44) poe(L, [b < .28 ? 'jovem' : b < .66 ? 'alta' : b < .84 ? 'cipo' : 'angico', x, z, w, (b < .66 ? .85 + .45 * H(i, j, 6) : .66 + .25 * H(i, j, 6)) * (1 + .02 * d), 0], d); else if (a < .60) poe(L, [b < .5 ? 'moita1' : 'moita2', x, z, w, .9 + .6 * b, 0], d); else if (a < .70) poe(L, ['galho', x, z, w, zo === PAUS ? 2.2 + 3.4 * b * b : 1.6 + 2.2 * b, 0], d); } }
    // pé do barranco: moita debruçada e samambaia
    { const s = 1.9, g = grade(s); for (let k = 0; k < g.length; k += 2) { if (!(++n & 31)) yield; const i = g[k], j = g[k + 1], a = H(i, j, 23), b = H(i, j, 24); if (a >= .38 && a < .66) continue; const x = (i + (H(i, j, 21) - .5)) * s, z = (j + (H(i, j, 22) - .5)) * s, d0 = T.beiraLisa(x, z); if (d0 < -4 || d0 > 6 || T.praia(x, z) > .15) continue; const d = T.margem(x, z); if (d < -.2 || d > 3.2 || zona(x, z) === BARRANCO && H(i, j, 25) < .8) continue;
      if (a < .38) poe(mi, ['samam', x, z, b * 6.283, .7 + .9 * b, 0, 38], d); else poe(a > .86 ? L : mi, [b < .5 ? 'moita1' : 'moita2', x, z, b * 40, .55 + .75 * b, 0, a > .86 ? 0 : MIUDO], d); } }
    // saia da mata: folhagem fechada debruçada sobre a água, com janelas escuras entre uma e outra (igapó de água preta na seca)
    { const s = 2.3, g = grade(s); for (let k = 0; k < g.length; k += 2) { if (!(++n & 31)) yield; const i = g[k], j = g[k + 1], a = H(i, j, 41), b = H(i, j, 42), x = (i + (H(i, j, 43) - .5) * .9) * s, z = (j + (H(i, j, 44) - .5) * .9) * s, d0 = T.beiraLisa(x, z); if (d0 < -5 || d0 > 6 || T.praia(x, z) > .12 || naBoca(x, z)) continue; const d = T.margem(x, z); if (d < -1.5 || d > 2.2) continue; const zo = zona(x, z), jan = T.ruido(x * .085, z * .085, 77); if (jan < (zo === BARRANCO ? .52 : .27) || a > .86) continue;
      const alto = .42 + .55 * T.ruido(x * .05, z * .05, 79) + .22 * b; if (a < .40) L.push(['cortina', x, z, b * 40, alto, 0]); else if (a < .66) L.push(['moita1', x, z, b * 40, 1.0 + .7 * b, 0]); else L.push(['moita2', x, z, b * 40, 1.0 + .8 * b, 0]); } }
    // na areia, poucos troncos que a cheia largou
    for (let j = Z / 16; j < Z / 16 + 4; j++) for (let i = X / 16; i < X / 16 + 4; i++) { if (H(i, j, 13) >= .16) continue; const x = (i + H(i, j, 11)) * 16, z = (j + H(i, j, 12)) * 16, d = T.margem(x, z); if (T.praia(x, z) > .8 && d > 1.5 && d < 20) L.push(['galho', x, z, H(i, j, 14) * 6.283, 1.1 + 1.5 * H(i, j, 15), 0]); }
    yield; for (const q of L) { c.V.push(verde.faz(q)); if (!(++n & 15)) yield; } for (const q of mi) { c.mi.push(verde.faz(q)); if (!(++n & 15)) yield; }
    // parede escura de mata por trás das árvores
    const f = new Float32Array(81); for (let k = 0; k < 81; k++) { const x = X + (k % 9) * 8, z = Z + (k / 9 | 0) * 8; f[k] = T.beiraLisa(x, z) - 24 * T.praia(x, z) - 24; if (k % 9 === 8) yield; } const P = [];
    for (let b = 0; b < 8; b++) for (let a = 0; a < 8; a++) { const o = b * 9 + a, v = [f[o], f[o + 1], f[o + 10], f[o + 9]]; let k = 0; for (const q of v) k += q > 0; if (!k || k === 4) continue; const x = X + a * 8, z = Z + b * 8, c4 = [[x, z], [x + 8, z], [x + 8, z + 8], [x, z + 8]], e = []; for (let q = 0; q < 4; q++) { const p = v[q], w = v[(q + 1) % 4], q2 = (q + 1) % 4; if (p > 0 !== w > 0) { const t = p / (p - w); e.push([c4[q][0] + (c4[q2][0] - c4[q][0]) * t, c4[q][1] + (c4[q2][1] - c4[q][1]) * t]); } }
      for (let q = 0; q + 1 < e.length; q += 2) for (const [u, w] of [e[q], e[q + 1]]) P.push(u, w, 8 + 4 * T.ruido(u * .03, w * .03, 5) + 3 * T.ruido(u * .11, w * .11, 7)); }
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
      for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const x0 = X + a4 * B + a * 8, z0 = Z + b4 * B + b * 8, dm = T.beiraLisa(x0 + 4, z0 + 4); if (dm < -22 || dm > ATE + 24 * T.praia(x0 + 4, z0 + 4) + 6) continue; const k = dm < -8 || dm > 12 ? agua : terra, s = 8 / k, w = k + 3, v0 = v;
        for (let q = 0; q < w; q++) { for (let p = 0; p < w; p++) HT[q * w + p] = T.altura(x0 + (p - 1) * s, z0 + (q - 1) * s); if (w > 6) yield; }
        for (let q = 0; q < w; q++) for (let p = 0; p < w; p++) { const pc = Math.min(k + 1, Math.max(1, p)), qc = Math.min(k + 1, Math.max(1, q)), saia = pc !== p || qc !== q, x = x0 + (pc - 1) * s, z = z0 + (qc - 1) * s, o = qc * w + pc, nx = HT[o - 1] - HT[o + 1], nz = HT[o - w] - HT[o + w], l = 1 / Math.hypot(nx, 2 * s, nz), j = v * 3; P[j] = x; P[j + 1] = HT[o] - (saia ? .5 : 0); P[j + 2] = z; N[j] = nx * l; N[j + 1] = 2 * s * l; N[j + 2] = nz * l; L[j] = T.praia(x, z); L[j + 1] = T.mato(x, z); L[j + 2] = 0; v++; }
        for (let q = 0; q < w - 1; q++) for (let p = 0; p < w - 1; p++) { const o = v0 + q * w + p; I[ni++] = o; I[ni++] = o + w; I[ni++] = o + 1; I[ni++] = o + 1; I[ni++] = o + w; I[ni++] = o + w + 1; } yield; }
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
  const camadas = (x, z) => { for (const q of gra.values()) if (q.m) q.m.o.layers.set(longeDe(x, z, q.i * Q, q.j * Q, Q) > 130 ? 1 : 0); };
  const zera = () => { S.tipos = {}; S.piorFatia = S.piorQuadro = 0; S.piorQual = ''; S.atraso = 0; };
  return { passo, tudo, S, zera, camadas, cel, gra, fino, folhas, prontaAte: (x, z) => { let m = 1e9; for (const w of fila) if (w.t === 'mata' && T.beiraLisa(w.c.i * C + 32, w.c.j * C + 32) < 125 && T.beiraLisa(w.c.i * C + 32, w.c.j * C + 32) > -70) m = Math.min(m, longeDe(x, z, w.c.i * C, w.c.j * C, C)); return m; } };
}
