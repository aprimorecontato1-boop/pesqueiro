/* Pele, pano, cabelo e boné do pescador, num material só (um desenho).
   const mat = await materialPescador({ camisa, bone });  const ps = await carregarPescador(mat, { parado: 'parada' });
   Texturas (23 MB na placa): pescador 2048x1536 (cor; alfa = recorte nos fios e no boné, pele no resto), _n 1024x768 (relevo xy + aspereza), _f 768x576 (relevo com os braços à frente + sombra de contato com o braço baixo; alfa = sombra com os braços à frente).
   As dobras mudam sozinhas: parado -> briga, pelo giro dos braços. */
import * as THREE from './three.module.js';
import { bin } from './pacote.js';
import { fx, clamp, sstep } from './glob.js';
import { carregarPessoa } from './gente.js';
const tl = new THREE.TextureLoader(), poe = (u, cor) => tl.loadAsync('gente/' + u + '.webp').then(t => { if (cor) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
const lum = c => c.r * .2126 + c.g * .7152 + c.b * .0722, tom = c => { const k = new THREE.Color(c); return new THREE.Vector4(k.r, k.g, k.b, lum(k)); };
export async function materialPescador() {
  const [cor, nor, dob] = await Promise.all([poe('pescador', 1), poe('pescador_n'), poe('pescador_f')]);
  const U = { tNor: { value: nor }, tDob: { value: dob }, uDob: { value: 0 }, uMolha: { value: 0 }, uCamisa: { value: new THREE.Vector4(1, 1, 1, 0) }, uBone: { value: new THREE.Vector4(1, 1, 1, 0) } };
  const m = fx(new THREE.MeshStandardMaterial({ map: cor, roughness: 1, metalness: 0, side: THREE.DoubleSide, alphaTest: .42, envMapIntensity: 1 }), s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aDo,aDn;uniform float uDob;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(vec3(normal),aDn,uDob));').replace('#include <begin_vertex>', 'vec3 transformed=position+aDo*uDob;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tNor,tDob;uniform float uDob,uMolha;uniform vec4 uCamisa,uBone;vec3 gX,gN;float gPano,gR;vec2 gDb;
float trama(vec2 p){vec2 f=fract(p);float s=mod(floor(p.x)+floor(p.y),2.);return s>.5?sin(f.x*3.1416):sin(f.y*3.1416);}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{vec4 dd=texture2D(tDob,vMapUv);gDb=dd.xy;gX=vec3(mix(dd.z,dd.a*2.-1.,uDob),0.,0.);}
if(vMapUv.x>.50392&&vMapUv.x<.71094&&vMapUv.y>.33724&&vMapUv.y<.54167)gX.b=1.;else if(vMapUv.x>.71387&&vMapUv.y>.43490&&vMapUv.y<.56510)gX.b=.4;else{gX.g=clamp(diffuseColor.a*4.-3.,0.,1.);diffuseColor.a=1.;}
gPano=vMapUv.x>.7139||vMapUv.y<.3307?1.:0.;`)
      .replace('#include <alphatest_fragment>', `{float fw=fwidth(diffuseColor.a);diffuseColor.a=gX.b>.5?smoothstep(.18,.18+max(fw,.12),diffuseColor.a):diffuseColor.a;if(diffuseColor.a<(gX.b>.5?.35:.42))discard;}`)
      .replace('#include <normal_fragment_maps>', `gN=normal;vec3 n4=texture2D(tNor,vMapUv).xyz;gR=n4.z;vec2 nx=n4.xy*2.-1.;
if(gPano>.5)nx=mix(nx,gDb*2.-1.,uDob);
{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a=dFdx(vMapUv),b=dFdy(vMapUv);vec3 N=normal,q1p=cross(q1,N),q0p=cross(N,q0);vec3 Tg=q1p*a.x+q0p*b.x,Bt=q1p*a.y+q0p*b.y;float dt=max(dot(Tg,Tg),dot(Bt,Bt)),sc=dt==0.?0.:inversesqrt(dt);
nx*=.96;float nz=sqrt(max(.04,1.-dot(nx,nx)));normal=normalize(Tg*nx.x*sc*faceDirection+Bt*nx.y*sc*faceDirection+N*nz);
float h=dot(diffuseColor.rgb,vec3(.3333))*(gX.g>.5?.0011:gPano*.0012);vec2 dh=clamp(vec2(dFdx(h),dFdy(h)),-.0009,.0009);dh*=smoothstep(.12,.45,dot(N,normalize(vViewPosition)));float dd=dot(q0,cross(q1,N));vec3 gr=sign(dd)*(dh.x*cross(q1,N)+dh.y*cross(N,q0));normal=normalize(abs(dd)*normal-gr);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(texture2D(tNor,vMapUv).z,.34,uMolha*.6);')
      .replace('#include <lights_physical_pars_fragment>', '#define LUZ_PASSA\n' + THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', `float nlS=dot(geometryNormal,directLight.direction);
vec3 lp=vec3(.085,.060,.050)*gX.g;vec3 wr=clamp((nlS+lp)/((1.+lp)*(1.+lp)),0.,1.);vec3 irradiance=wr*directLight.color*mix(1.,mix(.55,1.,gX.r),.75)*smoothstep(-.02-.12*gX.g,.20,dot(gN,directLight.direction));
float ore=pow(clamp(dot(-geometryViewDir,directLight.direction),0.,1.),3.)*gX.g*.05;irradiance+=directLight.color*ore*vec3(1.,.42,.28);`).replace('vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', 'vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material )*smoothstep(0.,.10,nlS)*smoothstep(0.,.08,dot(geometryNormal,geometryViewDir));'))
      .replace('#include <aomap_fragment>', `{float ao=gX.r;vec3 al=diffuseColor.rgb;vec3 a1=2.0404*al-.3324,b1=-4.7951*al+.6417,c1=2.7552*al+.6903;vec3 mb=max(vec3(ao),((ao*a1+b1)*ao+c1)*ao);mb=mix(mb,pow(vec3(ao),vec3(.80,.84,.86)),gX.g*.8);
reflectedLight.indirectDiffuse*=mb*mix(vec3(1.),vec3(1.42,1.50,1.56),gX.g);float dv=saturate(dot(geometryNormal,geometryViewDir)),so=clamp(pow(dv+ao,exp2(-16.*material.roughness-1.))-1.+ao,0.,1.);reflectedLight.indirectSpecular*=so*mix(.55,1.,gX.g);reflectedLight.directSpecular*=mix(.45,1.,gX.g)*mix(.4,1.,ao);
float fz=pow(1.-dv,3.);reflectedLight.indirectDiffuse*=1.+fz*.35*gPano;}`);
  }, 'pescadorPele');
  // sombra própria mais macia e afastada pela forma lisa do corpo: tira o serrilhado na virada da luz
  const base = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { base(s, r); const a = s.fragmentShader; s.fragmentShader = a.replace('#include <common>', '#include <common>').replace('geometryNormal*.02,.0016)', 'gN*.030,.0030)').replace('sombraN(vGW+', 'sombraM(vGW+').replace('float sombraP(vec3 w)', `float sombraM(vec3 w,float fz){if(uSbL<.5)return 1.;vec3 s=(mSb*vec4(w,1.)).xyz;if(s.x<.02||s.y<.02||s.x>.98||s.y>.98||s.z>1.)return 1.;float z=1.-s.z+fz,a=0.,g0=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<12;i++){float t=float(i)*2.39996+g0,r=sqrt((float(i)+.5)/12.)*6.*uSbP;a+=smoothstep(-.0022,.0012,z-texture2D(tSb,s.xy+vec2(cos(t),sin(t))*r).r);}return a/12.;}
float sombraP(vec3 w)`); if (s.fragmentShader === a) console.warn('pele: sombra não encaixou'); }; m.userData.U = U; m.userData.trocaCor = (c, b) => { }; return m;
}
const lerAtributos = async () => { // deslocamento das dobras, guardado junto da malha
  const ab = await bin('gente/pescador.json'), n = new DataView(ab).getUint32(0, true), c = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), o = 4 + n; return p0 => { const p = c[p0][0], a = new Int16Array(ab, o + p.do, p.n * 4), f = new Float32Array(p.n * 3); for (let i = 0; i < p.n; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = a[i * 4 + k] / 32767 * p.ed; return { f, dn: new THREE.InterleavedBuffer(new Int8Array(ab, o + p.dn, p.n * 4), 4) }; }; };
export async function carregarPescador(mat, op) {
  const [ps, le] = await Promise.all([carregarPessoa('pescador', mat, op), lerAtributos()]);
  for (const [g, k] of [[ps.cab.cheia, 'partes'], [ps.cab.leve, 'leve']]) if (!g.getAttribute('aDo')) { const a = le(k); g.setAttribute('aDo', new THREE.BufferAttribute(a.f, 3)); g.setAttribute('aDn', new THREE.InterleavedBufferAttribute(a.dn, 3, 0, true)); }
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), dL = ps.dir.bracoL, dR = ps.dir.bracoR, U = mat.userData.U; let ant = -1;
  const frente = (s, d) => { v.copy(d).applyQuaternion(ps.o('braco' + s)).applyQuaternion(q.copy(ps.o('peito')).invert()); return v.z; }; // quanto o braço aponta para a frente do peito
  ps.malha.onBeforeRender = () => { const l = Math.max(frente('L', dL), 0), r = Math.max(frente('R', dR), 0), k = sstep(.12, .62, .62 * Math.max(l, r) + .38 * Math.min(l, r)); if (Math.abs(k - ant) > .002) { ant = k; } U.uDob.value = ant; };
  return ps;
}
