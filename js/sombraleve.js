// Sombra leve: a malha inteira aparece na tela, e a sombra usa uma versão com menos triângulos dos mesmos pontos (junta os que caem no mesmo cubinho).
import { BufferAttribute } from './three.module.js';
// sombra ou reflexo na água: cabe a versão leve
export const pequeno = (r, cam) => { if (!cam.isPerspectiveCamera) return true; const t = r.getRenderTarget(); return !!t && t.texture.name === 'reflexo'; };
export function sombraLeve(m, passo = .009) {
  const g = m.geometry, I = g.index.array, P = g.attributes.position, n = I.length, W = g.attributes.skinIndex, rep = new Map(), de = new Uint32Array(P.count), k = v => Math.round(v / passo);
  if (g.drawRange.start || (g.drawRange.count !== Infinity && g.drawRange.count < n)) return; // já usa só um pedaço: não mexe
  for (let i = 0; i < P.count; i++) { const c = k(P.getX(i)) + ',' + k(P.getY(i)) + ',' + k(P.getZ(i)) + ',' + (W ? W.getX(i) : 0); if (!rep.has(c)) rep.set(c, i); de[i] = rep.get(c); }
  const L = []; for (let i = 0; i < n; i += 3) { const a = de[I[i]], b = de[I[i + 1]], c = de[I[i + 2]]; if (a !== b && b !== c && a !== c) L.push(a, b, c); }
  const T = new I.constructor(n + L.length); T.set(I); T.set(L, n); g.setIndex(new BufferAttribute(T, 1)); g.setDrawRange(0, n);
  const r0 = m.onBeforeRender, s0 = m.onBeforeShadow; m.onBeforeRender = function (r, s, cam) { pequeno(r, cam) ? g.setDrawRange(n, L.length) : g.setDrawRange(0, n); return r0.apply(this, arguments); }; m.onBeforeShadow = function () { g.setDrawRange(n, L.length); return s0.apply(this, arguments); };
  return [n / 3, L.length / 3];
}
