// Forma do lago da cabana e do chão em volta. Jogo: x direita, y para cima, lago para -z. Metros; água em y = 0.
// O contorno junta três bacias (o corpo do lago, a enseada do fundo à esquerda e o braço da direita) e tira uma ponta de terra. Perto do trapiche o chão é o mesmo da represa, onde o trapiche foi feito.
import { ruido, fbm } from './ruido.js'; import { margem as mR, altura as aR } from './terreno_represa.js';
export { ruido, fbm };
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const el = (x, z, cx, cz, a, b) => { const u = (x - cx) / a, v = (z - cz) / b, r = Math.hypot(u, v) + 1e-6; return (r - 1) / Math.hypot(u / a / r, v / b / r); };
const junta = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const cap = (x, z, ax, az, bx, bz, r0, r1) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) - (r0 + (r1 - r0) * t); };
/** a cabana: lugar da origem do desenho dela [x, z], giro (0 = varanda virada para -z, a água) e altura do terreiro. A varanda olha para o trapiche e para o meio do lago */
export const CASA = { x: 18, z: -.5, giro: .75, y: .72 };
const forma = (x, z) => { // corpo, enseada, braço e a baía do fundo; depois a ponta de terra e uma saliência na margem de lá
  let d = el(x, z, -1, -31, 44, 30); d = junta(d, el(x, z, -37, -50, 15, 13), 9); d = junta(d, el(x, z, 39, -15.5, 16, 11.5), 8); d = junta(d, el(x, z, 33, -55, 15, 10.5), 9); d = junta(d, el(x, z, -14, -61, 13, 10), 9);
  const p = junta(cap(x, z, 64, -37.5, 47, -36.5, 10.5, 6), cap(x, z, 47, -36.5, 35.5, -31.5, 6, 4.1), 5); d = -junta(-d, p, 7); // a ponta: base larga, fim redondo
  d = -junta(-d, cap(x, z, 9, -74, 11, -63, 7, 3.6), 9);
  return d + 1.1 * Math.sin(x * .13 + .7) * Math.sin(z * .11 + 1.9) + (fbm(x * .085, z * .085, 17, 2) - .5) * 5.2 + (fbm(x * .22, z * .22, 11, 2) - .5) * 2.4 + (fbm(x * .9, -z * .9, 3) - .5) * .7; };
