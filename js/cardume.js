// Cardume: peixes de verdade (a mesma malha e pele de js/peixeforma.js, com menos pontos) em dois desenhos, mais um para o reflexo. (dono: ceva)
// Cada peixe tem a sua coluna de 17 pontos, calculada aqui e lida pela placa numa imagem pequena. A boca tem lábio, céu e garganta.
import * as THREE from './three.module.js';
import { G, clamp, lerp, damp, sstep } from './glob.js';
import { NE, DS } from './espinha.js';
import { carregarForma, criarForma } from './peixeforma.js';
import { jeito, ritmo, criarOnda } from './nado.js'; // peixefis
const TODOS = []; // peixefis: todos os peixes de ração, de qualquer espécie, para um desviar do outro
const PI = Math.PI, R = Math.random, V3 = THREE.Vector3, ang = a => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
export const NP = 8;

/* ---- malha mais leve, tirada da malha boa: pula linhas onde o corpo é liso e guarda todas perto da boca ---- */
function aliviaMalha(F) {
  const g = F.g, ix = g.index.array, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, X = g.attributes.aFlex, Z = g.attributes.aRaiz, K = g.attributes.aCara, C = F.C, op = C.op;
  const novo = { p: [], n: [], u: [], x: [], z: [], k: [], b: [] }, mapa = new Map();
  const nx = i => { let v = mapa.get(i); if (v === undefined) { v = novo.p.length / 3; mapa.set(i, v); novo.p.push(P.getX(i), P.getY(i), P.getZ(i)); novo.n.push(N.getX(i), N.getY(i), N.getZ(i)); novo.u.push(U.getX(i), U.getY(i)); novo.x.push(X.getX(i)); novo.z.push(Z.getX(i), Z.getY(i), Z.getZ(i), Z.getW(i)); novo.k.push(K.getX(i), K.getY(i)); novo.b.push(0); } return v; };
  const a = new V3(), b = new V3(), c = new V3(), n = new V3(), tri = (S, i, j, k) => { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, j).sub(a); c.fromBufferAttribute(P, k).sub(a); n.crossVectors(b, c); if (n.lengthSq() < 1e-14) return; const s = n.x * (N.getX(i) + N.getX(j) + N.getX(k)) + n.y * (N.getY(i) + N.getY(j) + N.getY(k)) + n.z * (N.getZ(i) + N.getZ(j) + N.getZ(k)); S.push(nx(i), ...(s < 0 ? [nx(k), nx(j)] : [nx(j), nx(k)])); };
  // grade do corpo: duas metades iguais, w colunas (focinho -> cauda) por h linhas (dorso -> barriga)
  const t0 = [ix[0], ix[1], ix[2]].sort((p, q) => p - q), w = t0[2], h = C.grupos[0] / 12 / (w - 1) + 1; if (!Number.isInteger(h)) throw new Error('malha do peixe diferente');
  const colunas = (na, nb) => { const L = [0]; let u = 0; for (let i = 1; i < w; i++) { const x = P.getX(i), q = x < .02 ? 1 : x < op ? na : nb; if (i - u >= q || i === w - 1) { L.push(i); u = i; } } return L; };
  const linhas = (q, L0) => { const L = [0]; for (let j = 1; j < h; j++) if (j === h - 1 || j === L0 || j - L[L.length - 1] >= q && j + 1 !== L0) L.push(j); return L; };
  const corpo = (S, cs, ls) => { for (let m = 0; m < 2; m++) { const o = m * w * h; for (let j = 0; j < ls.length - 1; j++) for (let i = 0; i < cs.length - 1; i++) { const p = o + ls[j] * w + cs[i], q = o + ls[j] * w + cs[i + 1], r = o + ls[j + 1] * w + cs[i], s = o + ls[j + 1] * w + cs[i + 1]; tri(S, p, r, q); tri(S, q, r, s); } } };
  /* corpo com a boca cortada de verdade: na cabeça as linhas são refeitas para uma delas cair em cima do corte dos lábios.
     O corte vira duas beiradas (lábio de cima e de baixo) e cada uma continua para dentro até a garganta. */
  function cabeca(S, cs, pula) {
    let Kc = 0; for (let i = 0; i < w && P.getX(i) < .108; i++) Kc = i; const corte = c => { for (let j = 1; j < h; j++) { const a = K.getX((j - 1) * w + c), b = K.getX(j * w + c); if (b >= .5) return j - 1 + (.5 - a) / (b - a || 1); } return h - 1; }, L0 = Math.round(corte(Kc)), ls = linhas(pula, L0), cb = cs.filter(c => c <= Kc); if (cb[cb.length - 1] !== Kc) { cs = [...cs, Kc].sort((p, q) => p - q); cb.push(Kc); }
    const poe = (x, y, z, n, u, v, q, gu, bo) => { const k = novo.p.length / 3; novo.p.push(x, y, z); novo.n.push(...n); novo.u.push(u, v); novo.x.push(0); novo.z.push(0, 0, 0, 0); novo.k.push(q, gu); novo.b.push(bo); return k; };
    const le = (m, c, r) => { const jl = c < Kc ? corte(c) : L0, t = c < Kc ? (r <= L0 ? r * jl / L0 : jl + (r - L0) * (h - 1 - jl) / (h - 1 - L0)) : r, a = Math.min(h - 2, Math.floor(t)), f = t - a, o = m * w * h, i = o + a * w + c, j = i + w, k = (A, g) => A[g](i) * (1 - f) + A[g](j) * f; return { x: k(P, 'getX'), y: k(P, 'getY'), z: k(P, 'getZ'), n: [k(N, 'getX'), k(N, 'getY'), k(N, 'getZ')], u: k(U, 'getX'), v: k(U, 'getY'), gu: k(K, 'getY') }; };
    const yL = le(0, 0, L0).y, G = {}, id = (m, c, r, lado) => { const k = m + '_' + c + '_' + r + '_' + (r === L0 && c < Kc ? lado : 0); if (G[k] === undefined) { const e = le(m, c, r); if (c === 0) { e.y = yL + (e.y - yL) * .12; e.n = [-1, lado ? -.3 : .3, e.z * 20]; } const pr = r === L0 && c < Kc ? .5 * sstep(.030, .078, e.x) : 0; G[k] = poe(e.x, e.y, e.z, e.n, e.u, e.v, r > L0 || r === L0 && lado ? 1 - pr : pr, e.gu, 0); } return G[k]; };
    const v = i => new V3(novo.p[i * 3], novo.p[i * 3 + 1], novo.p[i * 3 + 2]), nr = i => new V3(novo.n[i * 3], novo.n[i * 3 + 1], novo.n[i * 3 + 2]), t3 = (i, j, k) => { const A = v(i), nn = v(j).sub(A).cross(v(k).sub(A)); if (nn.lengthSq() < 1e-15) return; if (nn.dot(nr(i).add(nr(j)).add(nr(k))) < 0) S.push(i, k, j); else S.push(i, j, k); };
    for (let m = 0; m < 2; m++) for (let j = 0; j < ls.length - 1; j++) { const lado = ls[j] >= L0 ? 1 : 0; for (let i = 0; i < cs.length - 1; i++) { const p = id(m, cs[i], ls[j], lado), q = id(m, cs[i + 1], ls[j], lado), r = id(m, cs[i], ls[j + 1], lado), s = id(m, cs[i + 1], ls[j + 1], lado); t3(p, r, q); t3(q, r, s); } }
    // beirada de cada lábio, de um canto da boca ao outro, e as faixas para dentro
    for (const lado of [0, 1]) { const B = [], ch = ls.filter(r => lado ? r >= L0 : r <= L0); if (!lado) ch.reverse(); for (let i = cb.length - 1; i > 0; i--) B.push(id(0, cb[i], L0, lado)); for (const r of ch) B.push(id(0, 0, r, lado)); for (const r of ch.slice(0, -1).reverse()) B.push(id(1, 0, r, lado)); for (let i = 1; i < cb.length; i++) B.push(id(1, cb[i], L0, lado));
      const sg = lado ? -1 : 1, xT = .118, F2 = [[0, 0, 1], [.05, .001, 1.10], [.20, .020, 1.34], [.52, .030, 1.72], [1, 0, 2]]; let ant = null; for (const [f, al, bo] of F2) { const l = B.map(i => { const x = novo.p[i * 3], y = novo.p[i * 3 + 1], z = novo.p[i * 3 + 2]; return poe(lerp(x, Math.max(x, xT), f), lerp(y, -.02, f) + sg * al, z * (1 - f * .55), [-.35, -sg, -z * 8], .1, .12, lerp(novo.k[i * 2], .5, f), 0, bo); }); if (ant) for (let i = 0; i < l.length - 1; i++) { t3(ant[i], l[i], ant[i + 1]); t3(ant[i + 1], l[i], l[i + 1]); } ant = l; } }
  }
  const cheio = [], nad = [], leve = [], medio = []; cabeca(cheio, colunas(2, 3), 2);
  for (let i = C.grupos[0] + C.grupos[1], f = i + C.grupos[2]; i < f; i++) { const v = nx(ix[i]); cheio.push(v); medio.push(v); } // olhos
  // nadadeiras: cada uma é uma grade; anda pelos quadros da lista e descobre onde a próxima começa
  { const q0 = C.grupos[0], nq = C.grupos[1] / 6, base = []; for (let k = 0; k < nq; k++) base.push(Math.min(ix[q0 + k * 6], ix[q0 + k * 6 + 1], ix[q0 + k * 6 + 2])); let k = 0;
    while (k < nq) { const b0 = base[k], cw = Math.max(ix[q0 + k * 6], ix[q0 + k * 6 + 1], ix[q0 + k * 6 + 2]) - b0; let e = k; while (e + 1 < nq && base[e + 1] - base[e] <= 2) e++; const rq = (e - k + 1) / (cw - 1); if (!Number.isInteger(rq)) throw new Error('nadadeira diferente'); for (let j = 0; j < rq; j += 2) for (let i = 0; i < cw - 1; i += 2) { const i1 = Math.min(cw - 1, i + 2), j1 = Math.min(rq, j + 2), p = b0 + j * cw + i, q = b0 + j * cw + i1, r = b0 + j1 * cw + i, s = b0 + j1 * cw + i1; tri(nad, p, r, q); tri(nad, q, r, s); } k = e + 1; } }
  corpo(leve, colunas(6, 7), linhas(5, -1)); corpo(medio, colunas(3, 4), linhas(3, -1)); // medio: quem está todo debaixo da água
  return { novo, cheio, nad, leve, medio };
}
// pele do cardume: cópia menor para não ocupar a memória de mais uma espécie inteira
const menor = (t, n) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(t.image, 0, 0, n, n); const o = new THREE.CanvasTexture(c); o.colorSpace = t.colorSpace; o.flipY = false; o.anisotropy = 4; return o; };

