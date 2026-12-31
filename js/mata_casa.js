// A mata do lago da cabana com a mesma técnica do rio (js/rio/mata_rio.js): árvore, palmeira e moita são fotos de modelos 3D completos, com a luz separada, que recebem o sol de verdade.
// De perto (até uns 20 m) continua a árvore em malha de js/verde_casa.js; daqui para longe entra a peça do rio no mesmo lugar. Atrás, a parede de mata que ninguém atravessa.
import { criarVerde } from './rio/mata_rio.js'; import { mato, margem, altura, ruido } from './terreno_casa.js';
const H = (i, j, k) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export async function criarMataCasa({ r, grupo }) {
  const V = await criarVerde({ renderer: r, grupo, chao: { altura0: altura } }), O = { V }; let pronta = false;
  /** T: as árvores e moitas de malha (verde_casa.js), para a peça de longe nascer no mesmo lugar */
  O.planta = T => { if (pronta) return; pronta = true; const L = [], poe = (n, x, z, e, de) => { const t = V.faz([n, x, z, H(Math.round(x * 9), Math.round(z * 9), 3) * 6.283, e, 0, 0]); t.de = de || 0; L.push(t); };
    for (const t of T) { if (!t.tr) continue; const a = H(Math.round(t.x * 9), Math.round(t.z * 9), 1), b = .92 + .2 * H(Math.round(t.x * 9), Math.round(t.z * 9), 2);
      const n = t.t.startsWith('moita') ? ['b1', 'b2', 'b3'][a * 3 | 0] : t.t === 'palma' ? (a < .5 ? 'pal' : 'pa2') : t.t === 'samam' ? 'b3' : t.t === 'jovem' ? (a < .5 ? 'a2' : 'a1') : t.t === 'angico' ? (a < .6 ? 'a1' : 'm1') : ['a1', 'a2', 'm3'][a * 3 | 0], q = V.medida[n]; poe(n, t.x, t.z, Math.max(.3, Math.min(1.5, t.h / q.H)) * b, 21.5); }
    const faixa = (s, k, de, ate, f) => { for (let i = Math.floor(-110 / s); i < 120 / s; i++) for (let j = Math.floor(-150 / s); j < 60 / s; j++) { const x = (i + .5 * (j & 1) + (H(i, j, k) - .5) * .8) * s, z = (j + (H(i, j, k + 1) - .5) * .8) * s; if (margem(x, z) < 2) continue; const d = mato(x, z); if (d < de || d > ate) continue; const q = f(d, w => H(i, j, k + 2 + w), x, z); if (q) poe(q[0], x, z, q[1], 0); } };
    faixa(9.0, 100, 11, 34, (d, h, x, z) => h(0) > .88 ? null : [['m1', 'm2', 'm4', 'm3'][h(1) * 4 | 0], (h(0) < .13 ? .42 : 0) + .98 + .012 * d + .34 * h(2) + .5 * (ruido(x * .045, z * .045, 71) - .5)]);
    faixa(6.8, 120, 5.5, 11, (d, h, x, z) => h(0) > .84 ? null : [['m4', 'm1', 'm3', 'm4', 'm3'][h(1) * 5 | 0], .70 + .36 * h(2) + .4 * (ruido(x * .06, z * .06, 73) - .5)]);
    faixa(4.0, 140, 4.5, 9, (d, h) => h(0) > .74 ? null : [['b1', 'b2', 'b3'][h(1) * 3 | 0], .60 + .5 * h(2)]);
    // capim em fio na beira de lá, em touceiras; a frente do trapiche e da cabana fica livre para pescar
    for (let i = -180; i < 180; i++) for (let j = -230; j < 60; j++) { const x = (i + (H(i, j, 201) - .5) * .8 + .5 * (j & 1)) * .6, z = (j + (H(i, j, 202) - .5) * .8) * .6, d = margem(x, z); if (d < -1.3 || d > .7 || Math.hypot(x, z) < 15 || Math.hypot(x - 14, z - 2) < 15) continue; const g = ruido(x * .10, z * .10, 81) * .6 + ruido(x * .55, z * .55, 83) * .4; if (g < .50 + .10 * Math.abs(d + .2)) continue; const k = H(i, j, 203); L.push(V.faz([d < -.7 ? ['t3', 't4', 't7'][k * 3 | 0] : ['t1', 't2', 't6', 't5'][k * 4 | 0], x, z, 0, .45 + .55 * H(i, j, 204), 0, 90])); }
    V.liga(L); O.n = L.length; V.sombra(1, 0, -30, 75); };
  O.antes = c => V.antes(c, c.matrixWorld.elements[13] < 0); return O;
}
