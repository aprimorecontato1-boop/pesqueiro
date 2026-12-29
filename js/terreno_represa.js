// Forma da represa e do chão (igual a jc/lago2/py/terreno.py, que fez o cenário calculado). Jogo: x direita, y para cima, água para -z. Metros; água em y = 0.
// Só vale perto do pescador e na água: os morros da outra margem estão no desenho do fundo.
import { fbm } from './ruido.js';
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, g = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), sin = Math.sin;
const beira = x => .42 * sin(x * .23 + .6) + .28 * sin(x * .51 + 2) - .1 + 10.5 * g(x, -34, 10) - 5 * g(x, -57, 12) + 52 * S(-64, -150, x) + 170 * S(-140, -340, x) - 3.6 * g(x, 21, 6.5) + 112 * Math.exp(-(((x - 98) / 33) ** 4)) + 260 * S(170, 420, x);
const outra = x => 292 + 24 * sin(x * .013 + 1) + 14 * sin(x * .031 + 2.2) + 7 * sin(x * .074) - 26 * g(x, -22, 30) + 440 * S(-34, -128, x);
// as duas pontas de terra que fecham o braço onde se começa: eixo [x, y, meia largura]; entre elas aparece a água aberta
const BRACO = [[[-39, -6, 10], [-36, 20, 11], [-30, 38, 10], [-23, 56, 7.5]], [[41, -8, 10], [36, 18, 11], [31, 42, 9.5], [21, 64, 8]]];
const braco = (x, y) => { let r = -1e9; for (const P of BRACO) for (let i = 0; i + 1 < P.length; i++) { const [a, b, w] = P[i], [c, e, v] = P[i + 1], t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); r = Math.max(r, w + (v - w) * t - Math.hypot(x - a - (c - a) * t, y - b - (e - b) * t)); }
  return r + (fbm(x * .11, y * .11, 27) - .5) * 8 * S(20, 30, Math.hypot(x - .9, y)); };
// 1 nas pontas: beira sem praia, barranco caindo direto na água
const noBraco = (x, y) => S(-3, 1, braco(x, y)) * S(19, 25, Math.abs(x - .9) + Math.max(0, y - 8));
/** barranco alto com água funda na cara, do lado direito do braço */
const fundao = (x, y) => Math.exp(-(((x - 67.5) / 9) ** 2) - ((y - 44) / 17) ** 2);
/** barranco firme com água funda perto: lugar do suporte de vara */
export const POCO = 7.3;
// boca do córrego: canal torto que entra na margem esquerda e vai afinando; distância até ele (negativa dentro)
const corrego = (x0, y) => { const x = x0 - 2.6 * sin(y * .17), t = Math.min(1, Math.max(0, ((x + 109) * -15 + (y - 36) * -56) / 3361)); return Math.hypot(x + 109 + 15 * t, y - 36 + 56 * t) - (7.5 - 5.6 * t); };
const IX = -74, IY = 168, IA = 21, IB = 11;
// distância até a beira; os recortes grandes (14 m) só existem longe de onde se pesca
const mg = (x, y) => { const c = beira(x), k = beira(x + .5) - beira(x - .5), f = outra(x), q = outra(x + .5) - outra(x - .5), u = (x - IX) / IA, v = (y - IY) / IB, r = Math.hypot(u, v) + 1e-6;
  const m0 = Math.max((c - y) / Math.sqrt(1 + k * k), (y - f) / Math.sqrt(1 + q * q), (1 - r) / Math.max(Math.hypot(u / IA / r, v / IB / r), .045)) + (fbm(x * .075, y * .075, 23) - .5) * 14 * S(12, 40, Math.hypot(x - .9, y)), b = braco(x, y), j = Math.min(1, Math.max(0, .5 + .125 * (b - m0))), m = m0 * (1 - j) + b * j + 4 * j * (1 - j), e = corrego(x, y), h = Math.min(1, Math.max(0, .5 + .125 * (m - e)));
  return m * (1 - h) + e * h - 4 * h * (1 - h) + (fbm(x * .9, y * .9, 3) - .5) * .5; };
const ga = (r, w) => Math.exp(-((r / w) ** 2));
const tr = (x, y, d) => { const n = (fbm(x * .35, y * .35, 8) - .5) * 1.2, r = y + 13.6 - .9 * sin(x * .11 + .7);
  return Math.min(1, Math.max(ga(x - 1 - 1.1 * sin((y + 2) * .21) + n * .5, .62) * S(-1.2, -2.6, y) * S(-17.5, -13, y), ga(d - 5.4 + n, .5) * .85 * S(26, 20, Math.abs(x)), ga(r - .75, .36), ga(r + .75, .36))); };
/** distância até a beira em metros: negativa dentro da água */
export const margem = (x, z) => mg(x, -z);
/** altura do terreno (sem o trapiche) */
export const altura = (x, z) => { const y = -z, d = mg(x, y); if (d < 0) { const k = S(0, -.4, d); return -(.04 + .30 * S(0, .5, -d) + 2.1 * S(0, 9, -d) + 1.3 * S(7, 24, -d) + 4.6 * S(26, 75, -d) + 1.9 * fundao(x, y) * S(.3, 3.5, -d) + .95 * g(x, POCO, 1.9) * S(.35, 2.6, -d) * S(9, 5, -d)) * k - .02 * (1 - k); }
  const pe = Math.hypot(x - .9, y), am = Math.exp(-(((x - .9) / 2.3) ** 2)) * S(12, 6, -y), lg = S(45, 130, pe), l2 = S(17, 30, pe), va = lg * 7 * S(.44, .74, fbm(x * .035, y * .035, 17)), nb = noBraco(x, y);
  const ba = (.36 + .24 * fbm(x * .16, y * .16, 5)) + .85 * l2 * (.5 + fbm(x * .07, y * .07, 9)) * (1 + .7 * lg), de = d - (2.35 - 1.05 * g(x, POCO, 1.9) + (fbm(x * .55, y * .55, 4) - .5) * 1.1 + va - 1.75 * nb);
  return (.085 + .06 * lg) * Math.min(d, 2.6 + lg * 5) + ba * ((1 - am) * S(0, 1.15 + .35 * l2, de) + am * S(-1.9, 1.5, de)) + 2.4 * S(2, 9, d) * nb + .030 * Math.min(16, Math.max(0, d - 3.6)) + (fbm(x * .16, y * .16, 6) - .5) * .40 * S(4, 10, d) * S(0, 1, 1 - am) + (fbm(x * 1.7, y * 1.7, 7) - .5) * .045 * S(0, .6, d) - .02 - .045 * tr(x, y, d) * S(3, 4, d); };
export const trilha = (x, z) => tr(x, -z, mg(x, -z));
/** o mesmo, sem o serrilhado miúdo: para o mar de desenho longe do pescador */
export const beiraLisa = (x, z) => { const y = -z, c = beira(x), k = beira(x + .5) - beira(x - .5); return Math.max((c - y) / Math.sqrt(1 + k * k), braco(x, y)); };
