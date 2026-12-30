// OLHOS: os dois num desenho só. A malha é uma calota parada, encostada na pálpebra; íris, pupila e córnea são achadas no sombreador, então o olhar gira sem furar nada. MIT.
//   const o = await criaOlhos({ THREE, fx, bin, base, esq, U, fio })   o.mira(x, y) em radianos (esquerda dele, para cima); o.pupila(0..1)
import { sombraPerto } from './pele_mat.js';
export async function criaOlhos({ THREE, fx, bin, base, esq, U, fio }) {
  const b = await bin(base + 'olhos.json'), n4 = new Uint32Array(b, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n4))), o = 4 + n4, n = h.pontos, g = new THREE.BufferGeometry(), d = new Uint16Array(b, o + h.pos, n * 4), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) p[i * 3 + j] = d[i * 4 + j] / 65535 * h.esc[j] + h.min[j];
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o + h.nor, n * 4), 4, true)); g.setAttribute('aPal', new THREE.BufferAttribute(new Uint16Array(b, o + h.pal, n * 2), 2, true)); g.setAttribute('aPal2', new THREE.BufferAttribute(new Uint16Array(b, o + h.pal2, n * 2), 2, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, o + h.oi, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, o + h.op, n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + h.ind, h.indices), 1));
  if (!fio) { fio = await new THREE.TextureLoader().loadAsync(base + 'fio.webp'); fio.anisotropy = 4; }
  const X = { tFio: { value: fio }, uCE: { value: new THREE.Vector3(...h.centros[0]) }, uCD: { value: new THREE.Vector3(...h.centros[1]) }, uGE: { value: new THREE.Vector3(0, 0, 1) }, uGD: { value: new THREE.Vector3(0, 0, 1) }, uPup: { value: 0 }, uJan: { value: 1 }, ...U }; X.uPisca = X.uPisca || { value: 0 };
  const m = fx(new THREE.MeshStandardMaterial({ roughness: .09, metalness: 0 }), s => { Object.assign(s.uniforms, X);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPal,aPal2;varying vec4 vPal;varying vec3 vRep,vVer;varying mat3 vGi;').replace('#include <project_vertex>', '#include <project_vertex>\nvPal=(vec4(aPal,aPal2)-.25)*4.;vRep=position;{mat3 k=mat3(modelViewMatrix);\n#ifdef USE_SKINNING\nk=k*mat3(skinMatrix);\n#endif\nvGi=k;vVer=mvPosition.xyz*k;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tFio;uniform vec3 uCE,uCD,uGE,uGD;uniform float uPisca,uPup,uJan;varying vec4 vPal;varying vec3 vRep,vVer;varying mat3 vGi;float gIr,gSo,gRef;vec3 gNi,gNl;`)
      .replace('#include <map_fragment>', `
bool es=vRep.x>0.;vec3 C=es?uCE:uCD,G=normalize(es?uGE:uGD),V=normalize(vVer);vec3 e1=normalize(cross(vec3(0.,1.,0.),G)),e2=cross(G,e1);
vec3 q=(vRep-C)*100.,ns=normalize(q);float ap=max(dot(q,G),.01);vec2 s0=vec2(dot(q,e1),dot(q,e2))/ap*1.06;float r0=length(s0)/.60; // raio na superfície, 1 = borda da íris
vec3 nb=normalize(q-G*.45);float cor1=1.-smoothstep(.86,1.12,r0);vec3 nc=normalize(mix(ns,nb,cor1));
vec3 rf=refract(V,nc,.748);float t=dot(G*.93-q*(1.22/max(length(q),.8)),G)/min(dot(rf,G),-.25);vec3 hp=q*(1.22/max(length(q),.8))+rf*t;vec2 uvI=vec2(dot(hp,e1),dot(hp,e2))/.60;
uvI=mix(uvI,s0/.60,smoothstep(.90,1.05,r0));float ri=length(uvI);{float pu=mix(1.,1.35,uPup);uvI*=mix(1./pu,1.,smoothstep(.1,.8,ri));}
vec2 tu=clamp(uvI*.40+.5,.09,.93);vec3 c=textureLod(tFio,vec2(.5+tu.x*.5,tu.y),max(log2(length(fwidth(s0/.6))*102.),0.)).rgb;c*=c*(c*.305306+.682171)+.012523;
gIr=1.-smoothstep(.97,1.07,r0);float du=vPal.x-uPisca*1.05,dl=vPal.y,la=vPal.z,de=vPal.w;
// branco: rosado no canto de dentro, mais escuro para os lados
c=mix(c*mix(vec3(.80,.66,.61),vec3(1.),smoothstep(.05,.75,la)),c,gIr);c=mix(vec3(.36,.13,.10),c,smoothstep(.05,.26,de));
// sombra da pálpebra e dos cílios
gSo=mix(.12,1.,smoothstep(-.04,.34,du))*mix(.55,1.,smoothstep(-.02,.10,dl))*mix(.6,1.,smoothstep(0.,.45,la));gRef=smoothstep(.03,.13,du);
float pi_=smoothstep(.0,.03,dl)*(1.-smoothstep(.035,.07,dl));c=mix(c,vec3(.42,.20,.16),(1.-smoothstep(.0,.045,dl))*.7); // linha molhada
diffuseColor.rgb=c;gNl=normalize(mix(nc,normalize(nc+vec3(0.,.9,.0)),pi_));gNi=normalize(mix(ns,normalize(G-(e1*uvI.x+e2*uvI.y)*.45),gIr));`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vGi*gNl);vec3 nonPerturbedNormal=normal;gNi=normalize(vGi*gNi);')
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
void RE_Olho(const in IncidentLight L,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 gc,const in PhysicalMaterial mt,inout ReflectedLight r){float a=dot(gNi,L.direction);vec3 w=mix(vec3(.35,.22,.18),vec3(.3),gIr);r.directDiffuse+=clamp((a+w)/(1.+w),0.,1.)*L.color*BRDF_Lambert(mt.diffuseColor)*gSo;float s=clamp(dot(gn,L.direction),0.,1.);r.directSpecular+=min(s*L.color*BRDF_GGX(L.direction,gv,gn,mt),vec3(3.))*gRef;}
#define LUZ_PASSA
#undef RE_Direct
#define RE_Direct RE_Olho`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=gSo;reflectedLight.indirectSpecular*=gRef*gSo*.8;
// brilho vivo: a claridade em volta espelhada na córnea, como as duas janelas da foto
{vec3 R=reflect(-normalize(vViewPosition),normal);vec2 j=R.xy/max(1.+R.z,.2);float w1=(1.-smoothstep(.07,.10,abs(j.y-.27)))*(1.-smoothstep(.06,.09,abs(j.x-.13)));float w2=(1.-smoothstep(.03,.10,length((j-vec2(-.06,-.36))*vec2(.7,1.))))*.10;reflectedLight.indirectSpecular+=(w1+w2)*(1.-.92*pi_)*uJan*gRef*(.25+.75*gIr)*vec3(.34,.36,.40);}`); }, 'olhosPescador');
  sombraPerto(m);
  const x = new THREE.SkinnedMesh(g, m); x.frustumCulled = false; x.bind(esq, new THREE.Matrix4()); x.userData.semSombra = true;
  const mira = (a, c) => { for (const v of [X.uGE.value, X.uGD.value]) v.set(Math.sin(a) * Math.cos(c), Math.sin(c), Math.cos(a) * Math.cos(c)); }; mira(0, 0);
  return { malha: x, U: X, mira, pupila: v => { X.uPup.value = v; } };
}
