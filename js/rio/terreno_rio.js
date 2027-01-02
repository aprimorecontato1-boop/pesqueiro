// Forma do rio (trecho inteiro). Mesmas funções de terreno_casa.js / terreno_represa.js, sem three.js.
// x = leste, z = sul, origem na partida; água em y = 0. Antes de usar: carregar(cabecalho, bytes).
// A linha da margem vem do satélite (erro de 5 a 10 m). A PROFUNDIDADE É ESTIMATIVA.
import { RIO_JOGO } from './qual_rio.js';
const S = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const h = (i, j, s) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s + 1, 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) & 0xffff) / 65535; };
export const ruido = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = h(i, j, s), b = h(i, j + 1, s); return (a + (h(i + 1, j, s) - a) * f) * (1 - g) + (b + (h(i + 1, j + 1, s) - b) * f) * g; };
export const fbm = (x, y, s = 0, o = 4) => { let a = .5, r = 0, p = 1; for (let k = 0; k < o; k++) { r += a * ruido(x * p + k * 17.3, y * p - k * 9.1, s + k); a *= .5; p *= 2; } return r / (1 - .5 ** o); };

/** o mapa real encolhido por igual: curvas, ilha e praias iguais, rio de uns 65 m em vez de 155 (arremesso alcança a margem) */
export const ESC = RIO_JOGO.esc;
const BAIXO = !!RIO_JOGO.abeto, MAR = !!RIO_JOGO.mar;
export let CAB = null;
/** o jogo quer a água para -z e a partida em (0, 0): o mapa inteiro gira e anda para a beira da praia do acampamento ficar na origem. ox, oz = ponto do mapa; s, c = giro */
export const GIRO = { ox: 0, oz: 0, s: 0, c: 1 }; const mx = (x, z) => GIRO.ox + GIRO.c * x + GIRO.s * z, mz = (x, z) => GIRO.oz - GIRO.s * x + GIRO.c * z, doMapa = (x, z) => { const a = x - GIRO.ox, b = z - GIRO.oz; return [GIRO.c * a - GIRO.s * b, GIRO.s * a + GIRO.c * b]; };
/** metro = metro do rio onde fica a praia */
export function alinha(metro) { const E = CAB.eixo, p = CAB.eixo_passo, i = metro / p | 0, k = metro / p - i, a = E[i], b = E[i + 1], X = a[0] + (b[0] - a[0]) * k, Z = a[1] + (b[1] - a[1]) * k, g0 = Math.atan2(b[0] - a[0], b[1] - a[1]); let m = null;
  for (const l of [1, -1]) { const g = g0 + l * Math.PI / 2; let x = X, z = Z, n = 0; while (dist0(x, z) < 0 && n++ < 800) { x += Math.sin(g) * .1; z += Math.cos(g) * .1; } if (n < 800 && (!m || praia(x, z) > m.p)) m = { x, z, p: praia(x, z) }; }
  const h = 3, g = Math.atan2(dist0(m.x + h, m.z) - dist0(m.x - h, m.z), dist0(m.x, m.z + h) - dist0(m.x, m.z - h)); GIRO.ox = m.x; GIRO.oz = m.z; GIRO.s = Math.sin(g); GIRO.c = Math.cos(g); POSTO = true; CAB.eixo = E.map(q => [...doMapa(q[0], q[1]), ...q.slice(2)]); return g; }
let DIR, BL, PROF, PRAIA, X0, Z0, IC, T, NBX, NBZ, GW, GH, IG, GRADE = null;
const LUT = new Float32Array(256); for (let v = -127; v <= 127; v++) { const a = Math.abs(v); LUT[v + 128] = ESC * Math.sign(v) * (a <= 64 ? a / 4 : 16 + 2 * (a - 64)); }
const LONGE = LUT[255];