const caixa = (x, z) => S(-11, -6.5, x) * S(15, 5.5, x) * S(-13, -8, z) * S(7.5, 4.5, z); // onde vale o chão da represa
let GRADE = null;
/** perto.js entrega aqui a malha pronta do chão ({ altura, margem, mato }: respondem NaN fora dela) */
export const poeGrade = g => { GRADE = g; };
/** distância até a beira em metros: negativa dentro da água */
export const margem = (x, z) => { if (GRADE) { const v = GRADE.margem(x, z); if (v === v) return v; } const k = caixa(x, z), m = k < 1 ? forma(x, z) : 0; return k > 0 ? m * (1 - k) + mR(x, z) * k : m; };
const CG = Math.cos(CASA.giro), SG = Math.sin(CASA.giro), DIR = [-CG, SG], FRE = [-SG, -CG]; // para onde vão a direita e a frente da casa
/** ponto do mundo em medidas da casa: [para a direita de quem olha a varanda, para a frente] */
export const naCasa = (x, z) => { const dx = x - CASA.x, dz = z - CASA.z; return [dx * DIR[0] + dz * DIR[1], dx * FRE[0] + dz * FRE[1]]; };
/** ponto da casa no mundo: [x, z] */
export const daCasa = (u, v) => [CASA.x + u * DIR[0] + v * FRE[0], CASA.z + u * DIR[1] + v * FRE[1]];
const plano = (x, z) => { const [u, v] = naCasa(x, z); return S(5, 0, Math.max(Math.abs(u - 1.85) - 6.2, Math.abs(v + 1.2) - 5.8)); };
/** limite do terreno limpo: passa de 0 onde começa o mato fechado (ninguém entra) */
export const mato = (x, z, d) => { if (GRADE) { const v = GRADE.mato(x, z); if (v === v) return v; } if (d === undefined) d = margem(x, z); const [u, v] = naCasa(x, z), n = 3.2 * (fbm(x * .06, z * .06, 21, 2) - .35); return Math.min(d - 9.2 - n, Math.hypot(Math.max(Math.abs(u - 1.8) - 6.0, 0), Math.max(Math.abs(v + 2) - 4.6, 0)) - 4.0 - n * .6, cap(x, z, 1, 3, 11, 5.0, 8.2, 8.2) - n * .8); }; // o gramado: aberto do trapiche até a garagem
// caminhos de terra: a volta do lago, da varanda à água, do terreiro ao trapiche e a entrada da caminhonete
const seg = (x, z, P) => { let m = 99; for (let i = 0; i + 1 < P.length; i++) m = Math.min(m, cap(x, z, ...P[i], ...P[i + 1], 0, 0)); return m; };
export const TRILHAS = [[daCasa(-1.34, .4), daCasa(-1.0, 1.5), daCasa(2.2, 2.6), daCasa(6.4, 2.9), [9.4, 1.9], [7.0, 3.6], [3.2, 3.4], [.9, 2.0]], [daCasa(-1.34, .4), daCasa(-1.4, 1.6), daCasa(-1.5, 2.8)], [daCasa(4.5, 1.6), daCasa(4.5, -2.7), daCasa(5.4, -7), daCasa(9, -11), daCasa(10, -40)]];
const tr = (x, z, d) => { const n = (fbm(x * .35, z * .35, 8) - .5) * 1.4, volta = Math.exp(-(((d - 2.7 + n) / .46) ** 2)) * (.36 + .36 * S(.38, .6, fbm(x * .11, z * .11, 31, 2))); if (x < -4 || x > 46 || z < -4) return volta; let m = volta; TRILHAS.forEach((P, i) => { m = Math.max(m, S(i > 1 ? 1.9 : .80, i > 1 ? .7 : .2, seg(x, z, P) + n * .35)); }); const [u, v] = naCasa(x, z); return Math.max(m, .95 * S(1.6, -.6, Math.max(Math.abs(u - 1.8) - 4.6, Math.abs(v + 1.9) - 4.0) + n * .7)); };
// recantos: aqui a beira continua rasa e mansa (planta de água). Longe deles o fundo desce firme, para o peixe grande não encalhar
const REC = [[-47, -57, 13], [55, -20, 11.5], [46, -53, 10]], foraRec = (x, z) => REC.reduce((m, [a, b, r]) => Math.min(m, S(r - 2, r + 5, Math.hypot(x - a, z - b))), 1);
/** barranco cortado: 1 onde a beira tem degrau de terra, 0 onde desce em praia (recantos e a chegada das trilhas) */
export const degrau = (x, z) => foraRec(x, z) * S(.40, .58, fbm(x * .10 + 3.7, z * .10, 41, 2)) * (x > -4 && x < 46 && z > -4 ? S(1.2, 3.2, seg(x, z, TRILHAS[1])) : 1);
/** altura do terreno (sem o trapiche) */
export const altura = (x, z) => { if (GRADE) { const v = GRADE.altura(x, z); if (v === v) return v; } const k = caixa(x, z); let y = 0; if (k < 1) { const d = forma(x, z); if (d < 0) { const q = S(0, -.4, d); const e = -d, w = foraRec(x, z), raso = .05 + 2.5 * S(0, 7, e) + .35 * S(0, .5, e), firme = .05 + .34 * S(0, .7, e) + 2.55 * (1 - Math.exp(-e / 5.5)); y = -(raso + (firme - raso) * w) * q - .03 * (1 - q); }
    else { const dg = d < 3 ? degrau(x, z) : 0, r9 = (fbm(x * 1.1, z * 1.1, 43) - .5) * .35; y = (.42 * S(-.15, 1.1, d) * (1 - dg) + (.07 * S(-.1, .3, d) + .33 * S(.24 + r9, .62 + r9, d) + .02 * S(.6, 1.1, d)) * dg) * (.75 + .5 * fbm(x * .5, -z * .5, 5)) + .026 * Math.max(0, d - 1) + (d < 60 ? .0010 * Math.max(0, d - 6) ** 2 : 0) + 3.4 * S(26, 70, d) + (fbm(x * .22, -z * .22, 6) - .5) * .35 * S(1.5, 8, d) + (fbm(x * 1.7, -z * 1.7, 7) - .5) * .05 - .03 - .05 * Math.min(1, tr(x, z, d)); const p = plano(x, z) * S(.8, 3.5, d); if (p > 0) y += (CASA.y + (fbm(x * 1.7, -z * 1.7, 7) - .5) * .03 - y) * p; } }
  if (k > 0) y = y * (1 - k) + aR(x, z) * k; if (k > 0 && k < 1) { const d = margem(x, z), p = plano(x, z) * S(.8, 3.0, d); if (p > 0) y += (CASA.y + (fbm(x * 1.7, -z * 1.7, 7) - .5) * .03 - y) * p; } const e = -margem(x, z); return e > 0 ? Math.min(y, y + (-.02 - .21 * Math.min(e, 4.5) - y) * foraRec(x, z)) : y; }; // fundo mínimo: a e metros da beira há pelo menos .21*e de água, longe dos recantos (é a média desde a beira; ainda há patamares curtos)
/** quanto o chão é terra pisada, de 0 a 1 */
export const trilha = (x, z) => { const d = margem(x, z); return d < 0 ? 0 : Math.min(1, tr(x, z, d)); };
