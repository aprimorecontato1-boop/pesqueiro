// Acampamento na praia: a "cabana" do rio. A malha vem pronta de dados/acampa.bin (feita em camp/monta.py: pano com física de tecido, medidas tiradas de fotos reais) com um atlas de cor e um de relevo.
// Medidas em metros; x = para a direita de quem olha do rio, z = para a mata, y = altura.
import * as THREE from '../three.module.js';
import { fx } from '../glob.js';
import * as T from './terreno_rio.js';
const PI = Math.PI;
export async function criarAcampamento({ grupo, eixo, metro = 1197 * 1, chao = T.altura, aniso = 4 }) {
  const tl = new THREE.TextureLoader(), le = async (u, cor) => { const t = await tl.loadAsync(u); t.flipY = false; t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; return t; };
  const [buf, tc, tn] = await Promise.all([fetch('dados/acampa.bin').then(q => { if (!q.ok) throw Error('acampa.bin ' + q.status); return q.arrayBuffer(); }), le('img/acampa_cor.webp', true), le('img/acampa_nor.webp', false)]);
  // lugar: do meio do rio anda para a praia até 9 m da água
  const e = eixo(metro); let melhor = null; for (const l of [1, -1]) { const g = e.g + l * PI / 2; let x = e.x, z = e.z, n = 0; while (T.margem(x, z) < 6.6 && n++ < 400) { x += Math.sin(g) * .25; z += Math.cos(g) * .25; } if (n < 400 && (!melhor || T.praia(x, z) > melhor.p)) melhor = { x, z, g, p: T.praia(x, z) }; }
  const { x: X0, z: Z0 } = melhor; let g; { const h = 2; g = Math.atan2(T.beiraLisa(X0 + h, Z0) - T.beiraLisa(X0 - h, Z0), T.beiraLisa(X0, Z0 + h) - T.beiraLisa(X0, Z0 - h)); } const sg = Math.sin(g), cg = Math.cos(g), mundo = (x, z) => [X0 + cg * x + sg * z, Z0 - sg * x + cg * z];
  const [N, M] = new Uint32Array(buf, 0, 2); let o = 8; const pega = (C, n) => { const a = new C(buf, o, n); o += n * C.BYTES_PER_ELEMENT; return a; }, P = pega(Float32Array, N * 3), U = pega(Float32Array, N * 2), Nn = pega(Int16Array, N * 4), C = pega(Uint8Array, N * 4), A = pega(Uint8Array, N * 4), I = pega(Uint32Array, M);
  // assenta no chão de verdade e vira para o rio
  for (let i = 0; i < N; i++) { const x = P[i * 3], z = P[i * 3 + 2], [a, b] = mundo(x, z), nx = Nn[i * 4], nz = Nn[i * 4 + 2]; P[i * 3] = a - X0; P[i * 3 + 1] += chao(a, b); P[i * 3 + 2] = b - Z0; Nn[i * 4] = cg * nx + sg * nz; Nn[i * 4 + 2] = -sg * nx + cg * nz; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.setAttribute('normal', new THREE.BufferAttribute(Nn, 4, true)); geo.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); geo.setAttribute('aA', new THREE.BufferAttribute(A, 4, true)); geo.setIndex(new THREE.BufferAttribute(I, 1));
  const mat = fx(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, metalness: 0, map: tc, normalMap: tn, normalScale: new THREE.Vector2(1, -1), alphaTest: .5 }), s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC,aA;varying vec4 vC;varying float vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=vec4(aC.rgb*aC.rgb,aC.a);vA=aA.x;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC;varying float vA;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 nT=texture2D(normalMap,vNormalMapUv).xyz;float pano=step(vMapUv.y,.3745)*max(step(vMapUv.x,.8745),step(vMapUv.y,.2495));diffuseColor.rgb*=vC.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMapUv.y>.5?nT.z:vC.a*mix(1.,nT.z*2.,step(.875,vMapUv.x)*step(.375,vMapUv.y)),.08,1.);')
      .replace('#include <normal_fragment_maps>', '{vec3 mN=vec3(nT.xy*2.-1.,0.);mN.z=sqrt(max(1.-dot(mN,mN),.05));mN.xy*=normalScale;normal=normalize(tbn*mN);}')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(pano>.5){vec3 nW=normalize(cross(dFdx(vGW),dFdy(vGW)));float tr=max(-dot(nW,uSol),0.);totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(dot(diffuseColor.rgb,vec3(.33))),diffuseColor.rgb,.7)*uSolC*.17*tr*solar(vGW+uSol*.10);} /* náilon contra o sol acende por dentro */')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=min(1.,.24+1.05*vA);reflectedLight.indirectSpecular*=vA*vA;');
  }, 'acampamento rio 2');
  const me = new THREE.Mesh(geo, mat); me.name = 'acampamento'; me.position.set(X0, 0, Z0); me.updateMatrixWorld(true); grupo.add(me); const so = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: tc, alphaTest: .5 })); so.position.copy(me.position); so.updateMatrixWorld(true); so.layers.set(5); so.name = 'sombra acampamento'; grupo.add(so);
  const obs = [[-2.9, 2.7, 1.75, 1.5], ...[-.55, 0, .55].map(k => [1.95 + k, 2.70, .36, .95]), [3.0, 3.40, .36, .42], [2.27, 3.53, .22, .35], [.9, 3.35, .5, .5], [2.95, 1.75, .28, .45], [.05, -.35, .36, .9], [1.25, -.75, .36, .9], [-.62, 1.75, .5, 1.0]].map(([x, z, r, h]) => { const [a, b] = mundo(x, z); return [a, b, r, chao(a, b) + h]; }); /* barraca, mesa, caixa térmica, galão, caixote, banco, cadeiras, varas */
  return { x: X0, z: Z0, g, mundo, obstaculos: obs, malha: me, tri: M / 3, tampa: { p: geo.attributes.position.array, ix: geo.index ? geo.index.array : Uint32Array.from({ length: geo.attributes.position.count }, (_, i) => i), dx: X0, dz: Z0, lo: 1.75, hi: 9 } /* toldo e alto da barraca: a câmera passa por baixo */ };
}
