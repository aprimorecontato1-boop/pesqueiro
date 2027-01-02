// O chão do rio no formato que o pescador, a câmera e o caiaque esperam de js/perto.js. Tronco é obstáculo; a mata fechada e a água seguram quem anda.
import * as THREE from '../three.module.js';
import * as T from './terreno_rio.js';
import { tocos } from '../lago.js';
import { RECANTOS } from '../recantos.js';
import { criarParede, criarPe } from './parede_rio.js';
const TRONCO = { sombra: .36, angico: .28, jovem: .20, larga: .36, emerg: .34, alta: .20, cipo: .28, cortina: .16, jauari: .30, samam: .8, a1: .20, a2: .34, pal: .34, pa2: .4 };
const CINTURA = .95;
export function criarPerto({ grupo, verde, camp, aguape, secos }) {
  const { altura, mato } = T, pe = (x, z) => T.margem(x, z) + 2.2 * T.praia(x, z) /* canela: onde ele tira o peixe */,
    /* até onde ele anda: na praia manda a fundura (água na cintura, CINTURA m); no barranco manda a beira */
    margem = (x, z) => { const m = T.margem(x, z), p = T.praia(x, z), q = p <= .3 ? 0 : p >= .7 ? 1 : (p - .3) / .4; if (!q) return m + 2.2 * p; return m + 2.2 * p * (1 - q) + q * (m >= 0 ? 7.8 : .35 + (CINTURA + altura(x, z)) * 8 - m); }, limA = r => .22 + r * .5, obstaculos = [], firmes = camp.obstaculos.map(o => o.slice()), SOBRA = 1.2 /* metros de mato raso onde ainda se pisa */;
  const dura = secos && secos.solida ? criarPe(secos.solida, altura, 0, 4) : null, fora = dura ? (x, z) => Math.max(mato(x, z) - SOBRA, dura(x, z) + .55) : (x, z) => mato(x, z) - SOBRA;
  const vazio = (x, z, raio = .3, e = .004, lim = limA(raio)) => { for (const o of obstaculos) { const dx = x - o[0], dz = z - o[1], m = o[2] + raio - e; if (m > 0 && dx * dx + dz * dz < m * m) return 1; } if (fora(x, z) > e) return 2; return margem(x, z) >= lim - e ? 0 : 2; };
  const sai = (p, f, d) => { const e = .3, gx = f(p.x + e, p.z) - f(p.x - e, p.z), gz = f(p.x, p.z + e) - f(p.x, p.z - e), q = Math.hypot(gx, gz) || 1; p.x += gx / q * d; p.z += gz / q * d; };
  const colide = (p, raio = .25, lim = limA(raio)) => { for (let v = 0; v < 14; v++) { let mx = 0; for (const o of obstaculos) { const dx = p.x - o[0], dz = p.z - o[1], m = o[2] + raio, d2 = dx * dx + dz * dz; if (m > 0 && d2 < m * m) { const d = Math.sqrt(d2) || 1e-4, k = (m - d) / d; p.x += dx * k; p.z += dz * k; mx = Math.max(mx, m - d); } }
      const f = fora(p.x, p.z); if (f > 0) { const d = Math.min(f, 1.5) + 1e-4; sai(p, fora, -d); mx = Math.max(mx, d); } const m = margem(p.x, p.z); if (m < lim) { const d = Math.min(1.5, lim - m); sai(p, margem, d); mx = Math.max(mx, d); } if (mx < 1e-3) break; } return p; };
  // capim da água: uma marca a cada 2 m de faixa com pelo menos duas touceiras. Boca de igarapé: onde o braço encontra o rio
  const capins = (x, z) => { const C = new Map(); for (const t of verde.arvores) { if (!t.d3 || Math.abs(t.x - x) > 45 || Math.abs(t.z - z) > 45 || T.margem(t.x, t.z) > -.3) continue; const k = Math.floor(t.x / 2) * 8192 + Math.floor(t.z / 2), c = C.get(k); if (c) { c[0] += t.x; c[1] += t.z; c[2]++; } else C.set(k, [t.x, t.z, 1]); } return [...C.values()].filter(c => c[2] > 1).map(c => ({ x: c[0] / c[2], z: c[1] / c[2], raio: .8, tipo: 'capim' })); };
  const bocas = T.BOCAS.map(B => { let m = 1e9, q = null; for (let k = 0; k + 1 < B.length; k++) for (let u = 0; u < 1; u += .05) { const x = B[k][0] + (B[k + 1][0] - B[k][0]) * u, z = B[k][1] + (B[k + 1][1] - B[k][1]) * u, d = Math.abs(T.satelite(x, z)); if (d < m) { m = d; q = { x, z, raio: B[k][2] * .9, tipo: 'boca' }; } } return q; });
  let ux = 1e9, uz = 1e9; /** troncos num raio de 40 m; refaz quando ele anda */ const junta = (x, z, ja) => { if (!ja && Math.hypot(x - ux, z - uz) < 6) return false; ux = x; uz = z; obstaculos.length = 0; obstaculos.push(...firmes); for (const a of verde.arvores) if (TRONCO[a.t] && Math.hypot(a.x - x, a.z - z) < 40) obstaculos.push([a.x, a.z, TRONCO[a.t] * a.e, 8]); /* o casco bate nos troncos da água; o peixe mora neles */ const L = verde.troncos(x, z, 60); if (secos) L.push(...secos.troncos(x, z, 60)); tocos.length = 0; tocos.push(...L); RECANTOS.length = 0; RECANTOS.push(...L.map(([x, z, r]) => ({ x, z, raio: r + .6, tipo: 'galhada' })), ...capins(x, z), ...(aguape ? aguape.cantos(x, z) : []), ...bocas); return true; };
  return { grupo, dura, piso: altura, terreno: altura, margem: T.margem, pe, pisa: margem, raso: -.25, madeira: () => false, luzEm: () => ({ sol: 1, ceu: 1 }), vazio, colide, naTabua: p => p, vao: () => null, obstaculos, qualidade: 1, memoriaMB: 0, atualizar() {}, junta, parede: criarParede([...(camp.tampa ? [camp.tampa] : []), ...(secos && secos.solida ? [secos.solida] : [])]) };
}
