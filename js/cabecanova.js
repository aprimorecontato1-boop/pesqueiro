// CABEÇA NOVA do pescador: 6.829 triângulos (348 são a barra do pescoço sobre o peito), 1 desenho. Forma: ICT-FaceKit (MIT, USC ICT). Cor: 3 fotos geradas de um homem fictício.
//   const c = await criaCabeca({ THREE, fx, bin, base, ps, material })
//     bin       de js/pacote.js; base = pasta de cabecanova.json e cabeca_cor.webp
//     material  opcional: ({ cor, vert }) => material de pele; vert(s) soma as formas no sombreador e entrega vAo (sombra de contato, 0 a 1)
//   devolve { malha, U, cor, vert, olhos, pisca(0..1), sorri(0..1.2), esforco(0..1), mira(x, y) em radianos (esquerda dele, para cima), aoMirar }
//   c.aoMirar = (x, y) => ... : quem desenha os globos recebe o olhar por aqui
import { neutro } from './neutro.js';
export const FORMAS = { // piscar, sorrir e pálpebra acompanhando o olhar
  topo: 'attribute vec3 aPi,aPn,aSo,aSn,aOl,aEs,aEn;attribute float aAo;uniform float uPisca,uSorri,uOlha,uForcaR;uniform vec4 uEd;uniform vec3 uEo;varying float vAo;',
  normal: 'objectNormal=normalize(objectNormal+aPn*(uEd.y*uPisca)+aSn*(uEd.w*uSorri)+aEn*(uEo.z*uForcaR));', lugar: 'transformed+=aPi*(uEd.x*uPisca)+aSo*(uEd.z*uSorri)+aEs*(uEo.y*uForcaR)+aOl*(uEo.x*uOlha*(1.-uPisca));vAo=aAo;' };
export async function criaCabeca({ THREE, fx, bin, base, ps, material }) {
  const b = await bin(base + 'cabecanova.json'), t = new Uint32Array(b, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, t))), ini = 4 + t, g = new THREE.BufferGeometry(), n = h.pontos, B = THREE.BufferAttribute, I = THREE.InterleavedBufferAttribute;
  const pega = (T, k, w, de) => new I(new THREE.InterleavedBuffer(new T(b, ini + h[k], n * de), de), w, 0, true);
  const q = new Uint16Array(b, ini + h.pos, n * 4), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = q[i * 4 + k] / 65535 * h.esc[k] + h.min[k];
  g.setAttribute('position', new B(neutro(p), 3)); g.setAttribute('normal', pega(Int8Array, 'nor', 3, 4)); g.setAttribute('uv', new B(new Uint16Array(b, ini + h.uv, n * 2), 2, true)); g.setAttribute('skinIndex', new B(new Uint8Array(b, ini + h.oi, n * 4), 4)); g.setAttribute('skinWeight', new B(new Uint8Array(b, ini + h.op, n * 4), 4, true));
  for (const [a, k] of [['aPi', 'pi'], ['aPn', 'pn'], ['aSo', 'so'], ['aSn', 'sn'], ['aOl', 'ol'], ['aEs', 'es'], ['aEn', 'en']]) g.setAttribute(a, pega(Int16Array, k, 3, 4)); g.setAttribute('aAo', pega(Uint8Array, 'ao', 1, 4)); const cv = new Uint8Array(b, ini + h.cv, n * 4), vc = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) vc[i] = cv[i] / 255 * (i % 4 < 3 ? 1.5 : 1); for (let i = 0; i < n; i++) if (Math.abs(vc[i * 4] - 1) < .004 && Math.abs(vc[i * 4 + 2] - 1) < .004) vc[i * 4] = vc[i * 4 + 1] = vc[i * 4 + 2] = 1; g.setAttribute('color', new B(vc, 4)); g.setIndex(new B(new Uint16Array(b, ini + h.ind, h.indices), 1));
  const cor = await new THREE.TextureLoader().loadAsync(base + 'cabeca_cor.webp'); cor.colorSpace = THREE.SRGBColorSpace; cor.anisotropy = 8;
  const U = { uPisca: { value: 0 }, uSorri: { value: 0 }, uOlha: { value: 0 }, uEd: { value: new THREE.Vector4(h.ed.pi, h.ed.pn, h.ed.so, h.ed.sn) }, uForcaR: { value: 0 }, uEo: { value: new THREE.Vector3(h.ed.ol, h.ed.es, h.ed.en) } };
  const vert = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FORMAS.topo).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + FORMAS.normal).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FORMAS.lugar); };
  const x = new THREE.SkinnedMesh(g, material ? material({ cor, vert }) : fx(new THREE.MeshStandardMaterial({ map: cor, roughness: .55 }), vert, 'cabecaSimples'));
  // molde da sombra recuado 2 mm: sem isso a pele se pinta de pontinhos
  const dm = new THREE.MeshDepthMaterial(); dm.onBeforeCompile = s => { vert(s); s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', 'transformed-=normal*.0022;\n#include <skinning_vertex>'); }; x.customDepthMaterial = dm;
  // barra do pescoço por cima do peito: tom por ponto e borda que some em pontilhado, seja qual for o material
  x.onBeforeRender = (r, ce, ca, ge, m) => { if (m.isMeshStandardMaterial && !m.alphaHash) { m.vertexColors = m.alphaHash = true; m.needsUpdate = true; } };
  x.name = 'cabecaNova'; x.frustumCulled = false; x.castShadow = x.receiveShadow = true; x.bind(ps.esq, new THREE.Matrix4()); x.layers.mask = ps.malha.layers.mask; ps.corpo.add(x);
  // o esqueleto encurta o pescoço em 3,6 cm para a cabeça antiga; esta já tem o pescoço na medida das fotos
  if (!ps.poeCurto) { ps.poeCurto = ps.poe; ps.poe = nome => { const r = ps.poeCurto(nome); if (nome === 'cabeca' && ps.cabecaNova) { const i = ps.i.cabeca; r.add(new THREE.Vector3(0, .036 * (ps.esc || 1), 0).applyQuaternion(ps.q[ps.pai[i]])); } return r; }; }
  const c = { malha: x, U, cor, vert, olhos: h.olhos, cams: h.cams, aoMirar: null, pisca(v) { U.uPisca.value = v; }, sorri(v) { U.uSorri.value = v; }, esforco(v) { U.uForcaR.value = v; }, mira(a, b) { U.uOlha.value = Math.max(-.6, Math.min(1, -b / .45)); c.aoMirar && c.aoMirar(a, b); } }; return c;
}
