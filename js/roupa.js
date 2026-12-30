/* Roupa do pescador (do pescoço para baixo), um desenho só, presa no mesmo esqueleto de quem veste.
   const R = await vestir(ps);   ps = Pessoa (gente.js). R.malha, R.buff (0 = no pescoço, 1 = sobre o nariz), R.material
   As dobras seguem as juntas: braço para baixo -> à frente -> erguido, cotovelo, quadril e joelho; forma e relevo mudam juntos.
   sombraRoupa(material): faz o material da sombra (pescaria.js) usar a mesma forma.
   Texturas: roupa 2048 (cor; alfa = aspereza), roupa_n 2048 (relevo parado + sombra de contato), roupa_b e roupa_c 1024 (diferença do relevo e da sombra nas outras poses), trama 512. */
import * as THREE from './three.module.js';
import { bin } from './pacote.js';
import { fx, clamp, G } from './glob.js';
export const LIGA = true; // true = roupa nova para todos; false = roupa de antes (#roupa mostra a nova, #velha a de antes)
const usa = () => !/velha|antigo/.test(location.hash) && (LIGA || /roupa/.test(location.hash));
const tl = new THREE.TextureLoader(), poe = (u, cor, rep) => tl.loadAsync('gente/' + u + '.webp').then(t => { if (cor) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
const U = { uJa: { value: new THREE.Vector4() }, uJc: { value: new THREE.Vector2() }, uJk: { value: new THREE.Vector4() }, uEd: { value: 0 }, uBuff: { value: 0 }, uTb: { value: new THREE.Vector2(1, 0) }, uBal: { value: new THREE.Vector4() }, uBt: { value: 0 } };
const ATR = `attribute vec4 aM,aK;attribute vec4 aD1;attribute vec3 aD2,aD3,aN1,aN2,aN3;uniform vec4 uBal;uniform float uBt;uniform vec4 uJa,uJk;uniform vec2 uJc;uniform float uEd,uBuff;uniform vec2 uTb;`;
// barra da camisa: solta do quadril, atrasa no andar e bate no vento; nunca entra na calça
const BARRA = `if(aD1.w>.004){vec3 bn=normalize(vec3(normal)*vec3(1.,.2,1.)+1e-5),bd=uBal.xyz+bn*uBal.w*(.55+.45*sin(position.x*19.+position.z*13.-uBt*5.3)*sin(position.y*17.+uBt*3.1+position.x*7.));float bi=dot(bd,bn);if(bi<0.)bd-=bn*bi*.92;transformed+=aD1.w*bd;}`;
const FORMA = `float jw1=dot(aM,uJa)+(uv.y<uTb.y&&uv.x>uTb.x?uBuff:0.),jw2=dot(aM.xy,uJc),jw3=dot(aK,uJk);`; // o tubo do pescoço usa a primeira forma para subir ao nariz
// a sombra no chão e na própria roupa usa a mesma forma; objetos sem estes dados ficam como estavam
export function sombraRoupa(m) { if (!usa()) return m; const a = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { a && a.call(m, s, r); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + ATR).replace('#include <begin_vertex>', FORMA + 'vec3 transformed=position+uEd*(aD1.xyz*jw1+aD2*jw2+aD3*jw3);' + BARRA); }; m.customProgramCacheKey = () => 'sombraRoupa'; m.needsUpdate = true; return m; }
async function materialRoupa(cab, uRm) { // uRm: quanto a roupa dele está molhada (a chuva enche e seca o mesmo valor da roupa de antes)
  const [cor, nor, dB, dC, tr] = await Promise.all([poe('roupa', 1), poe('roupa_n'), poe('roupa_b'), poe('roupa_c'), poe('trama', 0, 1)]); tr.anisotropy = 4;
  const T = { tNor: { value: nor }, tDB: { value: dB }, tDC: { value: dC }, tTr: { value: tr }, uRm }, cx = c => `vec4(${c.map(v => v.toFixed(5)).join(',')})`;
  const m = fx(new THREE.MeshStandardMaterial({ map: cor, roughness: 1, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1 }), s => {
    Object.assign(s.uniforms, U, T);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + ATR + 'varying vec2 vDo;')
      .replace('#include <project_vertex>', `#include <project_vertex>\n{float fw=aD1.w>.004?min(1.,aD1.w*8.)*.018:aD1.w>.002?.010:0.;if(fw>0.){vec4 qz=projectionMatrix*vec4(mvPosition.xyz*(1.-fw/length(mvPosition.xyz)),1.);gl_Position.z=qz.z/qz.w*gl_Position.w;}}` /* a barra ganha por até 1,8 cm do que está por baixo: calça, cinto e bota nunca furam */)
      .replace('#include <beginnormal_vertex>', FORMA + 'vec3 objectNormal=normalize(vec3(normal)+2.*(aN1*jw1+aN2*jw2+aN3*jw3));').replace('#include <begin_vertex>', `vec3 transformed=position+uEd*(aD1.xyz*jw1+aD2*jw2+aD3*jw3);${BARRA}vDo=vec2(jw1+(uv.y<${cab.yc.toFixed(5)}?jw3:0.),jw2);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tNor,tDB,tDC,tTr;uniform float uRm;uniform vec2 uAlagado;varying vec2 vDo;vec3 gN,gA;vec2 gX;float gAo,gMo,gPa;`)
      .replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv);diffuseColor.rgb=tx.rgb;vec3 rn=texture2D(tNor,vMapUv).xyz,rb=texture2D(tDB,vMapUv).xyz*2.-1.,rc=texture2D(tDC,vMapUv).xyz*2.-1.;
gX=(rn.xy*2.-1.+rb.xy*vDo.x+rc.xy*vDo.y)*1.1;gAo=clamp(rn.z+rb.z*vDo.x+rc.z*vDo.y,.04,1.);
gPa=vMapUv.y>${cab.yc.toFixed(5)}?1.:(vMapUv.x<${cab.xc.toFixed(5)}?2.:0.);{vec2 tu=vMapUv*${cab.rep.toFixed(2)};vec4 w=texture2D(tTr,tu)*2.-1.;gX+=gPa>1.5?w.zw*.55:gPa>.5?w.xy*.60:vec2(0.);}
gMo=clamp(uRm*1.75-.375*(1.-inverseTransformDirection(normalize(vNormal),viewMatrix).y),0.,1.);/* primeiro os ombros, depois o resto */if(uAlagado.y>0.){float q=texture2D(tTr,vMapUv*3.).x;gMo=max(gMo,uAlagado.y*(1.-smoothstep(uAlagado.x+.02,uAlagado.x+.16,vGW.y-.12*(q-.5))));}/* gigante: molhado até onde entrou na água */{float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));vec3 mo=mix(vec3(l),diffuseColor.rgb,1.22)*.56;diffuseColor.rgb=mix(diffuseColor.rgb,max(mo,0.),gMo);}`)
      .replace('#include <normal_fragment_maps>', `gN=normal;{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a=dFdx(vMapUv),b=dFdy(vMapUv);vec3 N=normal*faceDirection,q1p=cross(q1,N),q0p=cross(N,q0);vec3 Tg=q1p*a.x+q0p*b.x,Bt=q1p*a.y+q0p*b.y;float dt=max(dot(Tg,Tg),dot(Bt,Bt)),sc=dt==0.?0.:inversesqrt(dt);
vec2 nx=gX;float l=dot(nx,nx);if(l>.94)nx*=sqrt(.94/l);float nz=sqrt(max(.06,1.-dot(nx,nx)));normal=normalize(Tg*nx.x*sc+Bt*nx.y*sc+N*nz)*faceDirection;if(!gl_FrontFacing)gAo*=.45;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(tx.a,min(tx.a,.40),gMo*.75);')
      .replace('#include <lights_physical_pars_fragment>', '#define LUZ_PASSA\n' + THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', `float nlS=dot(geometryNormal,directLight.direction),tl=gPa>.5&&gPa<1.5?.05*(1.-gMo):.02;
vec3 irradiance=clamp((nlS+tl)/((1.+tl)*(1.+tl)),0.,1.)*directLight.color*mix(.42,1.,smoothstep(.05,.80,gAo))*smoothstep(-.10,.20,dot(gN,directLight.direction));`).replace('vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', 'vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material )*smoothstep(0.,.10,nlS)*smoothstep(0.,.08,dot(geometryNormal,geometryViewDir));'))
      .replace('#include <aomap_fragment>', `{float ao=1.-(1.-gAo)*.66;/* na sombra só há luz de céu: a dobra escurece menos */vec3 al=diffuseColor.rgb;vec3 a1=2.0404*al-.3324,b1=-4.7951*al+.6417,c1=2.7552*al+.6903;vec3 mb=max(vec3(ao),((ao*a1+b1)*ao+c1)*ao);
reflectedLight.indirectDiffuse*=mb;float dv=saturate(dot(geometryNormal,geometryViewDir)),so=clamp(pow(dv+ao,exp2(-16.*material.roughness-1.))-1.+ao,0.,1.);float pn=gPa>.5?1.:0.;reflectedLight.indirectSpecular*=so*mix(1.,mix(.55,1.,gMo),pn);reflectedLight.directSpecular*=mix(1.,mix(.45,1.,gMo),pn)*mix(.4,1.,ao);
float fz=pow(1.-dv,3.);reflectedLight.indirectDiffuse*=1.+fz*.35*pn*(1.-gMo);}`);
  }, 'roupaPano');
  const base = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { base(s, r); const a = s.fragmentShader; s.fragmentShader = a.replace('geometryNormal*.02,.0016)', 'gN*.030,.0030)').replace('sombraN(vGW+', 'sombraM(vGW+').replace('float sombraP(vec3 w)', `float sombraM(vec3 w,float fz){if(uSbL<.5)return 1.;vec3 s=(mSb*vec4(w,1.)).xyz;if(s.x<.02||s.y<.02||s.x>.98||s.y>.98||s.z>1.)return 1.;float z=1.-s.z+fz,a=0.;for(int i=0;i<12;i++){float t=float(i)*2.39996,r=sqrt((float(i)+.5)/12.)*4.2*uSbP;a+=smoothstep(-.0022,.0012,z-texture2D(tSb,s.xy+vec2(cos(t),sin(t))*r).r);}return a/12.;}
float sombraP(vec3 w)`); if (s.fragmentShader === a) console.warn('roupa: sombra não encaixou'); }; return m;
}
// tira da malha antiga tudo que é roupa: ficam só cabeça, pescoço e mãos (enquanto a cabeça nova não chega)
export function despe(ps) { const J = n => ps.J[ps.i[n]], a = new THREE.Vector3(), d = new THREE.Vector3(); for (const g of [ps.cab.cheia, ps.cab.leve]) { if (!g || g.userData.nu) continue; g.userData.nu = 1; const p = g.attributes.position, uv = g.attributes.uv, I = g.index.array, F = []; const fica = i => { a.fromBufferAttribute(p, i); if (a.y > 1.575) return 1; const r = Math.hypot(a.x, a.z + .002); if (a.y > 1.47 && uv.getX(i) <= .7139 && uv.getY(i) >= .3307 && (r < .074 || a.y > 1.525 && r < .16)) return 1; /* pele pela textura: pescoço e a parte de baixo do queixo; a gola de antes sai */ for (const s of 'LR') { const e = J('ante' + s), m = J('mao' + s); d.subVectors(m, e); if (a.x * m.x > 0 && Math.abs(a.x) > .3 && a.clone().sub(e).dot(d) / d.lengthSq() > .72) return 1; } return 0; }; const f = Uint8Array.from({ length: p.count }, (_, i) => fica(i)); for (let i = 0; i < I.length; i += 3) if (f[I[i]] && f[I[i + 1]] && f[I[i + 2]]) F.push(I[i], I[i + 1], I[i + 2]); g.setIndex(F);
  // a garganta recua até 1 cm na frente, atrás do tubo do pescoço: com a cabeça baixa ela passava do pano
  if (!p.userData?.garganta) { p.userData = { garganta: 1 }; const ss = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }; for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); const an = Math.abs(Math.atan2(a.x, a.z + .012)), k = .010 * ss(a.y, 1.522, 1.540) * (1 - ss(a.y, 1.556, 1.570)) * (1 - ss(an, .20, .62)), g = a.z > 0 ? k : 0;
    // cabeça de hoje: abaixo da borda do tubo o pescoço encolhe para dentro (a pele furava o tubo na abertura do zíper); o queixo, mais largo, não mexe
    const r = Math.hypot(a.x, a.z + .012), f = ps.cabecaNova || a.y < 1.44 || Math.abs(a.x) > .2 ? 1 : 1 + (Math.min(1, .042 / Math.max(r, 1e-6)) - 1) * (1 - ss(a.y, 1.545, 1.565)) * (1 - ss(r, .088, .104));
    if (f < 1 || g > 1e-5) { p.setX(i, a.x * f); p.setZ(i, (a.z + .012) * f - .012 - g); } } p.needsUpdate = true; } }
  // cabeça de óculos (outra peça): o pescoço dela desce largo e furava a gola; abaixo da borda do tubo ele encolhe para dentro
  const cn = ps.cabecaNova?.corpo?.geometry; if (cn && !cn.userData.nu) { cn.userData.nu = 1; const p = cn.attributes.position, ss = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }; for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); if (a.y > 1.584) continue; const z = a.z + .012, r = Math.hypot(a.x, z), f = 1 + (Math.min(1, .040 / Math.max(r, 1e-6)) - 1) * (1 - ss(a.y, 1.535, 1.556)), g = a.z > 0 ? .007 * ss(a.y, 1.535, 1.552) * (1 - ss(a.y, 1.566, 1.584)) * (1 - ss(Math.abs(Math.atan2(a.x, z)), .20, .62)) : 0; p.setX(i, a.x * f); p.setZ(i, z * f - .012 - g); } p.needsUpdate = true; } }
export async function vestir(ps, { material } = {}) {
  if (!usa()) return null;
  const uD = ps.malha.material.userData.U, uRm = uD && uD.uMolha || { value: 0 };
  const ab = await bin('gente/roupa.json'), n = new DataView(ab).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), o = 4 + n, p = cab.partes[0], g = new THREE.BufferGeometry(), N = p.n;
  const u16 = new Uint16Array(ab, o + p.pos, N * 4), f = new Float32Array(N * 3); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = u16[i * 4 + k] / 65535 * p.esc + p.min[k];
  const i8 = k => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(ab, o + p[k], N * 4), 4), 3, 0, true), i16 = (k, n = 3) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int16Array(ab, o + p[k], N * 4), 4), n, 0, true), u8 = (k, nz) => new THREE.BufferAttribute(new Uint8Array(ab, o + p[k], N * 4), 4, nz);
  g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', i8('nor')); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(ab, o + p.uv, N * 2), 2, true)); g.setAttribute('skinIndex', u8('oi', false)); g.setAttribute('skinWeight', u8('op', true)); g.setAttribute('aM', u8('zm', true)); g.setAttribute('aK', u8('zk', true));
  for (const k of [1, 2, 3]) { g.setAttribute('aD' + k, i16('d' + k, k === 1 ? 4 : 3)); g.setAttribute('aN' + k, i8('n' + k)); } 
  // cordão dos óculos: só com a cabeça de óculos. Sem ela os triângulos dele saem do índice (nada a desenhar, nem na sombra)
  let ix = new Uint16Array(ab, o + p.ind, p.t * 3); if (!ps.cabecaNova) { let i = 0; for (const [nome, t] of cab.ordem) { if (nome === 'cordao') { const j = ix; ix = new Uint16Array(j.length - t * 3); ix.set(j.subarray(0, i)); ix.set(j.subarray(i + t * 3), i); break; } i += t * 3; } }
  g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.2); U.uEd.value = p.ed; U.uTb.value.set(...cab.tb);
  const mat = material || await materialRoupa(cab, uRm), m = new THREE.SkinnedMesh(g, mat); m.bind(ps.esq, new THREE.Matrix4()); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.userData.pessoa = ps; m.layers.mask = ps.malha.layers.mask; ps.corpo.add(m);
  // peso de cada forma pelo giro das juntas (mesma conta de r_pele.py)
  const V = THREE.Vector3, q = new THREE.Quaternion(), d = new V(), a = new V(), b = new V(), C = cab.cen.map(c => new V(...c)), KM = cab.km, SG = cab.sg, gr = 180 / Math.PI, fa = (x, r, mx) => clamp((x - r[0]) / (r[1] - r[0]), 0, mx), e3 = [0, 0, 0];
  const calcula = () => { ['L', 'R'].forEach((s, i) => {
    d.copy(ps.dir['braco' + s]).applyQuaternion(ps.o('braco' + s)).applyQuaternion(q.copy(ps.o('peito')).invert()); if (i) d.x = -d.x; for (let k = 0; k < 3; k++) { const t = Math.acos(clamp(C[k].dot(d), -1, 1)) / SG; e3[k] = Math.exp(-t * t); }
    const w = k => KM[k][0] * e3[0] + KM[k][1] * e3[1] + KM[k][2] * e3[2]; a.copy(ps.dir['braco' + s]).applyQuaternion(ps.o('braco' + s)); b.copy(ps.dir['ante' + s]).applyQuaternion(ps.o('ante' + s));
    U.uJa.value.setComponent(i, clamp(w(1), 0, 1.1)); U.uJc.value.setComponent(i, clamp(w(2), 0, 1.15)); U.uJa.value.setComponent(2 + i, fa(Math.acos(clamp(a.dot(b), -1, 1)) * gr, cab.ref.e, 1.3));
    a.copy(ps.dir['coxa' + s]).applyQuaternion(ps.o('coxa' + s)); b.copy(ps.dir['perna' + s]).applyQuaternion(ps.o('perna' + s)); const jo = Math.acos(clamp(a.dot(b), -1, 1)) * gr; a.applyQuaternion(q.copy(ps.o('quadril')).invert()); let h = Math.atan2(a.z, -a.y) * gr; if (h < -90) h += 360;
    U.uJk.value.setComponent(i, fa(h, cab.ref.h, 1.2)); U.uJk.value.setComponent(2 + i, fa(jo, cab.ref.j, 1)); }); };
  // balanço da barra: mola presa ao quadril, no referencial do corpo
  const h0 = new V(), h1 = new V(), v0 = new V(), ac = new V(), bx = new V(), bv = new V(), qh = new THREE.Quaternion(); let t0 = -1, ini = 0;
  const balanca = () => { const t = G.uT.value; let dt = t - t0; if (dt === 0) return; t0 = t; ps.corpo.updateWorldMatrix(true, false); h1.copy(ps.p[ps.i.quadril]).applyMatrix4(ps.corpo.matrixWorld); if (!ini || dt < 0 || dt > .5 || h1.distanceTo(h0) > 1) { ini = 1; h0.copy(h1); v0.set(0, 0, 0); return; }
    dt = Math.min(dt, .05); ac.subVectors(h1, h0).divideScalar(dt); d.copy(ac); ac.sub(v0); v0.copy(d); h0.copy(h1); ps.corpo.getWorldQuaternion(qh).multiply(ps.o('quadril')).invert(); const mo = clamp(uRm.value, 0, 1), vento = G.uVento.value * (1 - .75 * mo); ac.applyQuaternion(qh).clampLength(0, 1.2); d.applyQuaternion(qh); // d = velocidade no corpo
    bv.addScaledVector(ac, -.16 * (1 - .5 * mo)); for (const k of 'xyz') { const alvo = k === 'y' ? 0 : -clamp(d[k], -2, 2) * .006; bv[k] += ((alvo - bx[k]) * 95 - bv[k] * 7.5) * dt; bx[k] = clamp(bx[k] + bv[k] * dt, -.03, .03); }
    U.uBt.value = t % 628.3; U.uBal.value.set(bx.x, bx.y * .4, bx.z, clamp(.0022 + .0035 * vento * (.6 + .4 * Math.sin(t * .9) * Math.sin(t * 2.3 + 1)) + .002 * d.length(), 0, .012) * (1 - .8 * mo)); };
  const ap = ps.aplica.bind(ps); ps.aplica = () => { ap(); calcula(); balanca(); }; calcula();
  return { malha: m, material: mat, uniforms: U, get buff() { return U.uBuff.value; }, set buff(v) { U.uBuff.value = v; } };
}
