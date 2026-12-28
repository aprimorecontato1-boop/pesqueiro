// Peixe modelado escama por escama (v4/peixe): malha, pele, relevo e brilho. A dobra do corpo vem de quem anima (dobra = trecho GLSL + uniforms).
import * as THREE from './three.module.js';
import { bin } from './pacote.js';
import { noMundo } from './glob.js';
const guarda = new Map(), tl = new THREE.TextureLoader();
// na placa de vídeo ficam só as duas últimas espécies: dispose solta a cópia da placa e o three.js reenvia sozinho se ela voltar a aparecer
const ordem = []; function alivia(id) { const k = ordem.indexOf(id); if (k >= 0) ordem.splice(k, 1); ordem.push(id); while (ordem.length > 2) { const v = guarda.get(ordem.shift()); v && v.then(f => { for (const t of [f.cor, f.nor, f.met]) t.dispose(); }, () => {}); } }
export async function carregarForma(id, base = '') {
  if (guarda.has(id)) { alivia(id); return guarda.get(id); }
  const p = (async () => {
    const [b, cor, nor, met] = await Promise.all([bin(base + `dados/peixe_${id}.json`), tl.loadAsync(base + `img/peixe_${id}.webp`), tl.loadAsync(base + `img/peixe_${id}_n.webp`), tl.loadAsync(base + `img/peixe_${id}_m.webp`)]);
    const nc = new DataView(b).getUint32(0, true), C = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, nc))), o = 4 + nc, n = C.n, q = new Uint16Array(b.slice(o + C.off.p, o + C.off.p + n * 8)), nr = new Int8Array(b.slice(o + C.off.nr, o + C.off.nr + n * 4)), uv = new Uint16Array(b.slice(o + C.off.uv, o + C.off.uv + n * 4)), ni = C.grupos.reduce((a, c) => a + c, 0), ix = new Uint16Array(b.slice(o + C.off.i, o + C.off.i + ni * 2));
    const pos = new Float32Array(n * 3), fl = new Float32Array(n); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = C.min[k] + q[i * 4 + k] / 65535 * C.esc[k]; fl[i] = q[i * 4 + 3] / 65535; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('aFlex', new THREE.BufferAttribute(fl, 1)); g.setAttribute('aRaiz', new THREE.BufferAttribute(new Float32Array(b.slice(o + C.off.rz, o + C.off.rz + n * 16)), 4)); g.setAttribute('aCara', new THREE.BufferAttribute(new Uint8Array(b.slice(o + C.off.ca, o + C.off.ca + n * 2)), 2, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    g.addGroup(0, C.grupos[0], 0); g.addGroup(C.grupos[0], C.grupos[1], 1); g.addGroup(C.grupos[0] + C.grupos[1], C.grupos[2], 0); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(.5, 0, 0), 1.2);
    cor.colorSpace = THREE.SRGBColorSpace; for (const t of [cor, nor, met]) { t.flipY = false; t.anisotropy = 8; } return { C, g, cor, nor, met };
  })(); guarda.set(id, p); p.catch(() => guarda.delete(id)); alivia(id); return p;
}
// dobra: { pars, normal, vertice, uniforms, chave } — troca <common>, <beginnormal_vertex> e <begin_vertex>. Sem dobra o peixe fica reto.
export function criarForma(F, { dobra = null, escala = 1, luz = 1.3, claro = 1 } = {}) {
  const mk = nad => {
    const m = new THREE.MeshPhysicalMaterial({ map: F.cor, normalMap: F.nor, roughness: 1, metalness: 1, clearcoat: nad ? .35 : .85, clearcoatRoughness: .10, ior: 1.36, envMapIntensity: luz, side: nad ? THREE.DoubleSide : THREE.FrontSide }); if (nad) { m.alphaTest = .5; m.alphaToCoverage = true; }
    m.color.setScalar(nad ? 1.1 : claro); m.normalScale.set(1, 1); m.clearcoatNormalMap = F.nor; m.clearcoatNormalScale.setScalar(nad ? .3 : .45);
    m.onBeforeCompile = s => {
      s.uniforms.tMet = { value: F.met }; if (dobra) Object.assign(s.uniforms, dobra.uniforms);
      if (dobra) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + dobra.pars).replace('#include <beginnormal_vertex>', dobra.normal).replace('#include <begin_vertex>', dobra.vertice);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMet;')
        .replace('#include <map_fragment>', nad ? 'vec4 _p=texture2D(map,vMapUv);diffuseColor.rgb*=_p.rgb;float _w=max(fwidth(_p.a),.02);diffuseColor.a=clamp((_p.a-.45)/_w+.5,0.,1.);float _fino=1.-_p.a;' : 'diffuseColor.rgb*=texture2D(map,vMapUv).rgb;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(texture2D(normalMap,vNormalMapUv).b,.06,1.);{vec3 _dx=dFdx(vNormal),_dy=dFdy(vNormal);roughnessFactor=sqrt(min(1.,roughnessFactor*roughnessFactor+min(.12,dot(_dx,_dx)+dot(_dy,_dy))));}')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=' + (nad ? '0.' : 'texture2D(tMet,vMapUv).r') + ';')
        .replace('#include <normal_fragment_maps>', 'vec3 mapN;mapN.xy=(texture2D(normalMap,vNormalMapUv).xy*2.-1.)*normalScale;mapN.y=-mapN.y;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);')
        // o azul da imagem de relevo guarda a aspereza: o verniz refaz a altura (z) sozinho
        .replace('#include <clearcoat_normal_fragment_maps>', '{vec3 cN;cN.xy=(texture2D(clearcoatNormalMap,vClearcoatNormalMapUv).xy*2.-1.)*clearcoatNormalScale;cN.y=-cN.y;cN.z=sqrt(max(.05,1.-dot(cN.xy,cN.xy)));clearcoatNormal=normalize(tbn2*cN);}')
        // pele molhada: película de água que reflete o céu no dorso
        // nadadeira contra a luz: o sol atravessa a pele fina
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (nad ? '#if NUM_DIR_LIGHTS>0\nreflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*max(0.,dot(-normal,directionalLights[0].direction))*.08*(.4+.6*_fino*3.);\n#endif' : `{vec3 _n=clearcoatNormal,_v=geometryViewDir,_r=inverseTransformDirection(reflect(-_v,_n),viewMatrix);float _f=.055+.75*pow(1.-max(dot(_n,_v),0.),4.),_c=smoothstep(.12,.9,_r.y);reflectedLight.indirectSpecular+=(uCeu*.55+dot(uCeu,vec3(.15)))*.3183*_f*_c*1.5;}`));
      noMundo(s);
    };
    m.customProgramCacheKey = () => 'forma' + nad + (dobra ? dobra.chave || 'd' : ''); return m;
  };
  const me = new THREE.Mesh(F.g, [mk(false), mk(true)]); me.frustumCulled = false; const g = new THREE.Group(); g.add(me); me.scale.setScalar(escala); g.userData = { C: F.C, malha: me, mats: me.material }; return g;
}
// comprimento total em metros e escala do modelo (x vai de 0 a C.comp)
export const medida = (C, kg) => Math.cbrt(kg / C.k), escalaDe = (C, kg) => medida(C, kg) / C.comp;
