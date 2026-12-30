// Beira do lago: terra molhada, cascalho, pedras, tocos, raízes, galhos, capim alto, taboa, aguapé, folhas caídas, pegadas e escuma.
// Poucas malhas, quase tudo em cópias; a luz vem do mesmo mapa calculado do chão (perto.luzChao). A altura do chão e a colisão
// não mudam: só entram em perto.obstaculos os tocos, as raízes e as pedras grandes.
import * as THREE from './three.module.js';
import * as GL from './glob.js';
import { bin } from './pacote.js';
import { abre } from './perto.js';
import { altura, margem as beira, trilha } from './terreno.js';
import { REPRESA, arq, CERCA, SUPORTE, BEIRA } from './lago.js'; import { ALTO } from './alto_represa.js'; // lago2: o que muda de um lago para o outro está em BEIRA
const { G, fx, rnd, clamp, sstep } = GL, v3 = (a, b, c) => new THREE.Vector3(a, b, c), TAU = Math.PI * 2, CEN = [.9, -.3], LX = 2, LZ = -29;

// ---------- pedaços de programa comuns ----------
// com a luz nova (rajada de vento, sombra do sol baixo, luz do céu debaixo das copas) usa o que ela dá; sem ela, o equivalente daqui
const NOVA = typeof GL.RAJ === 'string';
const MAPA = 'uniform sampler2D tSol,tAmb;vec2 mgUV(vec2 xz){float z=xz.y>15.3?30.6-xz.y:xz.y;return vec2((xz.x+24.)/48.,(z+9.)/25.);}\n';
const PONTE = NOVA ? 'float mgSolV(vec3 w,float v){return v;}vec3 mgAmb(vec3 a){return ambi(a);}float mgBaixo(){return uSolV;}\n' // com o sol baixo a própria imagem tSol já traz a sombra
  : 'float mgSolV(vec3 w,float v){return v;}vec3 mgAmb(vec3 a){return a;}float mgBaixo(){return 0.;}\n';
// um vento só: a rajada atravessa o lugar como onda, e tudo dobra com ela
const VENTO = (NOVA ? 'float mgRaj(vec2 p){return rajada(p);}vec3 mgTom(vec2 p){return tomLugar(p);}'
  : 'float mgRaj(vec2 p){vec2 q=p*.017-vec2(.066,.028)*uT;float a=sin(q.x*6.283+1.7*sin(q.y*4.1+.6))*.5+.5,b=sin((p.y*.043-.052*uT)*5.+2.*sin(p.x*.05-uT*.118))*.5+.5;return smoothstep(.34,.70,a*.7+b*.3);}vec3 mgTom(vec2 p){return vec3(1.);}') + `
float mgVento(vec2 p){float rj=mgRaj(p);return ((sin(uT*1.55+p.x*.42+p.y*.31)*.5+.3*sin(uT*3.1+p.x*1.3-p.y*.9))*(.45+.8*rj)+1.5*rj)*uVento;}
`;
// luz calculada num ponto (w) de uma coisa com o pé em (pe): sol de 0 a 1 e céu. Fora do mapa vale céu aberto
const LUZV = MAPA + PONTE + `uniform vec3 uSol;
void mgLuz(vec3 w,vec3 pe,out float so,out vec3 am){if(pe.z<-8.8||abs(pe.x)>23.8){so=1.;am=vec3(1.03,1.19,1.75);}
else{vec2 lx=w.xz-uSol.xz*(max(w.y-pe.y,0.)/max(uSol.y,.25));float v=textureLod(tSol,mgUV(lx),1.5).r;so=v*v;vec3 a=textureLod(tAmb,mgUV(pe.xz),0.).rgb;am=a*a*4.;}
so=mgSolV(w,so);am=mgAmb(am);}
`;
const MOLHA = /molhaBeira/.test(GL.RAJ || '') ? 'wt=max(wt,molhaBeira(vGW));' : ''; // a linha molhada do chão novo, quando ele existe: pedra e chão escurecem na mesma altura
const SEG = 'vec3 mgN(vec3 v){float l=dot(v,v);return l>1e-12?v*inversesqrt(l):vec3(0.,1.,0.);}\n';
// material sem luz própria, ligado ao mundo (névoa, água por cima do que está submerso)
const mat = (op, un, vsP, vs, fsP, fs, chave, fim) => fx(new THREE.MeshBasicMaterial(op), s => {
  Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vsP).replace('#include <begin_vertex>', vs);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SEG + fsP).replace('#include <map_fragment>', fs); if (fim) s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', '#include <tonemapping_fragment>\n' + fim);
}, chave);
const u8 = (g, n, a, k, norm = true) => g.setAttribute(n, new THREE.BufferAttribute(a, k, norm)), iu8 = (g, n, a, k) => g.setAttribute(n, new THREE.InstancedBufferAttribute(a, k, true));
const b255 = x => clamp(Math.round(x * 255), 0, 255);

// as pedras vêm com faces chapadas e abertas em pedaços: junta os cantos iguais e alisa a luz. Para as de perto do píer faz outra (fina0 a fina5), fechada e roliça:
// uma bola de 320 faces encolhida até encostar na pedra antiga, com o relevo suavizado. A cor é um ponto médio da foto da pedra; o desenho miúdo vem da textura repetida
const CORP = [[316, 1491], [24930, 13097], [4092, 15013], [22823, 20430], [28049, 17527], [26991, 4552]];
export function arredonda(D, pc) {
  const P = [...D.p], N = [...D.n], U = [...D.u], I = [...D.i];
  for (const nome of Object.keys(pc)) { if (!/^(pedra|seixo)/.test(nome)) continue; const p = pc[nome], [v0, nv] = p.v, soma = new Map(), ch = k => D.p[k * 3] + ',' + D.p[k * 3 + 1] + ',' + D.p[k * 3 + 2], pos = k => [D.p[k * 3], D.p[k * 3 + 1], D.p[k * 3 + 2]], T = [];
    for (let t = 0; t < p.i[1]; t += 3) { const q = [0, 1, 2].map(j => D.i[p.i[0] + t + j] + v0), [a, b, c] = q.map(pos), e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1, m = [0, 1, 2].map(i => D.n[q[0] * 3 + i] + D.n[q[1] * 3 + i] + D.n[q[2] * 3 + i]), s = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? -1 : 1; T.push(q); for (const k of q) { const o = soma.get(ch(k)) || [0, 0, 0]; for (let i = 0; i < 3; i++) o[i] += s * n[i] / Math.sqrt(l); soma.set(ch(k), o); } }
    const nr = k => { const o = soma.get(ch(k)) || [0, 1, 0], l = Math.hypot(...o) || 1; return o.map(v => v / l); }; for (let k = v0; k < v0 + nv; k++) nr(k).forEach((v, i) => { D.n[k * 3 + i] = N[k * 3 + i] = Math.round(v * 127); });
    if (nome[0] !== 'p') continue; const V = T.flat().map(pos), cx = [0, 1, 2].map(i => { const a = Math.min(...V.map(x => x[i])), b = Math.max(...V.map(x => x[i])); return [(a + b) / 2, (b - a) / 2 || 1]; }), F = T.map(q => q.map(k => pos(k).map((v, i) => (v - cx[i][0]) / cx[i][1])));
    const bola = new THREE.IcosahedronGeometry(1, 3).attributes.position, id = [], X = [], mp = new Map(); for (let k = 0; k < bola.count; k++) { const x = [bola.getX(k), bola.getY(k), bola.getZ(k)], h = x.map(v => Math.round(v * 1e3)).join(); if (!mp.has(h)) { mp.set(h, X.length); X.push(x); } id.push(mp.get(h)); }
    // até onde vai a pedra em cada rumo (0 = buraco da malha antiga: vale a média dos vizinhos)
    const raio = X.map(d => { let m = 0; for (const [a, b, c] of F) { const e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i]), h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], de = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(de) < 1e-7) continue; const u = -(a[0] * h[0] + a[1] * h[1] + a[2] * h[2]) / de, q = [-a[1] * e[2] + a[2] * e[1], -a[2] * e[0] + a[0] * e[2], -a[0] * e[1] + a[1] * e[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / de, t = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / de; if (u > -.02 && v > -.02 && u + v < 1.02 && t > m) m = t; } return m; });
    const viz = X.map(() => new Set()); for (let t = 0; t < id.length; t += 3) for (let n = 0; n < 3; n++) { viz[id[t + n]].add(id[t + (n + 1) % 3]); viz[id[t + n]].add(id[t + (n + 2) % 3]); }
    let Q = raio; for (let n = 0; n < 9; n++) Q = Q.map((r, k) => { let s = 0, c = 0; for (const v of viz[k]) if (Q[v] > .05) { s += Q[v]; c++; } return !c ? r : r < .05 ? s / c : n < 6 ? r : r + (s / c - r) * .5; }); Q = Q.map(r => clamp(r || .8, .45, 1.35));
    let Y = X.map((d, k) => d.map((v, i) => v * Q[k] * cx[i][1])); const c1 = [0, 1, 2].map(i => { const a = Math.min(...Y.map(x => x[i])), b = Math.max(...Y.map(x => x[i])); return [(a + b) / 2, (b - a) / 2]; }); Y = Y.map(x => x.map((v, i) => cx[i][0] + (v - c1[i][0]) * cx[i][1] / c1[i][1]));
    const M = Y.map(() => [0, 0, 0]), ini = P.length / 3, ii = I.length; for (let t = 0; t < id.length; t += 3) { const [a, b, c] = [0, 1, 2].map(n => Y[id[t + n]]), e = b.map((v, i) => v - a[i]), f = c.map((v, i) => v - a[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (let q = 0; q < 3; q++) { I.push(id[t + q]); for (let i = 0; i < 3; i++) M[id[t + q]][i] += n[i]; } }
    Y.forEach((x, k) => { const l = Math.hypot(...M[k]) || 1; P.push(...x.map(v => clamp(Math.round(v), -32767, 32767))); N.push(...M[k].map(v => Math.round(v / l * 127))); U.push(...CORP[+nome.slice(5)]); });
    pc['fina' + nome.slice(5)] = { n: 'fina' + nome.slice(5), v: [ini, P.length / 3 - ini], i: [ii, I.length - ii], t: p.t, e: p.e }; }
  D.p = Int32Array.from(P); D.n = Int8Array.from(N); D.u = Uint16Array.from(U, v => clamp(v, 0, 65535)); D.i = Uint32Array.from(I);
}

