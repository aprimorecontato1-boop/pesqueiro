/* Proporção do corpo: perna mais comprida e tronco mais curto, com a mesma altura total (ombro, braço, mão e cabeça não saem do lugar).
   Medido contra um corpo masculino real (malha livre CC0): joelho a 28% da altura e virilha a 45%; antes eram 26,7% e 40%.
   Vale no repouso, antes de o esqueleto ser montado; o passo e a altura do quadril já seguem a perna sozinhos (Pessoa.esc). Volta: #perna=antes */
const LIGA = typeof location === 'undefined' || !/[#&]perna=antes/.test(location.hash);
const X = [-1, .102, .30, .497, .70, .895, 1.02, 1.17, 1.34, 3], Y = [0, 0, .018, .033, .040, .045, .040, .021, 0, 0], M = X.map((x, i) => { if (!i || i === X.length - 1) return 0; const a = (Y[i] - Y[i - 1]) / (x - X[i - 1]), b = (Y[i + 1] - Y[i]) / (X[i + 1] - x); return a * b <= 0 ? 0 : 2 * a * b / (a + b); });
export const sobe = y => { if (!LIGA) return 0; let i = 0; while (i < X.length - 2 && y > X[i + 1]) i++; const h = X[i + 1] - X[i], u = Math.min(1, Math.max(0, (y - X[i]) / h)), v = u * u, w = v * u; return (2 * w - 3 * v + 1) * Y[i] + (w - 2 * v + u) * h * M[i] + (3 * v - 2 * w) * Y[i + 1] + (w - v) * h * M[i + 1]; };
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** juntas em repouso: [[x, y, z], ...] na ordem de ossos */
export function juntas(J, ossos) { return LIGA ? J.map((p, i) => /^(quadril|lombar|torax|peito|coxa|perna)/.test(ossos[i][0]) ? [p[0], p[1] + sobe(p[1]), p[2]] : p) : J; }
/** malha em repouso; ossos = nomes na ordem de skinIndex. O que está preso no braço não anda */
export function malha(g, ossos) { if (!LIGA) return g; const p = g.attributes.position, a = p.array, I = g.attributes.skinIndex, W = g.attributes.skinWeight, br = ossos.map(n => /^(braco|ante|mao|d\d|clav)/.test(n));
  const N = g.attributes.normal, e = .004;
  for (let i = 0; i < p.count; i++) { let w = 0; if (I) for (let k = 0; k < 4; k++) if (br[I.getComponent(i, k)]) w += W.getComponent(i, k); const x = a[i * 3], y = a[i * 3 + 1], q = 1 - Math.min(1, w); const y1 = a[i * 3 + 1] = y + (sobe(y) + .026 * Math.exp(-(((y - .755) / .055) ** 2)) * ss(.105, .025, Math.abs(x))) * q;
    if (q > 0 && y1 > .6 && y1 < 1.4) { const z = a[i * 3 + 2], f = costas(x, y1, z), h = q / e; if (N && f) { const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i) / (1 + (costas(x, y1, z + e) - f) * h), u = nx - (costas(x + e, y1, z) - f) * h * nz, v = ny - (costas(x, y1 + e, z) - f) * h * nz, l = Math.hypot(u, v, nz) || 1; N.setXYZ(i, u / l, v / l, nz / l); } a[i * 3 + 2] = z + f * q; } }
  if (FINO) for (let i = 0; i < p.count; i++) { const y = a[i * 3 + 1]; if (y < FY[0] || y > FY[FY.length - 1]) continue; let w = 0; if (I) for (let k = 0; k < 4; k++) if (br[I.getComponent(i, k)]) w += W.getComponent(i, k); const q = 1 - Math.min(1, w * 1.6); if (q <= 0) continue; const sx = 1 + (curva(y, FX) - 1) * q, sz = 1 + (curva(y, FZ) - 1) * q; a[i * 3] *= sx; a[i * 3 + 2] = .012 + (a[i * 3 + 2] - .012) * sz; if (N) { const u = N.getX(i) / sx, v = N.getY(i), n = N.getZ(i) / sz, l = Math.hypot(u, v, n) || 1; N.setXYZ(i, u / l, v / l, n / l); } }
  p.needsUpdate = true; if (N) (N.data || N).needsUpdate = true; return g; }
/* caimento: a camisa dava 109 cm de cintura e ele parecia gordo. Homem comum com camisa de pesca solta: uns 98. O ombro, o peito e a perna não mudam; o que está por baixo encolhe junto */
const FINO = typeof location === 'undefined' || !/[#&]camisa=antes/.test(location.hash), FY = [.74, .84, .92, 1.0, 1.08, 1.15, 1.22, 1.29, 1.37], FX = [1, .97, .94, .905, .885, .89, .92, .965, 1], FZ = [1, .96, .91, .865, .87, .88, .90, .94, 1];
const curva = (y, V) => { let i = 0; while (i < FY.length - 2 && y > FY[i + 1]) i++; const u = Math.min(1, Math.max(0, (y - FY[i]) / (FY[i + 1] - FY[i]))); return V[i] + (V[i + 1] - V[i]) * u * u * (3 - 2 * u) * .5 + (V[i + 1] - V[i]) * u * .5; };
/* perfil de trás: a lombar entra e a bacia desce e enche, na medida do mesmo corpo real (as costas eram retas) */
const G = (y, c, s) => Math.exp(-(((y - c) / s) ** 2));
const costas = (x, y, z) => { const t = ss(.03, -.07, z - ZC), l = Math.abs(x); return t * (.026 * G(y, 1.105, .085) * ss(.19, .08, l) - .030 * G(y, .868, .050) * ss(.0, .05, l) * ss(.185, .10, l)); };
const ZC = 0.001;
/** o contrário de sobe: altura no molde de antes */
export const desce = y => { let q = y; for (let i = 0; i < 6; i++) q = y - sobe(q); return q; };
