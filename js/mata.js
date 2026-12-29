// natureza: a mata da outra margem, planta por planta (py/plantas.py, py/mata.py). Cada planta é uma figura que vira de frente para a câmera
// e guarda a própria cor, a luz de três sóis (esquerda, direita, atrás) e a do céu: a mesma imagem serve para qualquer hora do dia.
import * as THREE from './three.module.js';
import { bin } from './pacote.js';
import { G, NEVOA, RAJ } from './glob.js';
const val = v => ({ value: v });
export async function criarMata({ r, imagem, prepara, desfoco, leve }) {
  const [M, B, c, a, l, s] = await Promise.all([fetch('dados/mata_i.json').then(q => q.json()), bin('dados/mata.json'), ...['c', 'a', 'l', 's'].map(n => imagem(`img/mata_${n}.webp`))]);
  const junta = (x, y, k) => { const t = prepara(r, M.w * k, M.h * k, 'uniform sampler2D c,a;void main(){gl_FragColor=vec4(texture2D(c,u).rgb,texture2D(a,u).r);}', { c: val(x), a: val(y) }, { aniso: 2 }); x.dispose(); y.dispose(); return t; };
  const tM = junta(c, a, leve ? .5 : 1), tL = junta(l, s, leve ? .5 : 1);
  let o = 0; const pega = (T, n) => { const v = new T(B, o, n); o += n * T.BYTES_PER_ELEMENT; return v; }, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pega(Int16Array, M.nv * 3), 3)); g.setAttribute('of', new THREE.BufferAttribute(pega(Int16Array, M.nv * 2), 2)); g.setAttribute('uv', new THREE.BufferAttribute(pega(Uint16Array, M.nv * 2), 2, true)); g.setAttribute('lz', new THREE.BufferAttribute(pega(Uint8Array, M.nv * 4), 4, true)); g.setAttribute('ex', new THREE.BufferAttribute(pega(Uint8Array, M.nv * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(pega(Uint16Array, M.ni), 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { tM: val(tM), tL: val(tL), uDes: desfoco, uT: G.uT, uVento: G.uVento, uNub: G.uNub, tNev: G.tNev, uSol: G.uSol, uSolC: G.uSolC, uMata: G.uMata, uMataS: G.uMataS, uFogC: G.uFogC, uArD: G.uArD, uFech: G.uFech, uNv: G.uNv, uNvC: G.uNvC, uNevoa: G.uNevoa, uChuva: G.uChuva },
    vertexShader: `attribute vec2 of;attribute vec4 lz,ex;varying vec2 vU;varying vec4 vP;varying vec3 vA,vAr;varying float vF;uniform float uT,uVento,uNub,uArD,uFech,uMataS;uniform vec3 uSol,uSolC,uMata,uFogC;${NEVOA}${RAJ}
void main(){vec3 b=position/100.;vec2 o=of/100.,fr=normalize(cameraPosition.xz-b.xz),ri=vec2(fr.y,-fr.x);vec3 p=vec3(b.x+ri.x*o.x,b.y+o.y,b.z+ri.y*o.x);
float f=b.x*.31+b.z*.23+ex.z*6.,rj=.35+1.15*rajada(b.xz),v=ex.w*rj*uVento;p.xz+=ri*(sin(uT*1.1+f)*.6+sin(uT*2.7+f*2.3+o.y*.5)*.4)*v*.22;p.y+=sin(uT*2.1+f*3.1+o.x)*v*.05;vU=uv;
// de que lado o sol bate nesta planta, vista daqui
vec2 so=uSol.xz/max(length(uSol.xz),.001);float k=dot(so,fr),l=dot(so,ri);if(ex.x>.5)l=-l;float ft=max(k,0.)*max(k,0.);vP=vec4(l<0.?l*l:0.,l>0.?l*l:0.,k<0.?k*k:0.,0.)+ft*vec4(.55,.55,0.,.42);
// sombra das vizinhas para o sol em qualquer rumo (média e lado aberto, medidos a 30 graus); com o sol alto vale o quanto de céu a planta vê
float vis=clamp(lz.x+dot(lz.yz*2.-1.,so),.02,1.);vis=mix(vis,lz.w,smoothstep(.5,1.,uSol.y))*smoothstep(-.04,.06,uSol.y);vP.w+=max(uSol.y-.5,0.)*.9;float tom=ex.y*2.;vP*=pow(vis,.62)*uMataS*tom*nuvem(b.xz);vA=uMata*(.10+.90*lz.w)*tom;
vec3 dv=p-cameraPosition;float d=length(dv);dv/=d;float su=max(dot(dv,uSol),0.);su*=su;vec3 ca=uFogC*vec3(.92,1.,1.06)+uSolC*(.006*su+.020*su*su*su*su);float q=1.-exp(-max(d-20.,0.)*uArD*(1.+uFech)*(1.-.45*max(uChuva,min(uNevoa*2.,1.))));if(uNevoa>.004){float n=nevoa(p);ca=mix(ca*q,nevoaC(dv),n)/max(q*(1.-n)+n,.0001);q=q*(1.-n)+n;}vAr=ca*q;vF=1.-q;
gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 vU;varying vec4 vP;varying vec3 vA,vAr;varying float vF;uniform sampler2D tM,tL;uniform float uDes;uniform vec3 uSolC;void main(){float v=uDes*3.-.5;vec4 t=texture2D(tM,vU,v);if(t.a<.01)discard;vec4 l=texture2D(tL,vU,v);l*=l;vec3 c=t.rgb*t.rgb*${M.esc.toFixed(2)};c*=uSolC*.3183*dot(l,vP)+vA*l.a;{float pk=max(c.r,max(c.g,c.b));c/=1.+max(pk-.24,0.)*1.7*smoothstep(4.2,2.2,uSolC.z);} /* sol rente: flor clara não estoura */gl_FragColor=vec4((c*vF+vAr)*t.a,t.a);}` }));
  m.name = 'mata nova'; m.frustumCulled = false; m.renderOrder = -19; return m;
}
// a fileira de guarda-sóis iguais da outra margem vira três, separados e desbotados
export function quebraFila(estrutura) {
  const m = estrutura.pecas.find(p => p.name === 'estr_longe'); if (!m) return; const g = m.geometry, P = g.attributes.position, T = g.attributes.aT, I = Array.from(g.index.array), pai = Array.from({ length: P.count }, (_, i) => i), raiz = i => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; };
  for (let j = 0; j < I.length; j += 3) { pai[raiz(I[j])] = raiz(I[j + 1]); pai[raiz(I[j])] = raiz(I[j + 2]); }
  // juntos por x: cada guarda-sol com o seu banco
  const fx = new Map(); for (const i of new Set(I)) { const q = raiz(i), x = P.getX(i), f = fx.get(q); if (!f) fx.set(q, [x, x]); else { f[0] = Math.min(f[0], x); f[1] = Math.max(f[1], x); } }
  const L = []; for (const f of [...fx.values()].sort((a, b) => a[0] - b[0])) { const u = L[L.length - 1]; if (u && f[0] < u[1] + .25) u[1] = Math.max(u[1], f[1]); else L.push([...f]); }
  const quais = L.length > 5 ? [0, Math.round(L.length * .62), L.length - 2] : L.map((_, i) => i), fica = x => quais.findIndex(q => x >= L[q][0] - .01 && x <= L[q][1] + .01), N = [], F = [[.72, .78, .70], [1, .96, .86], [.66, .70, .78]];
  for (let j = 0; j < I.length; j += 3) if (fica(P.getX(I[j])) >= 0) N.push(I[j], I[j + 1], I[j + 2]);
  for (const i of new Set(N)) { const q = Math.max(fica(P.getX(i)), 0) % 3; T.setXYZ(i, T.getX(i) * F[q][0], T.getY(i) * F[q][1], T.getZ(i) * F[q][2]); } T.needsUpdate = true; g.setIndex(N); g.setDrawRange(0, N.length); m.onBeforeRender = () => {}; m.userData.grupos = L;
}

