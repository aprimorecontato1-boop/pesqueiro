// CABELO, BARBA, SOBRANCELHA e CÍLIOS numa malha só (1 desenho). MIT.
//   const f = await criaFios({ THREE, fx, bin, base, esq, U })   base = pasta dos arquivos; esq = esqueleto; U = { uPisca, uSorri, uOlha, uForcaR } da cabeça
//   f.bone(0..1)  1 = com boné: o cabelo acima da carneira deita no couro e some; f.linha(y, inclina) = altura da carneira no repouso, em metros
import { neutro } from './neutro.js';
import { sombraPerto } from './pele_mat.js';
export async function criaFios({ THREE, fx, bin, base, esq, U }) {
  const b = await bin(base + 'fios.json'), n4 = new Uint32Array(b, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n4))), o = 4 + n4, n = h.pontos, g = new THREE.BufferGeometry();
  const f32 = (k, w, c) => { const a = new Float32Array(n * w), s = c(k); for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) a[i * w + j] = s(i, j); return new THREE.BufferAttribute(a, w); };
  g.setAttribute('position', f32('pos', 3, k => { const d = new Uint16Array(b, o + h[k], n * 4); return (i, j) => d[i * 4 + j] / 65535 * h.esc[j] + h.min[j]; })); neutro(g.attributes.position.array);
  for (const [k, a] of [['nor', 'normal'], ['tan', 'aTan']]) g.setAttribute(a, new THREE.BufferAttribute(new Int8Array(b, o + h[k], n * 4), 4, true));
  for (const [k, a] of [['uv', 'aFio'], ['uv1', 'uv']]) g.setAttribute(a, new THREE.BufferAttribute(new Uint16Array(b, o + h[k], n * 2), 2, true));
  g.setAttribute('aCor', new THREE.BufferAttribute(new Uint8Array(b, o + h.cor, n * 4), 4, true));
  for (const [k, a] of [['couro', 'aCouro'], ['pisca', 'aPi'], ['sorri', 'aSo'], ['esforco', 'aEs'], ['olha', 'aOl']]) g.setAttribute(a, f32(k, 3, k => { const d = new Int16Array(b, o + h[k], n * 4); return (i, j) => d[i * 4 + j] / 32767 * h.ed[k]; }));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, o + h.oi, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, o + h.op, n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + h.ind, h.indices), 1));
  const tl = new THREE.TextureLoader(), cor = await tl.loadAsync(base + 'cabelo.webp'), fio = await tl.loadAsync(base + 'fio.webp'); cor.colorSpace = THREE.SRGBColorSpace; cor.anisotropy = 4; fio.anisotropy = 4; for (const t of [cor, fio]) { t.premultiplyAlpha = false; t.needsUpdate = true; }
  const X = { tFio: { value: fio }, uBone: { value: 0 }, uCarn: { value: new THREE.Vector2(1.735, .10) }, uClaro: { value: 1.24 }, uNuca: { value: 0 }, uRosto: { value: 0 }, uTom: { value: new THREE.Vector4(1, 1, 1, 0) }, ...U }; for (const k of ['uPisca', 'uSorri', 'uOlha', 'uForcaR']) X[k] = X[k] || { value: 0 };
  const YB = (() => { const p = g.attributes.position.array, c = g.attributes.aCor, l = []; for (let i = 0; i < n; i++) if (c.getW(i) < .1 && p[i * 3 + 2] < -.05 && Math.abs(p[i * 3]) < .03) l.push(p[i * 3 + 1]); l.sort((a, b) => a - b); return l[0]; })();
  const VT = 'attribute vec4 aCor;attribute vec3 aCouro,aPi,aSo,aOl,aEs;attribute vec4 aTan;attribute vec2 aFio;uniform float uPisca,uSorri,uOlha,uForcaR,uBone,uRosto;uniform vec2 uCarn;varying float vNuc;varying vec2 vFio;varying vec4 vCor;varying vec3 vTg;varying float vCob;', PO = `vNuc=(position.y-(${(YB + .003).toFixed(4)}+3.2*position.x*position.x))/.030+(1.-smoothstep(-.010,-.050,position.z))*2.;transformed+=aPi*uPisca+aSo*uSorri+aOl*uOlha*(1.-uPisca)+aEs*uForcaR;vFio=aFio;vCor=aCor;{float c=smoothstep(-.012,.004,position.y-(uCarn.x-uCarn.y*position.z))*uBone*step(aCor.a,.3);transformed+=aCouro*min(c*1.02,1.02);vCob=c;if(uRosto>.5&&aCor.a>.4&&position.y<1.668)vCob=1.;/* barba por baixo da bandana */}`;
  const RE = `vec4 fi=vCor.a>.1?texture2D(tFio,vFio):vec4(.5,0.,0.,1.);`;
  const mat = fx(new THREE.MeshStandardMaterial({ map: cor, roughness: .62, metalness: 0, side: THREE.DoubleSide, alphaToCoverage: true, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -30, envMapIntensity: 1 }), s => { Object.assign(s.uniforms, X);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VT).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PO).replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n{vec3 q=aTan.xyz;\n#ifdef USE_SKINNING\nq=(skinMatrix*vec4(q,0.)).xyz;\n#endif\nvTg=normalMatrix*q;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tFio;uniform float uClaro,uNuca;uniform vec4 uTom;varying float vNuc;varying vec2 vFio;varying vec4 vCor;varying vec3 vTg;varying float vCob;vec3 gTg;float gBr,gPelo,gRz;')
      .replace('#include <map_fragment>', RE + `vec4 ca=texture2D(map,vMapUv);gPelo=step(.4,vCor.a);float A;gRz=1.;
if(vCor.a>.65){diffuseColor.rgb=vCor.rgb*vCor.rgb;A=fi.a*1.1;gBr=0.;}
else if(gPelo>.5){vec3 c=vCor.rgb;c=mix(c*(.45+1.1*fi.r),vec3(.52,.49,.46),fi.g);diffuseColor.rgb=c*c;A=fi.a*1.25;gBr=.5+fi.g;}
else if(vCor.a>.1){diffuseColor.rgb=ca.rgb*vCor.r*1.4*(.55+.75*fi.r);A=fi.a*smoothstep(.25,.6,ca.a)*smoothstep(.02,.34,vFio.x>.25?vFio.y*2.-1.:vFio.y);gBr=fi.r;gRz=.6+.4*smoothstep(0.,.35,vFio.y);}
else{diffuseColor.rgb=ca.rgb;A=ca.a;gBr=clamp(dot(ca.rgb,vec3(14.)),.0,1.);}
if(vCor.a<=.65)diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))*uTom.rgb,uTom.w);diffuseColor.rgb*=uClaro;if(vCob>.98)discard;
if(vCor.a<.1){A=clamp((A-.10)*1.5,0.,1.);if(uNuca>.5){/* nuca some fio a fio em 3 cm; testa e costeleta em 1 cm */vec4 cb=texture2D(map,vMapUv,3.6);float lz=dot(ca.rgb,vec3(.33)),lb=dot(cb.rgb,vec3(.33))/max(cb.a,.2),h=clamp(.5+.42*(lb-lz)/max(lb*.5,.004),.04,.96),bo=clamp(vCor.g*1.5,0.,1.),q=min(clamp(vNuc,0.,1.),bo);A*=smoothstep(h-.22,h+.22,q*1.4-.12);diffuseColor.rgb*=1.+.35*(1.-smoothstep(.2,1.4,min(vNuc,bo*1.4)));}}else if(vCor.a<.4&&uNuca>.5){/* mechas soltas: na nuca acabam junto com o resto, cada uma na sua altura */float hm=fract(sin(dot(floor(vMapUv*46.),vec2(12.99,78.23)))*43758.5);A*=smoothstep(hm*.55-.1,hm*.55+.25,vNuc);float hf=clamp(1.-fi.r*1.1,.05,.95);A*=smoothstep(hf-.25,hf+.25,vCor.g*2.1-.1);}
if(vCor.a>.1)A=min(A*(1.+.18*clamp(log2(max(fwidth(vFio.x)*512.,1.)),0.,2.)),1.);if(A<.02)discard;diffuseColor.a=A;`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;gTg=normalize(vTg);')
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
void RE_Fio(const in IncidentLight L,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 gc,const in PhysicalMaterial mt,inout ReflectedLight r){
float nl=dot(gn,L.direction),tl=dot(gTg,L.direction),d=clamp(nl*.72+.28,0.,1.)*mix(1.,sqrt(max(1.-tl*tl,0.)),.5);r.directDiffuse+=d*L.color*mix(.72,1.,gPelo)*BRDF_Lambert(mt.diffuseColor)*gRz;
vec3 H=normalize(L.direction+gv);float k=smoothstep(-.15,.35,nl)*(1.-.92*gPelo);float t1=dot(normalize(gTg+gn*(.10+.22*(gBr-.5))),H),t2=dot(normalize(gTg-gn*(.16-.2*(gBr-.5))),H);float s1=pow(max(1.-t1*t1,0.),110.),s2=pow(max(1.-t2*t2,0.),26.);
float kt=smoothstep(.55,.95,length(vTg));vec3 e=L.color*k*kt*gRz*(s1*.0032*vec3(1.,.86,.72)+s2*mt.diffuseColor*vec3(.16,.13,.11))*(.15+1.5*gBr*gBr);r.directSpecular+=e/(1.+e*9.);}
#define LUZ_PASSA
#undef RE_Direct
#define RE_Direct RE_Fio`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=.30*gRz*(.3+.9*gBr)*(1.-.7*gPelo);reflectedLight.indirectDiffuse*=gRz;'); }, 'fiosPescadorT');
  // com boné, o que fica todo por baixo dele nem é desenhado
  sombraPerto(mat);
  const ps = g.attributes.position.array, i0 = g.index.array.slice(), ntr = i0.length / 3; let corte = 0, bn = 0; const faixa = () => bn > .99 ? g.setDrawRange(corte, i0.length - corte) : g.setDrawRange(0, Infinity);
  const parte = (y, k) => { const s = []; const v = []; for (let t = 0; t < ntr; t++) { let c = true; for (let j = 0; j < 3; j++) { const p = i0[t * 3 + j]; if (g.attributes.aCor.getW(p) > .3 || ps[p * 3 + 1] - (y - k * ps[p * 3 + 2]) < .006) c = false; } (c ? s : v).push(i0[t * 3], i0[t * 3 + 1], i0[t * 3 + 2]); } corte = s.length; g.index.array.set(s); g.index.array.set(v, s.length); g.index.needsUpdate = true; faixa(); };
  const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.bind(esq, new THREE.Matrix4());
  const dm = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, map: cor, alphaTest: .4 }); dm.onBeforeCompile = s => { Object.assign(s.uniforms, X); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VT).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PO); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tFio;varying vec2 vFio;varying vec4 vCor;varying float vCob;').replace('#include <map_fragment>', RE + 'if(vCor.a>.4||vCob>.98)discard;diffuseColor.a=vCor.a>.1?fi.a:texture2D(map,vMapUv).a;'); }; m.customDepthMaterial = dm;
  return { malha: m, U: X, rosto: v => { X.uRosto.value = v; }, bone: v => { X.uBone.value = v; bn = v; faixa(); }, linha: (y, k = .1) => { X.uCarn.value.set(y, k); parte(y, k); }, triangulos: () => bn > .99 ? ntr - corte / 3 : ntr };
}
