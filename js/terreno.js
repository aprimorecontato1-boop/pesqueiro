// Forma do lago e do chão (igual ao py/terreno.py do cenário calculado). Jogo: x direita, y para cima, lago para -z. Metros; água em y = 0.
const CX = 2, CY = 29, A = 43, B = 29, M32 = 4294967295n;
const cache = new Map(), h = (i, j, s) => { const k = (i + 4096) * 8192 + (j + 4096) + s * 67108864; let v = cache.get(k); if (v !== undefined) return v; let n = (BigInt(i) * 374761393n + BigInt(j) * 668265263n + BigInt(s) * 982451653n) & M32; n = ((n ^ (n >> 13n)) * 1274126177n) & M32; v = Number((n ^ (n >> 16n)) & 0xffffn) / 65535; if (cache.size > 4e5) cache.clear(); cache.set(k, v); return v; };
export const ruido = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (h(i, j, s) * (1 - f) + h(i + 1, j, s) * f) * (1 - g) + (h(i, j + 1, s) * (1 - f) + h(i + 1, j + 1, s) * f) * g; };
export const fbm = (x, y, s = 0, o = 4) => { let a = .5, r = 0; for (let k = 0; k < o; k++) { const p = 2 ** k; r += a * ruido(x * p + k * 17.3, y * p - k * 9.1, s + k); a *= .5; } return r / (1 - .5 ** o); };
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mg = (x, y) => { const u = (x - CX) / A, v = (y - CY) / B, r = Math.hypot(u, v) + 1e-6, t = Math.atan2(v, u), p = 1 + .045 * Math.sin(2 * t + .8) + .03 * Math.sin(3 * t + 2.1) + .018 * Math.sin(5 * t + .4) + .010 * Math.sin(9 * t + 1.7); return (r - p) / Math.hypot(u / A / r, v / B / r) + (fbm(x * .9, y * .9, 3) - .5) * .55; };
const tr = (x, y, d) => Math.min(1, Math.exp(-(((d - 3.1 + (fbm(x * .35, y * .35, 8) - .5) * 1.4) / .75) ** 2)));
/** distância até a beira em metros: negativa dentro da água */
export const margem = (x, z) => mg(x, -z);
/** altura do terreno (sem o píer) */
export const altura = (x, z) => { const y = -z, d = mg(x, y); if (d < 0) { const k = S(0, -.4, d); return -(.05 + 2.5 * S(0, 7, -d) + .35 * S(0, .5, -d)) * k - .03 * (1 - k); }
  return .42 * S(-.15, 1.1, d) * (.75 + .5 * fbm(x * .5, y * .5, 5)) + .028 * Math.max(0, d - 1) + (d < 60 ? .0009 * Math.max(0, d - 6) ** 2 : 0) + 3.4 * S(26, 70, d) + (fbm(x * .22, y * .22, 6) - .5) * .35 * S(1.5, 8, d) + (fbm(x * 1.7, y * 1.7, 7) - .5) * .05 - .03 - .05 * tr(x, y, d); };
export const trilha = (x, z) => tr(x, -z, mg(x, -z));