const PARS = `attribute vec4 aRaiz;attribute vec2 aCara;attribute float aFlex,aBo;attribute vec4 iF,iG;uniform highp sampler2D tEs;varying float vBo,vFu;
vec4 _e(int i,int k){return texelFetch(tEs,ivec2(i*2+k,int(iF.x+.5)),0);}
void espinha(float x,out vec3 p,out vec3 t,out vec3 l,out vec3 u,out float w){float f=clamp(x/1.3,0.,.99999)*16.;int i=int(f);f-=float(i);
vec3 b=_e(i,0).xyz,c=_e(i+1,0).xyz,a=i>0?_e(i-1,0).xyz:2.*b-c,d=i<15?_e(i+2,0).xyz:2.*c-b;float g=f*f;
p=b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a)));t=normalize(c-a+2.*f*(2.*a-5.*b+4.*c-d)+3.*g*(3.*(b-c)+d-a));
vec4 m=mix(_e(i,1),_e(i+1,1),f);l=normalize(m.xyz-t*dot(m.xyz,t));u=cross(l,t);w=m.w;p+=t*min(x,0.)*iF.y;}
vec3 _pr(vec3 q){float dx=max(0.,.115-q.x),ab=iF.z;q.y-=aCara.x*dx*tan(ab);q.x+=aCara.x*dx*(1.-cos(ab));q.y+=(1.-aCara.x)*dx*dx*ab*1.6;q.z*=1.+ab*.30*smoothstep(.1,.0,q.x);q.z+=sign(q.z)*aCara.y*iF.w;
if(aRaiz.w!=0.){vec3 o=q-aRaiz.xyz;float s=sign(aRaiz.w);float an=abs(aRaiz.w)>.7?(s>0.?iG.x:iG.y):iG.w;float c=cos(an),k=sin(an);o=vec3(c*o.x-k*s*o.z*.4,o.y,o.z+s*k*o.x);o.y+=iG.z*(abs(aRaiz.w)>.7?1.:.4)*length(o.xz);q=aRaiz.xyz+o;}return q;}
// a água faz o que está embaixo parecer mais raso, tanto mais quanto mais deitado é o olhar
vec3 _raso(vec3 p){vFu=max(0.,-p.y);if(p.y<0.){vec3 d=p-cameraPosition;float h=length(d.xz)/max(length(d),.01),hr=h/1.33;p.y*=mix(1.,clamp((hr/sqrt(1.-hr*hr))/max(h/sqrt(max(1.-h*h,1e-4)),.01),.12,1.),.85);}return p;}
vec3 _tt,_ll,_uu,_pp;float _ww;
`;
const NORMAL = '#include <beginnormal_vertex>\nespinha(position.x,_pp,_tt,_ll,_uu,_ww);objectNormal=normalize(_tt*objectNormal.x+_uu*objectNormal.y+_ll*objectNormal.z);';
const VERT = '#include <begin_vertex>\n{vec3 q=_pr(position);espinha(q.x,_pp,_tt,_ll,_uu,_ww);q.z+=_ww*aFlex*aFlex;transformed=_raso(_pp+(_uu*q.y+_ll*q.z)*iF.y);vBo=aBo;}';
// luz dentro da água turva: desce e volta dobrada pela superfície (o caminho nunca fica rasante)
const AGUA2 = 'float _s=length(fd.xz)/fl/1.33;float wl=vFu*(1./sqrt(1.-_s*_s)+1.)*.62;';