// insetos e poeira que acendem contra o sol, perto da água: um desenho só, some sem sol
export function criarInsetos(scene) {
  const n = 70, p = new Float32Array(n * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { const a = Math.sin(i * 12.9898) * 43758.5, b = Math.sin(i * 78.233) * 24634.6, c = Math.sin(i * 39.425) * 13758.1; p.set([(a - Math.floor(a)) * 26 - 12, .15 + (b - Math.floor(b)) * 2.2, -3 - (c - Math.floor(c)) * 16], i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uT: G.uT, uSol: G.uSol, uSolC: G.uSolC, uFech: G.uFech },
    vertexShader: 'uniform float uT;uniform vec3 uSol;varying float vK;void main(){float i=position.x*7.+position.z*3.;vec3 p=position+vec3(sin(uT*.9+i)*.5+sin(uT*3.1+i*2.)*.12,sin(uT*1.3+i*1.7)*.22,cos(uT*.7+i)*.5);vec3 d=p-cameraPosition;float l=length(d);vK=(.12+pow(max(dot(d/l,uSol),0.),3.))*smoothstep(1.5,4.,l)*(.6+.4*sin(uT*9.+i*5.));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=clamp(projectionMatrix[1][1]*8./l,1.,4.);}',
    fragmentShader: 'varying float vK;uniform vec3 uSolC;uniform float uFech;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(uSolC*.09*vK*(1.-uFech)*smoothstep(.5,.1,length(q)),1.);}' })); m.name = 'insetos'; m.frustumCulled = false; m.layers.set(1); m.renderOrder = 3; m.onBeforeRender = () => {}; scene.add(m); return m;
}
