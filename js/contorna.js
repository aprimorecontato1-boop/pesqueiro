// contorna: peixe vencido do outro lado de uma ponta de terra. A linha reta puxava o peixe para cima do barranco e ele ficava ali para sempre.
// Aqui ele é levado pela água, em volta da ponta, até o alcance de quem pesca. Só age com o peixe vencido, o pescador recolhendo e terra no meio do caminho. O trapiche continua com js/enrosco.js; aqui ele só é desviado com folga.
// Só conta, sem desenho: o caminho é achado uma vez, um pouco por quadro, numa grade de 70 cm sobre a mesma margem do jogo. Vale para qualquer lugar da beira, nos dois lagos.
import { DEQUES } from './lago.js';
const P = .7, FUNDO = -.45, VIZ = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
export function criarContorno({ margem, madeira }) {
  const terra = new Map(), ch = (i, j) => (i + 2000) * 4000 + j + 2000, naTabua = (x, z) => DEQUES.some(q => x > q[0] - .9 && x < q[1] + .9 && z > q[2] - 1.9 && z < q[3] + .4);
  const mg = (i, j) => { const k = ch(i, j); let v = terra.get(k); if (v === undefined) terra.set(k, v = margem(i * P, j * P)); return v; };
  const C = { on: 0, campo: null }; let monte = [], campo = null, px = 0, pz = 0, tab = false, perto = 2.4, briga = null, dA = 0, tq = 0, solta = 0;
  const poe = (v, i, j) => { let n = monte.length; monte.push([v, i, j]); while (n > 0) { const p = (n - 1) >> 1; if (monte[p][0] <= v) break; monte[n] = monte[p]; n = p; } monte[n] = [v, i, j]; };
  const tira = () => { const t = monte[0], u = monte.pop(); if (monte.length) { let n = 0; for (;;) { let f = 2 * n + 1; if (f >= monte.length) break; if (f + 1 < monte.length && monte[f + 1][0] < monte[f][0]) f++; if (monte[f][0] >= u[0]) break; monte[n] = monte[f]; n = f; } monte[n] = u; } return t; };
  const livre = (i, j) => mg(i, j) < FUNDO && !(tab && naTabua(i * P, j * P));
  // começa na água mais perto do pescador e vai abrindo até chegar no peixe
  function comeca(x, z) { px = x; pz = z; tab = !madeira(x, z); campo = C.campo = new Map(); monte = []; const I = Math.round(x / P), J = Math.round(z / P), L = []; let m = 1e9; for (let i = -11; i <= 11; i++) for (let j = -11; j <= 11; j++) if (livre(I + i, J + j)) { const d = Math.hypot((I + i) * P - x, (J + j) * P - z); if (d < 7.5) { L.push([d, I + i, J + j]); m = Math.min(m, d); } } perto = Math.max(2.4, m + .8); for (const q of L) if (q[0] < perto) { campo.set(ch(q[1], q[2]), q[0]); poe(...q); } }
  function abre(n) { while (n-- > 0 && monte.length && campo.size < 24000) { const [v, i, j] = tira(); if (v > campo.get(ch(i, j))) continue; for (const [a, b, d] of VIZ) { const x = i + a, y = j + b; if (!livre(x, y)) continue; const k = ch(x, y), c = v + d * P * (mg(x, y) > -1.1 ? 1.8 : 1), o = campo.get(k); if (o === undefined || c < o - 1e-6) { campo.set(k, c); poe(c, x, y); } } } }
  // a reta passa por terra antes de chegar ao alcance?
  const corta = (ax, az, bx, bz, ate, lim) => { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .35); for (let k = 1; k <= n; k++) { const u = k / n; if (d * (1 - u) < ate) return false; const x = ax + (bx - ax) * u, z = az + (bz - az) * u; if (margem(x, z) > lim) return true; } return false; };
  /** chamado depois da conta da briga, a cada quadro. Devolve 1 quando está levando o peixe */
  C.passo = (dt, b, recolhe, x, z, veloz = 0) => {
    if (!b || b.estado !== 'vencido' || b.pronto) { C.on = 0; if (campo && b !== briga) { campo = C.campo = null; monte = []; } return 0; }
    if (!campo || briga !== b || Math.hypot(x - px, z - pz) > 1.2) { if (briga !== b) dA = 99, tq = solta = 0; briga = b; comeca(x, z); }
    if (!recolhe) return C.on = 0; const d = Math.hypot(b.x - x, b.z - z); if ((b.enc || 0) < .4 || d < dA - .15) { dA = d; tq = 0; } else tq += dt; if (tq > 1.2) solta = 3; solta -= dt; /* encostou na terra e não anda mais: sai pela água também */
    if (solta <= 0 && !corta(b.x, b.z, x, z, perto + .3, C.on ? -.5 : -.2)) return C.on = 0;
    const I = Math.round(b.x / P), J = Math.round(b.z / P); let m = null; for (let r = 1; r < 6 && !m; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const v = campo.get(ch(I + i, J + j)); if (v === undefined) continue; const c = v + 1.6 * P * Math.hypot(i, j); if ((!m || c < m[0]) && !corta(b.x, b.z, (I + i) * P, (J + j) * P, 0, Math.max(margem(b.x, b.z), -.2) + .06)) m = [c, I + i, J + j]; } /* a água do outro lado de uma língua fina de terra não serve */
    if (!m || monte.length && monte[0][0] < m[0]) { abre(70); if (!m) return 0; }
    let [, i, j] = m, ax = i * P, az = j * P; for (let k = 0; k < 9; k++) { let q = null, v = campo.get(ch(i, j)); for (const [a, c] of VIZ) { const w = campo.get(ch(i + a, j + c)); if (w !== undefined && w < v) { v = w; q = [i + a, j + c]; } } if (!q) break; [i, j] = q; if (k > 0 && corta(b.x, b.z, i * P, j * P, 0, -.4)) break; ax = i * P; az = j * P; }
    const dx = ax - b.x, dz = az - b.z, l = Math.hypot(dx, dz) || 1, v = (1.35 - .35 * (b.gig || 0)) * (1 + .6 * veloz), f = Math.min(1, dt * 6); b.vx += (dx / l * v - b.vx) * f; b.vz += (dz / l * v - b.vz) * f; b.rumo = b.quer = Math.atan2(dx, -dz); if (b.T > Math.min(.15 * b.limite, .5 * (b.massa || b.kg))) b.L += (v + .3) * dt; /* a linha cede o que ele precisa para dar a volta */ b.preso = 0; b.frouxa = Math.min(b.frouxa, .3); return C.on = 1; };
  return C;
}