export async function criarCardume({ scene, especies = ['tambacu', 'tambaqui'], n: NP1 = NP, tam = 768, espelho = 1 }) {
  let F = null; for (const e of especies) { try { F = await carregarForma(e); break; } catch (x) { /* modelo ainda não chegou: usa o próximo */ } } if (!F) throw new Error('sem modelo de tamba');
  const M = aliviaMalha(F), q = M.novo, cor = menor(F.cor, tam), nor = menor(F.nor, tam), met = menor(F.met, 256), dados = new Float32Array(NE * 2 * NP1 * 4), tEs = new THREE.DataTexture(dados, NE * 2, NP1, THREE.RGBAFormat, THREE.FloatType); tEs.needsUpdate = true;
  const at = {}, bota = (n, a, k) => { at[n] = new THREE.BufferAttribute(new Float32Array(a), k); }; bota('position', q.p, 3); bota('normal', q.n, 3); bota('uv', q.u, 2); bota('aFlex', q.x, 1); bota('aRaiz', q.z, 4); bota('aCara', q.k, 2); bota('aBo', q.b, 1);
  const iF = new THREE.InstancedBufferAttribute(new Float32Array(NP1 * 4), 4), iG = new THREE.InstancedBufferAttribute(new Float32Array(NP1 * 4), 4); iF.usage = iG.usage = THREE.DynamicDrawUsage; at.iF = iF; at.iG = iG; const [iF2, iG2] = [0, 1].map(() => { const a = new THREE.InstancedBufferAttribute(new Float32Array(NP1 * 4), 4); a.usage = THREE.DynamicDrawUsage; return a; });
  const geo = L => { const g = new THREE.InstancedBufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); const n = L.reduce((a, l) => a + l.length, 0), ix = new Uint16Array(n); let o = 0; L.forEach((l, i) => { ix.set(l, o); if (L.length > 1) g.addGroup(o, l.length, i); o += l.length; }); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.instanceCount = 0; return g; };
  const U = { tEs: { value: tEs } }, mats = criarForma({ ...F, cor, nor, met }, { dobra: { pars: PARS, normal: NORMAL, vertice: VERT, uniforms: U, chave: 'cardume' }, claro: 1.05 }).userData.mats, fundo = criarForma({ ...F, cor, nor, met }, { dobra: { pars: PARS, normal: NORMAL, vertice: VERT, uniforms: U, chave: 'cardumeFundo' }, claro: 1 }).userData.mats[0], uLz = { value: new THREE.Vector2(1, 1) };
  // debaixo da água o couro não espelha nada: a pele de lá sai sem verniz e sem procurar o reflexo do céu, que era a conta mais cara do peixe
  // corpo e nadadeiras num desenho só, com o recorte tirado da transparência da pele
  fundo.clearcoat = 0; fundo.clearcoatNormalMap = null; fundo.side = THREE.DoubleSide;
  for (const m of [...mats, fundo]) { const antes = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { antes(s, r); s.uniforms.uLz = uLz; if (m === fundo) { const n0 = s.fragmentShader.length; s.fragmentShader = s.fragmentShader.replace(/\{vec3 cN;[^\n]*/, '').replace(/\{vec3 _n=clearcoatNormal[^\n]*/, '').replace('diffuseColor.rgb*=texture2D(map,vMapUv).rgb;', 'vec4 _p=texture2D(map,vMapUv);if(_p.a<.5)discard;diffuseColor.rgb*=_p.rgb;').replace(/vec3 iblRadiance = getIBLRadiance\([^;]*;/, 'vec3 iblRadiance=vec3(0.);'); if (s.fragmentShader.length === n0) console.warn('cardume: pele do fundo não casou'); } s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBo,vFu;').replace(/float (?:ws=\(cameraPosition|wl=fl\*)[^;]*;/ /* a água do lago e a do rio */, AGUA2).replace('if(vGW.y<0.){', 'if(vFu>0.){')
      .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif(vBo>.5){float k=vBo-1.;diffuseColor.rgb=mix(mix(vec3(.44,.33,.24),vec3(.36,.15,.115),smoothstep(.08,.3,k)),vec3(.05,.012,.010),smoothstep(.35,1.,k));}').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{float k=1.-smoothstep(0.,.022,vFu);reflectedLight.directSpecular*=k;reflectedLight.indirectSpecular*=k;float e=mix(.62,1.,k);reflectedLight.directDiffuse*=e;reflectedLight.indirectDiffuse*=e; // dentro da água o couro não espelha o céu
#ifdef USE_CLEARCOAT
clearcoatSpecularDirect*=k;clearcoatSpecularIndirect*=k;
#endif
}`); if (!/_s=length/.test(s.fragmentShader)) console.warn('cardume: água por cima do peixe não casou'); }; }
  const g3 = geo([[...M.medio, ...M.nad]]), baixos = new THREE.Mesh(g3, fundo); g3.setAttribute('iF', iF2); g3.setAttribute('iG', iG2); baixos.frustumCulled = false; baixos.layers.set(1); baixos.name = 'cardumeFundo'; baixos.visible = false; scene.add(baixos);
  const g1 = geo([M.cheio, M.nad]), peixes = new THREE.Mesh(g1, mats); peixes.frustumCulled = false; peixes.layers.set(1); peixes.name = 'cardume'; peixes.visible = false; scene.add(peixes);
  // reflexo: corpo com poucos pontos, só no desenho do espelho (na câmera do jogo ele não custa nada)
  const g2 = geo([M.leve]), mr = new THREE.ShaderMaterial({ uniforms: { ...U, uSolC: G.uSolC, uCeu: G.uCeu, uSol: G.uSol }, vertexShader: PARS + 'varying vec3 vN;varying float vY;void main(){vec3 q=_pr(position);espinha(q.x,_pp,_tt,_ll,_uu,_ww);vec3 p=_pp+(_uu*q.y+_ll*q.z)*iF.y;vN=normalize(_tt*normal.x+_uu*normal.y+_ll*normal.z);vY=position.y;vFu=0.;vBo=0.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec3 vN;varying float vY;uniform vec3 uSolC,uCeu,uSol;void main(){vec3 c=mix(vec3(.11,.075,.055),vec3(.035,.04,.028),smoothstep(-.03,.08,vY));gl_FragColor=vec4(c*(uSolC*max(0.,dot(normalize(vN),uSol))*.31+uCeu*.4),1.);}' });
  const refl = new THREE.Mesh(g2, mr); refl.frustumCulled = false; refl.name = 'cardumeReflexo'; refl.visible = false; scene.add(refl); let nr = 0; refl.onBeforeRender = (r, s, c) => { g2.instanceCount = c.layers.mask & 2 ? 0 : nr; };
  // perfil: altura do dorso, do ventre e meia largura em cada ponto da coluna
  const topo = new Float32Array(NE), baixo = new Float32Array(NE), larg = new Float32Array(NE); { const p = F.g.attributes.position, ix = F.g.index.array; for (let k = 0; k < F.C.grupos[0]; k++) { const i = ix[k], j = Math.round(p.getX(i) / DS); if (j < NE) { topo[j] = Math.max(topo[j], p.getY(i)); baixo[j] = Math.min(baixo[j], p.getY(i)); larg[j] = Math.max(larg[j], Math.abs(p.getZ(i))); } } }

  /* ---- um peixe: a cabeça manda e o corpo vem atrás pelo mesmo caminho ---- */
  const L = [], f = new V3(), l0 = new V3(), u0 = new V3(), l = new V3();
  for (let i = 0; i < NP1; i++) L.push({ i, vivo: 0, C: .62, TL: .73, kg: 12, P: new V3(0, -2, 0), V: new V3(), psi: 0, th: 0, rol: 0, om: 0, v: 0, TH: new Float32Array(NE), PT: new Float32Array(NE), RO: new Float32Array(NE), X: Array.from({ length: NE }, () => new V3()), La: Array.from({ length: NE }, () => new V3()), fase: R() * 6, amp: .3, boca: 0, bocA: 0, guel: 0, abre: .2 });
  const JN = jeito(F.C.nome), ondaN = criarOnda(JN, F.C.comp), RT = { a: 1, f: 1 }; for (const p of L) { p.gros = larg; p.alt = topo; p.bax = baixo; TODOS.push(p); } // peixefis
  const O = { peixes: L, malha: peixes, malhas: [peixes, baixos], topo, baixo, larg, forma: F, especie: F.C.nome, tris: () => ({ peixe: (M.cheio.length + M.nad.length) / 3, reflexo: M.leve.length / 3 }) };
  O.tamanho = (p, kg, C) => { p.kg = kg; p.TL = Math.cbrt(kg / F.C.k); p.C = C || p.TL / F.C.comp; };
  O.poe = (p, x, y, z, psi) => { p.vivo = 1; p.P.set(x, y, z); p.psi = psi; p.th = p.rol = p.om = 0; p.v = .8; p.TH.fill(psi); p.PT.fill(0); p.RO.fill(0); p.boca = p.bocA = 0; coluna(p); };
  /* ordem: { alvo:V3, vel, th (se quiser mandar na inclinação), rola, giro (rad/s máx), y (segura a boca nesta altura), teto (o corpo não passa desta altura; só o beiço, 12 mm a mais) } */
  // inclinação em que este formato de corpo encosta o beiço na flor da água com o dorso ainda coberto: peixe alto (tambaqui) empina mais que peixe comprido
  O.sobe = (() => { for (let a = .16; a < .9; a += .01) { let e = -9; for (let i = 3; i < 11; i++) e = Math.max(e, -i * DS * Math.sin(a) + topo[i] * Math.cos(a)); if (e <= .004) return a; } return .9; })();
  O.nada = (p, dt, o) => {
    const C = p.C, dx = o.alvo.x - p.P.x, dz = o.alvo.z - p.P.z, dh = Math.hypot(dx, dz), er = o.reto ? 0 : dh > .02 ? ang(Math.atan2(dx, -dz) - p.psi) : 0, gm = (o.giro || 2.6) * (.55 + .45 * clamp(p.v / .6)); p.om += clamp(clamp(er * 3.6, -gm, gm) - p.om, -dt * 14, dt * 14); p.psi = ang(p.psi + p.om * dt);
    p.v += clamp((o.vel ?? .6) * lerp(1, .55, clamp(Math.abs(er) - .5)) - p.v, -dt * 1.6, dt * (o.acel || 2.4)); const thq = o.th ?? clamp(Math.atan2(o.alvo.y - p.P.y, Math.max(.35, dh)), -.95, .75); p.th += clamp((thq - p.th) * 6, -(o.vth || 2.6), o.vth || 2.6) * dt; const rq = o.rola ?? clamp(p.om * p.v * .35, -.45, .45); p.rol += (rq - p.rol) * (1 - Math.exp(-dt * 5));
    const ct = Math.cos(p.th); p.V.set(Math.sin(p.psi) * ct * p.v, Math.sin(p.th) * p.v, -Math.cos(p.psi) * ct * p.v); if (o.y !== undefined) p.V.y = clamp((o.y - p.P.y) * 7, -.6, .6); p.P.addScaledVector(p.V, dt);
    p.TH[0] = p.psi; p.PT[0] = p.th; p.RO[0] = p.rol; const kv = 1 - Math.exp(-Math.max(p.v, .5 * C) / (DS * C) * dt), mx = .13; for (let i = 1; i < NE; i++) { p.TH[i] += ang(p.TH[i - 1] - p.TH[i]) * kv; p.TH[i] = p.TH[i - 1] + clamp(ang(p.TH[i] - p.TH[i - 1]), -mx, mx); p.PT[i] += (p.PT[i - 1] - p.PT[i]) * kv; p.PT[i] = p.PT[i - 1] + clamp(p.PT[i] - p.PT[i - 1], -mx, mx); p.RO[i] += (p.RO[i - 1] - p.RO[i]) * (1 - Math.exp(-dt * 20)); }
    ritmo(JN, p.TL, p.v, RT); const dv = clamp((p.v - (p.v0 ?? p.v)) / Math.max(dt, .001) * .5, 0, 1); p.v0 = p.v; p.fase += 2 * PI * Math.max(.45, RT.f + dv) * dt; p.amp = damp(p.amp, Math.min(1.25, RT.a * clamp(p.v / (.35 * p.TL), .22, 1) + dv * .4), 5, dt); /* peixefis */ p.boca = damp(p.boca, p.bocA, 15, dt); p.guel = p.boca * .012; p.abre = damp(p.abre, clamp(.75 - p.v * .7, .10, .5), 4, dt); coluna(p);
    // peixefis: dois peixes não ocupam o mesmo lugar. Cada um cede metade, sem dar tranco
    { let ex = 0, ez = 0, ey = 0, mx = 0; for (const g of TODOS) { if (g === p || !g.vivo) continue; const r = (p.C + g.C) * .75; if (Math.abs(g.X[7].x - p.X[7].x) > r || Math.abs(g.X[7].z - p.X[7].z) > r) continue; for (let a = 1; a < 14; a += 4) for (let b = 1; b < 14; b += 4) { const u = p.X[a], v = g.X[b], dy = u.y - v.y, hh = dy > 0 ? g.alt[b] * g.C - p.bax[a] * p.C : p.alt[a] * p.C - g.bax[b] * g.C, k = 1 - (dy / (hh + .001)) ** 2; if (k <= 0) continue; const x = u.x - v.x, z = u.z - v.z, d = Math.hypot(x, z), m = (p.gros[a] * p.C + g.gros[b] * g.C) * Math.sqrt(k) + .012, f = m - d; if (f > mx) { mx = f; const q = d > .004 ? 1 / d : 0; ex = q ? x * q : Math.cos(p.i); ez = q ? z * q : Math.sin(p.i); ey = Math.abs(dy) > .02 ? Math.sign(dy) : p.i < g.i ? 1 : -1; } } }
      if (mx > 0) { const q = Math.min(mx * .55, 1.3 * dt); p.P.x += ex * q; p.P.z += ez * q; if (o.y === undefined) p.P.y = Math.min(p.P.y + ey * q * .8, Math.max(p.P.y, -.3)); coluna(p); } }
    if (o.teto !== undefined) { let e = O.dorso(p, 1) - o.teto - .012; for (let i = 2; i < NE; i++) e = Math.max(e, O.dorso(p, i) - o.teto); if (e > 0) { p.P.y -= e; coluna(p); } } // vídeo real de ração em tanque: o corpo fica debaixo da água, só a boca abre na superfície
  };
  const coluna = p => { const C = p.C; for (let i = 0; i < NE; i++) { const s = i * DS, g = 2 * PI / JN.onda * s - p.fase, B = Math.atan(ondaN(i, p.fase) * p.amp); // peixefis
    const cp = Math.cos(p.PT[i]), sp = Math.sin(p.PT[i]), cy = Math.cos(p.TH[i]), sy = Math.sin(p.TH[i]), cr = Math.cos(p.RO[i]), sr = Math.sin(p.RO[i]), cb = Math.cos(B), sb = Math.sin(B); f.set(-cp * sy, -sp, cp * cy); l0.set(-cy, 0, -sy); u0.crossVectors(l0, f); l.copy(l0).multiplyScalar(cr).addScaledVector(u0, sr); u0.copy(f).multiplyScalar(cb).addScaledVector(l, sb); p.La[i].copy(l).multiplyScalar(cb).addScaledVector(f, -sb);
    if (!i) p.X[0].copy(p.P); else p.X[i].copy(p.X[i - 1]).addScaledVector(u0, DS * C); const o = (p.i * NE * 2 + i * 2) * 4; dados[o] = p.X[i].x; dados[o + 1] = p.X[i].y; dados[o + 2] = p.X[i].z; dados[o + 4] = p.La[i].x; dados[o + 5] = p.La[i].y; dados[o + 6] = p.La[i].z; dados[o + 7] = -Math.sin(g + .6) * .05 * p.amp; } };
  O.dorso = (p, i) => p.X[i].y + topo[i] * p.C * Math.cos(p.RO[i]); // altura do dorso naquele ponto
  const fru = new THREE.Frustum(), mPV = new THREE.Matrix4(), bola = new THREE.Sphere(new THREE.Vector3(), 1.5);
  /** peixe todo debaixo d'água só é desenhado se cabe na tela e está a menos de 11 m (mais longe a água turva já o escondeu) */
  const fora = p => { bola.center.copy(p.X[8]); return !fru.intersectsSphere(bola); }, some = (p, c) => fora(p) || c.position.distanceToSquared(bola.center) * Math.min(1, (c.fov / 38) ** 2) > 121;
  O.mostra = cam => { let n = 0, nb = 0; nr = 0; if (cam) fru.setFromProjectionMatrix(mPV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const bota = (p, F1, G1, k) => { F1.setXYZW(k, p.i, p.C, p.boca, p.guel); const rem = JN.peit * .3 * clamp(1 - p.v / (.9 * p.TL)), fr = p.fase * .9; /* peixefis: devagar, rema com as peitorais */ G1.setXYZW(k, Math.max(.03, p.abre + p.om * .08 + rem * Math.sin(fr)), Math.max(.03, p.abre - p.om * .08 + rem * Math.sin(fr + 2.7)), Math.sin(p.fase * .5) * .12, .15 + p.abre * .3); }; for (const p of L) p.alto = p.vivo ? Math.max(O.dorso(p, 1), O.dorso(p, 4), O.dorso(p, 8), O.dorso(p, 13)) : -9;
    for (const p of L) if (p.alto > .005 && !(cam && fora(p))) { bota(p, iF, iG, n++); nr++; } for (const p of L) if (p.vivo && p.alto <= .005 && O.dorso(p, 4) > -.75) { p.raso = p.alto > (p.raso ? -.07 : -.045) || p.boca > .12; /* perto da flor da água ou de boca aberta: malha e pele inteiras */ if (p.raso) { if (!cam || !fora(p)) bota(p, iF, iG, n++); } else if (!cam || !some(p, cam)) bota(p, iF2, iG2, nb++); }
    g1.instanceCount = n; g3.instanceCount = nb; peixes.visible = n > 0; baixos.visible = nb > 0; refl.visible = nr > 0 && espelho > 0; if (n) iF.needsUpdate = iG.needsUpdate = true; if (nb) iF2.needsUpdate = iG2.needsUpdate = true; if (n + nb) tEs.needsUpdate = true; O.naTela = n + nb; };
  return O;
}
