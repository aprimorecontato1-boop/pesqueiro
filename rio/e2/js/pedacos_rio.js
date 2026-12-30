// Corta o rio em pedaços, sorteia ONDE vai cada planta (a aparência vem da biblioteca do lago) e diz o que se vê de onde.
import * as T from './terreno_rio.js';
export const TIPOS = ['arvore', 'arbusto', 'capim_alto', 'aguape', 'tronco_caido'];
export const PASSO = 5; // cada planta no vetor: x, z, giro (rad), escala, tipo
export const PEDACO = 250, FAIXA = 46; // metros; plantas soltas até FAIXA da margem (além disso: parede de mata)
const H = (i, j, s) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 2246822519 | 0) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 2246822519 | 0); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
// camadas: espaçamento da grade sorteada, faixa de distância da margem, chance, escala, tipo
const CAMADAS = [
  { tipo: 0, passo: 6.0, de: 2.0, ate: 16, chance: .93, esc: [.75, 1.3] },
  { tipo: 0, passo: 10.5, de: 16, ate: FAIXA, chance: .85, esc: [.95, 1.45] },
  { tipo: 1, passo: 4.6, de: .8, ate: 7, chance: .75, esc: [.6, 1.35] },
  { tipo: 2, passo: 3.6, de: .5, ate: 3.0, chance: .55, esc: [.7, 1.25], moita: .48 },
  { tipo: 4, passo: 22, de: .6, ate: 5, chance: .6, esc: [.7, 1.3] },
  { tipo: 3, passo: 4.0, de: -7, ate: -1, chance: .7, esc: [.6, 1.3], moita: .72, agua: true }, // só com {aguape:true}
];

/** chamar depois de T.carregar */
export function criarPedacos({ semente = 20240108, aguape = false } = {}) {
  const C = T.CAB, E = C.eixo, passo = C.eixo_passo, fim = (E.length - 1) * passo, N = Math.ceil(fim / PEDACO), porPed = PEDACO / passo;
  const eixo = s => { s = Math.min(fim, Math.max(0, s)); const i = Math.min(E.length - 2, s / passo | 0), f = s / passo - i, a = E[i], b = E[i + 1]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; return { x: a[0] + dx * f, z: a[1] + dz * f, dx: dx / l, dz: dz / l, largura: a[2] + (b[2] - a[2]) * f }; };
  // dono de cada quadrado de 16 m: o pedaço do ponto do eixo mais perto
  const Q = 16, qw = Math.ceil(C.nbx * C.bloco * C.casa / Q), qh = Math.ceil(C.nbz * C.bloco * C.casa / Q), dono = new Int8Array(qw * qh).fill(-1), quadros = Array.from({ length: N }, () => []);
  for (let j = 0; j < qh; j++) for (let i = 0; i < qw; i++) {
    const x = C.x0 + (i + .5) * Q, z = C.z0 + (j + .5) * Q, d = T.beiraLisa(x, z); if (d > FAIXA + 40 || d < -24) continue;
    let m = 1e18, q = 0; for (let k = 0; k < E.length; k++) { const a = (E[k][0] - x) ** 2 + (E[k][1] - z) ** 2; if (a < m) { m = a; q = k; } }
    const p = Math.min(N - 1, q / porPed | 0); dono[j * qw + i] = p; quadros[p].push(i, j);
  }
  const cache = new Map();
  /** vetor Float32Array de plantas do pedaço p (sempre igual para a mesma semente) */
  function plantas(p) {
    let v = cache.get(p); if (v) return v; const r = [], Qs = quadros[p];
    CAMADAS.forEach((c, n) => {
      if (c.agua && !aguape) return;
      const sm = semente + n * 101, s = c.passo;
      for (let q = 0; q < Qs.length; q += 2) {
        const xa = C.x0 + Qs[q] * Q, za = C.z0 + Qs[q + 1] * Q;
        // cada casa da grade pertence a um só quadrado (o do seu canto), então nada repete
        for (let j = Math.floor(za / s); j * s < za + Q; j++) for (let i = Math.floor(xa / s); i * s < xa + Q; i++) {
          if (j * s < za || i * s < xa || H(i, j, sm) >= c.chance) continue;
          const x = Math.fround((i + (H(i, j, sm + 1) - .5) * .95 + .5 * (j & 1)) * s), z = Math.fround((j + (H(i, j, sm + 2) - .5) * .95) * s), d0 = T.margem(x, z);
          if (!c.agua && d0 <= 0) continue;
          const d = c.agua ? d0 : d0 - 24 * T.praia(x, z);            // na praia a mata começa depois da areia
          if (d < c.de || d >= c.ate) continue;
          if (c.moita && T.ruido(x * .045, z * .045, 61 + n) < c.moita) continue;
          if (c.agua && (T.praia(x, z) > .05 || d < c.de)) continue;
          r.push(x, z, H(i, j, sm + 3) * Math.PI * 2, c.esc[0] + (c.esc[1] - c.esc[0]) * H(i, j, sm + 4), c.tipo);
        }
      }
    });
    v = new Float32Array(r); cache.set(p, v); return v;
  }
  // linha de visão: passa sobre a água; some se entrar mais de 8 m na mata
  function enxerga(ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    for (let t = 0; t < L;) { const x = ax + dx * t / L, z = az + dz * t / L, d = T.beiraLisa(x, z); if (d > 8 && T.mato(x, z, d) > 6) return false; t += Math.max(4, -d * .9, 6 - d); }
    return true;
  }
  const amostras = (p, quais, ds) => { const r = []; for (let s = p * PEDACO; s <= Math.min(fim, (p + 1) * PEDACO) + .1; s += ds) { const e = eixo(s); for (const l of quais) { let k = l * e.largura * .5, x = e.x - e.dz * k, z = e.z + e.dx * k; while (T.margem(x, z) > -1 && Math.abs(k) > 2) { k *= .85; x = e.x - e.dz * k; z = e.z + e.dx * k; } r.push([x, z]); } } return r; };
  const olhos = [], alvos = [];
  for (let p = 0; p < N; p++) { olhos.push(amostras(p, [-.85, -.4, 0, .4, .85], 31.25)); alvos.push(amostras(p, [-1.15, -.5, 0, .5, 1.15], 31.25)); }
  const visiveis = Array.from({ length: N }, (_, p) => [p]);
  for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
    const ve = b - a === 1 || olhos[a].some(o => alvos[b].some(t => enxerga(o[0], o[1], t[0], t[1]))) || olhos[b].some(o => alvos[a].some(t => enxerga(o[0], o[1], t[0], t[1])));
    if (ve) { visiveis[a].push(b); visiveis[b].push(a); }
  }
  for (const v of visiveis) v.sort((a, b) => a - b);
  /** pedaço em que está um ponto da água */
  const pedacoDe = (x, z) => { let m = 1e18, q = 0; for (let k = 0; k < E.length; k++) { const a = (E[k][0] - x) ** 2 + (E[k][1] - z) ** 2; if (a < m) { m = a; q = k; } } return Math.min(N - 1, q / porPed | 0); };
  return { N, comprimento: fim, eixo, plantas, visiveis, pedacoDe, enxerga, solta: p => cache.delete(p) };
}