/** cab = dados/rio_grade.json; bytes = dados/rio_grade.bin (ArrayBuffer ou Uint8Array) */
export function carregar(cab, bytes) {
  const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), ab = u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength);
  cab = { ...cab, x0: cab.x0 * ESC, z0: cab.z0 * ESC, casa: cab.casa * ESC, g: { ...cab.g, casa: cab.g.casa * ESC }, eixo: cab.eixo.map(p => [p[0] * ESC, p[1] * ESC, ...p.slice(2)]), eixo_passo: cab.eixo_passo * ESC };
  CAB = cab; X0 = cab.x0; Z0 = cab.z0; IC = 1 / cab.casa; T = cab.bloco; NBX = cab.nbx; NBZ = cab.nbz; GW = cab.g.w; GH = cab.g.h; IG = 1 / cab.g.casa;
  let o = 0; DIR = new Int16Array(ab, o, NBX * NBZ); o += NBX * NBZ * 2;
  const n = cab.blocos * (T + 1) * (T + 1); BL = new Int8Array(ab, o, n); o += n;
  PROF = new Uint8Array(ab, o, GW * GH); o += GW * GH; PRAIA = new Uint8Array(ab, o, GW * GH); if (!MAR) fechaCorte();
}
/** onde o mapa do satélite acaba em cima da água sobrava um corte reto, sem margem nem árvore (a "mata preta" do fundo). Aqui o corte vira margem de verdade: terra que entra uns 20 m, com linha torta */
export let CORTES = 0;
function fechaCorte() {
  const L = T * CAB.casa, N = T + 1, tem = (i, j) => i >= 0 && j >= 0 && i < NBX && j < NBZ && DIR[j * NBX + i] >= 0, seg = [], P = 8;
  for (let j = 0; j < NBZ; j++) for (let i = 0; i < NBX; i++) { const b = DIR[j * NBX + i]; if (b < 0) continue; const o = b * N * N, x = X0 + i * L, z = Z0 + j * L;
    for (const [di, dj] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { if (tem(i + di, j + dj)) continue;
      for (let k = 0; k < T; k += P) { let ag = 0; const e = Math.min(T, k + P); for (let q = k; q <= e; q++) ag += BL[o + (di ? q * N + (di > 0 ? T : 0) : (dj > 0 ? T : 0) * N + q)] < 0; if (!ag) continue; const c = CAB.casa; seg.push(di ? [x + (di > 0 ? L : 0), z + k * c, x + (di > 0 ? L : 0), z + e * c] : [x + k * c, z + (dj > 0 ? L : 0), x + e * c, z + (dj > 0 ? L : 0)]); } } }
  CORTES = seg.length; if (!CORTES) return; const ALC = 20 + 15 - LUT[1], cod = d => { const m = Math.abs(d) / ESC, v = Math.min(127, Math.round(m <= 16 ? m * 4 : 64 + (m - 16) / 2)); return d < 0 ? -v : v; };
  for (let j = 0; j < NBZ; j++) for (let i = 0; i < NBX; i++) { const b = DIR[j * NBX + i]; if (b < 0) continue; const o = b * N * N, x = X0 + i * L, z = Z0 + j * L, S1 = seg.filter(s => s[2] > x - ALC && s[0] < x + L + ALC && s[3] > z - ALC && s[1] < z + L + ALC); if (!S1.length) continue;
    for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) { const a = x + u * CAB.casa, c = z + v * CAB.casa; let m = 1e9; for (const s of S1) { const dx = Math.max(s[0] - a, 0, a - s[2]), dz = Math.max(s[1] - c, 0, c - s[3]); m = Math.min(m, dx * dx + dz * dz); } if (m > ALC * ALC) continue;
      const d = cod(20 - Math.sqrt(m) + (ruido(a * .016, c * .016, 71) - .5) * 20 + (ruido(a * .055, c * .055, 73) - .5) * 9), k = o + v * N + u; if (d > BL[k]) BL[k] = d; } }
}
// distância lisa da grade (sem o ruído da linha)
const dist0 = (x0, z0) => { const x = mx(x0, z0), z = mz(x0, z0);
  let u = (x - X0) * IC, v = (z - Z0) * IC; if (MAR) { u = Math.max(0, Math.min(NBX * T - .01, u)); v = Math.max(0, Math.min(NBZ * T - .01, v)); } if (!(u >= 0 && v >= 0 && u < NBX * T && v < NBZ * T)) return LONGE;
  const i = u | 0, j = v | 0, bi = i / T | 0, bj = j / T | 0, b = DIR[bj * NBX + bi]; if (b < 0) return b === -2 ? -LONGE : LONGE;
  const k = b * (T + 1) * (T + 1) + (j - bj * T) * (T + 1) + i - bi * T, f = u - i, g = v - j;
  const a = LUT[BL[k] + 128], c = LUT[BL[k + T + 1] + 128], p = a + (LUT[BL[k + 1] + 128] - a) * f;
  return p + (c + (LUT[BL[k + T + 2] + 128] - c) * f - p) * g;
};
// bocas de igarapé: braços estreitos que entram na mata (desenho nosso, não vem do satélite). Cada uma: pontos [x, z, meia largura]
export const BOCAS = []; const CX = [];
export const poeBocas = L => { BOCAS.length = CX.length = 0; for (const b of L) { BOCAS.push(b); CX.push([Math.min(...b.map(p => p[0])) - 150, Math.max(...b.map(p => p[0])) + 150, Math.min(...b.map(p => p[1])) - 150, Math.max(...b.map(p => p[1])) + 150]); } };
const dist = (x, z) => { let d = dist0(x, z); for (let i = 0; i < CX.length; i++) { const c = CX[i]; if (x < c[0] || x > c[1] || z < c[2] || z > c[3]) continue; const B = BOCAS[i]; for (let k = 0; k + 1 < B.length; k++) { const a = B[k], b = B[k + 1], ux = b[0] - a[0], uz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz))), q = Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t) - a[2] - (b[2] - a[2]) * t; /* junta macia: a boca abre em funil */ const h = Math.max(0, 9 - Math.abs(d - q)) / 9; d = Math.min(d, q) - h * h * 2.25; } } return d; };
export const satelite = dist0;
/** quanto o barranco cresce aqui, em metros (trecho_rio.js) */
let ALTO = null; export const poeAlto = f => { ALTO = f; };
const grossa = (A, x0, z0) => { const x = mx(x0, z0), z = mz(x0, z0); let u = (x - X0) * IG, v = (z - Z0) * IG; u = u < 0 ? 0 : u > GW - 1.001 ? GW - 1.001 : u; v = v < 0 ? 0 : v > GH - 1.001 ? GH - 1.001 : v;
  const i = u | 0, j = v | 0, k = j * GW + i, f = u - i, g = v - j, p = A[k] + (A[k + 1] - A[k]) * f; return p + (A[k + GW] + (A[k + GW + 1] - A[k + GW]) * f - p) * g; };
