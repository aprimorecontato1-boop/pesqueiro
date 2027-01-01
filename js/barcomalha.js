// Malhas e material do caiaque, do remo e do colete (dados/caiaque.json + um par de texturas). Só baixa quando alguém pede. (dono: caiaque)
import * as THREE from './three.module.js';
import { bin } from './pacote.js';
import { fx } from './glob.js';
let MA = null, MT = null;
/** { barco, remo, colete, barco_l, remo_l, colete_l } = BufferGeometry; med = medidas */
export const malhasBarco = () => MA ||= malhasDe('caiaque');
export const malhasDe = nome => bin(`dados/${nome}.json`).then(ab => {
  const n = new DataView(ab).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), o = 4 + n, R = { med: cab.med };
  for (const p of cab.partes) { const g = new THREE.BufferGeometry(), u = new Uint16Array(ab, o + p.pos, p.n * 4), f = new Float32Array(p.n * 3); for (let i = 0; i < p.n; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = u[i * 4 + k] / 65535 * p.esc + p.min[k];
    g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(ab, o + p.nor, p.n * 4), 4), 3, 0, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(ab, o + p.uv, p.n * 2), 2, true)); g.setAttribute('aCor', new THREE.BufferAttribute(new Uint8Array(ab, o + p.cor, p.n * 4), 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(ab, o + p.mat, p.n * 4), 4, true));
    if (p.oi !== undefined) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(ab, o + p.oi, p.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(ab, o + p.op, p.n * 4), 4, true)); }
    g.setAttribute('aD1', new THREE.BufferAttribute(new Uint8Array(p.n * 4), 4)); // zero = duro: sem isto a sombra de perto (sombraRoupa, em roupa.js) pode balançar o barco como a barra da camisa
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(ab, o + p.ind, p.t * 3), 1)); g.computeBoundingSphere(); R[p.nome] = g; } return R; });
/** material único do barco, do remo e do colete: textura x cor do vértice; o casco fica molhado e escuro rente à água */
export const materialBarco = () => MT ||= materialDe('caiaque');
export const materialDe = (nome, tinta = null) => (async () => { // tinta: { U: uniforms, decl, cor } muda a cor do pano pela máscara que mora no alfa do relevo (colete.js)
  const tl = new THREE.TextureLoader(), [cor, rel] = await Promise.all([`img/${nome}.webp`, `img/${nome}_r.webp`].map(u => tl.loadAsync(u))); for (const t of [cor, rel]) { t.flipY = false; t.anisotropy = 4; } cor.colorSpace = THREE.SRGBColorSpace;
  const mk = pano => fx(new THREE.MeshStandardMaterial({ map: cor, normalMap: rel, roughness: 1, metalness: 1, side: pano ? THREE.DoubleSide : THREE.FrontSide }), s => { if (tinta) Object.assign(s.uniforms, tinta.U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCor,aMat;varying vec4 vC;varying vec3 vMt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=vec4(aCor.rgb,aCor.a);vMt=aMat.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC;varying vec3 vMt;float gLu,gMo;' + (tinta ? tinta.decl : ''))
      .replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv);${tinta ? tinta.cor : ''}vec3 cv=vC.rgb*vC.rgb;diffuseColor.rgb=tx.rgb*cv;gLu=tx.a*vC.a;
gMo=vMt.z*smoothstep(.052,.018,vGW.y+.016*sin(vGW.x*7.+vGW.z*5.)*sin(vGW.z*9.-vGW.x*3.));diffuseColor.rgb*=1.-.30*gMo;`)
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;mapN.z=sqrt(max(.04,1.-dot(mapN.xy,mapN.xy)));'))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(clamp(vMt.x*texture2D(normalMap,vMapUv).b*2.,.12,1.),.14,gMo);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMt.y;')
      .replace('#include <aomap_fragment>', '{float ao=gLu;reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=clamp(ao*ao*1.15,0.,1.);reflectedLight.directDiffuse*=mix(.72,1.,ao);}');
  }, (pano ? 'colete' : 'barco') + (tinta ? 'T' : '')); return { duro: mk(false), pano: mk(true) }; })();
/** solta da memória as malhas, os materiais e as duas texturas; quem pedir de novo baixa outra vez */
export async function livrarBarco() { const a = MA, b = MT; MA = MT = null; if (a) { const M = await a; for (const k in M) if (M[k].isBufferGeometry) M[k].dispose(); } if (b) { const m = await b; m.duro.map.dispose(); m.duro.normalMap.dispose(); m.duro.dispose(); m.pano.dispose(); } }
