// Folha seca e graveto de verdade na areia: linha que a água largou e alguns soltos. Duas malhas repetidas, sem textura de folha (a forma sai da conta).
import * as THREE from '/pesqueiro/js/three.module.js';
import { fx } from '/pesqueiro/js/glob.js';
import * as T from '/pesqueiro/rio/e8/js/terreno_rio.js';
const H = (i, j, s) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 2246822519 | 0) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return (n ^ (n >>> 16)) >>> 0; };
export const CASA = 16;
/** folhas e gravetos de uma casa de 16 m; para de tempos em tempos para não travar o quadro */
export function* geraCisco(ci, cj) {
  let s = H(ci, cj, 77); const R = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, F = [], G = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), k = new THREE.Vector3();
  const C = [[.115, .070, .036], [.165, .115, .062], [.070, .042, .024], [.22, .165, .095], [.13, .062, .028]];
  for (let i = 0; i < 15000; i++) { if (!(i & 63)) yield; const x = (ci + R()) * CASA, z = (cj + R()) * CASA, so = R(), g = R(), a = R() * 6.283, t = R(), r1 = R(), r2 = R(), r3 = R(), r4 = R(); const d = T.beiraLisa(x, z); if (d < -3 || d > 30 || T.praia(x, z) < .5) continue; const y = T.altura(x, z); if (y < -.02) continue; const l = .095 + (T.ruido(x * .35, z * .35, 3) - .5) * .09, f = Math.exp(-(((y - l) / .022) ** 2)) * (.25 + 1.1 * T.ruido(x * .9, z * .9, 8)) + .06 + .06 * Math.max(0, y - .55); if (so > f) continue;
    if (g < .22) { const l = .07 + .22 * t * t, v = .6 + .7 * r1; p.set(x, y, z); e.set(0, a, (r2 - .5) * .08); k.set(l, l * .9, l); q.setFromEuler(e); m4.compose(p, q, k); G.push([m4.toArray(), .20 * v, .150 * v, .105 * v]); }
    else { const l = .020 + .032 * t, c = C[r1 * 5 | 0], v = .7 + .6 * r2; p.set(x, y + .002, z); e.set((r3 - .5) * .5, a, (r4 - .5) * .5); k.set(l, l * (.5 + .9 * r2), l * (.75 + .5 * r3)); q.setFromEuler(e); m4.compose(p, q, k); F.push([m4.toArray(), c[0] * v, c[1] * v, c[2] * v]); } }
  return { F, G };
}
export function criarCisco({ grupo, max = 3000 }) {
  const poe = (g, m) => { const o = new THREE.InstancedMesh(g, m, max); o.count = 0; o.setColorAt(0, new THREE.Color()); o.name = 'cisco'; o.layers.set(1); o.frustumCulled = false; o.visible = false; grupo.add(o); return o; };
  const base = (corta, n) => fx(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), z => { z.vertexShader = z.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv;vNo=normalize(mat3(instanceMatrix)*normal);'); z.fragmentShader = z.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;varying vec3 vNo;').replace('#include <map_fragment>', corta + 'vec3 n=normalize(vNo);if(n.y<0.)n=-n;float so=solar1(vGW+vec3(0.,.02,0.));diffuseColor.rgb=.3183*diffuseColor.rgb*(uSolC*so*(.25+.75*max(dot(n,uSol),0.))+ambi(vec3(.98,1.1,1.3))*1.1);').replace('#include <color_fragment>', ''); }, n);
  // folha: duas abas dobradas na nervura, ponta levantada
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, .10, -.42, -1, 0, 0, -1, .10, .42, 0, .16, -.42, 0, .05, 0, 0, .16, .42, 1, .42, -.42, 1, .26, 0, 1, .42, .42]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([-1, -1, -1, 0, -1, 1, 0, -1, 0, 0, 0, 1, 1, -1, 1, 0, 1, 1]), 2)); g.setIndex([0, 1, 3, 1, 4, 3, 1, 2, 4, 2, 5, 4, 3, 4, 6, 4, 7, 6, 4, 5, 7, 5, 8, 7]); g.computeVertexNormals();
  const oF = poe(g, base('float bo=pow(max(1.-vQ.x*vQ.x,0.),.75);if(abs(vQ.y)>bo)discard;diffuseColor.rgb=vColor.rgb*(.82+.28*smoothstep(.0,.16,abs(vQ.y)))*(1.-.25*smoothstep(.6,1.,abs(vQ.y)/max(bo,.01)));', 'folha seca'));
  // graveto torto de três lados
  const P = [], I = [], U = []; for (let i = 0; i <= 4; i++) for (let j = 0; j < 3; j++) { const f = i / 4, a = j * 2.094, r = .022 * (1 - .65 * f); P.push(f * 2 - 1, .02 + Math.cos(a) * r + .05 * Math.sin(f * 4), .12 * Math.sin(f * 5) + Math.sin(a) * r); U.push(f, j / 3); } for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const a = i * 3 + j, b = i * 3 + (j + 1) % 3; I.push(a, b, a + 3, b, b + 3, a + 3); }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); h.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); h.setIndex(I); h.computeVertexNormals();
  const oG = poe(h, base('diffuseColor.rgb=vColor.rgb;', 'graveto'));
  const enche = (o, L, max) => { let n = 0; for (const l of L) for (const q of l) { if (n >= max) break; o.instanceMatrix.array.set(q[0], n * 16); o.instanceColor.array.set([q[1], q[2], q[3]], n * 3); n++; } o.count = n; o.visible = n > 0; if (n) for (const a of [o.instanceMatrix, o.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } return n; };
  return { poe: L => [enche(oF, L.map(q => q.F), 2200), enche(oG, L.map(q => q.G), 420)] };
}
