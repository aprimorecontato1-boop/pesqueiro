// Onde ele para para tirar e soltar o peixe: sempre na linha da água de verdade (chão e nível da água), nunca na ponta do piso ou da laje.
// plano() acha o lugar livre mais perto e o caminho até lá, desviando de cadeira, banco, balde, moirão e pedra.
const PI = Math.PI, ang = a => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
export const PASSO = .42, MAOS = .60; // distância dos pés até a água funda, e até onde as mãos chegam
export function criarPouso({ perto, sob, sol }) {
  const M = (x, z) => perto.margem(x, z), V = { lim: .37 };
  const agua = V.agua = (x, z) => !sob(x, z) && M(x, z) < -.3 && perto.terreno(x, z) < -.25; // pelo menos 25 cm de água
  const bate = (x, z, f) => perto.vazio(x, z, f, 0) === 1; // tem coisa a menos de f metros? (cadeira, banco, balde, moirão, pedra, toras do quiosque: a mesma colisão de quem anda)
  const grad = (x, z, o) => { const e = .25; let gx = M(x + e, z) - M(x - e, z), gz = M(x, z + e) - M(x, z - e); const q = Math.hypot(gx, gz) || 1; o[0] = gx / q; o[1] = gz / q; return o; };
  /** distância dos pés até onde a água tem 25 cm, no rumo h (0 se não acha) */
  const beira = V.beira = (x, z, h, ate = 8) => { const s = Math.sin(h), c = -Math.cos(h); for (let d = .05; d < ate; d += .05) if (agua(x + s * d, z + c * d) && agua(x + s * (d + .3), z + c * (d + .3))) return d; return 0; };
  // cabe o pescador ajoelhado, o peixe atravessado na frente dele e a rede?
  const cabe = (x, z, h, co) => { const s = Math.sin(h), c = -Math.cos(h); if (sob(x, z) || M(x, z) < -.02) return false;
    if (bate(x, z, .40) || bate(x - s * .43, z - c * .43, .32)) return false;
    const L = co / 2 + .2; for (let k = -L; k <= L + .01; k += L / 4) for (const r of [MAOS, .85, 1.15]) { const px = x + s * r - c * k, pz = z + c * r + s * k; if (sob(px, pz) || M(px, pz) > (Math.abs(k) < .3 ? -.3 : -.12) || bate(px, pz, .12)) return false; } return true; };
  // caminho em grade de 20 cm: uma varredura só, a partir dele, serve para todos os lugares
  function campo(x0, z0, L) { const G = .2, bx = x0 - L, bz = -5, nx = Math.ceil(2 * L / G), nz = Math.max(8, Math.ceil((Math.max(z0, 0) + 1.5 - bz) / G)), n = nx * nz, X = i => bx + (i % nx + .5) * G, Z = i => bz + ((i / nx | 0) + .5) * G, cel = (x, z) => Math.max(0, Math.min(nz - 1, (z - bz) / G | 0)) * nx + Math.max(0, Math.min(nx - 1, (x - bx) / G | 0));
    const preso = (x, z) => Math.hypot(x - x0, z - z0) > .45 && (M(x, z) < .05 && !perto.madeira(x, z) || sob(x, z) || bate(x, z, .27)), P = new Int8Array(n).fill(-1), g = new Float32Array(n).fill(1e9), de = new Int32Array(n).fill(-1), feito = new Uint8Array(n), ini = cel(x0, z0), baldes = [[ini]]; g[ini] = 0;
    for (let k = 0; k < baldes.length; k++) for (const i of baldes[k] || []) { if (feito[i]) continue; feito[i] = 1; const a = i % nx, b = i / nx | 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { if (!p && !q || a + p < 0 || a + p >= nx || b + q < 0 || b + q >= nz) continue; const j = i + p + q * nx; if (feito[j]) continue; if (P[j] < 0) P[j] = preso(X(j), Z(j)) ? 1 : 0; if (P[j]) continue; const v = g[i] + G * Math.hypot(p, q); if (v < g[j] - 1e-6) { g[j] = v; de[j] = i; const w = Math.max(k, v / G | 0); (baldes[w] = baldes[w] || []).push(j); } } }
    const reto = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = .1; t < d; t += .1) if (preso(a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d)) return false; return true; };
    return { custo: (x, z) => g[cel(x, z)], rota: (x1, z1) => { const Q = [[x1, z1]]; for (let i = de[cel(x1, z1)]; i >= 0 && i !== ini; i = de[i]) Q.unshift([X(i), Z(i)]); const R = []; let at = [x0, z0], k = 0; while (k < Q.length) { let j = Q.length - 1; while (j > k && !reto(at, Q[j])) j--; R.push(at = Q[j]); k = j + 1; } let c = 0, l = [x0, z0]; for (const p of R) { c += Math.hypot(p[0] - l[0], p[1] - l[1]); l = p; } R.comp = c; return R; } }; }
  /** lugar para pousar o peixe a partir de (x,z), com o peixe no rumo hp; recuo = passos a menos (rede) */
  V.plano = (x, z, hp, co = .6, recuo = 0, longe = 7) => { const g = [0, 0], F = campo(x, z, longe + 1), proj = p => { for (let k = 0; k < 30 && M(p[0], p[1]) > 7.5; k++) p[1] -= .7; /* longe demais o mapa da margem não diz para onde fica a água: ela fica para o lado de -z */ for (let k = 0; k < 14; k++) { const m = M(p[0], p[1]) - .12; if (Math.abs(m) < .01) break; grad(p[0], p[1], g); p[0] -= g[0] * m * .9; p[1] -= g[1] * m * .9; } return p; };
    let me = null; const anda = lado => { const p = proj([x, z]); for (let j = 0; j < longe / .25; j++) { if (me && j * .25 > me.c + 2.5) break; if (j || lado > 0) { grad(p[0], p[1], g); const a0 = Math.atan2(-g[0], g[1]); for (const da of [0, .3, -.3]) { const a = a0 + da, d = beira(p[0], p[1], a, 1.5); if (!d) continue; const sx = Math.sin(a), sz = -Math.cos(a), X = p[0] + sx * (d - PASSO), Z = p[1] + sz * (d - PASSO), u = X - sx * recuo, w = Z - sz * recuo, l = perto.luzEm ? perto.luzEm(X, Z) : { sol: 1 };
      const c = F.custo(u, w) + .2 * Math.abs(ang(a - hp)) + Math.abs(da) - .8 * l.sol - .25 * Math.max(0, sx * sol.x + sz * sol.z); if (c < 1e8 && (!me || c < me.c) && cabe(X, Z, a, co)) me = { x: X, z: Z, h: a, c, px: u, pz: w }; } } grad(p[0], p[1], g); p[0] += -g[1] * lado * .25; p[1] += g[0] * lado * .25; proj(p); } }; anda(1); anda(-1);
    if (!me) return longe < 12 ? V.plano(x, z, hp, co, recuo, 16) : null; me.rota = F.rota(me.px, me.pz); me.comp = me.rota.comp; return me; };
  /** colisão de quem está com o peixe: chega na linha da água; depois o limite volta aos poucos ao normal */
  V.colide = (p, raio) => perto.colide(p, raio, V.lim);
  /** peixe solto nunca fica em terra: leva para a água; devolve true se precisou */
  V.molha = p => { if (M(p.x, p.z) < -.12 || p.y > .25) return false; const g = grad(p.x, p.z, [0, 0]), k = M(p.x, p.z) + .35; p.x -= g[0] * k; p.z -= g[1] * k; return true; };
  return V;
}
