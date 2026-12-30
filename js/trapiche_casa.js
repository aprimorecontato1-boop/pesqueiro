// Trapiche do lago da cabana, os bancos, as cadeiras e os lampiões: madeira de verdade, tábua por tábua, com espessura, folga, empeno, prego e desgaste.
// Mesmas medidas do trapiche antigo (DEQUES e DECK_R em lago.js), porque a pesca e a captura contam com elas. A represa não usa este arquivo. (dono: obras do lago)
import * as THREE from './three.module.js';
import { G, fx } from './glob.js';
import { REPRESA, arq, ASSENTOS, CADEIRAS, CADEIRA_VAR, DECK_R, LAMPIOES, TRONCOS, luzUV } from './lago.js';
const V = (a, b, c) => new THREE.Vector3(a, b, c), TAU = Math.PI * 2, val = v => ({ value: v });
// vigas onde os pregos entram: da passarela e da ponta
const VP = [.32, 1.48], VT = [-.98, .24, 1.56, 2.78];

/** junta peças de madeira numa malha só. Cada ponto: lugar, normal, imagem, cor e céu, e [distância do meio da tábua, meia largura, sorte da tábua, tipo] */
export const oficina = (semente = 7) => {
  const L = { P: [], N: [], U: [], C: [], K: [], I: [] }; let sem = semente; const R = () => (sem = (sem * 1664525 + 1013904223) >>> 0) / 4294967296, ra = (a, b) => a + (b - a) * R(), n3 = new THREE.Matrix3(), p = V(), q = V();
  const ponto = (x, y, z, a, b, c, u, v, cor, ceu, k) => { L.P.push(x, y, z); const h = Math.hypot(a, b, c) || 1; L.N.push(a / h, b / h, c / h); L.U.push(u, v); L.C.push(...cor.map(e => 255 * Math.sqrt(Math.min(1, e * .5))), 255 * Math.min(1, ceu)); L.K.push(...k); return L.P.length / 3 - 1; };
  /** tábua com quina quebrada: comprida em x, grossa em y, larga em z do quadro M */
  const tabua = (M, l, h, w, o = {}) => {
    const { seg = 1, emp = 0, tor = 0, b = Math.min(.005, h * .25), cor = [1, 1, 1], ceu = 1, ceuB = .35, tipo = 1, col = R() * 8 | 0, onda = 0, curva = 0, larga = 0 } = o, u0 = larga ? .505 + R() * .08 : (col + .05) / 16, lu = larga ? .25 * w / .5 : .9 / 16, v0 = R(), sorte = R(), esc = 1.15, H = h / 2, Z = w / 2, hf = Math.min(.45, h / w) * lu, f0 = R() * 9; n3.getNormalMatrix(M);
    // roda de 8 pontos: [y, z, ny, nz, u, meio, céu]
    const S = [[H, -Z + b, 1, 0, u0, 1], [H, Z - b, 1, 0, u0 + lu, 1], [H - b, Z, 0, 1, u0 + lu, .8], [-H + b, Z, 0, 1, u0 + lu - hf, .5], [-H, Z - b, -1, 0, u0 + lu, 0], [-H, -Z + b, -1, 0, u0, 0], [-H + b, -Z, 0, -1, u0 + hf, .5], [H - b, -Z, 0, -1, u0, .8]], base = L.P.length / 3;
    const lugar = (t, y, z) => { const x = (t - .5) * l, e = 1 + onda * (Math.sin(x * 7.3 + f0 + Math.sign(z)) * .6 + Math.sin(x * 17 + f0 * 3 + z * 9) * .4); return p.set(x, y + emp * (1 - (2 * t - 1) ** 2) + tor * (2 * t - 1) * z / w * 2 - curva * (1 - (z / Z) ** 2) * (y > 0 ? 1 : .6), z * e).applyMatrix4(M); };
    for (let i = 0; i <= seg; i++) for (const [y, z, ny, nz, u, c] of S) { lugar(i / seg, y, z); q.set(0, ny, nz).applyMatrix3(n3); ponto(p.x, p.y, p.z, q.x, q.y, q.z, u, v0 + i / seg * l / esc, cor, ceu * (ceuB + (1 - ceuB) * c), [z, Z, sorte, ny > .5 ? tipo : 1]); }
    for (let i = 0; i < seg; i++) for (let j = 0; j < 8; j++) { const a = base + i * 8 + j, d = base + i * 8 + (j + 1) % 8; L.I.push(a, d, a + 8, d, d + 8, a + 8); }
    for (const s of [0, 1]) { const o = L.P.length / 3; q.set(s ? 1 : -1, 0, 0).applyMatrix3(n3); const n = [q.x, q.y, q.z], cy = .20 + sorte * .1; for (const [y, z, , , , c] of S) { lugar(s, y, z); ponto(p.x, p.y, p.z, ...n, .872 + z * .30, 1 - (cy + (y + H) * .55), cor.map(e => e * .85), ceu * (ceuB + (1 - ceuB) * Math.max(c, .4)), [0, 1, sorte, 2]); } for (let j = 1; j < 7; j++) s ? L.I.push(o, o + j + 1, o + j) : L.I.push(o, o + j, o + j + 1); }
  };
  /** pau rolico de a até b, com barriga e nó; topos cortados com anéis */
  const rolico = (a, b, r0, r1, o = {}) => {
    const { n = 10, seg = 3, cor = [1, 1, 1], ceu = () => 1, torto = .012, bossa = .05, topo = [1.15, 1.05, .95], tipo = 1 } = o, t = b.clone().sub(a), l = t.length(); t.normalize(); const x = V().crossVectors(t, Math.abs(t.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), y = V().crossVectors(t, x), v0 = R(), g = R() * TAU, sorte = R(), base = L.P.length / 3, c = V(), no = V(), f = R() * 9;
    const meio = i => c.copy(a).addScaledVector(t, i / seg * l).addScaledVector(x, i && i < seg ? torto * Math.sin(i * 2.1 + f) : 0).addScaledVector(y, i && i < seg ? torto * Math.cos(i * 1.7 + f) : 0), raio = (i, k) => (r0 + (r1 - r0) * i / seg) * (1 + bossa * Math.sin(k * 2 + f + i) + bossa * .6 * Math.sin(k * 3 + f * 2 + i * 2.3));
    for (let i = 0; i <= seg; i++) { meio(i); for (let k = 0; k <= n; k++) { const w = k / n * TAU + g, r = raio(i, k % n / n * TAU); no.copy(x).multiplyScalar(Math.cos(w)).addScaledVector(y, Math.sin(w)); const yy = c.y + no.y * r; ponto(c.x + no.x * r, yy, c.z + no.z * r, no.x, no.y, no.z, .5 + .25 * k / n, v0 + i / seg * l / .95, cor, ceu(yy, no.y), [0, 1, sorte, tipo]); } }
    for (let i = 0; i < seg; i++) for (let k = 0; k < n; k++) { const e = base + i * (n + 1) + k; L.I.push(e, e + 1, e + n + 1, e + 1, e + n + 2, e + n + 1); }
    for (const s of [0, 1]) { const i = s * seg, m = s ? 1 : -1, o2 = L.P.length / 3; meio(i); const yy = c.y; ponto(c.x, c.y, c.z, t.x * m, t.y * m, t.z * m, .872, 1 - .256, topo, ceu(yy, t.y * m), [0, 1, sorte, 2]); for (let k = 0; k <= n; k++) { const w = k / n * TAU + g, r = raio(i, k % n / n * TAU); no.copy(x).multiplyScalar(Math.cos(w)).addScaledVector(y, Math.sin(w)); ponto(c.x + no.x * r, c.y + no.y * r, c.z + no.z * r, t.x * m, t.y * m, t.z * m, .872 + Math.cos(w) * .112, .744 + Math.sin(w) * .224, topo, ceu(yy, t.y * m), [0, 1, sorte, 2]); } for (let k = 0; k < n; k++) s ? L.I.push(o2, o2 + 1 + k, o2 + 2 + k) : L.I.push(o2, o2 + 2 + k, o2 + 1 + k); }
  };
  /** peça torneada em pé: perfil [[raio, altura]...] no ponto c */
  const torno = (c, perfil, n, cor, tipo, ceu = 1) => { const base = L.P.length / 3, m = perfil.length; for (let i = 0; i < m; i++) { const [r, y] = perfil[i], a = perfil[Math.max(0, i - 1)], b = perfil[Math.min(m - 1, i + 1)], dy = b[1] - a[1], dr = b[0] - a[0]; for (let k = 0; k <= n; k++) { const w = k / n * TAU; ponto(c.x + Math.cos(w) * r, c.y + y, c.z + Math.sin(w) * r, Math.cos(w) * dy, -dr, Math.sin(w) * dy, k / n * .1, y, cor, ceu, [0, 1, 0, tipo]); } } for (let i = 0; i + 1 < m; i++) for (let k = 0; k < n; k++) { const e = base + i * (n + 1) + k; L.I.push(e, e + n + 1, e + 1, e + 1, e + n + 1, e + n + 2); } };
  /** arame, alça ou corda por uma fila de pontos */
  const fio = (pts, r, n, cor, tipo, ceu = 1) => { const base = L.P.length / 3, t = V(), x = V(), y = V(); pts.forEach((c, i) => { t.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); x.crossVectors(t, Math.abs(t.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(); y.crossVectors(t, x); for (let k = 0; k <= n; k++) { const w = k / n * TAU, a = Math.cos(w), b = Math.sin(w); ponto(c.x + (x.x * a + y.x * b) * r, c.y + (x.y * a + y.y * b) * r, c.z + (x.z * a + y.z * b) * r, x.x * a + y.x * b, x.y * a + y.y * b, x.z * a + y.z * b, .52 + k / n * .05, i * .07, cor, ceu, [0, 1, i * .13, tipo]); } }); for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) { const e = base + i * (n + 1) + k; L.I.push(e, e + 1, e + n + 1, e + 1, e + n + 2, e + n + 1); } };
  /** tronco caído ou galho: fila de pontos com a grossura de cada um; casca rachada, ponta quebrada */
  const tronco = (pts, rs, n, cor, bossa = .08, ceu = () => 1) => { const base = L.P.length / 3, m = pts.length, t = V(), x = V(), y = V(), f = R() * 9, sorte = R(), v0 = R(), no = V(); let ac = 0; pts.forEach((c, i) => { t.copy(pts[Math.min(m - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); x.crossVectors(t, V(.1, 1, .05)).normalize(); y.crossVectors(x, t); if (i) ac += c.distanceTo(pts[i - 1]); for (let k = 0; k <= n; k++) { const kk = k % n, w = k / n * TAU, dv = Math.sin(kk * 12.9 + f * 3 + (i === 0 || i === m - 1 ? 0 : i)) * .5, r = rs[i] * (1 + bossa * (Math.sin(kk / n * TAU * 2 + f + i * .7) + .8 * Math.sin(kk / n * TAU * 3 + f * 2 - i) + dv * .8)), pu = i === 0 || i === m - 1 ? dv * rs[i] * 1.3 * (i ? 1 : -1) : 0; no.copy(x).multiplyScalar(Math.cos(w)).addScaledVector(y, Math.sin(w)); ponto(c.x + no.x * r + t.x * pu, c.y + no.y * r + t.y * pu, c.z + no.z * r + t.z * pu, no.x, no.y, no.z, .5 + .25 * k / n, v0 + ac / 1.05, cor, ceu(no.y), [0, 1, sorte, 1]); } });
    for (let i = 0; i + 1 < m; i++) for (let k = 0; k < n; k++) { const e = base + i * (n + 1) + k; L.I.push(e, e + 1, e + n + 1, e + 1, e + n + 2, e + n + 1); }
    for (const s of [0, 1]) { const i = s * (m - 1), o = L.P.length / 3, b2 = base + i * (n + 1); t.copy(pts[s ? m - 1 : 1]).sub(pts[s ? m - 2 : 0]).normalize().multiplyScalar(s ? 1 : -1); const c = pts[i].clone().addScaledVector(t, -rs[i] * .5); ponto(c.x, c.y, c.z, t.x, t.y, t.z, .62, .3, cor.map(e => e * .35), .5, [0, 1, sorte, 1]); for (let k = 0; k < n; k++) s ? L.I.push(o, b2 + k, b2 + k + 1) : L.I.push(o, b2 + k + 1, b2 + k); } };
  /** lampião de querosene de 32 cm, com o vidro aceso à noite */
  const lampiao = c => { const fe = [.30, .26, .20], la = [.75, .50, .22];
    torno(c, [[0, 0], [.075, 0], [.080, .008], [.080, .040], [.070, .055], [.030, .064], [.030, .078], [.040, .084], [.040, .092]], 14, fe, 3); torno(c, [[.034, .092], [.050, .120], [.055, .150], [.048, .182], [.036, .205]], 14, [1, 1, 1], 4); torno(c, [[.050, .203], [.052, .212], [.036, .232], [.036, .252], [.048, .256], [.044, .268], [.012, .284], [0, .285]], 14, fe, 3); torno(c, [[.0815, .018], [.0835, .022], [.0815, .026]], 14, la, 3);
    for (const s of [-1, 1]) fio([V(s * .070, .045, 0), V(s * .082, .085, 0), V(s * .080, .15, 0), V(s * .072, .21, 0), V(s * .046, .235, 0)].map(e => e.add(c)), .0055, 5, fe, 3); fio(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return V(Math.cos(a) * .078, .20 + Math.sin(a) * .135, .012).add(c); }), .0025, 4, [.2, .2, .2], 3); };
  return { L, R, ra, tronco, tabua, rolico, torno, fio, lampiao };
};

// onde um pé de banco ou uma estaca encosta no tablado [x, z, raio]: sombra de contato
const CONTATO = REPRESA ? [V()] : [...ASSENTOS.filter(a => a.x < 3).flatMap(a => [-1, 1].map(s => V(a.x + Math.cos(a.rumo) * s * (a.largo / 2 - .19), a.z + Math.sin(a.rumo) * s * (a.largo / 2 - .19), .12))), V(-1.19, -3.65, .08), V(2.99, -3.65, .08)];

/** material único: madeira, ferro e vidro. Luz ao vivo do sol (js/sol.js), céu calculado antes, lâmpadas e chuva */
export function criarMadeira({ renderer, perto }) {
  const t = new THREE.TextureLoader().load(arq('img/obra_mad.webp')); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  const uLi = val(0), m = fx(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), s => {
    Object.assign(s.uniforms, { tM: val(t), tAmb: perto.luzChao.tAmb, uLi, uCt: val(CONTATO) });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC,aK;varying vec3 vN;varying vec4 vC,vK;varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN=normal;vC=vec4(aC.rgb*aC.rgb*2.,aC.a);vK=aK;vU=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vN;varying vec4 vC,vK;varying vec2 vU;uniform sampler2D tM,tAmb;uniform float uLi;uniform vec3 uCt[${CONTATO.length}];${luzUV('luzUV')}`).replace('#include <map_fragment>', `
vec3 n=normalize(vN),V=normalize(cameraPosition-vGW);if(dot(n,V)<0.)n=-n;vec3 n0=n;float dc=distance(cameraPosition,vGW),so=0.,ce=max(vC.a,.10);vec3 lo=texture2D(tAmb,luzUV(vGW.xz)).rgb;lo=lo*lo*4.;vec3 am=ambi(mix(lo,vec3(.86,1.,1.38),.55)*ce)+uSolC*uSol.y*vec3(.022,.018,.010)*(.6-.4*n.y);
if(vK.w>2.5){so=dot(n,uSol)>0.?solar(vGW+n*.02+uSol*.05)*sombraP(vGW):0.;vec3 r=reflect(-V,n);float F=.05+.95*pow(1.-max(dot(n,V),0.),5.);vec3 ref=mix(vec3(.04,.045,.03),uCeu*.34,smoothstep(-.1,.6,r.y))*ce;
if(vK.w>3.5){float be=max(dot(n,V),0.),ch=exp(-pow((vU.y-.145)/.030,2.))*smoothstep(.70,1.,be);diffuseColor.rgb=ref*(.10+F)+uSolC*so*pow(max(dot(r,uSol),0.),200.)*2.+vec3(.05,.045,.03)*am+uLi*(vec3(1.5,.62,.15)*(.7+.9*be)+vec3(11.,5.6,1.7)*ch);}
else{vec4 q=texture2D(tNev,vGW.xz*3.1+vGW.y*2.3);vec3 c=mix(vC.rgb*.30,vec3(.12,.048,.018),smoothstep(.52,.70,q.r));diffuseColor.rgb=c*.3183*(uSolC*so*max(dot(n,uSol),0.)+am)+ref*(.06+F*.6)*(1.-.7*smoothstep(.52,.70,q.r))+uSolC*so*pow(max(dot(r,uSol),0.),40.)*.05;}}
else{vec3 x=texture2D(tM,vU).rgb;float ct=1.;const vec3 LU=vec3(.3,.6,.1);float l0=dot(x,LU);
// relevo do veio: a mesma foto lida meio milímetro ao lado, nos dois rumos da peça
float pt=smoothstep(7.,2.5,dc);if(pt>0.){vec3 a=dFdx(vGW),b=dFdy(vGW),b1=cross(b,n),a1=cross(n,a);vec2 du=dFdx(vU),dv=dFdy(vU);vec3 T=b1*du.x+a1*dv.x,B=b1*du.y+a1*dv.y;float e=max(dot(T,T),dot(B,B));if(e>0.){e=inversesqrt(e);float q=.0011,hx=dot(texture2D(tM,vU+vec2(q*.5,0.)).rgb,LU)-l0,hy=dot(texture2D(tM,vU+vec2(0.,q)).rgb,LU)-l0;n=normalize(n-(T*e*clamp(hx*7.,-.55,.55)+B*e*clamp(hy*7.,-.55,.55))*pt);}}
vec3 c=x*vC.rgb;vec4 nv=texture2D(tNev,vGW.xz*.55+vGW.y*.4),n2=texture2D(tNev,vGW.xz*2.7+vGW.y*1.9+vK.z);
// desgaste: miolo pisado mais claro, borda e ponta sujas; mancha de umidade e de limo na sombra
if(vK.w<1.5){float b=abs(vK.x)/max(vK.y,.01);c*=mix(1.,1.-.34*smoothstep(.72,1.,b),step(.001,vK.y-1.*step(1.,vK.y)));c*=.80+.42*smoothstep(.25,.75,nv.r*.55+n2.g*.45);c=mix(c,vec3(.050,.058,.024),.45*smoothstep(.56,.74,nv.b*.6+n2.r*.4)*smoothstep(.95,.4,vC.a*max(n0.y,0.)));}
if(vK.w<.5&&n0.y>.5)for(int i=0;i<${CONTATO.length};i++){float d=length(vGW.xz-uCt[i].xy)-uCt[i].z;if(d<.30)ct*=1.-.62*exp(-max(d,0.)*11.);}
// prego: cabeça de ferro e o escorrido de ferrugem no rumo do veio
if(vK.w<.5&&dc<9.){vec2 vi=vGW.z>-1.68?vec2(abs(vGW.x-${VP[0]}),abs(vGW.x-${VP[1]})):vec2(min(abs(vGW.x-(${VT[0]})),abs(vGW.x-${VT[1]})),min(abs(vGW.x-${VT[2]}),abs(vGW.x-${VT[3]})));float dx=min(vi.x,vi.y)-.014*fract(vK.z*7.3+step(0.,vK.x)*.41),dz=abs(vK.x)-vK.y*(.56+.10*fract(vK.z*3.1)),d=length(vec2(dx,dz)),f=exp(-dz*dz*9000.-dx*dx*330.);c*=mix(vec3(1.),vec3(.52,.40,.32),f*.85);float k=smoothstep(.0062,.0046,d);c=mix(c,vec3(.050,.034,.024)*(1.+1.4*smoothstep(.003,-.003,dx+dz)),k);c*=1.-.55*smoothstep(.010,.0062,d)*(1.-k);}
// pé na água: limo verde na linha, madeira escura e molhada embaixo
float li=.09+.05*(nv.g-.5)+.06*n2.r,mo=vGW.y<.4&&vGW.z<1.?1.-smoothstep(li-.03,li+.09,vGW.y):0.;c=mix(c,vec3(.034,.042,.016)*(.6+l0*2.),mo*.72);c*=1.-.35*mo;float ch=uMolhado*(1.-mo)*mix(.35,1.,smoothstep(-.3,.6,n0.y));c*=1.-.44*ch;
float nl=max(dot(n,uSol),0.);so=nl>0.?solar(vGW+n0*.02+uSol*.05)*sombraP(vGW):0.;vec3 h=normalize(V+uSol);float nh=max(dot(n,h),0.),ru=mix(mix(.62,.80,l0),.28,max(mo,ch*(.6+.4*step(.45,nv.r)))),a2=ru*ru*ru*ru,dd=nh*nh*(a2-1.)+1.;
diffuseColor.rgb=c*.3183*(uSolC*so*nl+am*(.80+.20*dot(n,n0)))*pe(vGW)*ct+smoothstep(-.06,.02,vGW.y)*min(uSolC*so*nl*a2/(12.57*dd*dd)*.045/max(ru,.2),vec3(.8));
vec3 r=reflect(-V,n);diffuseColor.rgb+=mix(vec3(.02),uCeu*.30,smoothstep(-.1,.6,r.y))*(.03+.6*pow(1.-max(dot(n,V),0.),5.))*max(max(mo,ch),.25)*ce*smoothstep(-.06,.02,vGW.y);}`);
  }, 'obramad'); m.uLi = uLi; return m;
}
export const fechaMalha = (L, m, nome) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(L.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(L.N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(L.U), 2)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(L.C), 4, true)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(L.K), 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(L.I), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); const o = new THREE.Mesh(g, m); o.name = nome; o.matrixAutoUpdate = false; return o; };

export function criarTrapiche({ renderer, grupo, perto, terreno }) {
  const mat = criarMadeira({ renderer, perto }), D = DECK_R, E = .036, m4 = new THREE.Matrix4(), eu = new THREE.Euler();
  const quadro = (x, y, z, ry = 0, rx = 0, rz = 0) => m4.clone().makeRotationFromEuler(eu.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
  // tom de cada tábua: quase todas velhas, uma ou outra trocada, mais clara e cor de mel
  const tom = (o, novo = .1) => { const k = o.ra(.72, 1.22); return o.R() < novo ? [1.46 * k, 1.27 * k, 1.0 * k] : [k * o.ra(.98, 1.08), k, k * o.ra(.90, 1.0)]; };
  // ---------- tábuas ----------
  const T = oficina(23), prancha = (x0, x1, z, w) => { const l = x1 - x0; T.tabua(quadro((x0 + x1) / 2, D - E / 2 + T.ra(-.004, .004), z, T.ra(-.007, .007), T.ra(-.012, .012)), l, E, w, { seg: 3, emp: T.ra(-.006, .006), tor: T.ra(-.003, .003), cor: tom(T), tipo: 0, ceuB: .22 }); };
  for (let z = 2.10; z > -1.60;) { const w = Math.min(T.ra(.128, .186), z + 1.72); prancha(.15 + T.ra(-.022, .016), 1.65 + T.ra(-.016, .022), z - w / 2, w); z -= w + T.ra(.006, .012); }
  let par = 0; for (let z = -1.735; z > -3.80; par++) { const w = Math.min(T.ra(.132, .190), z + 3.92), e = [VT[1], VT[2]][par % 2]; prancha(-1.12 + T.ra(-.024, .012), e - .003, z - w / 2, w); prancha(e + .003, 2.92 + T.ra(-.012, .024), z - w / 2, w); z -= w + T.ra(.006, .012); }
  // ---------- estrutura: vigas em pé, travessas roliças, estacas até o fundo, escora e a soleira enterrada no barranco ----------
  const S = oficina(91), fu = [.78, .74, .70], sob = y => (h, ny) => h > y ? 1 : .34 + .30 * Math.max(0, -Math.abs(ny) + 1);
  for (const x of VP) S.tabua(quadro(x, D - E - .068, .22, Math.PI / 2), 4.0, .135, .072, { seg: 4, cor: tom(S, 0).map(e => e * .85), ceu: .62, ceuB: .5, emp: .004 });
  for (const x of VT) S.tabua(quadro(x, D - E - .068, -2.80, Math.PI / 2), 2.24, .135, .072, { seg: 2, cor: tom(S, 0).map(e => e * .85), ceu: Math.abs(x - .9) > 1.5 ? .8 : .5, ceuB: .5 });
  const estaca = (x, z, topo, r) => { const b = Math.min(terreno(x, z) - .4, -.3); S.rolico(V(x + S.ra(-.03, .03), b, z + S.ra(-.03, .03)), V(x, topo, z), r * 1.08, r * .94, { n: 12, seg: 4, cor: tom(S, 0).map((e, i) => e * fu[i] * 1.1), ceu: sob(.5), torto: .008 }); };
  const embaixo = D - E - .135; for (const x of [.06, 1.74]) { estaca(x, 1.2, D - .05, .066); estaca(x, -1.4, D - .05, .074); }
  estaca(-1.0, -1.95, D - .05, .074); estaca(2.8, -1.95, D - .05, .074); estaca(.9, -3.65, embaixo - .01, .078); estaca(-1.19, -3.65, 1.07, .080); estaca(2.99, -3.65, 1.07, .084);
  for (const [a, b, z] of [[-.10, 1.90, 1.29], [-.10, 1.90, -1.31], [-1.20, 3.00, -2.05], [-1.30, 3.10, -3.55]]) S.rolico(V(a, embaixo - .055, z), V(b, embaixo - .060, z + .02), .056, .050, { n: 9, seg: 3, cor: fu, ceu: () => .55 });
  S.rolico(V(-1.10, .20, -3.60), V(.86, -.75, -3.60), .038, .034, { n: 7, seg: 2, cor: fu, ceu: () => .7 }); S.rolico(V(2.90, .20, -3.60), V(.94, -.75, -3.60), .038, .034, { n: 7, seg: 2, cor: fu, ceu: () => .7 });
  { const y = terreno(.9, 2.16); S.rolico(V(-.06, y - .035, 2.17), V(1.86, y - .030, 2.19), .078, .070, { n: 10, seg: 3, cor: fu, ceu: () => .8 }); } // soleira: a passarela nasce do chão, sem ponta solta
  // parafusos das vigas e a corda de amarrar o caiaque na estaca da esquerda
  for (const x of [.06, 1.74]) for (const z of [1.2, -1.4]) S.torno(V(x, embaixo - .02, z + .075), [[0, .012], [.013, .010], [.013, 0]], 6, [.3, .25, .2], 3, .6);
  { const c = [], q = V(-1.19, .72, -3.65); for (let i = 0; i <= 44; i++) { const a = i / 44 * TAU * 4; c.push(V(q.x + Math.cos(a) * .092, q.y + i / 44 * .075, q.z + Math.sin(a) * .092)); } for (let i = 1; i <= 5; i++) c.push(V(q.x + .094 + .004 * i, q.y + .07 - i * .055, q.z + .012 * i)); S.fio(c, .0085, 5, [2.0, 1.72, 1.25], 1); }
  for (const l of LAMPIOES) S.lampiao(V(l.x, l.y - .145, l.z));
  // ---------- bancos e cadeiras ----------
  const A = oficina(57), chao = (x, z) => Math.max(terreno(x, z), x > -1.2 && x < 3 && z < -1.7 ? D : -9), base = a => { const s = Math.sin(a.rumo), c = -Math.cos(a.rumo); return new THREE.Matrix4().set(-c, 0, s, a.x, 0, 1, 0, a.y ?? chao(a.x, a.z), s, 0, c, a.z, 0, 0, 0, 1); }, e2 = new THREE.Euler();
  for (const a of ASSENTOS) if (a.tipo === 'banco' || a.tipo === 'banqueta') { const B = base(a), l = a.largo || .95, P = (x, h, f, ry = 0, rx = 0) => B.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(e2.set(rx, ry, 0)).setPosition(x, h, f)), w = (x, h, f) => V(x, h, f).applyMatrix4(B);
    // assento: prancha grossa de tronco serrado, borda viva, um pouco cavada de uso; dois tocos de pé com travessa
    A.tabua(P(0, a.altura - .034, 0), l, .068, .335, { seg: 8, b: .014, onda: .045, curva: .006, emp: -.003, cor: [1.85, 1.60, 1.30], larga: 1, ceuB: .3 });
    for (const s of [-1, 1]) A.rolico(w(s * (l / 2 - .19), -.06, 0), w(s * (l / 2 - .19) + s * .006, a.altura - .062, 0), .125, .112, { n: 14, seg: 2, cor: [.80, .72, .62], ceu: h => .55, bossa: .045 }); }
  for (const a of [...CADEIRAS, CADEIRA_VAR]) { const B = base(a), H = a.altura, P = (x, h, f, ry = 0, rx = 0, rz = 0) => B.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(e2.set(rx, ry, rz)).setPosition(x, h, f)), k = 1.28, c = () => { const q = A.ra(.85, 1.12) * k; return [q * 1.12, q * .98, q * .80]; }, Z = Math.PI / 2;
    // assento de seis ripas acompanhando o corpo: borda da frente arredondada, fundo mais baixo
    [.222, .146, .070, -.006, -.082, -.156].forEach((f, i) => A.tabua(P(0, H - .011 - [.010, 0, .004, .010, .016, .020][i], f, 0, [.30, .02, -.05, -.07, -.06, -.05][i]), .485, .022, .070, { b: .006, cor: c(), ceuB: .35 }));
    // pés de trás inclinados que viram montante do encosto, pés da frente retos
    for (const s of [-1, 1]) { const x = s * .228; A.tabua(P(x, .325, .195, 0, 0, Z), .65, .038, .060, { b: .007, cor: c(), ceu: .85, ceuB: .8 }); A.tabua(P(x, .470, -.232, 0, -.15, Z), .945, .034, .052, { b: .007, cor: c(), ceu: .85, ceuB: .8 }); A.tabua(P(x, H - .062, .000, Z), .44, .062, .026, { b: .005, cor: c(), ceu: .7 }); A.tabua(P(x, .150, .000, Z), .42, .040, .022, { b: .005, cor: c(), ceu: .6 });
      A.tabua(P(s * .252, .676, .030, Z), .53, .024, .092, { seg: 4, b: .009, onda: .05, cor: c(), ceuB: .35 }); } // braço largo, de apoiar a caneca
    A.tabua(P(0, H - .062, .205), .43, .062, .024, { b: .005, cor: c(), ceu: .75 }); A.tabua(P(0, .150, .000), .43, .036, .024, { b: .005, cor: c(), ceu: .5 });
    // encosto: cinco ripas em pé entre duas travessas, a de cima com a curva da serra
    for (let i = 0; i < 5; i++) A.tabua(P((i - 2) * .080, .690 + .010 * Math.cos((i - 2) * .8), -.262, 0, -.15, Z), .43, .016, .060, { b: .005, cor: c(), ceu: .95, ceuB: .8 });
    A.tabua(P(0, .905, -.294, 0, Z - .15), .53, .030, .086, { seg: 4, b: .009, emp: 0, cor: c(), ceuB: .7 }); A.tabua(P(0, .520, -.250, 0, Z - .15), .43, .022, .056, { b: .005, cor: c(), ceuB: .6 }); }
  // ---------- troncos caídos na beira ----------
  let TT = 0; for (const [x0, z0, x1, z1, r] of TRONCOS) { const C = oficina(311 + x0 * 7 | 0); const N = 9, pts = [], rs = [], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), y0 = Math.max(terreno(x0, z0), 0) + r * .62, y1 = -.62, cor = [.86, .76, .62]; for (let i = 0; i <= N; i++) { const k = i / N, s = Math.sin(k * 5 + x0) * .10, X = x0 + dx * k - dz / l * s, Z = z0 + dz * k + dx / l * s; pts.push(V(X, Math.max(y0 + (y1 - y0) * k ** .9, terreno(X, Z) + r * .35 * (1 - k)), Z)); rs.push(r * (1.12 - .60 * k + (i ? 0 : .22))); }
    C.tronco(pts, rs, 14, cor, .075, u => .50 + .5 * Math.max(0, u * .5 + .5)); // galhos quebrados
    for (const [i, g, h, c] of [[2, 1, .85, .55], [4, -1, .95, .85], [6, 1, 1.05, .62], [7, -1, .7, .42]]) { const p = pts[i]; if (p.y < -.04) continue; /* galho que sai da água sozinho parece solto */ const a = Math.atan2(dz, dx) + g * (.75 + C.R() * .3), q = [p.clone()]; for (let j = 1; j <= 4; j++) q.push(V(p.x + Math.cos(a + j * .09 * g) * c * j / 4, p.y + h * c * (j / 4) ** .8, p.z + Math.sin(a + j * .09 * g) * c * j / 4)); C.tronco(q, [r * .42, r * .30, r * .25, r * .20, r * .15], 8, cor, .06); }
    for (let j = 0; j < 5; j++) { const a = Math.atan2(-dz, -dx) + (j - 2) * .55, p = pts[0], q = [], e = .32 + C.R() * .3; for (let k = 0; k <= 3; k++) q.push(V(p.x + Math.cos(a) * e * k / 3, p.y + (j % 2 ? .35 : -.25) * e * (k / 3) ** 1.5 + C.ra(-.02, .02), p.z + Math.sin(a) * e * k / 3)); C.tronco(q, [r * .55, r * .34, r * .20, r * .09], 7, cor, .06); } // raízes
    const M3 = fechaMalha(C.L, mat, 'tronco caído'); M3.layers.set(1); grupo.add(M3); TT += C.L.I.length; }
  const M0 = fechaMalha(T.L, mat, 'pier0'), M1 = fechaMalha(S.L, mat, 'pier1'), M2 = fechaMalha(A.L, mat, 'pier2'); M2.layers.set(1); for (const o of [M0, M1, M2]) grupo.add(o);
  return { material: mat, acende: q => { mat.uLi.value = q; }, triangulos: (T.L.I.length + S.L.I.length + A.L.I.length + TT) / 3 };
}