export async function criarMargem({ renderer, scene, perto, estrutura, miudeza, cam, Q = {} }) {
  const t0 = performance.now(), aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy()), tl = new THREE.TextureLoader();
  const tex = (u, rep) => tl.loadAsync(u).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = aniso; return t; });
  const [dC, dM, tCor, tPed, tFol, tTer] = await Promise.all([bin(arq('dados/perto_chao.json')).then(abre), bin('dados/margem_malha.json').then(abre), tex('img/margem_cor.webp'), tex('img/margem_pedr.webp', true), tex('img/margem_folh.webp', true), tex(arq('img/perto_ter1.webp'), true)]);
  const L = perto.luzChao, grupo = new THREE.Group(); grupo.name = 'margem'; grupo.matrixAutoUpdate = false; scene.add(grupo);
  const R = rnd(7411), ra = (a, b) => a + (b - a) * R(), dentro = (x, z) => x > -24 && x < 24 && z > -9 && z < 16, alt = (x, z) => dentro(x, z) ? perto.terreno(x, z) : altura(x, z);
  const cp = v3(), qual = c => { cp.setFromMatrixPosition(c.matrixWorld); return cp.y < 0 ? perto.qualidade * .4 : perto.qualidade; };
  const poe = (m, nome, camada = 1, sombra = false) => { m.name = nome; m.matrixAutoUpdate = false; m.layers.set(camada); if (sombra) perto.grupo.add(m); else { m.userData.semSombra = true; grupo.add(m); } return m; };
  // ---------- desenho por seleção: cada tipo de coisa sai num desenho só ----------
  // os pedaços (lotes) ficam guardados à parte; quando a câmera anda ou vira, os lotes que aparecem são copiados, já raleados pela distância, para uma malha só
  const SEL = { lista: [], p: v3(1e9, 0, 0), d: v3(0, 0, 1), q: -1, pj: 0, fr: new THREE.Frustum(), m4: new THREE.Matrix4(), mi: new THREE.Matrix4(), es: new THREE.Sphere(), n: 0 };
  const selIdx = (malha, mestre, lotes) => { const at = new THREE.BufferAttribute(new mestre.constructor(mestre.length), 1); at.setUsage(THREE.DynamicDrawUsage); malha.geometry.setIndex(at); malha.frustumCulled = false; malha.userData.lotes = lotes.length;
    SEL.lista.push(() => { let o = 0; for (const l of lotes) { if (l.max && Math.hypot(SEL.p.x - l.c.x, SEL.p.z - l.c.z) - l.r > l.max) continue; SEL.es.center.copy(l.c); SEL.es.radius = l.r + 1.2 + .11 * SEL.p.distanceTo(l.c); if (!SEL.fr.intersectsSphere(SEL.es)) continue; at.array.set(mestre.subarray(l.ini, l.ini + l.n), o); o += l.n; }
      malha.geometry.setDrawRange(0, o); malha.visible = o > 0; if (o) { at.clearUpdateRanges(); at.addUpdateRange(0, o); at.needsUpdate = true; } }); };
  const selInst = (malha, campos, lotes, cabe, escolhe) => { const g = malha.geometry, at = campos.map(([n, k, T]) => { const a = new THREE.InstancedBufferAttribute(new T(Math.max(cabe, 1) * k), k, T !== Float32Array); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return [n, k, a]; }); g.instanceCount = 0; malha.frustumCulled = false; malha.userData.lotes = lotes.length;
    // quantas cópias de cada lote: a mesma conta do programa de vídeo (K / distância), com folga de 0,7 m porque a câmera anda meio metro antes de a seleção ser refeita
    SEL.lista.push(() => { let o = 0; const q = Math.min(1, SEL.q); for (const l of lotes) { const d = Math.max(0, Math.hypot(SEL.p.x - l.c.x, SEL.p.z - l.c.z) - l.r); if (d > l.K * 6.5 || !escolhe(l, d)) continue; if (!l.semRecorte) { SEL.es.center.copy(l.c); SEL.es.radius = l.re + 1.2 + .11 * SEL.p.distanceTo(l.c); if (!SEL.fr.intersectsSphere(SEL.es)) continue; }
        const m = Math.min(l.n, cabe - o, Math.max(1, Math.ceil(l.n * clamp(l.K / (Math.max(0, d - .7) + .8), .1, 1) * q))); if (m <= 0) break; for (const [n, k, a] of at) a.array.set(l.v[n].subarray(0, m * k), o * k); o += m; }
      g.instanceCount = o; malha.visible = o > 0; if (o) for (const [, k, a] of at) { a.clearUpdateRanges(); a.addUpdateRange(0, o * k); a.needsUpdate = true; } }); };
  // refaz a seleção só quando a câmera andou meio metro, virou uns 5 graus, mudou a lente ou mudou a qualidade; a câmera do reflexo (debaixo d'água) usa a do quadro principal
  const seleciona = c => { const e = c.matrixWorld.elements, q = perto.qualidade > 0 ? perto.qualidade : 1, pj = c.projectionMatrix.elements[0] + c.projectionMatrix.elements[5] * 7; if (!(e[13] > 0)) return;
    cp.set(e[12], e[13], e[14]); const dx = -e[8], dy = -e[9], dz = -e[10]; if (q === SEL.q && pj === SEL.pj && cp.distanceToSquared(SEL.p) < .3 && dx * SEL.d.x + dy * SEL.d.y + dz * SEL.d.z > .9952) return;
    SEL.p.copy(cp); SEL.d.set(dx, dy, dz); SEL.q = q; SEL.pj = pj; SEL.fr.setFromProjectionMatrix(SEL.m4.multiplyMatrices(c.projectionMatrix, SEL.mi.copy(c.matrixWorld).invert())); SEL.n++; for (const f of SEL.lista) f(); };
  { const ob = scene.onBeforeRender; scene.onBeforeRender = function (r, s, c, rt) { if (ob) ob.call(this, r, s, c, rt); if (c && c.isPerspectiveCamera) seleciona(c); }; }

  // ---------- lugares ----------
  // pontos de pesca: do assento até a água fica livre de mato alto, pedra grande e planta d'água
  const assentos = (estrutura && estrutura.assentos || []).map(a => ({ x: a.x, z: a.z, dx: Math.sin(a.rumo), dz: -Math.cos(a.rumo), pesca: !!a.vara }));
  const pontos = assentos.filter(a => a.pesca); pontos.push({ x: .9, z: -1.2, dx: 0, dz: -1, pesca: true, pier: true }); if (REPRESA) pontos.push({ x: SUPORTE.x, z: SUPORTE.z + .6, dx: 0, dz: -1, pesca: true }); // lugar do suporte de vara, sem mato na frente
  const cercaA = (x, z) => REPRESA ? Math.max(Math.abs(x - (CERCA[0] + CERCA[1]) / 2) - (CERCA[1] - CERCA[0]) / 2, z - CERCA[2]) + 17.64 : Math.hypot(x - CEN[0], z - CEN[1]); // distância até a cerca, contada como no pesqueiro (cerca em 17,64)
  // distância de lado até a linha de pesca mais próxima (para quem está entre o assento e o lago)
  const corredor = (x, z) => { let m = 99; for (const a of pontos) { const ex = x - a.x, ez = z - a.z, ao = ex * a.dx + ez * a.dz, la = Math.abs(ex * a.dz - ez * a.dx); if (ao > -.9) m = Math.min(m, a.pier ? Math.max(0, la - 1.5) : la); } return m; };
  const frente = (x, z) => { let m = 99; for (const a of assentos) m = Math.min(m, Math.hypot(x - a.x - a.dx * .55, z - a.z - a.dz * .55)); return m; };
  const obst = (x, z, f = 0) => { for (const [ox, oz, r] of perto.obstaculos) if (Math.hypot(x - ox, z - oz) < r + f) return true; return false; };
  const naLaje = (x, z, f) => estrutura && estrutura.naLaje ? estrutura.naLaje(x, z, f) : false, noPier = REPRESA ? (x, z) => x > -.2 && x < 2. && z < 2.4 : (x, z) => x > -.75 && x < 2.55 && z < 2.1;
  const ARV = REPRESA ? BEIRA.folhas : [[-8.4, 4.4, 4.2, 1], [8.8, 7.2, 2.8, .8], [-14.5, -1.4, 2.6, .9], [17.5, 8.5, 3., .7], [13.2, .4, 1.5, .45], [-15.6, 3.2, 1.6, .5]]; // árvores: x, z, raio das folhas no chão, quanto
  // contorno do lago inteiro: pontos da beira com a direção para a terra; juntos perto do pesqueiro, espaçados ao longe
  const beiraP = []; {
    let r = 30, ant = null, ac = 9;
    if (REPRESA) for (let i = 0; i <= 1500; i++) { const x = 62 - i / 1500 * 124; let a = -45, b = 14; while (beira(x, a) > 0 && a < b) a += 3; b = a; while (beira(x, b) < 0 && b < 30) b += 1; a = b - 1; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; beira(x, m) < 0 ? a = m : b = m; } const z = (a + b) / 2;
      if (ant) { ac += Math.hypot(x - ant[0], z - ant[1]); const pe = Math.hypot(x - CEN[0], z - CEN[1]) < 27; if (ac >= (pe ? .42 : 2.4)) { const e = .2, gx = beira(x + e, z) - beira(x - e, z), gz = beira(x, z + e) - beira(x, z - e), l = Math.hypot(gx, gz) || 1; beiraP.push({ x, z, nx: gx / l, nz: gz / l, pe, s: ac }); ac = 0; } }
      ant = [x, z]; } // a beira de cá, da direita para a esquerda
    else
    for (let i = 0; i <= 900; i++) { const a = i / 900 * TAU, c = Math.cos(a), s = Math.sin(a); let r0 = Math.max(8, r - 2.5), r1 = r + 2.5; if (!i) { r0 = 8; r1 = 62; }
      for (let k = 0; k < (i ? 10 : 16); k++) { r = (r0 + r1) / 2; beira(LX + c * r, LZ + s * r) < 0 ? r0 = r : r1 = r; } const x = LX + c * r, z = LZ + s * r;
      if (ant) { ac += Math.hypot(x - ant[0], z - ant[1]); const pe = Math.hypot(x - CEN[0], z - CEN[1]) < 27; if (ac >= (pe ? .42 : 2.4)) { const e = .2, gx = beira(x + e, z) - beira(x - e, z), gz = beira(x, z + e) - beira(x, z - e), l = Math.hypot(gx, gz) || 1; beiraP.push({ x, z, nx: gx / l, nz: gz / l, pe, s: ac }); ac = 0; } }
      ant = [x, z]; }
  }
  const pertoB = beiraP.filter(p => p.pe && dentro(p.x, p.z)), naBeira = (x, d) => { let m = null, q = 9e9; for (const p of pertoB) { const e = Math.abs(p.x - x); if (e < q) { q = e; m = p; } } return [m.x + m.nx * d, m.z + m.nz * d, m]; };
  // cantos sossegados (longe das linhas de pesca): ali ficam taboa, aguapé, pedra grande e escuma
  const sossego = (x, z) => sstep(.9, 2.2, corredor(x, z));

  // ---------- 1. faixa da beira: decalque nas mesmas células do chão ----------
  const tGra = { tPed: { value: tPed }, tFol: { value: tFol }, tTer: { value: tTer }, tSol: L.tSol, tAmb: L.tAmb };
  const fsFaixa = `
vec2 p=vec2(vGW.x,-vGW.z);float y=vGW.y;vec4 r1=texture2D(tNev,p*.083),r2=texture2D(tNev,p*.41+.37);
float lg=step(.5,vF.y);vec2 lu=mgUV(vGW.xz);float v=texture2D(tSol,lu).r;v*=v;vec3 am=texture2D(tAmb,lu).rgb;am*=am*4.;v=mix(mgSolV(vGW,v),1.,lg);am=mix(am,vec3(1.03,1.19,1.75),lg); // a outra margem fica fora do mapa de luz: céu aberto
v*=sombraP(vGW);am=mgAmb(am);vec3 n=mgN(vN),V=mgN(cameraPosition-vGW);float nl=max(dot(n,uSol),0.);
// encharcado rente à água (a linha sobe e desce), úmido mais acima, seco depois
float hm=.03+.10*r1.r+.03*r2.g,mol=1.-smoothstep(hm*.5,hm,y),umi=1.-smoothstep(hm,hm+.07+.17*r1.b,y);
vec3 pd=texture2D(tPed,p*.83).rgb;float lp=dot(pd,vec3(.3,.6,.1));pd=mix(pd,vec3(lp),.5)*vec3(1.75,1.6,1.4)*mix(.7,1.3,r1.g);
float cs=smoothstep(0.,.12,vM.x-clamp(r2.r*.8+.46-lp*1.5,0.,1.));                       // cascalho: as pedrinhas claras aparecem primeiro
vec3 la=vec3(.060,.044,.030)*(.7+.5*r2.b+lp*2.);float cl=smoothstep(.22,.58,vM.y+(r2.g-.5)*.45); // lama pisada
vec3 te=texture2D(tTer,p/2.2).rgb*.92;float ct=smoothstep(.28,.62,vM.z+(r2.a-.5)*.5);    // terra batida
vec3 fo=texture2D(tFol,p*1.1).rgb;float lf=dot(fo,vec3(.3,.6,.1));fo*=vec3(1.22,1.02,.76);
float cf=smoothstep(0.,.14,vM.w-clamp(1.02-lf*8.+(r2.r-.5)*.3,0.,1.));                   // folhas secas no chão
// barro da beira: terra escura e úmida por cima da rampa do barranco, com a borda de cima comida; some no fundo
float hb=.15+.24*r1.r+.10*r2.g,inc=1.-n.y,rp=smoothstep(.022+.03*r2.g,.06+.035*r2.g,inc+(lp-.2)*.05)*(1.-smoothstep(.36+.12*r1.r,.52+.12*r1.r,y));
float cb=max(1.-smoothstep(hb*.6,hb,y),rp)*smoothstep(-.6,-.14,y);vec3 ba=te*mix(vec3(.38,.31,.25),vec3(.66,.58,.48),smoothstep(.08,.4,y)*r2.b)*(.7+.6*r2.b)*mix(.5,1.,smoothstep(-.22,0.,y)); // a rampa inteira é terra, até onde o chão deita
vec3 C=ba*cb;float co=cb;C=C*(1.-ct)+te*ct;co=co*(1.-ct)+ct;C=C*(1.-cl)+la*cl;co=co*(1.-cl)+cl;C=C*(1.-cs)+pd*cs;co=co*(1.-cs)+cs;C=C*(1.-cf)+fo*cf;co=co*(1.-cf)+cf;C/=max(co,.001);C=mix(C,mix(vec3(dot(C,vec3(.3,.5,.2))),C,.55)*.72,lg); // de longe a terra da outra margem é só uma linha escura
float wt=max(max(mol,umi*.5),uMolhado*.7)*(1.-.5*cf);C*=1.-.4*wt;float ru=mix(.92,.46,max(wt,cl*(1.-cf)));
vec3 E=uSolC*v*nl+am*(.72+.28*n.y),hv=mgN(V+uSol);float pw=2./(ru*ru*ru*ru)-2.,fr=.04+.96*pow(max(1.-max(dot(n,V),0.),0.),5.);
vec3 es=uSolC*v*nl*(pw+2.)/25.13*pow(max(dot(n,hv),0.),pw)*(.04+.5*pow(max(1.-max(dot(V,hv),0.),0.),5.))+am*.318*fr*mol*.3*smoothstep(.3,.7,r2.a); // só a linha encharcada espelha o céu, e aos pedaços: terra úmida não vira espelho
diffuseColor.rgb=(C+.010)*E*.3183+es*step(0.,y);
mgC=co*vF.x;mgK=y>0.?1.-vF.x*(.20*umi+.05*mol):1.;mgE=y>0.?am*.318*fr*.22*mol*vF.x:vec3(0.);`;
  const faixaMat = () => { const m = mat({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, tGra,
    'attribute vec4 aM;attribute vec2 aF;varying vec4 vM;varying vec2 vF;varying vec3 vN;', 'vec3 transformed=position;vM=aM;vF=aF;vN=normal;',
    `uniform sampler2D tPed,tFol,tTer;varying vec4 vM;varying vec2 vF;varying vec3 vN;float mgC,mgK;vec3 mgE;\n` + MAPA + PONTE, fsFaixa, 'mgfaixa1',
    'gl_FragColor=vec4(gl_FragColor.rgb*mgC+mgE*(1.-mgC),(1.-mgC)*mgK);'); return m; };
  const tris = { n: 0 };
  // pesos de cada material num ponto: [cascalho, lama, terra batida, folhas] e quanto a faixa vale ali
  const lamaEm = (x, z) => { let m = 0; for (const a of pontos) { if (a.pier) continue; const ex = x - a.x, ez = z - a.z, ao = ex * a.dx + ez * a.dz, la = ex * a.dz - ez * a.dx; if (ao > .2) m = Math.max(m, Math.exp(-la * la / .5)); } return m; };
  const folhaEm = (x, z) => { let m = 0; for (const [ax, az, r, q] of ARV) { const d = Math.hypot(x - ax, z - az) / r; if (d < 1) m = Math.max(m, q * (1 - d * d) * (.55 + .9 * Math.min(1, d * 1.6))); } return m; };
  const ondula = (s, k) => .5 + .5 * Math.sin(s * .9 + k) * Math.sin(s * .37 + k * 2.3 + 1.1) + .25 * Math.sin(s * 2.3 + k * 5.);
  {
    const gx = dC.x, gy = dC.y, nx = gx.length, ny = gy.length, H = dC.h, hh = (i, j) => H[clamp(j, 0, ny - 1) * nx + clamp(i, 0, nx - 1)] / 4000, N = nx * ny, W = new Float32Array(N * 5), tem = new Uint8Array(N);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = gx[i], z = -gy[j], y = hh(i, j), q = j * nx + i; let ca = 0, lm = 0, tb = 0, fo = 0, fa = 0;
      if (z < 2.5 && y < .62 && y > -.62) { const d = beira(x, z); if (d < 1.75 && d > -1.1) {
        fa = sstep(1.75, 1.3, d) * sstep(-1.1, -.7, d); const na = Math.exp(-(((y - .07) / .2) ** 2)), so = sossego(x, z);
        ca = clamp(na * (.42 + .75 * clamp(ondula(x, 0)) * (.45 + .55 * so)) + .25 * sstep(-.05, -.35, y) * so) * fa; const l = lamaEm(x, z); lm = l * sstep(.36, .12, y) * sstep(-.12, .0, y) * fa; tb = l * sstep(.50, .22, y) * sstep(.05, .2, y) * .9 * fa; } }
      const f = frente(x, z); if (f < 1.15 && !naLaje(x, z, .1)) tb = Math.max(tb, sstep(1.15, .5, f) * .8);
      if (!naLaje(x, z, .05) && !noPier(x, z) && y > .04) fo = folhaEm(x, z) * (1 - .6 * tb);
      if (ca + lm + tb + fo + fa > .03) { tem[q] = 1; W.set([ca, lm, tb, fo, fa], q * 5); }
    }
    // um desenho só: as células de perto (em lotes de 6 m escolhidos pela câmera; as submersas, só até 12 m) e a fita da outra margem
    const id = new Map(), P = [], NO = [], M = [], F = [], lotes = new Map(), vert = (i, j) => { const q = j * nx + i; let v = id.get(q); if (v === undefined) { v = id.size; id.set(q, v); const i0 = Math.max(0, i - 1), i1 = Math.min(nx - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(ny - 1, j + 1), a = -(hh(i1, j) - hh(i0, j)) / (gx[i1] - gx[i0]), b = (hh(i, j1) - hh(i, j0)) / (gy[j1] - gy[j0]), n = 1 / Math.hypot(a, 1, b);
        P.push(gx[i], hh(i, j), -gy[j]); NO.push(a * n * 127, n * 127, b * n * 127); M.push(b255(W[q * 5]), b255(W[q * 5 + 1]), b255(W[q * 5 + 2]), b255(W[q * 5 + 3])); F.push(b255(W[q * 5 + 4]), 0); } return v; };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = j * nx + i; if (Math.max(W[q * 5 + 4], W[q * 5 + 9], W[(q + nx) * 5 + 4], W[(q + nx) * 5 + 9]) < .004) continue; const seco = Math.max(hh(i, j), hh(i + 1, j), hh(i + 1, j + 1), hh(i, j + 1)) > 0; // só onde a faixa vale alguma coisa; o chão submerso vai em lotes à parte
      const kc = Math.floor((gx[i] + 24) / 6) * 64 + Math.floor((-gy[j] + 9) / 6), k = seco ? kc : 'b' + kc; let l = lotes.get(k); if (!l) lotes.set(k, l = []); const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1); l.push(a, b, c, a, c, d); }
    // em volta do resto do lago: uma fita estreita com a mesma terra molhada e cascalho (aF.y = 1: luz de céu aberto)
    { const D = [-.25, .05, .35, .8, 1.4]; let antes = false, n = P.length / 3, kl = 0, l = null;
      beiraP.forEach((p, k) => { if (dentro(p.x, p.z) && p.pe) { antes = false; return; } const gr = clamp(ondula(k * 2.4, 3.) * .9);
        D.forEach((d, r) => { const x = p.x + p.nx * d, z = p.z + p.nz * d; P.push(x, altura(x, z) + .03, z); NO.push(-p.nx * 30, 123, -p.nz * 30); M.push(b255(gr * Math.exp(-(((d - .15) / .45) ** 2))), 0, 0, 0); F.push(r < D.length - 1 ? 255 : 0, 255); });
        if (antes) { if (!l || l.length >= 8 * 24) lotes.set('L' + kl++, l = []); for (let r = 0; r < D.length - 1; r++) { const a = n - D.length + r, b = n + r; l.push(a, b, b + 1, a, b + 1, a + 1); } } n += D.length; antes = true; }); }
    const nv = P.length / 3, tudo = [], lts = []; for (const [k, l] of lotes) { const c = v3(); let r = 0; for (const v of l) { c.x += P[v * 3] / l.length; c.y += P[v * 3 + 1] / l.length; c.z += P[v * 3 + 2] / l.length; } for (const v of l) r = Math.max(r, Math.hypot(P[v * 3] - c.x, P[v * 3 + 2] - c.z)); lts.push({ ini: tudo.length, n: l.length, c, r, max: typeof k !== 'string' ? 34 : k[0] === 'b' ? 12 : 0 }); for (const v of l) tudo.push(v); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); u8(g, 'normal', new Int8Array(NO), 3); u8(g, 'aM', new Uint8Array(M), 4); u8(g, 'aF', new Uint8Array(F), 2);
    const m = poe(new THREE.Mesh(g, faixaMat()), 'margem faixa'); m.renderOrder = -25; selIdx(m, new (nv > 65535 ? Uint32Array : Uint16Array)(tudo), lts); // antes da água (-20): o pedaço submerso fica por baixo dela tris.n += tudo.length / 3;
  }

  // ---------- 2. pedras, tocos, raízes e galhos (cor assada de modelos CC0), com a sombra de contato no chão ----------
  const pc = {}; for (const p of dM.cab.pecas) pc[p.n] = p; arredonda(dM, pc); /* pedra roliça: normal contínua e, para as de perto do píer, mais dobras */ const solidos = [], bolhas = [], meus = [];
  const nrm = (x, z) => { const e = .12, a = alt(x - e, z) - alt(x + e, z), b = alt(x, z - e) - alt(x, z + e), l = Math.hypot(a, 2 * e, b); return [a / l, 2 * e / l, b / l]; };
  // tipo 0 = mancha macia debaixo da coisa, 1 = pegada, 2 = sombra que o sol estica (alt = altura da coisa)
  const bolha = (x, z, rx, rz, giro, forca, tipo = 0, al = 0) => { const y = alt(x, z); if (y < .004) return; bolhas.push({ x, y, z, n: nrm(x, z), rx, rz, giro, forca, tipo, al }); };
  const solido = (nome, x, z, Lm, o = {}) => { const fina = nome.startsWith('pedra') && Lm > .45 && Math.abs(x - .9) < 5 && z > -5 && z < 0, p = pc[fina ? nome.replace('pedra', 'fina') : nome], s = Lm / Math.max(p.t[0], p.t[2]), chato = o.chato || 1, ay = p.t[1] * s * chato, ch = alt(x, z), it = { p, x, y: ch - ay * (o.afunda || 0), z, s, ry: o.ry !== undefined ? o.ry : ra(0, TAU), rx: o.rx || 0, rz: o.rz || 0, chato, tom: o.tom || [1, 1, 1], grande: !!o.grande, ay, ch, L: Lm, fora: ay * (1 - (o.afunda || 0)) };
    solidos.push(it); return it; };
  const tomP = () => { const k = ra(1.25, 1.9); return [k * ra(.98, 1.06), k * ra(.92, 1.), k * ra(.80, .95)]; }, tomM = () => { const k = ra(1.25, 1.55); return [k * 1.04, k, k * .94]; };
  const PED = [0, 1, 2, 3, 4, 5].map(i => 'pedra' + i), SEI = PED.map(n => n.replace('pedra', 'seixo')), um = a => a[R() * a.length | 0];
  let nSx = 0; // desbaste dos seixos sem mexer no sorteio (as pedras grandes ficam onde já estavam): de cada 5 sorteados ficam 2
  const pedra = (x, z, Lm, grande) => { if (alt(x, z) < -.22 || obst(x, z, Lm * .4 + .05)) return; const it = solido(um(grande ? PED : SEI), x, z, Lm, { afunda: ra(.22, .46), chato: ra(.62, 1.), tom: tomP(), grande, rx: ra(-.25, .25), rz: ra(-.25, .25) });
    if (!grande && nSx++ % 5 > 1) { solidos.pop(); return; }
    bolha(x, z, Lm * .56, Lm * .56, 0, grande ? .5 : .42); if (it.fora > .05) bolha(x, z, Lm * .34, Lm * .34, 0, .5, 2, it.fora); if (grande && it.fora > .07 && it.ch > -.12) meus.push([x, z, Lm * .36, it.y + it.ay]); };
  // seixos por toda a beira de perto; pedra grande só nos cantos sossegados
  for (const p of pertoB) { const so = sossego(p.x, p.z), em = (d, l) => [p.x + p.nx * d - p.nz * l, p.z + p.nz * d + p.nx * l];
    if (so > .08 && R() < .1 + .24 * so) { pedra(...em(ra(-.3, .2), ra(-.2, .2)), ra(.24, .52), true); for (let k = 0, n = 2 + R() * 4 | 0; k < n; k++) pedra(...em(ra(-.35, .5), ra(-.65, .65)), ra(.07, .17)); }
    else if (R() < .24 + .22 * so) pedra(...em(ra(-.25, .42), ra(-.2, .2)), R() < .25 ? ra(.13, .24) : ra(.05, .13)); }
  // dois tocos velhos na margem, entre os pontos de pesca, e um dentro d'água no canto
  for (const [x, d, Lm, ry, af] of REPRESA ? BEIRA.tocos : [[-9.95, .92, .84, 1.2, .1], [10.85, .9, .74, 4.1, .12], [-19.2, -.1, .9, 2.6, .3]]) { if (!REPRESA) { tomM(); continue; } const [sx, sz] = naBeira(x, d), it = solido('toco0', sx, sz, Lm, { afunda: af, ry, tom: tomM(), grande: true });
    bolha(sx, sz, Lm * .62, Lm * .62, 0, .6); bolha(sx, sz, Lm * .36, Lm * .36, 0, .55, 2, it.fora); if (Math.hypot(sx - CEN[0], sz - CEN[1]) < 17.5) meus.push([sx, sz, Lm * .33, it.y + it.ay]); }
  // galhos secos: debaixo das árvores e na linha onde a água larga o que traz
  const galho = (x, z, n) => { if (obst(x, z, .25) || naLaje(x, z, .2) || noPier(x, z) || frente(x, z) < 1.1 || alt(x, z) < .01) return; const Lm = n === 2 ? ra(.8, 1.2) : n ? ra(.5, 1.) : ra(.32, .7), ry = ra(0, TAU); solido('galho' + n, x, z, Lm, { afunda: .12, ry, tom: tomM() }); bolha(x, z, Lm * .5, .07 + Lm * .06, Math.PI / 2 - ry, .42); };
  for (const [ax, az, r] of ARV.slice(0, 4)) for (let k = 0; k < 4; k++) { const a = ra(0, TAU), d = r * Math.sqrt(R()) * .9; galho(ax + Math.cos(a) * d, az + Math.sin(a) * d, k === 0 && r > 3 ? 2 : R() < .5 ? 1 : 0); }
  for (const p of pertoB) if (R() < .1 * sossego(p.x, p.z) + .015) { const d = ra(.15, .7); galho(p.x + p.nx * d, p.z + p.nz * d, R() < .12 ? 2 : R() < .5 ? 1 : 0); }
  // umas pedras na outra margem, para a beira de longe não ser uma linha limpa
  let nLg = 0;
  beiraP.forEach(p => { if (p.pe && dentro(p.x, p.z) || R() > .5) return; const d = ra(-.25, .3), Lm = ra(.3, .8); solido(um(SEI), p.x + p.nx * d, p.z + p.nz * d, Lm, { afunda: ra(.3, .5), chato: ra(.6, .9), tom: tomP(), longe: true }).longe = true; if (nLg++ % 3) solidos.pop(); }); // de cada 3 sorteadas fica 1
  // natureza: pedras grandes com o pé na água, em grupos, nos dois lados do píer e nos cantos sossegados; sorteio próprio, para nada do resto mudar de lugar
  const novas = []; { const R2 = rnd(1187), r2 = (a, b) => a + (b - a) * R2(), solta = (nome, x, z, Lm, af, chato, k) => { if (noPier(x, z) || obst(x, z, Lm * .45 + .05) || novas.some(q => Math.hypot(q[0] - x, q[1] - z) < (q[2] + Lm) * .30)) return; const it = solido(nome, x, z, Lm, { afunda: af, chato, ry: r2(0, TAU), rx: r2(-.2, .2), rz: r2(-.2, .2), tom: [k, k * .95, k * .86], grande: Lm > .3 }); novas.push([x, z, Lm, it]); bolha(x, z, Lm * .56, Lm * .56, 0, .5); };
    const grupo2 = (x, z, f) => { solta('pedra' + (R2() * 6 | 0), x, z, f * r2(.85, 1.25), r2(.30, .42), r2(.6, .85), r2(1., 1.35)); for (let k = 0; k < 2; k++) { const a = r2(0, TAU), d = f * r2(.6, 1.0); solta('pedra' + (R2() * 6 | 0), x + Math.cos(a) * d, z + Math.sin(a) * d * .7, f * r2(.35, .62), r2(.25, .4), r2(.6, .95), r2(1., 1.5)); } for (let k = 0; k < 4; k++) { const a = r2(0, TAU), d = f * r2(.7, 1.4); solta('seixo' + (R2() * 6 | 0), x + Math.cos(a) * d, z + Math.sin(a) * d * .6, f * r2(.12, .26), r2(.2, .4), r2(.6, .95), r2(1.1, 1.7)); } };
    if (!REPRESA) /* lago2: ali fica o caiaque */ grupo2(-2.15, -2.15, .95), grupo2(-3.9, -2.35, .8), grupo2(3.75, -2.2, 1.), grupo2(5.9, -2.3, .75);
    let ult = -99; pertoB.forEach((p, i) => { if (i - ult < 9 || sossego(p.x, p.z) < .7 || Math.abs(p.x - .9) < 6.2 || R2() > .4) return; ult = i; const d = r2(-.35, .05); grupo2(p.x + p.nx * d, p.z + p.nz * d, r2(.65, 1.05)); });
    for (const [x, d, Lm] of [[13.0, .15, 2.1], [-8.7, .1, 1.9]]) { const [a, b] = naBeira(x, d); if (corredor(a, b) > 1.1) solido('raiz0', a, b, Lm, { afunda: .28, ry: r2(0, TAU), tom: [1.15, 1.05, .95], grande: true }); } }
  {
    const mSolido = mat({ side: THREE.DoubleSide }, { tCor: { value: tCor }, tPed: { value: tPed }, tSol: L.tSol, tAmb: L.tAmb }, 'attribute vec4 aV;attribute vec2 aU;varying vec2 vU;varying vec3 vN,vAm,vTom;varying float vSo,vAo;' + LUZV,
      'vec3 transformed=position;vU=aU;vN=normal;vAo=aV.w;vTom=aV.rgb*2.;mgLuz(position,position,vSo,vAm);', 'uniform sampler2D tCor,tPed;varying vec2 vU;varying vec3 vN,vAm,vTom;varying float vSo,vAo;', `
vec3 c=texture2D(tCor,vU).rgb*vTom,n=mgN(vN),V=mgN(cameraPosition-vGW);
// natureza: pedra áspera, em cor de terra, com limo em cima e barro no pé (a imagem da pedra repetida pelos três lados)
{vec3 w=abs(n);w*=w;w/=w.x+w.y+w.z;vec3 q=vGW*1.9;float gr=dot(texture2D(tPed,q.zy,.8).rgb*w.x+texture2D(tPed,q.xz,.8).rgb*w.y+texture2D(tPed,q.xy,.8).rgb*w.z,vec3(.3,.6,.1)),r=texture2D(tNev,vGW.xz*.7+vGW.y*.4).g,l=dot(c,vec3(.3,.6,.1));
vec3 dx=dFdx(vGW),dy=dFdy(vGW),a1=cross(dy,n),a2=cross(n,dx);float de=dot(dx,a1);vec3 gd=(dFdx(gr)*a1+dFdy(gr)*a2)*.085*smoothstep(9.,2.,distance(cameraPosition,vGW));gd*=min(1.,abs(de)*.55/max(length(gd),1e-12));n=mgN(abs(de)*n-sign(de)*gd);
c=mix(c,l*vec3(1.22,1.0,.73),.9)*clamp(.62+gr*2.4,.62,1.5)*(.62+.72*texture2D(tNev,vGW.xz*.9+vGW.y*vec2(.7,1.1)).b);c=mix(c,vec3(.040,.056,.016)*(.8+gr*1.6),smoothstep(.30,.80,vN.y*.75+r*.7-.35)*.6);c=mix(c,vec3(.085,.055,.032)*(.6+gr*2.5),1.-smoothstep(.05,.55,vAo+(r-.5)*.5));}
float so=vSo*sombraP(vGW),wl=.02+.05*texture2D(tNev,vGW.xz*.9).g;
float wt=max(1.-smoothstep(wl,wl+.035,vGW.y),uMolhado*.75);${MOLHA}c*=(1.-.5*wt)*mix(.45,1.,vAo);float nl=max(dot(n,uSol),0.);
vec3 aP=mix(vAm,dot(vAm,vec3(.3,.6,.1))*vec3(1.42,1.02,.58),.95)*1.12; // natureza: na sombra a pedra fica cor de terra, sem o azul do céu
vec3 E=uSolC*so*nl+aP*(.56+.44*n.y)+uSolC*vSo*.05*(1.-.5*n.y);float fr=pow(max(1.-max(dot(n,V),0.),0.),5.); // o chão claro devolve um pouco de luz: de costas para o sol a coisa não fica um vulto preto
vec3 es=wt*step(0.,vGW.y)*(aP*.318*(.04+.96*fr)*.35+uSolC*so*pow(max(dot(n,mgN(V+uSol)),0.),36.)*.055); // o molhado reflete sem azular nem faiscar
diffuseColor.rgb=(c+.006)*E*.3183+es;`, 'mgsolido3');
    // raízes descobertas no pé da árvore da beira, entrando na água: canos tortos com casca
    const rz = { P: [], NO: [], U: [], V: [], I: [] }, RX = REPRESA && meus[0] ? meus.map(o => [Math.abs(o[0] - BEIRA.raiz), o]).sort((a, b) => a[0] - b[0])[0][1] : [-14.4, -1.5], tr = perto.obstaculos.concat(REPRESA ? meus : []).map(o => [Math.hypot(o[0] - RX[0], o[1] - RX[1]), o]).sort((a, b) => a[0] - b[0])[0], [tx, tz, trr] = tr && tr[0] < 1.5 ? tr[1] : [-14.4, -1.5, .3];
    { const { P, NO, U, V, I } = rz; let nv = 0;
      for (let k = 0; k < 10; k++) { let a = -Math.PI / 2 + (k - 4.5) * .36 + ra(-.14, .14), x = tx + Math.cos(a) * trr * .7, z = tz + Math.sin(a) * trr * .7; const comp = ra(1.3, 2.4), N = 11, r0 = ra(.026, .052), fa = ra(0, 6), S = 6; // raiz fina e roliça, rente ao chão: sai de baixo do pé da árvore, desce o barranco torta e entra na água
        for (let i = 0; i <= N; i++) { const s = i / N * comp, rr = r0 * (1 - .8 * i / N), ch = alt(x, z), y = Math.max(ch, -.34) + rr * (.5 + .6 * Math.sin(s * 6 + fa)), dx = Math.cos(a), dz = Math.sin(a);
          for (let j = 0; j < S; j++) { const b = j / S * TAU, cb = Math.cos(b), sb = Math.sin(b), nx = -dz * cb, nz = dx * cb; P.push(x + nx * rr, y + sb * rr, z + nz * rr); NO.push(nx * 127, sb * 127, nz * 127); U.push((.52 + .2 * Math.abs((s * .7 + k * .37) % 2 - 1)) * 65535, (1 - (.53 + .19 * j / S)) * 65535); V.push(205, 185, 160, b255((y + sb * rr - ch) / .07)); }
          if (i) for (let j = 0; j < S; j++) { const a0 = nv + (i - 1) * S + j, a1 = nv + (i - 1) * S + (j + 1) % S; I.push(a0, a0 + S, a1, a1, a0 + S, a1 + S); }
          a += ra(-.3, .3); x += Math.cos(a) * comp / N; z += Math.sin(a) * comp / N; }
        nv += (N + 1) * S; }
      bolha(tx, tz - .55, 1.3, .95, 0, .4); }
    // tudo o que é sólido (pedras, seixos, tocos, galhos, raízes) numa malha só, em lotes de 8 m escolhidos pela câmera
    { const lotes = new Map(); let nL = 0, nv = rz.P.length / 3, ni = rz.I.length; for (const it of solidos) { const ch = it.longe ? 'L' + (nL++ >> 3) : (it.grande ? 'g' : 'p') + Math.floor((it.x + 24) / 8) + ',' + Math.floor((it.z + 9) / 8); let l = lotes.get(ch); if (!l) lotes.set(ch, l = []); l.push(it); nv += it.p.v[1]; ni += it.p.i[1]; }
      const P = new Float32Array(nv * 3), NO = new Int8Array(nv * 3), U = new Uint16Array(nv * 2), V = new Uint8Array(nv * 4), I = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), a = v3(), b = v3(), lts = []; let vo = 0, io = 0;
      for (const [ch, lista] of lotes) { const ini = io, c = v3(); let r = 0;
      for (const it of lista) { const { p } = it, k = p.e / 32767 * it.s; m4.compose(v3(it.x, it.y, it.z), q.setFromEuler(e.set(it.rx, it.ry, it.rz, 'YXZ')), v3(k, k * it.chato, k));
        for (let i = 0; i < p.v[1]; i++) { const j = (p.v[0] + i) * 3, o = (vo + i) * 3; a.set(dM.p[j], dM.p[j + 1], dM.p[j + 2]).applyMatrix4(m4); P[o] = a.x; P[o + 1] = a.y; P[o + 2] = a.z; b.set(dM.n[j], dM.n[j + 1] / it.chato, dM.n[j + 2]).applyQuaternion(q).normalize(); NO[o] = b.x * 127; NO[o + 1] = b.y * 127; NO[o + 2] = b.z * 127;
          U[(vo + i) * 2] = dM.u[(p.v[0] + i) * 2]; U[(vo + i) * 2 + 1] = 65535 - dM.u[(p.v[0] + i) * 2 + 1]; const h = it.longe ? clamp((a.y - it.ch) / (it.ay * .7 + .02)) : clamp((a.y - alt(a.x, a.z)) / (it.ay * .7 + .02)); V.set([b255(it.tom[0] * .5), b255(it.tom[1] * .5), b255(it.tom[2] * .5), b255(a.y < 0 ? 1 : h)], (vo + i) * 4); }
        for (let i = 0; i < p.i[1]; i++) I[io + i] = dM.i[p.i[0] + i] + vo; vo += p.v[1]; io += p.i[1]; }
        for (const it of lista) { c.x += it.x / lista.length; c.y += (it.y + it.ay * .5) / lista.length; c.z += it.z / lista.length; } for (const it of lista) r = Math.max(r, Math.hypot(it.x - c.x, it.z - c.z) + it.L * .7); lts.push({ ini, n: io - ini, c, r, max: ch[0] === 'L' ? 0 : ch[0] === 'p' ? 13 : 30 }); } // seixo e galho miúdo só até 13 m; pedra grande e toco até 30 m
      P.set(rz.P, vo * 3); NO.set(rz.NO, vo * 3); U.set(rz.U, vo * 2); V.set(rz.V, vo * 4); for (let i = 0; i < rz.I.length; i++) I[io + i] = rz.I[i] + vo; lts.push({ ini: io, n: rz.I.length, c: v3(tx, 0, tz - .7), r: 2.8, max: 30 });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); u8(g, 'normal', NO, 3); u8(g, 'aU', U, 2); u8(g, 'aV', V, 4); const m = poe(new THREE.Mesh(g, mSolido), 'margem pedras'); selIdx(m, I, lts); tris.n += I.length / 3;
      { const gs = new THREE.BufferGeometry(); for (const k in g.attributes) gs.setAttribute(k, g.attributes[k]); gs.setIndex(new THREE.BufferAttribute(I, 1)); const o = new THREE.Mesh(gs, mSolido); o.frustumCulled = false; perto.pedrasBeira = () => o; } } // luz: todas as pedras, para a sombra do sol baixo (sol.js)
  }
  for (const c of meus) perto.obstaculos.push(c);
  for (const [x, z, Lm, it] of novas) if (Lm > .5 && it.ch > -.12) perto.obstaculos.push([x, z, Lm * .36, it.y + it.ay]); // natureza
  // sombra de contato e sombra do sol das miudezas (isopor, balde, potes, lata), se ela veio
  for (const s of (miudeza && miudeza.sombras) || []) { bolha(s[0], s[1], s[2], s[3], s[4], s[5]); if (s[6] > .05) bolha(s[0], s[1], s[2] * .62, s[3] * .62, 0, .5, 2, s[6]); }
  // pegadas na lama, do assento até a água
  for (const a of pontos) { if (a.pier) continue; for (let k = 0, n = 6 + R() * 4 | 0; k < n; k++) { const ao = ra(.36, 1.8), la = ra(-.5, .5), x = a.x + a.dx * ao - a.dz * la, z = a.z + a.dz * ao + a.dx * la; if (beira(x, z) < .2 || obst(x, z, .05)) continue; const g = Math.atan2(a.dx, -a.dz) + ra(-.6, .6) + (R() < .3 ? Math.PI : 0); bolha(x, z, .056, .148, g, ra(.26, .44), 1); } }
  if (bolhas.length) {
    const n = bolhas.length, iP = new Float32Array(n * 3), iN = new Int8Array(n * 3), iS = new Float32Array(n * 4), iT = new Float32Array(n * 2); bolhas.forEach((b, i) => { iP.set([b.x, b.y, b.z], i * 3); iN.set(b.n.map(v => v * 127), i * 3); iS.set([b.rx, b.rz, b.giro, b.forca], i * 4); iT.set([b.tipo, b.al], i * 2); });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new THREE.InstancedBufferAttribute(iP, 3)); iu8(g, 'iN', iN, 3); g.setAttribute('iS', new THREE.InstancedBufferAttribute(iS, 4)); g.setAttribute('iT', new THREE.InstancedBufferAttribute(iT, 2)); g.instanceCount = n;
    const m = poe(new THREE.Mesh(g, mat({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, { tSol: L.tSol, tAmb: L.tAmb, uSolC: G.uSolC },
      'attribute vec3 iP,iN;attribute vec4 iS;attribute vec2 iT;uniform vec3 uSolC;varying vec2 vU;varying vec2 vK;' + MAPA + PONTE + 'uniform vec3 uSol;', `
vec3 n=normalize(iN),e=vec3(cos(iS.z),0.,sin(iS.z)),a=normalize(e-n*dot(n,e)),b=cross(n,a),o=iP;vec2 r=iS.xy;float f=iS.w;
if(iT.x>1.5){vec2 d=-uSol.xz/max(length(uSol.xz),1e-4);float len=min(iT.y*length(uSol.xz)/max(uSol.y,.2),iS.x*3.5);e=vec3(d.x,0.,d.y);a=normalize(e-n*dot(n,e));b=cross(n,a);o+=a*(len*.5+r.x*.25);r.x+=len*.5;
float v=textureLod(tSol,mgUV(iP.xz),1.).r;f*=v*v*clamp(dot(uSolC,vec3(.037)),0.,1.)*(1.-mgBaixo());}
vU=position.xy;vK=vec2(f,iT.x);vec3 transformed=o+a*position.x*r.x+b*position.y*r.y+n*.012;`, 'varying vec2 vU;varying vec2 vK;float mgK;', `
float a;if(vK.y>.5&&vK.y<1.5){float so=1.-smoothstep(.72,1.,length((vU-vec2(0.,.30))/vec2(.66,.68))),sa=1.-smoothstep(.68,1.,length((vU-vec2(0.,-.66))/vec2(.52,.32)));a=max(so,sa)*(.70+.30*step(.5,fract(vU.y*4.5+.2)));}
else{a=1.-smoothstep(.22,1.,length(vU));a*=a;}mgK=1.-vK.x*a;`, 'mgbolha', 'gl_FragColor=vec4(0.,0.,0.,mgK);')), 'margem contato'); m.frustumCulled = false; m.renderOrder = -3; tris.n += n * 2; m.onBeforeRender = (r, s, c) => { if (c && c.isPerspectiveCamera) seleciona(c); };
  }

  // ---------- 3. lâminas (capim alto, pendão, folha e espiga de taboa) e cartões (aguapé, folhas caídas) ----------
  // cada classe vira lotes de 8 m: perto mostra tudo, longe mostra menos e maiores, sem pulo (cada cópia encolhe antes de sair)
  const classes = {}, cls = n => classes[n] || (classes[n] = []);
  const lamina = (c, x, y, z, H, W, rumo, deita, flex, tipo, cor, seca) => cls(c).push([x, y, z, b255(H / 3), b255(W / .04), b255((rumo / TAU % 1 + 1) % 1), b255(deita / 1.2), R() * 255 | 0, b255(flex), 0, b255((tipo + (c === 'taboa' ? 4 : 0)) / 7), b255(Math.sqrt(cor[0])), b255(Math.sqrt(cor[1])), b255(Math.sqrt(cor[2])), b255(seca)]);
  const cartao = (c, x, y, z, w, h, rumo, deita, tipo, v) => cls(c).push([x, y, z, b255(w / .4), b255(h / .5), b255((rumo / TAU % 1 + 1) % 1), b255(deita / Math.PI), b255(v), b255(tipo / 4), 0, R() * 255 | 0]);
  const mis = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), verde = () => mis([.075, .115, .020], [.135, .165, .036], R()), palha = () => mis([.20, .165, .065], [.31, .26, .115], R()), verdeT = () => mis([.060, .105, .028], [.105, .155, .042], R());
  const tufo = (x, z, forca = 1, raso = false) => { const y = alt(x, z); if (y < (raso ? -.2 : .02)) return; const n = 5 + R() * 8 * forca | 0, Hm = ra(.42, .95) * (.65 + .35 * forca), seco = R() < .2, rcc = cercaA(x, z), teto = rcc > 17.3 && rcc < 17.9 ? .95 : 9; // junto da cerca do fundo nada passa de 1 m
    for (let k = 0; k < n; k++) { const a = ra(0, TAU), r = ra(0, .09), s = seco || R() < .14; lamina('capim', x + Math.cos(a) * r, y - .01, z + Math.sin(a) * r, Math.min(teto, Hm * ra(.5, 1.05)), s ? ra(.003, .0055) : ra(.004, .0075), a + ra(-.5, .5), ra(.04, .45), ra(.4, .7), 0, s ? palha() : verde(), s ? 1 : ra(0, .5)); }
    if (R() < .3 * forca) for (let k = 0, m = 1 + R() * 2.4 | 0; k < m; k++) lamina('capim', x + ra(-.05, .05), y - .01, z + ra(-.05, .05), Math.min(teto, 2.2, Hm * ra(1.2, 1.65)), ra(.0035, .005), ra(0, TAU), ra(.03, .2), ra(.45, .7), 2, [.19, .20, .075], R()); };
  const podeMato = (x, z, folga = .12) => !obst(x, z, folga) && !naLaje(x, z, .15) && !noPier(x, z) && frente(x, z) > 1.2 && corredor(x, z) > .78 && trilha(x, z) < .45, raioC = cercaA;
  // na beira, entre um ponto de pesca e outro
  for (const p of pertoB) for (let k = 0; k < 4; k++) { const d = ra(.28, 1.75), l = ra(-.25, .25), x = p.x + p.nx * d - p.nz * l, z = p.z + p.nz * d + p.nx * l, so = sossego(x, z), rc = raioC(x, z); if (R() < .16 + .5 * so && podeMato(x, z) && !(rc > 17.15 && rc < 17.5)) tufo(x, z, .6 + .4 * so); }
  // touceiras baixas com o pé na água quebram a linha da beira
  for (const p of pertoB) { const so = sossego(p.x, p.z); for (let k = 0; k < 2; k++) if (R() < .3 + .4 * so) { const d = ra(-.2, .14), l = ra(-.2, .2), x = p.x + p.nx * d - p.nz * l, z = p.z + p.nz * d + p.nx * l; if (!obst(x, z, .1) && !noPier(x, z)) tufo(x, z, so > .5 ? .7 : .3, true); } }
  // no pé de poste, de banco e de árvore: onde a roçadeira não chega
  for (const [ox, oz, r] of perto.obstaculos.slice()) { if (meus.some(m => m[0] === ox && m[1] === oz)) continue; const poste = r <= .16; for (let k = 0, n = poste ? 5 : 3; k < n; k++) { const a = ra(0, TAU), d = r + ra(.05, poste ? .28 : .22), x = ox + Math.cos(a) * d, z = oz + Math.sin(a) * d; if (!naLaje(x, z, .1) && !noPier(x, z) && frente(x, z) > .75 && corredor(x, z) > .5 && beira(x, z) > .3) tufo(x, z, poste ? .55 : .4); } }
  for (const m of meus) for (let k = 0; k < 4; k++) { const a = ra(0, TAU), d = m[2] + ra(.05, .3), x = m[0] + Math.cos(a) * d, z = m[1] + Math.sin(a) * d; if (beira(x, z) > .3 && frente(x, z) > 1.2) tufo(x, z, .6); }
  // dos lados da entrada do píer
  for (let k = 0; k < 22; k++) { const x = REPRESA ? k % 2 ? ra(-.5, -.12) : ra(1.92, 2.3) : k % 2 ? ra(-.95, -.45) : ra(2.25, 2.75), z = REPRESA ? ra(-.1, 2.) : ra(-1.5, 1.0); if (beira(x, z) > .3 && !obst(x, z, .1)) tufo(x, z, .7); }
  // onde o terreno acaba: uma faixa de mato alto fecha o fundo (o corpo para a 17,2 m do centro)
  if (REPRESA) for (let k = 0; k < 620; k++) { const u = R(), r = .1 + 2.4 * R() * R(), lado = R(), [x, z] = lado < .5 ? [CERCA[0] + (CERCA[1] - CERCA[0]) * u, CERCA[2] + r * .6] : lado < .75 ? [CERCA[0] - r, -1 + 16 * u] : [CERCA[1] + r, 2 + 13 * u]; if (dentro(x, z) && z < 15.8 && beira(x, z) > .3 && !obst(x, z, .1)) tufo(x, z, 1); } else
  for (let k = 0; k < 400; k++) { const a = ra(-.25, Math.PI + .25), r = 17.56 + 3.6 * R() * R(), x = CEN[0] + Math.cos(a) * r, z = CEN[1] + Math.sin(a) * r; if (dentro(x, z) && z < 15.8 && beira(x, z) > .3 && !obst(x, z, .1)) tufo(x, z, 1); }
  // taboa: touceiras na água rasa dos cantos
  const taboais = [], pousos = [], taboal = (cx, cz, rx, rz, n, fundo = -.55) => { let q = 0; for (let k = 0; k < n; k++) { const a = ra(0, TAU), r = Math.sqrt(R()), x = cx + Math.cos(a) * r * rx, z = cz + Math.sin(a) * r * rz, y = alt(x, z), rcc = cercaA(x, z); if (y < fundo || y > .12 || corredor(x, z) < 1.35 || rcc > 17.25 && rcc < 17.95) continue; const Hp = ra(1.5, 2.45), g0 = ra(0, TAU); q++;
      for (let j = 0, m = 4 + R() * 3 | 0; j < m; j++) lamina('taboa', x + ra(-.03, .03), y, z + ra(-.03, .03), Hp * ra(.72, 1.), ra(.007, .011), g0 + j * 2.4 + ra(-.4, .4), ra(.02, .2), ra(.5, .8), 0, verdeT(), ra(0, .6));
      if (R() < .3) lamina('taboa', x, y, z, Hp * ra(.5, .8), ra(.006, .009), ra(0, TAU), ra(.5, 1.05), .6, 0, palha(), 1);
      if (R() < .45) { const He = Math.min(2.7, Hp * ra(.95, 1.1)); lamina('taboa', x, y, z, He, .0042, g0, ra(0, .07), .45, 1, [.115, .145, .05], 0); if (R() < .5) pousos.push([x, y + He * .9, z]); } }
    if (q) taboais.push([cx, cz, Math.max(rx, rz)]); };
  // lago2: colonião com pendão, em touceiras nos cantos da beira
  if (REPRESA) for (const [x, z, e, pd] of ALTO) { const y = alt(x, z) - .03, n = 12 + 12 * e | 0; if (obst(x, z, .12) || noPier(x, z)) continue;
    for (let k = 0; k < n; k++) { const a = ra(0, TAU), r = ra(0, .24) * e, s = R() < .16; lamina('capim', x + Math.cos(a) * r, y, z + Math.sin(a) * r, Math.min(2.4, 1.75 * e * ra(.5, 1.05)), s ? ra(.003, .005) : ra(.004, .0085), a + ra(-.6, .6), ra(.35, 1.15), ra(.5, .9), 0, (s ? palha() : verde()).map(v => v * 1.5), s ? 1 : ra(0, .4)); }
    for (let k = 0; k < pd; k++) lamina('capim', x + ra(-.12, .12), y, z + ra(-.12, .12), Math.min(2.7, 2.15 * e * ra(.85, 1.1)), ra(.004, .0055), ra(0, TAU), ra(.05, .22), ra(.5, .75), 2, [.42, .34, .19], R()); }
  if (REPRESA) { for (const [x, rx, rz, n, d] of BEIRA.taboa) { const p = naBeira(x, d || -.3); taboal(p[0], p[1], rx, rz, n); } } else
  { let p = naBeira(-20.1, -.3); taboal(p[0], p[1], 2.5, .85, 62); p = naBeira(-16.05, -.3); taboal(p[0], p[1], .8, .5, 15); p = naBeira(20.7, -.3); taboal(p[0], p[1], 2.3, .85, 56); }
  if (!REPRESA) taboal(-2.9, -2.3, .9, .9, 34, -1), taboal(4.9, -3.0, 1.0, .8, 34, -1); /* lago2 */ // natureza: taboa dos dois lados do píer, fora do corredor da linha
  beiraP.forEach(p => { if (p.pe && dentro(p.x, p.z) || R() > .1) return; taboal(p.x - p.nx * .3, p.z - p.nz * .3, ra(1.4, 3.), ra(1., 1.6), 12 + R() * 16 | 0); });
  // aguapé: manchas boiando encostadas na taboa
  const aguapes = [], roseta = (x, z, s) => { const n = 6 + R() * 4 | 0, g0 = ra(0, TAU); for (let k = 0; k < n; k++) { const g = g0 + k / n * TAU + ra(-.3, .3), baixa = k < 2, h = s * (baixa ? ra(.16, .24) : ra(.2, .38)); cartao('aguape', x + Math.cos(g) * .02, .004, z + Math.sin(g) * .02, h * ra(.42, .55), h, g, baixa ? ra(1.25, 1.5) : ra(.3, .95), 0, R()); }
    if (R() < .13) cartao('aguape', x, .0, z, s * .11, s * ra(.36, .46), ra(0, TAU), ra(0, .12), 1, R()); };
  const mancha = (cx, cz, rx, rz, n) => { let q = 0; for (let k = 0; k < n; k++) { const a = ra(0, TAU), r = Math.sqrt(R()), x = cx + Math.cos(a) * r * rx, z = cz + Math.sin(a) * r * rz; if (alt(x, z) > -.05 || corredor(x, z) < 1.5) continue; roseta(x, z, ra(.75, 1.15)); q++; } if (q) aguapes.push([cx, cz, Math.max(rx, rz)]); };
  if (!REPRESA) { let p = naBeira(-21.3, -1.5); mancha(p[0], p[1], 1.7, 1.0, 95); p = naBeira(-17.6, -1.0); mancha(p[0], p[1], .9, .6, 34); p = naBeira(21.4, -1.5); mancha(p[0], p[1], 1.6, .9, 80); }
  // folhas caídas debaixo das árvores, deitadas no caimento do chão, e umas boiando na beira
  for (const [ax, az, r, q] of ARV) for (let k = 0, n = 12 * q * r * r | 0; k < n; k++) { const a = ra(0, TAU), d = r * Math.pow(R(), .6), x = ax + Math.cos(a) * d, z = az + Math.sin(a) * d, y = alt(x, z), g = ra(0, TAU); if (naLaje(x, z, .05) || noPier(x, z)) continue;
    if (y < .0) { if (y > -.5) cartao('folha', x, .005, z, ra(.03, .05), ra(.06, .1), g, Math.PI / 2, 3, R()); continue; } const [n0, n1, n2] = nrm(x, z), sd = -(n0 * Math.cos(g) + n2 * Math.sin(g)) / n1; cartao('folha', x, y + .012, z, ra(.03, .052), ra(.06, .105), g, Math.PI / 2 - Math.atan(sd) + ra(-.12, .12), 2, R()); }
  for (const p of pertoB) if (R() < .25 * sossego(p.x, p.z)) { const d = ra(-.9, -.1); cartao('folha', p.x + p.nx * d, .005, p.z + p.nz * d, ra(.03, .05), ra(.06, .1), ra(0, TAU), Math.PI / 2, 3, R()); }
  // margem mais cheia dos dois lados do píer: capim com o pé na água, tufos no barranco e aguapé boiando, sempre fora da linha de pesca
  { const perto8 = pertoB.filter(p => Math.abs(p.x - .9) < 9 && Math.abs(p.x - .9) > 2); for (const p of perto8) for (let k = 0; k < 2; k++) { const d = k ? ra(.15, .9) : ra(-.22, .10), l = ra(-.2, .2), x = p.x + p.nx * d - p.nz * l, z = p.z + p.nz * d + p.nx * l; if (sossego(x, z) > .25 && !obst(x, z, .06) && !noPier(x, z)) tufo(x, z, k ? .8 : .9, true); }
    mancha(-4.6, -3.5, 1.0, .55, 20); mancha(6.9, -3.8, 1.1, .6, 22); }
  const lotear = (lista, n) => { const m = new Map(); for (const a of lista) { const k = Math.floor(a[0] / n) + ',' + Math.floor(a[2] / n); let l = m.get(k); if (!l) m.set(k, l = []); l.push(a); } return [...m.values()]; };
  const uPx = (r, c) => { const rt = r.getRenderTarget(), h = rt ? rt.height : r.domElement.height; return 2 / (c.projectionMatrix.elements[5] * Math.max(h, 1)); };
  {
    const P = [], I = [], J = []; for (let i = 0; i < 4; i++) P.push(-1, i, 1, 1, i, 1); for (let i = 0; i < 8; i++) P.push(-1, i, 0, 1, i, 0); for (let i = 0; i < 3; i++) { const a = i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } for (let i = 0; i < 7; i++) { const a = 8 + i * 2; J.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const bp = new THREE.BufferAttribute(new Float32Array(P), 3), bi = new THREE.BufferAttribute(new Uint16Array([0, 1, 5, 0, 5, 4, 4, 5, 7, 4, 7, 6, ...I, ...J]), 1); // de longe: duas dobras (4 triângulos); de perto: três (6); junto do pescador: sete (14), folha curva sem quina
    const vsP = `attribute vec3 iP;attribute vec4 iA,iB,iC;uniform vec4 uMg;varying vec3 vCor,vAm;varying vec4 vD;varying float vSo,vNL,vSe;
const float TA[24]=float[24](0.,.13,.28,.44,.60,.75,.89,1.,0.,.6,.784,.788,.800,.893,.905,1.,0.,.25,.48,.66,.74,.84,.93,1.);const float TB[12]=float[12](0.,.35,.72,1.,0.,.785,.79,.905,0.,.68,.8,1.);
` + LUZV + VENTO, vs = `
float tq=floor(iB.w*7.+.5),cl=step(3.5,tq),tipo=tq-4.*cl,Kk=mix(uMg.x,uMg.z,cl);int k=int(tipo),ix=int(position.y+.5);float t=position.z<.5?TA[k*8+ix]:TB[k*4+ix];
float d=distance(cameraPosition.xz,iP.xz),f=clamp(Kk/(d+.8),.1,1.1),r0=min(1.5,inversesqrt(min(f,1.))),s=(1.-smoothstep(f*.82,f,iB.z))*(1.-smoothstep(Kk*5.,Kk*6.5,d));
s*=smoothstep(.75,1.5,distance(cameraPosition,iP+vec3(0.,iA.x*1.5,0.))); // lâmina colada na câmera se recolhe: não vira tira larga na frente da tela
float H=iA.x*3.*s,W=iA.y*.04,g=iA.z*6.28318,a0=iA.w*1.2,hz=fract(iB.x*7.31),b=tipo<.5?.3+1.25*hz:.10+.3*hz;
float th=a0+b*t;vec2 ce=H*vec2(cos(a0)-cos(th),sin(th)-sin(a0))/b;vec3 dh=vec3(cos(g),0.,sin(g)),q=dh*ce.x+vec3(0.,ce.y,0.);
float w=mgVento(iP.xz);vec2 dv=vec2(.8,.35)*w*(iB.y*.3)*q.y*q.y/max(H,.2);float dl=length(dv);q.xz+=dv+vec2(sin(uT*5.3+iP.x*9.),cos(uT*4.7+iP.z*8.))*q.y*.012*uVento*t;q.y-=min(q.y*.35,dl*dl/(2.*max(q.y,.05)));
vec3 wp=iP+q,T3=normalize(dh*sin(th)+vec3(0.,cos(th),0.)+vec3(dv.x,0.,dv.y)*(2./max(H,.2))),vd=cameraPosition-wp,sx=cross(T3,vd);float sl=length(sx);vec3 sd=sl>1e-5?sx/sl:vec3(1.,0.,0.);
float wd=tipo<.5?W*(.5+.5*smoothstep(0.,.22,t))*(1.-t*t*t):tipo<1.5?(t>.787&&t<.906?W*3.3*(position.z>.5?1.:sqrt(max(1.-pow(abs(t-.8465)/.0592,6.),.04))):W*(1.-.5*t)):(t<.67?W*.45:W*(.3+1.9*sin(clamp((t-.66)/.36,0.,1.)*3.1416)));
float px=length(vd)*uMg.y,we=max(wd*r0,px*.8);vD=vec4(position.x,t,tipo,clamp(wd*r0/we,0.,1.)*step(.001,s));
vec3 transformed=wp+sd*position.x*we;vec3 la=vec3(-sin(g),0.,cos(g)),no=normalize(cross(la,T3));vNL=mix(.62,abs(dot(no,uSol)),.55);
mgLuz(wp,iP,vSo,vAm);vCor=iC.rgb*iC.rgb*mgTom(iP.xz);vSe=iC.a;`, fs = `
float u=vD.x,t=vD.y,tipo=vD.z,al=vD.w,tra=1.;vec3 c=vCor*mix(.5,1.12,smoothstep(0.,.6,t))*(.80+.20*abs(u))*(1.-.10*smoothstep(.2,.9,sin(u*19.)));
c=mix(c,vec3(.27,.225,.105)*(.8+.4*vSe),vSe*smoothstep(.45,1.,t)*.85);
if(tipo>.5&&tipo<1.5&&t>.785&&t<.910){c=vec3(.108,.057,.028)*(.30+.85*sqrt(max(1.-u*u,0.)))*(.80+.40*texture2D(tNev,vec2(u*.23+vSe,vGW.y*2.6)).b);tra=.25;} // espiga: camurça castanha, roliça
if(tipo>1.5&&t>.67){float hh=(t-.67)/.33,e=abs(u);al*=mix(1.,smoothstep(.2,.55,abs(fract(hh*13.+e*1.7)-.5)*2.),smoothstep(.10,.34,e));c=mix(vec3(.38,.31,.17),vec3(.33,.23,.18),fract(vSe*9.7))*(.62+.3*hh);tra=1.5;}
if(al<.03)discard;vec3 V=mgN(cameraPosition-vGW);float tb=max(0.,-dot(V,uSol)),tras=(tb*.55+tb*tb*tb*1.25)*tra,so=vSo*sombraP(vGW);if(uSolV>.5){c*=mix(.30,1.,smoothstep(0.,.75,t))*vec3(.86,.98,.66);so*=mix(.22,1.,smoothstep(.02,.6,t));}/* luz: com sol baixo o pé da moita fica na sombra das próprias folhas */
vec3 cs=c*(.64+tras+(u*u*.9+.5*smoothstep(.5,1.,t))*tb*tra)*vec3(1.05,1.,.86)+.008;
diffuseColor.rgb=.3183*(uSolC*so*vNL*cs+vAm*(c*1.12+.008)*(.55+.45*t))*(1.-.2*uMolhado);diffuseColor.a=al;`;
    const KC = 5.0, KT = 22, U = { uMg: { value: new THREE.Vector4(KC, .001, KT, 0) }, tSol: L.tSol, tAmb: L.tAmb }, mt = mat({ side: THREE.DoubleSide, alphaToCoverage: true }, U, vsP, vs, 'varying vec3 vCor,vAm;varying vec4 vD;varying float vSo,vNL,vSe;', fs, 'mglamina3'), lts = []; let nC = 0, nT = 0;
    for (const [nome, lado, K] of [['capim', 3, KC], ['taboa', 12, KT]]) for (const l of lotear(cls(nome), lado)) { const n = l.length, iP = new Float32Array(n * 3), iA = new Uint8Array(n * 4), iB = new Uint8Array(n * 4), iC = new Uint8Array(n * 4); let cx = 0, cz = 0, lo = 9, hi = -9, ra2 = 0;
      for (let i = n - 1; i > 0; i--) { const j = R() * (i + 1) | 0, t = l[i]; l[i] = l[j]; l[j] = t; }
      l.forEach((a, i) => { iP.set([a[0], a[1], a[2]], i * 3); iA.set([a[3], a[4], a[5], a[6]], i * 4); iB.set([a[7], a[8], b255((i + .5) / n), a[10]], i * 4); iC.set([a[11], a[12], a[13], a[14]], i * 4); cx += a[0] / n; cz += a[2] / n; lo = Math.min(lo, a[1]); hi = Math.max(hi, a[1] + a[3] / 255 * 3); });
      for (const a of l) ra2 = Math.max(ra2, Math.hypot(a[0] - cx, a[2] - cz)); lts.push({ n, c: v3(cx, (lo + hi) / 2, cz), r: ra2, re: Math.hypot(ra2 + .6, (hi - lo) / 2), K, tab: nome === 'taboa', semRecorte: false, v: { iP, iA, iB, iC } }); if (nome === 'taboa') nT += n; else nC += n; tris.n += n * 4; }
    const CAMPOS = [['iP', 3, Float32Array], ['iA', 4, Uint8Array], ['iB', 4, Uint8Array], ['iC', 4, Uint8Array]], malha = (nome, ini, cnt, camada) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', bp); g.setIndex(bi); g.setDrawRange(ini, cnt); const m = poe(new THREE.Mesh(g, mt), nome, camada); m.renderOrder = 2; m.onBeforeRender = (r, s, c) => { U.uMg.value.y = uPx(r, c); mt.uniformsNeedUpdate = true; if (camada === 0) { const rf = c.matrixWorld.elements[13] < 0; g.setDrawRange(rf ? 0 : ini, rf ? 12 : cnt); } }; return m; }; // no reflexo a taboa vai com duas dobras
    // três desenhos para todas as lâminas: capim colado na câmera (três dobras), tudo o que está longe (duas dobras) e a taboa do canto, que é a única que aparece no reflexo
    selInst(malha('margem capim', 30, 42, 1), CAMPOS, lts, nC, (l, d) => !l.tab && d < 1.1);
    selInst(malha('margem capim longe', 0, 12, 1), CAMPOS, lts, nC + nT, (l, d) => l.tab ? d >= 14 : d >= 1.1);
    selInst(malha('margem taboa', 30, 42, 0), CAMPOS, lts.filter(l => l.tab).map(l => ({ ...l, semRecorte: true })), nT, (l, d) => d < 14);
    // luz: todas as lâminas numa malha só, que existe só enquanto sol.js desenha a sombra do sol baixo
    perto.matoAlto = () => { const g = new THREE.InstancedBufferGeometry(), n = nC + nT; g.setAttribute('position', bp.clone()); g.setIndex(bi.clone()); g.setDrawRange(0, 12); for (const [c, k, T] of CAMPOS) { const a = new T(n * k); let o = 0; for (const l of lts) { a.set(l.v[c], o); o += l.n * k; } g.setAttribute(c, new THREE.InstancedBufferAttribute(a, k, T !== Float32Array)); } g.instanceCount = n;
      const m = new THREE.Mesh(g, mt); m.frustumCulled = false; m.layers.set(1); m.onBeforeRender = () => { U.uMg.value.set(1e4, .0014, 1e4, 0); mt.uniformsNeedUpdate = true; }; m.onAfterRender = () => { U.uMg.value.set(KC, .001, KT, 0); mt.uniformsNeedUpdate = true; }; return m; };
  }
  {
    const bp = new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3), bi = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);
    const vsP = 'attribute vec3 iP;attribute vec4 iA,iB;uniform vec4 uMg;varying vec2 vU;varying vec4 vK;varying vec3 vAm,vN;varying float vSo;' + LUZV + VENTO, vs = `
float tipo=floor(iB.y*4.+.5),Kk=tipo<1.5?uMg.x:uMg.z,d=distance(cameraPosition.xz,iP.xz),f=clamp(Kk/(d+.8),.1,1.1),s=(1.-smoothstep(f*.82,f,iB.w))*min(1.45,inversesqrt(min(f,1.)));
float g=iA.z*6.28318,ti=iA.w*3.1416;vec3 dh=vec3(cos(g),0.,sin(g)),la=vec3(-sin(g),0.,cos(g)),up=dh*sin(ti)+vec3(0.,cos(ti),0.),o=iP;
if(tipo<1.5||tipo>2.5)o.y+=sin(uT*1.3+iP.x*2.1+iP.z*1.7)*.004;vec3 q=(la*position.x*iA.x*.4+up*position.y*iA.y*.5)*s;if(tipo<1.5)q.xz+=vec2(.8,.35)*mgVento(iP.xz)*.035*q.y;
vec3 transformed=o+q;vec3 nb=cross(la,up);if(nb.y<0.)nb=-nb;vN=nb+(la*position.x*1.3+up*(position.y-.7)*.9)*step(tipo,.5);vU=position.xy;vK=vec4(tipo,iB.x,0.,0.);mgLuz(transformed,iP,vSo,vAm);`, fs = `
float tipo=vK.x,va=vK.y,e=abs(vU.x)*2.,a=0.,bri=0.;vec3 c;
if(tipo<.5){float pe=(1.-smoothstep(.07,.11,e-.11*exp(-pow((vU.y-.16)/.11,2.))))*step(vU.y,.56);vec2 l=vec2(vU.x*2.,(vU.y-.73)/.27);float r=length(l)*(1.-.10*l.y),fo=1.-smoothstep(.88,.98,r);
a=max(pe,fo);c=mix(vec3(.09,.12,.035),mix(vec3(.026,.066,.010),vec3(.055,.105,.016),va),fo);c*=1.-.22*fo*(1.-smoothstep(0.,.08,abs(l.x)))*step(l.y,.7);c*=.78+.3*fo*r;c=mix(c,vec3(.10,.115,.022),fo*smoothstep(.55,.95,r)*.4*va);c*=mix(.45,1.,smoothstep(0.,.42,vU.y));bri=fo*2.6;}
else if(tipo<1.5){float ha=(1.-smoothstep(.10,.16,e))*step(vU.y,.5),fl=0.;vec2 l=vec2(vU.x*2.,(vU.y-.72)/.28);for(int i=0;i<5;i++){float an=float(i)*1.2566+va*6.;fl=max(fl,1.-smoothstep(.42,.5,length(l-vec2(cos(an),sin(an))*.42)));}fl=max(fl,1.-smoothstep(.25,.3,length(l)));
a=max(ha,fl);c=mix(vec3(.12,.16,.05),mix(vec3(.16,.12,.34),vec3(.24,.17,.40),va),fl);c=mix(c,vec3(.40,.30,.04),fl*(1.-smoothstep(.10,.16,length(l-vec2(0.,.3)))));}
else{float pr=pow(max(sin(vU.y*3.1416),0.),.75)*(.62+.33*va);a=1.-smoothstep(pr-.10,pr,e);c=mix(mix(vec3(.15,.085,.028),vec3(.40,.27,.06),fract(va*5.3)),vec3(.10,.13,.03),step(.86,va));c*=(1.-.3*(1.-smoothstep(0.,.07,e)))*(.8+.4*fract(va*13.1+vU.y*.7));if(tipo>2.5)c*=.6;}
a=clamp((a-.5)/max(fwidth(a),.002)+.5,0.,1.);if(a<.05)discard;diffuseColor.a=a;
vec3 n=mgN(vN),V=mgN(cameraPosition-vGW);float tb=max(0.,-dot(V,uSol)),so=vSo*sombraP(vGW),nl=max(dot(n,uSol),0.);
diffuseColor.rgb=(c+.004)*(uSolC*so*(mix(.2,.62,nl)+tb*.4)+vAm)*.3183*(1.-.15*uMolhado)+bri*(uSolC*so*pow(max(dot(n,mgN(V+uSol)),0.),36.)*.035+vAm*.012*pow(1.-abs(dot(n,V)),3.));`;
    const U = { uMg: { value: new THREE.Vector4(16, .001, 5.5, 0) }, tSol: L.tSol, tAmb: L.tAmb }, mt = mat({ side: THREE.DoubleSide, alphaToCoverage: true }, U, vsP, vs, 'varying vec2 vU;varying vec4 vK;varying vec3 vAm,vN;varying float vSo;', fs, 'mgcartao2'), lts = []; let nc = 0;
    for (const [nome, K] of [['aguape', 16], ['folha', 5.5]]) for (const l of lotear(cls(nome), 10)) { const n = l.length, iP = new Float32Array(n * 3), iA = new Uint8Array(n * 4), iB = new Uint8Array(n * 4); let cx = 0, cz = 0, ra2 = 0;
      for (let i = n - 1; i > 0; i--) { const j = R() * (i + 1) | 0, t = l[i]; l[i] = l[j]; l[j] = t; }
      l.forEach((a, i) => { iP.set([a[0], a[1], a[2]], i * 3); iA.set([a[3], a[4], a[5], a[6]], i * 4); iB.set([a[7], a[8], 0, b255((i + .5) / n)], i * 4); cx += a[0] / n; cz += a[2] / n; });
      for (const a of l) ra2 = Math.max(ra2, Math.hypot(a[0] - cx, a[2] - cz)); lts.push({ n, c: v3(cx, .2, cz), r: ra2, re: ra2 + .6, K, v: { iP, iA, iB } }); nc += n; tris.n += n * 2; }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', bp); g.setIndex(bi); const m = poe(new THREE.Mesh(g, mt), 'margem folhas'); m.renderOrder = 2; selInst(m, [['iP', 3, Float32Array], ['iA', 4, Uint8Array], ['iB', 4, Uint8Array]], lts, nc, () => true);
  }

  // natureza: folhagem larga perto da água (js/folhagem.js); se falhar, a beira segue sem ela
  let folhagem = null; try { folhagem = (await import('./folhagem.js')).criarFolhagem({ rnd, mat, LUZV, VENTO, L, G, poe, selIdx, alt, pertoB, sossego, corredor, frente, trilha, obst, naLaje, noPier, arvores: ARV, tris }); } catch (e) { console.error('sem folhagem', e); }
  const api = { folhagem, grupo, obstaculos: meus, taboais, aguapes, pousos, pedras: solidos.filter(s => s.grande && !s.longe).map(s => [s.x, s.y + s.ay, s.z, s.L]), beira: pertoB, contorno: beiraP, sossego, corredor, triangulos: Math.round(tris.n), ms: performance.now() - t0, selecao: SEL, atualizar() {} };
  return api;
}
