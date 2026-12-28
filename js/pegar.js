// A mão que agarra: usa a pele de verdade da mão (medida na malha) e a casca do peixe (casca.js). A palma encosta, depois cada dedo fecha junta por junta até tocar.
import * as THREE from './three.module.js';
import { clamp, lerp } from './glob.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI, m4 = new THREE.Matrix4(), b1 = new V3(), b2 = new V3(), b3 = new V3();
const base = (d, p, q) => { b1.copy(d).normalize(); b2.copy(p).addScaledVector(b1, -p.dot(b1)).normalize(); b3.crossVectors(b1, b2); return q.setFromRotationMatrix(m4.makeBasis(b1, b2, b3)); };
/** como cada tamanho é segurado. t = ângulo em volta do peixe visto do pescador (180 = barriga, 90 = lado de fora), ao = ponto da palma que apoia (m do pulso) */
export const PEGAS = {
  uma: { R: { s: .40, t: 180, ao: .070 }, joelho: 0 },                                      // peixe pequeno: uma mão só, por baixo da barriga
  leve: { L: { s: .25, t: 184, ao: .072 }, R: { s: .945, t: 180, ao: .084 }, joelho: 0 },   // até 5 kg: uma mão na raiz do rabo, outra embaixo do peito
  junto: { L: { s: .28, t: 196, ao: .052 }, R: { s: .945, t: 180, ao: .084 }, joelho: 0 },  // 5 a 12 kg: antebraço por baixo da barriga, peixe encostado no corpo
  coxa: { L: { s: .20, t: 192, ao: .060 }, R: { s: .945, t: 180, ao: .084 }, joelho: 1 },   // 12 a 30 kg: um joelho no chão, peixe atravessado na coxa
  bracos: { L: { s: .25, t: 190, ao: .050 }, R: { s: .54, t: 190, ao: .050 }, joelho: 1 },  // comprido ou acima de 30 kg: ajoelhado, os dois braços por baixo, rabo pesando na tábua
};
/** pelo tamanho e pela forma, sem nome de espécie: comprido e pesado vai deitado nos braços */
export const tipoPega = (kg, comprimento) => kg <= 2 && comprimento < .52 ? 'uma' : kg > 30 || comprimento > 1.15 ? 'bracos' : kg > 12 ? 'coxa' : kg > 5 ? 'junto' : 'leve';
export function criarPega(ps) {
  const J = n => ps.J[ps.i[n]], g = ps.malha.geometry, P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, v = new V3(), n = new V3(), M = {};
  // ---- pele da mão, por osso, em repouso (no repouso os ossos não têm giro: o deslocamento vale como coordenada local)
  const espalha = (L, k) => { if (L.length <= k) return L; const o = [L.reduce((a, b) => b.a > a.a ? b : a)]; while (o.length < k) { let m = -1, q = null; for (const c of L) { let d = 1e9; for (const e of o) d = Math.min(d, c.p.distanceToSquared(e.p)); if (d > m) { m = d; q = c; } } o.push(q); } return o; };
  for (const s of 'LR') { const B = {}; for (let i = 0; i < P.count; i++) { let b = -1, w = .5; for (let k = 0; k < 4; k++) { const x = SW.getComponent(i, k); if (x > w) { w = x; b = SI.getComponent(i, k); } } if (b < 0) continue; const nm = ps.b[b].name; if (nm.slice(-1) !== s || !/^(mao|d\d\d)/.test(nm)) continue; v.fromBufferAttribute(P, i).sub(J(nm)); n.fromBufferAttribute(N, i); (B[nm] ||= []).push({ p: v.clone(), a: v.dot(ps['palma' + s]), nn: n.dot(ps['palma' + s]), l: v.dot(ps.dir['mao' + s]) }); }
    const M1 = M[s] = { pele: {}, palma: espalha((B['mao' + s] || []).filter(q => q.nn > .35 && q.l > .012), 16).map(q => q.p), todos: B, alt: ao => { let a = 0, w = 0; for (const q of B['mao' + s]) if (q.nn > .5) { const k = Math.exp(-(((q.l - ao) / .015) ** 2)); a += q.a * k; w += k; } return w ? a / w : .024; } };
    for (let d = 1; d <= 5; d++) for (let j = 1; j <= 3; j++) M1.pele[d * 10 + j] = espalha((B[`d${d}${j}${s}`] || []).filter(q => d === 1 || q.nn > -.1), d === 1 ? 9 : 7).map(q => q.p); }
  const pc = new V3(), nc = new V3(), tt = new V3(), ts = new V3(), f = new V3(), nn = new V3(), qa = new Q4(), qb = new Q4(), w = new V3(), O = { mede: M };
  /** palma na pele. frente = para onde o pescador olha; ante = direção do antebraço (mundo). Devolve pulso p, giro q, dedos f, palma n */
  O.encosta = (s, c, g, frente, ante, o) => {
    const E = c.eixo(g.s), F = E.l.dot(frente) > 0 ? 1 : -1; c.ponto(g.s, g.t * PI / 180 * F, pc, nc, tt, ts); f.copy(tt).multiplyScalar(-F); // os dedos seguem para fora do corpo, dando a volta por baixo
    let fi = Math.atan2(ante.dot(ts), Math.max(.15, ante.dot(f))); fi = clamp(fi * .8, -(g.fm || .55), g.fm || .55) + (g.fi || 0); f.multiplyScalar(Math.cos(fi)).addScaledVector(ts, Math.sin(fi)); nn.copy(nc).negate();
    base(ps.dir['mao' + s], ps['palma' + s], qa); base(f, nn, qb); o.q.copy(qb).multiply(qa.invert()); w.copy(ps.dir['mao' + s]).multiplyScalar(g.ao).addScaledVector(ps['palma' + s], M[s].alt(g.ao)).applyQuaternion(o.q); o.p.copy(pc).sub(w);
    for (let it = 0; it < 2; it++) { let m = 9; for (const q of M[s].palma) m = Math.min(m, c.dist(w.copy(q).applyQuaternion(o.q).add(o.p))); o.p.addScaledVector(nc, .0005 - m); }
    o.f.copy(f); o.n.copy(nn); o.fora.copy(nc); o.c.copy(pc); return o; };
  /* ---- dedos: fecham as três juntas juntas; a falange que encosta para, e só as que vêm depois dela continuam ---- */
  const TX = { 1: [[1, .25, .2], [0, 1, .5], [0, 0, 1]], 2: [[1, .30, .16], [0, 1, .40], [0, 0, 1]] }, LO = { 1: [-.85, -.35, -.25], 2: [-.45, -.12, -.08] }, HI = { 1: [1.25, .8, 1.1], 2: [1.5, 1.7, 1.15] }, ABERTA = { 1: [-.30, -.05, 0], 2: [-.30, .06, .08] }, eps = -.0012;
  const q0 = new Q4(), q1 = new Q4(), q2 = new Q4(), q3 = new Q4(), p0 = new V3(), p1 = new V3(), an = [0, 0, 0], fd = [0, 0, 0], AB = { 2: -.05, 3: 0, 4: .05, 5: .11 };
  const giro = (d, j, s, a, q) => { if (j === 1) { if (d === 1) { q.setFromAxisAngle(ps.dir['mao' + s], (s === 'L' ? 1 : -1) * a); return q.multiply(q3.setFromAxisAngle(ps['curl' + s], .10 + .25 * clamp(a))); } q.setFromAxisAngle(ps['palma' + s], (s === 'L' ? 1 : -1) * AB[d]); return q.multiply(q3.setFromAxisAngle(ps['curl' + s], a)); } return q.setFromAxisAngle(ps['curl' + s], a); };
  // folga de cada falange (1..3) com os ângulos an; para na primeira que fura
  const prova = (d, s, pw, qw, c, h, st = 0) => { q0.copy(qw); p0.copy(pw); let pai = J('mao' + s), ruim = -1; for (let j = 1; j <= 3; j++) { const nm = `d${d}${j}${s}`, Jn = J(nm); p1.copy(Jn).sub(pai).applyQuaternion(q0).add(p0); q0.multiply(giro(d, j, s, an[j - 1], q1)); let m = 9; for (const x of M[s].pele[d * 10 + j]) { const v = c.dist(w.copy(x).applyQuaternion(q0).add(p1), h); if (v < m) m = v; } fd[j - 1] = m; if (m < eps && ruim < 0 && j > st) ruim = j - 1; p0.copy(p1); pai = Jn; } return ruim; };
  /** um dedo até a pele. pw, qw = pulso e giro da mão no mundo; hs = altura s do peixe perto da mão; A = ângulos de saída */
  O.dedo = (d, s, pw, qw, c, hs, A) => { const k = d === 1 ? 1 : 2, lo = LO[k], hi = HI[k], tx = TX[k]; for (let j = 0; j < 3; j++) an[j] = lo[j]; let st = 0, r = prova(d, s, pw, qw, c, hs); const PA = .14;
    while (r >= 0 && st < 3) { st = r + 1; r = st < 3 ? prova(d, s, pw, qw, c, hs, st) : -1; } // já nasce encostado: essa falange fica aberta
    for (let volta = 0; volta < 3 && st < 3; volta++) { const b = [an[0], an[1], an[2]], poe = u => { let livre = 0; for (let j = st; j < 3; j++) { an[j] = Math.min(hi[j], b[j] + tx[st][j] * u); } if (an[st] < hi[st]) livre = 1; return livre; }; let u = 0, bat = -1, vivo = 1; while (vivo) { vivo = poe(u + PA); const q = prova(d, s, pw, qw, c, hs, st); if (q >= st) { bat = q; break; } u += PA; } if (bat < 0) { st++; continue; }
      let a = u, z = u + PA; for (let i = 0; i < 4; i++) { const m = (a + z) / 2; poe(m); const q = prova(d, s, pw, qw, c, hs, st); if (q >= st) { z = m; bat = q; } else a = m; } poe(a); st = bat + 1; }
    for (let j = 0; j < 3; j++) A[d][j] = an[j]; };
  O.fecha = (s, pw, qw, c, A, quais) => { const h = (c.dist(pw), c.s); for (const d of quais || [1, 2, 3, 4, 5]) O.dedo(d, s, pw, qw, c, undefined, A); return A; };
  /** aplica nos ossos: k(d) = 0 mão aberta em concha, 1 fechada no peixe */
  O.aplica = (s, A, k) => { const m = ps.o('mao' + s); for (let d = 1; d <= 5; d++) { let q = m; const u = k(d); for (let j = 1; j <= 3; j++) { const b = ps.o(`d${d}${j}${s}`), a = lerp(Math.min(ABERTA[d === 1 ? 1 : 2][j - 1] + (d - 2) * .03, d === 1 ? 9 : A[d][j - 1] ?? 9), A[d][j - 1] ?? 0, u); b.copy(q).multiply(giro(d, j, s, a, q1)); q = b; } } };
  O.nova = () => ({ p: new V3(), q: new Q4(), f: new V3(), n: new V3(), fora: new V3(), c: new V3(), A: { 1: [null, null, null], 2: [null, null, null], 3: [null, null, null], 4: [null, null, null], 5: [null, null, null] } });
  return O;
}