/** a areia: 1 na clareira do acampamento e em pontas curtas das outras praias, 0 no resto (a praia do satélite ia longe demais) */
let POSTO = false; const perto0 = (x, z) => x * x + z * z < 14400;
export const praia = (x, z) => { let p = grossa(PRAIA, x, z) / 255; if (MAR) return p; if (!POSTO || !p && !(RIO_JOGO.brejo && perto0(x, z))) return p; if (perto0(x, z)) { const w = (ruido(x * .11, z * .11, 83) - .5) * 5, q = Math.abs(x) + w; return Math.max(p, 1 - S(20, 26, q)) * (1 - S(10.5, 18, q)); } return p * S(.56, .70, ruido(x * .021, z * .021, 87)); };
/** quantos metros de areia entre a água e o mato */
export const areia = (x, z) => MAR ? 60 : perto0(x, z) ? 12 - 7 * S(6, 14, Math.abs(x + 1)) + (ruido(x * .2, z * .2, 89) - .5) * 2 : 5;
/** fundura do canal neste lugar, em metros (estimativa) */
export const canal = (x, z) => grossa(PROF, x, z) / 20;

const linha = (x, z) => { const d = dist(x, z); if (d > 24 || d < -24) return d; const q = 1 - S(10, 24, Math.abs(d)); return d + q * ((ruido(x * .085, z * .085, 17) - .5) * 4.4 + (ruido(x * .24, z * .24, 11) - .5) * 1.6) * (1 - .7 * praia(x, z)); };
export const poeGrade = g => { GRADE = g; };
/** distância até a beira em metros: negativa dentro da água (satura perto de ±142) */
export const margem = (x, z) => { if (GRADE) { const v = GRADE.margem(x, z); if (v === v) return v; } return linha(x, z); };
export const beiraLisa = dist;
/** altura do terreno; dentro da água é o fundo (negativo) */
export const altura = (x, z) => {
  if (GRADE) { const v = GRADE.altura(x, z); if (v === v) return v; }
  const d = linha(x, z), p = praia(x, z);
  if (d < 0) { const e = -d, H = canal(x, z) + (ruido(x * .025, z * .025, 29) - .5) * 1.1 * S(12, 40, e);
    let barr = 0, rasa = 0;
    if (p < 1) { const L = Math.max(8, 13 - 1.1 * (H - 2)); /* cai logo: peixe grande não encalha */ barr = .3 * S(0, .9, e) + (H - .3) * S(0, L, e); }
    if (p > 0) rasa = .155 * (e < 6 ? e : 6) + (H - .93) * S(4.5, 15, e); /* canela a 2 m, cintura a 6 m, fundo aos 12 */
    return -(barr + (rasa - barr) * p) - .02 - (ruido(x * .3, z * .3, 31) - .5) * .25 * S(2, 10, e); }
  let barr = 0, rasa = 0;
  if (p < 1) { const B = .5 + 1.5 * S(.2, .8, ruido(x * .018, z * .018, 43)); barr = BAIXO ? B * .52 * S(-.6, 5.2, d) : B * S(0, 2.4, d); /* rio de geleira: margem baixa de cascalho */ if (ALTO && d < 60) { const a = ALTO(x, z); if (a < 0) barr *= 1 + a; /* campo alagado: o capim encosta na água */ else if (a > 0) barr += a * (BAIXO ? .30 : 1) * (.62 * S(.1, 2.6, d) + .38 * S(2, 6.5, d)); } }
  if (p > 0) rasa = MAR ? .16 * (d < 5 ? d : 5) + .035 * (Math.max(5, Math.min(30, d)) - 5) + .25 * S(3, 9, d) * ruido(x * .11, z * .11, 91) : .055 * (d < 14 ? d : 14) + .4 * S(10, 18, d);
  return barr + (rasa - barr) * p - .02 + (fbm(x * .06, z * .06, 6, 2) - .5) * .7 * S(3, 14, d);
};
/** passa de 0 onde começa a mata fechada (na praia, só depois da areia) */
export const mato = (x, z, d) => { if (MAR) { const q = (.62 - praia(x, z)) * 6 + 1.2; return Math.min(q, linha(x, z) + 1.5); } /* só se anda na areia: o costão segura */ if (GRADE) { const v = GRADE.mato(x, z); if (v === v) return v; } if (d === undefined) d = linha(x, z); const p = praia(x, z); return d - 2 - (p ? areia(x, z) * p : 0); };
/** 1 = barranco de terra, 0 = praia */
export const degrau = (x, z) => 1 - praia(x, z);
export const TRILHAS = [];
export const trilha = () => 0;
