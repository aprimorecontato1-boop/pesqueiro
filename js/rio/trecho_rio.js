// O caráter de cada trecho dos 6 km: igapó fechado, barranco alto, jauarizal, pauzama e as bocas de igarapé. As praias já vêm do satélite.
import * as T from './terreno_rio.js';
import { RIO_JOGO } from './qual_rio.js';
export const COMUM = 0, IGAPO = 1, BARRANCO = 2, JAUARI = 3, PAUS = 4, CAMPO = 5, NOMES = ['comum', 'igapó', 'barranco alto', 'jauarizal', 'paus caídos', 'campo alagado'];
// [até que metro do rio, margem esquerda de quem desce, margem direita]
const LISTA = RIO_JOGO.trechos.map(t => [t[0] * T.ESC, t[1], t[2]]);
const TEMCAMPO = LISTA.some(t => t[1] === CAMPO || t[2] === CAMPO);
// bocas: metro do rio, lado (1 = esquerda de quem desce; na página, vira positivo), comprimento, meia largura na boca, quanto torce lá dentro. Entram retas uns 125 m, para do meio do rio se ver o fundo escuro
const BOCAS = RIO_JOGO.bocas.map(b => [b[0] * T.ESC, ...b.slice(1)]);
let E, P;
const perto = (x, z, k0) => { let m = 1e18, q = 0, a = 0, b = E.length; if (k0 >= 0) { a = Math.max(0, k0 - 8); b = Math.min(E.length, k0 + 9); } for (let k = a; k < b; k++) { const d = (E[k][0] - x) ** 2 + (E[k][1] - z) ** 2; if (d < m) { m = d; q = k; } } return q; };
const casa = new Map(), base = (x, z) => { const i = Math.floor(x / 64), j = Math.floor(z / 64), c = i * 4096 + j; let k = casa.get(c); if (k === undefined) { k = perto(i * 64 + 32, j * 64 + 32, -1); casa.set(c, k); } return k; };
/** metro do rio e lado (1 = esquerda de quem desce) */
export const onde = (x, z) => { const k = perto(x, z, base(x, z)), a = E[Math.max(0, k - 1)], b = E[Math.min(E.length - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [k * P + ((x - E[k][0]) * dx + (z - E[k][1]) * dz) / l, dx * (z - E[k][1]) - dz * (x - E[k][0]) < 0 ? 1 : -1]; };
/** quanto o lugar é de dentro do braço (metros): 0 na margem do rio */
export const noBraco = (x, z) => T.satelite(x, z) - T.beiraLisa(x, z);
/** tipo do trecho; a divisa é torta, não uma linha. Dentro do igarapé é sempre igapó */
export const zona = (x, z) => { if (noBraco(x, z) > 5) return IGAPO; const [s, l] = onde(x, z), q = s + (T.ruido(x * .03, z * .03, 201) - .5) * 70; for (const t of LISTA) if (q < t[0]) return l > 0 ? t[1] : t[2]; return 0; };
// altura a mais do barranco: sobe e desce aos poucos ao longo do trecho
const alto = (x, z) => { const [s, l] = onde(x, z); let a = 0; if (TEMCAMPO) { let c = 0; for (let i = 0, s0 = -200; i < LISTA.length; s0 = LISTA[i++][0]) if ((l > 0 ? LISTA[i][1] : LISTA[i][2]) === CAMPO) { const f = Math.min(s - s0, LISTA[i][0] - s) + 12; if (f > 0) c = Math.max(c, Math.min(1, f / 24)); } if (c > 0) return -.80 * c; } for (let i = 0, s0 = -200; i < LISTA.length; s0 = LISTA[i++][0]) { if ((l > 0 ? LISTA[i][1] : LISTA[i][2]) !== BARRANCO) continue; const f = Math.min(s - s0, LISTA[i][0] - s); if (f > 0) a = Math.min(1, f / 70); } if (a > 0) a *= 1 - Math.max(0, Math.min(1, (noBraco(x, z) - 1) / 8)); return a > 0 ? a * a * (3 - 2 * a) * (1.7 + 2.6 * T.ruido(x * .022, z * .022, 207)) : 0; };
/** corredor na frente de cada boca (45 m para o rio e 12 m para dentro): sem árvore alagada, senão a entrada some */
export const naBoca = (x, z) => { for (const B of T.BOCAS) { const a = B[0], b = B[1], l = Math.hypot(a[0] - b[0], a[1] - b[1]), ux = (a[0] - b[0]) / l, uz = (a[1] - b[1]) / l, dx = x - a[0], dz = z - a[1], f = dx * ux + dz * uz; if (f > -12 && f < 45 && Math.abs(dx * uz - dz * ux) < a[2] + 1.5 + Math.max(0, f) * .12) return true; } return false; };
/** o que marca a entrada de cada boca: copa alta e cortina de cipó nos dois lados, árvore larga debruçada no braço e galhada caída */
export const marcas = () => { const L = []; T.BOCAS.forEach((B, n) => { const [a, b] = B, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
  // anda de lado, a partir do meio do braço, até achar a terra; q = quanto entra nela
  const beira = (f, l, q) => { let x = a[0] + ux * f, z = a[1] + uz * f, k = 0; while (T.margem(x, z) < q && k++ < 260) { x += -uz * l * .25; z += ux * l * .25; } return k < 260 ? [x, z] : null; };
  const poe = (t, f, l, q, e, g) => { const p = beira(f, l, q); if (p) L.push([t, Math.fround(p[0]), Math.fround(p[1]), g, e, 0]); };
  for (const l of [1, -1]) { const v = n * 1.7 + l; poe('emerg', 16, l, 5, l > 0 ? 1.42 : 1.22, v); poe('moita1', 9, l, .6, 1.3, v * 2); poe('cortina', 24, l, .3, 1.1, v * 3); poe('cortina', 43, l, .2, 1.0, v * 5); [[19, 1.2], [29, 1.15], [38, 1.2], [47, 1.1], [57, 1.2], [68, 1.1], [80, 1.2], [92, 1.1], [104, 1.2], [117, 1.1]].forEach(([f, e], k) => poe(k & 1 ? 'cipo' : 'larga', f + 2.5 * l, l, .4, e, v + f)); }
  poe('galho', 9, n & 1 ? 1 : -1, -1.2, 4.6, Math.atan2(uz, -ux) + 1.2); poe('jauari', 20, n & 1 ? -1 : 1, .3, 1.15, n); }); return L; };
/** chamar depois de T.carregar */
export function criarTrechos() { E = T.CAB.eixo; P = T.CAB.eixo_passo; casa.clear(); const L = [];
  for (const [s, l, comp, w, to] of BOCAS) { const k = Math.round(s / P), e = E[k], a = E[k - 1], b = E[k + 1], g = Math.atan2(b[0] - a[0], b[1] - a[1]) + l * Math.PI / 2; let x = e[0], z = e[1], n = 0; while (T.satelite(x, z) < -7 && n++ < 400) { x += Math.sin(g) * .5; z += Math.cos(g) * .5; } const B = [[x, z, w]]; for (let i = 1; i <= 6; i++) { const h = g + to * [0, 0, 0, 0, 0, 1.1, 1.8][i]; x += Math.sin(h) * comp / 6; z += Math.cos(h) * comp / 6; B.push([x, z, [0, 6.2, 5.4, 4.9, 4.5, 4, 3.4][i]]); } B.s = s; B.lado = l; L.push(B); }
  T.poeBocas(L); T.poeAlto(alto); return L; }
