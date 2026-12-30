// Bicho pequeno do pesqueiro, pouco e de longe: libélulas e borboletas, quero-quero no gramado, bem-te-vi no poste, garça na outra margem,
// andorinhas no fim da tarde, peixe que sobe e deixa anel na água, lambaris na beira. Nenhum encosta no pescador nem atrapalha a pesca.
import * as THREE from './three.module.js';
import { REPRESA, BEIRA, CABANA, REG, luzUV } from './lago.js'; // lago2
import * as GL from './glob.js';
import { altura, margem as beira } from './terreno.js';
const { G, fx, rnd, clamp, sstep } = GL, v3 = (a, b, c) => new THREE.Vector3(a, b, c), TAU = Math.PI * 2, CEN = [.9, -.3];
const NOVA = typeof GL.RAJ === 'string';
const MAPA = 'uniform sampler2D tSol,tAmb;' + luzUV('vdUV') + '\n';
// luz calculada do lugar onde o bicho está: sol de 0 a 1 e céu. Fora do mapa vale céu aberto
const LUZV = MAPA + (NOVA ? 'vec3 vdAmb(vec3 a){return ambi(a);}' : 'vec3 vdAmb(vec3 a){return a;}') + `
void vdLuz(vec3 w,out float so,out vec3 am){if(${REPRESA ? 'w.z<-8.8||abs(w.x)>23.8' : 'false'}){so=1.;am=vec3(1.03,1.19,1.75);}else{vec2 u=vdUV(w.xz);float v=textureLod(tSol,u,1.5).r;so=mix(v*v,1.,smoothstep(2.5,5.,w.y));vec3 a=textureLod(tAmb,u,0.).rgb;am=mix(a*a*4.,vec3(1.03,1.19,1.75),smoothstep(2.5,5.,w.y));}am=vdAmb(am);}
`;
const mat = (op, un, vsP, vs, fsP, fs, chave) => fx(new THREE.MeshBasicMaterial(op), s => {
  Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vsP).replace('#include <begin_vertex>', vs);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + fsP).replace('#include <map_fragment>', fs);
}, chave);

// ---------- corpo de ave feito de bolas esticadas, com cor por pedaço ----------
// parte: 0 corpo, 1 cabeça e pescoço, 2 e 3 pernas, 4 e 5 asas, 6 rabo
function malha(pecas) {
  const P = [], NO = [], C = [], K = [], I = [];
  for (const { c, r, cor, p = 0, la = 7, lo = 10 } of pecas) { const b = P.length / 3;
    for (let i = 0; i <= la; i++) for (let j = 0; j <= lo; j++) { const a = i / la * Math.PI, g = j / lo * TAU, nx = Math.sin(a) * Math.cos(g), ny = Math.cos(a), nz = Math.sin(a) * Math.sin(g), q = typeof cor === 'function' ? cor(nx, ny, nz) : cor, l = Math.hypot(nx / r[0], ny / r[1], nz / r[2]) || 1;
      P.push(c[0] + nx * r[0], c[1] + ny * r[1], c[2] + nz * r[2]); NO.push(nx / r[0] / l * 127, ny / r[1] / l * 127, nz / r[2] / l * 127); C.push(q[0] * 255, q[1] * 255, q[2] * 255); K.push(p); }
    for (let i = 0; i < la; i++) for (let j = 0; j < lo; j++) { const a = b + i * (lo + 1) + j, d = a + lo + 1; if (i) I.push(a, a + 1, d); if (i < la - 1) I.push(a + 1, d + 1, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(NO), 3, true)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(C), 3, true)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(K), 1)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius *= 2.2; return g;
}
const PRETO = [.02, .02, .022], BRANCO = [.72, .72, .70];
// quero-quero: 33 cm, costas pardas, peito preto, barriga branca, pernas rosadas compridas, penacho fino
const queroG = () => malha([
  { c: [0, .215, 0], r: [.052, .05, .105], cor: (x, y, z) => y < -.25 ? (z > .1 ? PRETO : BRANCO) : z > .72 ? PRETO : [.19, .165, .125] },
  { c: [0, .275, .105], r: [.03, .03, .036], p: 1, cor: (x, y, z) => z > .45 && y < .35 ? PRETO : [.30, .29, .28] }, { c: [0, .27, .15], r: [.007, .007, .022], p: 1, cor: [.55, .2, .2], la: 3, lo: 4 }, { c: [0, .315, .07], r: [.003, .004, .04], p: 1, cor: PRETO, la: 3, lo: 4 }, { c: [.024, .283, .118], r: [.0055, .0055, .0055], p: 1, cor: [.45, .03, .02], la: 3, lo: 4 }, { c: [-.024, .283, .118], r: [.0055, .0055, .0055], p: 1, cor: [.45, .03, .02], la: 3, lo: 4 },
  { c: [.022, .09, -.005], r: [.0055, .095, .0055], p: 2, cor: [.5, .17, .17], la: 3, lo: 4 }, { c: [-.022, .09, -.005], r: [.0055, .095, .0055], p: 3, cor: [.5, .17, .17], la: 3, lo: 4 },
  { c: [.14, .25, -.01], r: [.125, .006, .055], p: 4, cor: (x, y, z) => x > .35 ? PRETO : y < 0 ? BRANCO : [.20, .17, .13], la: 4, lo: 6 }, { c: [-.14, .25, -.01], r: [.125, .006, .055], p: 5, cor: (x, y, z) => x < -.35 ? PRETO : y < 0 ? BRANCO : [.20, .17, .13], la: 4, lo: 6 },
  { c: [0, .215, -.13], r: [.03, .008, .05], p: 6, cor: (x, y, z) => z < -.3 ? PRETO : BRANCO, la: 3, lo: 6 }]);
// bem-te-vi: 23 cm, barriga amarela, costas pardas, cabeça preta com faixa branca
const bemG = () => malha([
  { c: [0, .075, 0], r: [.036, .05, .042], cor: (x, y, z) => z > -.1 && y < .6 ? [.72, .58, .05] : [.21, .15, .07] },
  { c: [0, .14, .012], r: [.027, .025, .03], p: 1, cor: (x, y, z) => y > .62 ? PRETO : y > .28 ? BRANCO : y > -.05 ? PRETO : BRANCO }, { c: [0, .138, .05], r: [.007, .006, .02], p: 1, cor: PRETO, la: 3, lo: 4 },
  { c: [.012, .016, 0], r: [.004, .02, .004], p: 2, cor: PRETO, la: 3, lo: 4 }, { c: [-.012, .016, 0], r: [.004, .02, .004], p: 3, cor: PRETO, la: 3, lo: 4 },
  { c: [.085, .10, -.005], r: [.075, .005, .04], p: 4, cor: [.24, .16, .07], la: 4, lo: 6 }, { c: [-.085, .10, -.005], r: [.075, .005, .04], p: 5, cor: [.24, .16, .07], la: 4, lo: 6 },
  { c: [0, .04, -.075], r: [.018, .006, .05], p: 6, cor: [.20, .13, .06], la: 3, lo: 6 }]);
// garça-branca: 90 cm, toda branca, bico amarelo, pernas pretas, pescoço em S
const garcaG = () => malha([
  { c: [0, .50, 0], r: [.075, .085, .17], cor: BRANCO }, { c: [0, .58, .15], r: [.028, .07, .035], p: 1, cor: BRANCO, la: 4 }, { c: [0, .69, .13], r: [.022, .07, .03], p: 1, cor: BRANCO, la: 4 }, { c: [0, .80, .16], r: [.02, .06, .025], p: 1, cor: BRANCO, la: 4 },
  { c: [0, .865, .185], r: [.022, .022, .04], p: 1, cor: BRANCO, la: 4 }, { c: [0, .86, .27], r: [.007, .008, .06], p: 1, cor: [.62, .45, .04], la: 3, lo: 4 },
  { c: [.03, .22, -.02], r: [.007, .23, .007], p: 2, cor: PRETO, la: 3, lo: 4 }, { c: [-.03, .22, -.02], r: [.007, .23, .007], p: 3, cor: PRETO, la: 3, lo: 4 },
  { c: [.2, .56, -.02], r: [.19, .008, .085], p: 4, cor: BRANCO, la: 4, lo: 6 }, { c: [-.2, .56, -.02], r: [.19, .008, .085], p: 5, cor: BRANCO, la: 4, lo: 6 }, { c: [0, .47, -.19], r: [.04, .012, .07], p: 6, cor: BRANCO, la: 3, lo: 6 }]);

// irerê (marreca de cara branca) nadando, com três filhotes atrás: só a cabeça da mãe mexe. Boia com a linha d'água a um terço do corpo
const CAST = [.15, .112, .085], PEITO = [.185, .118, .08], FLANCO = [.30, .27, .21];
const patosG = () => malha([
  { c: [0, .03, 0], r: [.085, .075, .17], cor: (x, y, z) => y < -.15 ? PRETO : z > .5 ? PEITO : y < .45 && Math.abs(x) > .45 ? (Math.sin(z * 26.) > 0 ? FLANCO : PRETO) : CAST, la: 9, lo: 16 },
  { c: [0, .05, -.17], r: [.04, .022, .06], cor: PRETO, la: 4, lo: 6 },
  { c: [0, .13, .125], r: [.028, .07, .034], p: 1, cor: (x, y, z) => z < -.1 ? PRETO : PEITO, la: 6, lo: 10 },
  { c: [0, .205, .148], r: [.031, .033, .042], p: 1, cor: (x, y, z) => z > .05 ? BRANCO : PRETO, la: 7, lo: 12 },
  { c: [0, .198, .198], r: [.012, .008, .028], p: 1, cor: [.05, .05, .055], la: 4, lo: 6 },
  ...[[-.13, -.55], [.11, -.92], [-.04, -1.3]].flatMap(([x, z]) => [
    { c: [x, .012, z], r: [.045, .04, .085], cor: (a, y) => y > .2 ? [.11, .09, .06] : [.27, .24, .14], la: 6, lo: 9 },
    { c: [x, .078, z + .07], r: [.027, .027, .031], cor: (a, y, b) => y > .3 ? [.10, .08, .055] : [.29, .26, .15], la: 5, lo: 8 },
    { c: [x, .073, z + .105], r: [.008, .006, .016], cor: [.05, .05, .055], la: 3, lo: 4 }])]);

// ---------- cantos feitos aqui (sem arquivo): assobios com subida e descida de tom ----------
const SR = 22050, som = () => window.T && window.T.som;
function canto(notas, dur, aspero = 0) { // nota: [início, duração, tom inicial, tom final, força]
  try { const n = dur * SR | 0, b = new AudioBuffer({ length: n, sampleRate: SR }), d = b.getChannelData(0);
    for (const [t0, du, f0, f1, vo = 1] of notas) { let ph = 0; const i0 = t0 * SR | 0, m = du * SR | 0; for (let i = 0; i < m && i0 + i < n; i++) { const u = i / m, f = f0 + (f1 - f0) * u; ph += TAU * f / SR; const env = Math.min(1, u * 9) * Math.min(1, (1 - u) * 6), w = Math.sin(ph) + .42 * Math.sin(2 * ph + .5) + .16 * Math.sin(3 * ph); d[i0 + i] += w * env * vo * .5 * (1 - aspero * (.5 + .5 * Math.sin(TAU * 78 * i / SR))); } }
    return b; } catch (e) { return null; }
}

export async function criarVida({ scene, perto, agua, margem, pesca }) {
  const R = rnd(9127), ra = (a, b) => a + (b - a) * R(), L = perto.luzChao, grupo = new THREE.Group(); grupo.name = 'vida'; scene.add(grupo);
  const dentro = (x, z) => x > REG.x0 && x < REG.x0 + REG.w && z > REG.z0 && z < REG.z0 + REG.h, chao = (x, z) => dentro(x, z) ? perto.terreno(x, z) : altura(x, z), livre = (x, z, f = .5) => !perto.obstaculos.some(o => Math.hypot(x - o[0], z - o[1]) < o[2] + f);
  const eu = { x: 0, z: 0, ix: 0, iz: -9, modo: 'livre' }, olha = () => { try { const s = pesca && pesca.estado ? pesca.estado() : null; if (s) { eu.x = s.x; eu.z = s.z; eu.modo = s.modo; } const T = window.T; if (T && T.isca && T.isca.p) { eu.ix = T.isca.p.x; eu.iz = T.isca.p.z; } } catch (e) { } };
  const dEu = (x, z) => Math.hypot(x - eu.x, z - eu.z), toca = (b, vol, taxa, x, z) => { const s = som(); if (typeof b !== 'string' && !api.assobios) return; if (s && b && s.toca) try { s.toca(b, vol, taxa, { x, z }); } catch (e) { } };
  const cBem = canto([[0, .11, 2350, 2750, .8], [.17, .09, 2050, 2300, .7], [.31, .30, 3350, 2800, 1]], .7, .25), cQuero = canto([0, 1, 2, 3, 4, 5, 6].map(i => [i * .17 - i * i * .004, .115, 2150, 1500, .9]), 1.3, .7), cAnd = canto([[0, .05, 5200, 6400, .5], [.08, .04, 6000, 5000, .4], [.15, .06, 5600, 6800, .5]], .3, .1), cIre = canto([[0, .13, 3300, 3700, .7], [.17, .12, 3700, 4050, .8], [.33, .22, 4050, 3500, 1]], .62, .08);

  // ---------- aves ----------
  const vsAve = `int bi=int(aB+.5);vec4 uAn=uAnA[bi];vec2 uAb=uAbA[bi];vec3 uPv0=uPvA[bi*3],uPv1=uPvA[bi*3+1],uPv2=uPvA[bi*3+2];mat4 MB=uMB[bi];float k=aK;vec3 p=position;
if(k>1.5&&k<3.5){float s=(k<2.5?1.:-1.)*uAn.x;vec3 o=p-uPv0;o.yz=mat2(cos(s),sin(s),-sin(s),cos(s))*o.yz;o.y*=1.-uAn.z*.55;p=uPv0+o;}
if(k>.5&&k<1.5){float s=uAn.y;vec3 o=p-uPv1;o.yz=vec2(o.y*cos(s)-o.z*sin(s),o.y*sin(s)+o.z*cos(s));float g=uAn.w;o.xz=mat2(cos(g),-sin(g),sin(g),cos(g))*o.xz;p=uPv1+o;}
vec3 nr=normal;if(k>3.5&&k<5.5){float la=k<4.5?1.:-1.,s=mix(-1.3,uAb.x,uAn.z)*la,a=mix(1.15,0.,uAn.z);vec3 pv=vec3(uPv2.x*la,uPv2.yz),o=p-pv;o.xy=vec2(o.x*cos(s)-o.y*sin(s),o.x*sin(s)+o.y*cos(s));o.yz=vec2(o.y*cos(a)-o.z*sin(a),o.y*sin(a)+o.z*cos(a));float fe=1.-uAn.z;o*=vec3(1.-.62*fe,1.-.42*fe,1.-.42*fe);o.y-=.012*fe;p=pv+o;nr=mix(vec3(la*.9,.4,0.),normal,uAn.z);}
if(k>5.5)p.y+=uAb.y*(p.z-uPv2.z)*-.6;
vec3 transformed=(MB*vec4(p,1.)).xyz;vC=aC;vN=normalize(mat3(MB)*nr);vec3 wc=(MB*vec4(0.,.15,0.,1.)).xyz;vdLuz(wc,vSo,vAm);`;
  const fsAve = `vec3 n=normalize(vN);vec3 c=vC*vC;diffuseColor.rgb=(c+.003)*(uSolC*vSo*(.30+.70*max(dot(n,uSol),0.))+vAm*(.55+.45*n.y))*.3183;`;
  // cada ave guarda a pose (an, ab), os pivôs e um lugar (m: posição, rumo, tamanho); todas saem num desenho só, montado depois da última
  const AV = [], ave = (g, piv, esc = 1) => { const m = new THREE.Object3D(); m.scale.setScalar(esc); const a = { m, g, an: new THREE.Vector4(), ab: new THREE.Vector2(), piv: piv.map(p => v3(...p)) }; AV.push(a); return a; };
  // quero-quero: anda aos trancos no gramado do fundo, cisca, e levanta voo gritando se o pescador chega perto
  const gramado = () => { for (let k = 0; k < 30; k++) { const x = ra(-9, 13), z = ra(5.5, 13.5); if (Math.hypot(x - CEN[0], z - CEN[1]) < 16 && livre(x, z, .8) && dEu(x, z) > 7 && !(perto.coberto && perto.coberto(x, z))) return [x, z]; } return [3, 11]; };
  const queros = [0, 1].map(i => { const a = ave(queroG(), [[0, .185, 0], [0, .25, .08], [.04, .25, 0]]), [x, z] = i ? [5.5, 10.5] : [-3.5, 9]; return Object.assign(a, { x, z, y: 0, rumo: ra(0, TAU), est: 'para', t: ra(1, 4), ax: x, az: z, fase: 0, voo: null, grito: ra(40, 90) }); });
  const passoQuero = (q, dt, t) => { const d = dEu(q.x, q.z); q.grito -= dt;
    if (q.est !== 'voa' && d < 5.5) { const [x, z] = gramado(); q.voo = { x0: q.x, z0: q.z, x1: x, z1: z, u: 0, T: Math.max(1.6, Math.hypot(x - q.x, z - q.z) / 6.5) }; q.est = 'voa'; q.rumo = Math.atan2(x - q.x, z - q.z); toca(cQuero, .5, ra(.95, 1.05), q.x, q.z); }
    if (q.est === 'voa') { const v = q.voo; v.u += dt / v.T; const u = clamp(v.u), s = u * u * (3 - 2 * u); q.x = v.x0 + (v.x1 - v.x0) * s; q.z = v.z0 + (v.z1 - v.z0) * s; q.y = Math.sin(u * Math.PI) * Math.min(3.2, 1.2 + v.T * .5); q.an.z = Math.min(1, Math.min(u, 1 - u) * 8); q.ab.x = Math.sin(t * 30) * .75 - .1; q.an.x = 0; q.an.y = 0; if (u >= 1) { q.est = 'para'; q.t = ra(2, 5); q.y = 0; } }
    else { q.an.z = 0; q.t -= dt; if (q.est === 'anda') { const dx = q.ax - q.x, dz = q.az - q.z, l = Math.hypot(dx, dz); if (l < .15 || q.t < 0) { q.est = R() < .5 ? 'cisca' : 'para'; q.t = ra(1.2, 4); } else { const al = Math.atan2(dx, dz); let e = al - q.rumo; e = Math.atan2(Math.sin(e), Math.cos(e)); q.rumo += clamp(e, -3 * dt, 3 * dt); q.x += Math.sin(q.rumo) * .55 * dt; q.z += Math.cos(q.rumo) * .55 * dt; q.fase += dt * 11; q.an.x = Math.sin(q.fase) * .5; q.an.y = Math.sin(q.fase * 2) * .06; } }
      else { q.an.x *= .8; q.an.y = q.est === 'cisca' ? .55 + .45 * Math.sin(t * 9) * (Math.sin(t * 1.7) > 0 ? 1 : 0) : q.an.y * .85; q.an.w = q.est === 'para' ? Math.sin(t * .7 + q.x) * .5 : 0; if (q.t < 0) { for (let k = 0; k < 8; k++) { const a = ra(0, TAU), r = ra(.8, 3), x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; if (livre(x, z, .6) && z > 5 && z < 14 && Math.hypot(x - CEN[0], z - CEN[1]) < 16 && dEu(x, z) > 6.5) { q.ax = x; q.az = z; q.est = 'anda'; q.t = 9; break; } } if (q.est !== 'anda') q.t = 2; }
        if (q.grito < 0 && d > 9) { q.grito = ra(70, 160); toca(cQuero, .32, ra(.95, 1.05), q.x, q.z); } } }
    q.m.position.set(q.x, chao(q.x, q.z) + q.y, q.z); q.m.rotation.y = q.rumo; };
  // bem-te-vi: pousado num poste, vira a cabeça, sacode o rabo e canta de vez em quando; às vezes troca de poste
  const postes = perto.obstaculos.filter(o => o[2] > .07 && o[2] <= .1 && o[1] > .8 && o[3] - chao(o[0], o[1]) > 2.6 && Math.hypot(o[0] - CEN[0], o[1] - CEN[1]) < 15).map(o => [o[0], o[3] - .05, o[1]]); if (REPRESA) postes.splice(0, 99, ...BEIRA.pouso); else { const p = (u, v, y) => { const [x, z] = CABANA.daCasa(u, v); return [x, CABANA.y + y, z]; }; postes.splice(0, 99, p(-1.6, -3.55, 4.72), p(1.5, -3.55, 4.72), [2.99, 1.07, -3.65]); } /* cumeeira da cabana e estaca do trapiche */ if (!postes.length) postes.push([3.9, 3.4, 2.55]);
  const bem = Object.assign(ave(bemG(), [[0, .03, 0], [0, .125, .01], [.03, .1, 0]]), { i: postes.length > 1 ? 1 : 0, t: ra(8, 20), troca: ra(40, 90), voo: null, rumo: 2.6 }); { const p = postes[bem.i]; bem.m.position.set(p[0], p[1] + .005, p[2]); }
  const passoBem = (dt, t) => { bem.t -= dt; bem.troca -= dt; const p = postes[bem.i];
    if (bem.voo) { const v = bem.voo; v.u += dt / v.T; const u = clamp(v.u), s = u * u * (3 - 2 * u); bem.m.position.set(v.a[0] + (v.b[0] - v.a[0]) * s, v.a[1] + (v.b[1] - v.a[1]) * s + Math.sin(u * Math.PI) * .8 + .005, v.a[2] + (v.b[2] - v.a[2]) * s); bem.an.z = Math.min(1, Math.min(u, 1 - u) * 10); bem.ab.x = Math.sin(t * 46) * .8; if (u >= 1) { bem.voo = null; bem.i = v.i; bem.an.z = 0; } }
    else { bem.an.w = Math.sin(t * .9) * .7 + Math.sin(t * 2.3) * .2; bem.ab.y = Math.max(0, Math.sin(t * 1.3)) ** 8 * .6; if (bem.t < 0 && dEu(p[0], p[2]) > 2.5) { bem.t = ra(22, 55); if (api.assobios) toca(cBem, .42, ra(.96, 1.04), p[0], p[2]); else if (!chove()) toca('ave' + (1 + (R() * 3 | 0)), .16, ra(.95, 1.08), p[0], p[2]); bem.an.y = -.3; } bem.an.y *= .97;
      if ((bem.troca < 0 || dEu(p[0], p[2]) < 2.2) && postes.length > 1) { let j = bem.i, m = 0; postes.forEach((q, k) => { const d = dEu(q[0], q[2]) - (k === bem.i ? 99 : 0) + ra(0, 6); if (d > m) { m = d; j = k; } }); const q = postes[j]; bem.voo = { a: p, b: q, i: j, u: 0, T: Math.max(1.2, Math.hypot(q[0] - p[0], q[2] - p[2]) / 7) }; bem.rumo = Math.atan2(q[0] - p[0], q[2] - p[2]); bem.troca = ra(50, 120); } }
    bem.m.rotation.y = bem.rumo; };
  // garça: parada na água rasa da outra margem; mexe o pescoço devagar e dá um passo de vez em quando. De tempos em tempos (e sempre que o pescador
  // chega a menos de 14 m) levanta voo e cruza o lago baixo e devagar até outro pouso: é o bicho grande que se vê mexer de qualquer ponto de pesca
  const garca = ave(garcaG(), [[0, .44, -.02], [0, .52, .1], [.07, .56, 0]]);
  const pousoG = (ax, az) => { let bx = -38, bz = -57, m = -9, tem = 0; for (const q of (margem && margem.contorno) || []) { const dx = q.x, dz = q.z + 31, l = Math.hypot(dx, dz) || 1, k = (dx * ax + dz * az) / l; if (k > m) { m = k; bx = q.x - q.nx * .3; bz = q.z - q.nz * .3; tem = 1; } } return tem || ax < -.7 && az < -.6 ? [bx, bz] : null; };
  const pousosG = REPRESA ? BEIRA.garca.map(x => ((margem && margem.contorno) || []).reduce((m, q) => Math.abs(q.x - x) < Math.abs(m.x - x) ? q : m, { x: 999 })).filter(q => q.x < 900).map(q => [q.x - q.nx * .3, q.z - q.nz * .3]) : [[-.72, -.69], [.78, -.6], [-.99, .1], [.15, -.99]].map(([a, b]) => pousoG(a, b)).filter(Boolean);
  const poeGarca = i => { const [x, z] = pousosG[i]; garca.i = i; garca.x = x; garca.z = z; garca.rumo = Math.atan2(0 - x, -31 - z) + .9; garca.m.position.set(x, Math.max(altura(x, z), -.3), z); garca.m.rotation.y = garca.rumo; };
  poeGarca(0); garca.t = ra(25, 45); garca.voo = null; garca.voos = 0;
  const curva = (v, u, k) => { const w = 1 - u; return w * w * v.a[k] + 2 * w * u * v.c[k] + u * u * v.b[k]; };
  const passoGarca = (dt, t) => { const g = garca, v = g.voo;
    if (v) { v.u += dt / v.T; const u = clamp(v.u), e = u * u * (3 - 2 * u), x = curva(v, e, 0), z = curva(v, e, 1), dx = x - g.x, dz = z - g.z; if (dx * dx + dz * dz > 1e-7) g.rumo = Math.atan2(dx, dz); g.x = x; g.z = z;
      g.m.position.set(x, v.ya + (v.yb - v.ya) * e + Math.sin(e * Math.PI) * v.H, z); g.m.rotation.y = g.rumo; g.an.z = Math.min(1, Math.min(u, 1 - u) * 16); g.m.scale.setScalar(1 + .3 * g.an.z); g.ab.x = Math.sin(t * 12.6) * .55 - .08; g.an.y = .45 * g.an.z; g.an.w = 0; g.an.x = 0;
      if (u >= 1) { g.voo = null; poeGarca(v.i); g.an.z = 0; g.m.scale.setScalar(1); g.t = ra(40, 90); if (agua.gota) agua.gota(g.x, g.z, .12, .18); } return; }
    g.an.z = 0; g.an.y = .10 * Math.sin(t * .23) + (Math.sin(t * .11) > .93 ? .5 : 0) * Math.abs(Math.sin(t * 3)); g.an.w = .35 * Math.sin(t * .17 + 1); g.an.x = Math.sin(t * .05) > .97 ? Math.sin(t * 2.2) * .3 : g.an.x * .9;
    g.t -= dt; const foge = dEu(g.x, g.z) < 14; if (g.t < 0 && !foge && (chove() || /brigar|captura|fisgar/.test(eu.modo || ''))) g.t = 4; // na chuva fica onde está; com peixe na linha não levanta voo
    if (!(g.t < 0 || foge) || pousosG.length < 2 || !api.garcaVoa) return;
    const livres = pousosG.map((q, k) => k).filter(k => k !== g.i && dEu(pousosG[k][0], pousosG[k][1]) > 18); if (!livres.length) { g.t = 20; return; }
    const j = livres[R() * livres.length | 0], a = [g.x, g.z], b = pousosG[j], mx = (a[0] + b[0]) / 2, n = { a, b, c: [mx + (2 - mx) * ra(.6, 1), ra(-4, 4)], i: j, u: 0, H: ra(2.2, 3.4), ya: g.m.position.y, yb: Math.max(altura(b[0], b[1]), -.3) };
    // o caminho passa na frente de quem pesca, mas sempre sobre água aberta (longe de barranco, árvore e telhado), a 5 m ou mais do píer e nunca a menos de 11 m do pescador;
    // se não der, a curva é puxada para o meio do lago; se ainda assim não der, a garça não voa agora
    const ruim = () => { for (let k = 1; k < 40; k++) { const e = k / 40, x = curva(n, e, 0), z = curva(n, e, 1); if (dEu(x, z) < 11) return 1; if (beira(x, z) > (e > .15 && e < .85 ? -4 : e > .05 && e < .95 ? -1.2 : 9)) return 2; if (Math.hypot(Math.max(-.1 - x, 0, x - 1.9), Math.max(-9 - z, 0, z + .5)) < 5) return 3; } return 0; };
    let bom = !ruim(); for (let k = 0; k < 5 && !bom; k++) { n.c[0] += (2 - n.c[0]) * .4; n.c[1] -= 6; bom = !ruim(); } if (!bom) { g.t = 25; return; }
    let L = 0, px = a[0], pz = a[1]; for (let k = 1; k <= 12; k++) { const x = curva(n, k / 12, 0), z = curva(n, k / 12, 1); L += Math.hypot(x - px, z - pz); px = x; pz = z; }
    n.T = Math.max(4, L / 7.5); g.voo = n; g.voos++; if (agua.gota) agua.gota(g.x, g.z, .12, .18); };

  // irerês: família nadando devagar em volta de um ponto da água aberta; o ponto foge do pescador e da isca
  const patos = Object.assign(ave(patosG(), [[0, 0, 0], [0, .08, .11], [0, 0, 0]]), { hx: -11, hz: -17, u: ra(0, TAU), x: -11, z: -17, rumo: 0, anel: 0, pio: ra(50, 110), mergulho: ra(8, 20), tm: 0 });
  // todas as aves num desenho só: cada vértice sabe de que ave é (aB) e busca ali a pose, os pivôs e o lugar no mundo; camada 1: não entra no reflexo
  const aves = (() => { const n = AV.length; let nv = 0, ni = 0; for (const a of AV) { nv += a.g.attributes.position.count; ni += a.g.index.count; }
    const P = new Float32Array(nv * 3), NO = new Int8Array(nv * 3), C = new Uint8Array(nv * 3), K = new Float32Array(nv), B = new Float32Array(nv), I = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); let vo = 0, io = 0;
    AV.forEach((a, b) => { const A = a.g.attributes, c = A.position.count, ix = a.g.index.array; P.set(A.position.array, vo * 3); NO.set(A.normal.array, vo * 3); C.set(A.aC.array, vo * 3); K.set(A.aK.array, vo); B.fill(b, vo, vo + c); for (let i = 0; i < ix.length; i++) I[io + i] = ix[i] + vo; vo += c; io += ix.length; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(NO, 3, true)); g.setAttribute('aC', new THREE.BufferAttribute(C, 3, true)); g.setAttribute('aK', new THREE.BufferAttribute(K, 1)); g.setAttribute('aB', new THREE.BufferAttribute(B, 1)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const U = { uAnA: { value: AV.map(a => a.an) }, uAbA: { value: AV.map(a => a.ab) }, uPvA: { value: AV.flatMap(a => a.piv) }, uMB: { value: AV.map(() => new THREE.Matrix4()) }, tSol: L.tSol, tAmb: L.tAmb };
    const m = new THREE.Mesh(g, mat({ side: THREE.DoubleSide }, U, `attribute vec3 aC;attribute float aK,aB;uniform vec4 uAnA[${n}];uniform vec2 uAbA[${n}];uniform vec3 uPvA[${n * 3}];uniform mat4 uMB[${n}];uniform vec3 uSol;varying vec3 vC,vN,vAm;varying float vSo;` + LUZV, vsAve, 'varying vec3 vC,vN,vAm;varying float vSo;', fsAve, 'vdaves' + n));
    m.name = 'vida aves'; m.frustumCulled = false; m.userData.semSombra = true; m.layers.set(1); grupo.add(m);
    return { m, triangulos: ni / 3, poe() { AV.forEach((a, b) => { a.m.updateMatrix(); U.uMB.value[b].copy(a.m.matrix); }); } }; })();
  const passoPatos = (dt, t) => { const q = patos, cx = 2, cz = -29; let fx_ = 0, fz = 0;
    const de = Math.hypot(q.hx - eu.x, q.hz - eu.z), di = Math.hypot(q.hx - eu.ix, q.hz - eu.iz), pesca = eu.modo && eu.modo !== 'livre';
    if (de < 17) { fx_ += (q.hx - eu.x) / de * (17 - de); fz += (q.hz - eu.z) / de * (17 - de); } if (pesca && di < 13) { fx_ += (q.hx - eu.ix) / (di + .01) * (13 - di); fz += (q.hz - eu.iz) / (di + .01) * (13 - di); }
    const b = beira(q.hx, q.hz); if (b > -7) { const l = Math.hypot(cx - q.hx, cz - q.hz) || 1; fx_ += (cx - q.hx) / l * (b + 7) * 2; fz += (cz - q.hz) / l * (b + 7) * 2; }
    const fl = Math.hypot(fx_, fz), corre = clamp(fl / 3); if (fl > .01) { q.hx += fx_ / fl * Math.min(fl, 1) * .5 * dt; q.hz += fz / fl * Math.min(fl, 1) * .5 * dt; }
    q.u += dt * (.085 + .06 * corre); const x = q.hx + Math.cos(q.u) * 4.2, z = q.hz + Math.sin(q.u) * 3. + Math.sin(q.u * 2.) * .8, dx = x - q.x, dz = z - q.z, v = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
    if (v > .02) { const al = Math.atan2(dx, dz); let e = al - q.rumo; e = Math.atan2(Math.sin(e), Math.cos(e)); q.rumo += clamp(e, -1.2 * dt, 1.2 * dt); } q.x = x; q.z = z;
    q.m.position.set(x, (agua.onda ? agua.onda(x, z) : 0) + .004 * Math.sin(t * 2.3), z); q.m.rotation.y = q.rumo;
    // cabeça: olha para os lados; de vez em quando mergulha o bico
    q.mergulho -= dt; if (q.mergulho < 0) { q.mergulho = ra(9, 26); q.tm = 1.6; } q.tm = Math.max(0, q.tm - dt); const k = q.tm > 0 ? Math.sin((1 - q.tm / 1.6) * Math.PI) : 0; q.an.y = k * 1.7; q.an.w = (1 - k) * .5 * Math.sin(t * .6);
    q.anel -= dt; if (q.anel < 0 && agua.gota) { q.anel = ra(.9, 1.6); agua.gota(x + Math.sin(q.rumo) * .15, z + Math.cos(q.rumo) * .15, .07, .05 + .05 * corre); }
    q.pio -= dt; if (q.pio < 0) { q.pio = ra(70, 170); toca(cIre, .22, ra(.96, 1.04), x, z); } };

  // ---------- libélulas, borboletas e andorinhas: um desenho só, com cópias ----------
  // tipo 0 libélula (asas de vidro que tremem), 1 borboleta (asas largas que batem devagar), 2 andorinha (asas de foice)
  const NI = 20, iP = new Float32Array(NI * 3), iQ = new Float32Array(NI * 4), iF = new Float32Array(NI * 4), bichos = [];
  {
    const P = [], K = [], I = [], quad = (pts, k) => { const b = P.length / 3; for (const p of pts) { P.push(...p); K.push(k); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    quad([[-.5, 0, -.5], [.5, 0, -.5], [.5, 0, .5], [-.5, 0, .5]], 0); quad([[0, -.5, -.5], [0, .5, -.5], [0, .5, .5], [0, -.5, .5]], 0); // corpo em cruz
    for (const la of [1, -1]) { quad([[0, 0, .05], [la, 0, .05], [la, 0, .5], [0, 0, .5]], la > 0 ? 1 : 2); quad([[0, 0, -.42], [la, 0, -.42], [la, 0, .03], [0, 0, .03]], la > 0 ? 3 : 4); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(K), 1)); g.setIndex(I);
    const aP = new THREE.InstancedBufferAttribute(iP, 3), aQ = new THREE.InstancedBufferAttribute(iQ, 4), aF = new THREE.InstancedBufferAttribute(iF, 4); aP.setUsage(THREE.DynamicDrawUsage); aQ.setUsage(THREE.DynamicDrawUsage); aF.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', aP); g.setAttribute('iQ', aQ); g.setAttribute('iF', aF); g.instanceCount = 0;
    const m = new THREE.Mesh(g, mat({ side: THREE.DoubleSide, alphaToCoverage: true }, { tSol: L.tSol, tAmb: L.tAmb }, 'attribute vec3 iP;attribute vec4 iQ,iF;attribute float aK;uniform vec3 uSol;varying vec3 vU,vAm;varying vec2 vT;varying float vSo;' + LUZV, `
float tipo=iQ.w,s=iQ.z,k=aK;vec3 p=position;
if(k<.5){p.xy*=tipo<.5?.07:tipo<1.5?.10:.24;if(tipo>1.5)p.z*=.9;}
else{float la=(k<1.5||(k>2.5&&k<3.5))?1.:-1.,fr=k<2.5?1.:0.;
if(tipo<.5){p.x*=.72;p.z=(p.z-(fr>.5?.28:-.2))*.42+(fr>.5?.2:.02);float a=sin(uT*173.+iF.x+fr*1.7)*.42*iF.y+.06;p.y=abs(p.x)*sin(a);p.x*=cos(a);}
else if(tipo<1.5){p.x*=.78;p.z=p.z*1.25;float a=mix(1.38,.12+1.2*(.5+.5*sin(uT*(10.+2.*sin(iF.x))+iF.x)),iF.y);p.y=abs(p.x)*sin(a);p.x*=cos(a);}
else{p.x*=1.25;p.z=(p.z-.05)*.5+(1.-abs(p.x)/1.25)*.18-abs(p.x)*.22;float a=sin(uT*14.+iF.x)*.55*iF.y;p.y=abs(p.x)*sin(a);p.x*=cos(a);}}
vU=vec3(k<.5?position.x+position.y:position.x,position.z,k);vT=vec2(tipo,iF.z);p*=s;float cy=cos(iQ.x),sy=sin(iQ.x),cp=cos(iQ.y),sp=sin(iQ.y);p.yz=vec2(p.y*cp+p.z*sp,-p.y*sp+p.z*cp);p.xz=vec2(p.x*cy+p.z*sy,-p.x*sy+p.z*cy);
vec3 transformed=iP+p;vdLuz(iP,vSo,vAm);`, 'varying vec3 vU,vAm;varying vec2 vT;varying float vSo;', `
float tipo=vT.x,va=vT.y,k=vU.z,a=1.;vec3 c;vec2 w=vec2(abs(vU.x),vU.y);
if(k<.5){c=tipo<.5?mix(vec3(.25,.04,.03),vec3(.03,.10,.22),step(.5,va)):tipo<1.5?vec3(.03,.025,.02):vec3(.018,.022,.035);float la=abs(vU.x)*2.,z=vU.y*2.;
if(tipo<.5){c*=.7+.6*step(.2,vU.y);a=1.-smoothstep(.8,1.,la/(z>.2?mix(1.,.55,smoothstep(.75,1.,z)):mix(.34,.5,smoothstep(-1.,.2,z))));}
else if(tipo<1.5)a=1.-smoothstep(.8,1.,length(vec2(la,z)));
else{float r=z>0.?sqrt(max(1.-z*z,0.)):mix(.12,1.,smoothstep(-1.,-.1,z));a=1.-smoothstep(.8,1.,la/max(r,.05));if(z<-.55)a*=smoothstep(.0,.5,la/max(r,.05)+.6+z);}}
else if(tipo<.5){float e=length(vec2((w.x-.5)*2.,(w.y-(k<2.5?.275:-.195))/.225));a=(1.-smoothstep(.8,1.,e))*(.30+.5*smoothstep(.75,1.,e));c=vec3(.50,.55,.58);}
else if(tipo<1.5){vec2 q=vec2(w.x,(k<2.5?w.y-.28:w.y+.2)*1.9);float e=length(q-vec2(.45,0.))/.56;a=1.-smoothstep(.92,1.,e);c=va<.34?vec3(.75,.58,.04):va<.67?vec3(.62,.22,.03):vec3(.70,.70,.62);c*=1.-.75*smoothstep(.72,.95,e);}
else{float e=w.x;a=1.-smoothstep(.0,.03,abs(w.y)-.17*(1.-e*e));c=vec3(.02,.03,.07);}
if(a<.04)discard;diffuseColor.a=a;diffuseColor.rgb=(c+.004)*(uSolC*vSo*.55+vAm)*.3183;`, 'vdinseto')); m.frustumCulled = false; m.userData.semSombra = true; m.layers.set(1); grupo.add(m); bichos.m = m; bichos.g = g; bichos.at = [aP, aQ, aF];
  }
  const agua0 = (x, z) => beira(x, z) < -.3, pousos = margem && margem.pousos || [], sitios = [...(margem && margem.taboais || []), ...(margem && margem.aguapes || [])].filter(s => Math.hypot(s[0] - CEN[0], s[1] - CEN[1]) < 30);
  // libélula: paira, dá um bote para outro ponto, às vezes pousa na ponta de uma taboa
  for (let i = 0; i < 6; i++) { const s = sitios.length ? sitios[i % sitios.length] : [-19, -3, 2]; bichos.push({ tipo: 0, cor: i % 2, x: s[0] + ra(-1, 1), y: ra(.3, 1.1), z: s[1] + ra(-1, 1), ax: s[0], ay: .6, az: s[1], rumo: ra(0, TAU), t: ra(0, 2), casa: s, pousada: 0, tam: ra(.06, .075), f: ra(0, 9) }); }
  // mais três rondam a água na frente dos pontos de pesca (cadeira da esquerda, lado do píer, cadeira da direita), para ter vida à vista de quem pesca; do pescador elas se afastam sozinhas
  { const bp = margem && margem.beira || []; for (const [ax, d, i] of [[-7.4, 1.2, 0], [4.4, 3.0, 1], [8.6, 1.3, 2]]) { let p = null, m = 3; for (const q of bp) { const e = Math.abs(q.x - ax); if (e < m) { m = e; p = q; } } if (!p) continue; const s = [p.x - p.nx * d, p.z - p.nz * d, 2.2];
    bichos.push({ tipo: 0, cor: i % 2, x: s[0], y: ra(.3, .9), z: s[1], ax: s[0], ay: .6, az: s[1], rumo: ra(0, TAU), t: ra(0, 2), casa: s, pousada: 0, tam: ra(.072, .084), f: ra(0, 9) }); } }
  // borboleta: voo mole e torto sobre o mato do fundo e a beira
  for (let i = 0; i < 4; i++) { const a = ra(.3, Math.PI - .3), r = ra(11, 16.5), x = CEN[0] + Math.cos(a) * r, z = CEN[1] + Math.sin(a) * r; bichos.push({ tipo: 1, cor: i / 4 + .1, x, y: ra(.4, 1.2), z, ax: x, ay: .8, az: z, rumo: ra(0, TAU), t: 0, casa: [x, z, 3.5], pousada: 0, tam: ra(.028, .036), f: ra(0, 9) }); }
  // andorinha: só no fim da tarde, rasante sobre o lago
  for (let i = 0; i < 5; i++) bichos.push({ tipo: 2, dia: i < 2, cor: 0, x: 0, y: -5, z: -20, rumo: 0, t: 0, tam: .13, f: ra(0, 9), fa: ra(0, TAU), ve: ra(.8, 1.15), piu: ra(5, 30) });
  const tarde = () => api.andorinhas === true || api.andorinhas !== false && (GL.clima === 'tarde' || G.uSol.value.y < .5);
  const passoBicho = (b, dt, t) => {
    if (b.tipo === 2) { const u = t * .16 * b.ve + b.fa, x = 2 + Math.sin(u) * 22 + Math.sin(u * 2.3 + b.fa) * 6, z = -24 + Math.sin(u * 1.7 + b.fa * 2) * 13, y = 1.4 + Math.sin(u * 3.1 + b.fa) * 1.25 + .9 * Math.sin(u * .7), dx = x - b.x, dz = z - b.z; b.pit = clamp((y - b.y) / Math.max(Math.hypot(dx, dz), .01), -.8, .8); b.rumo = Math.atan2(dx, dz); b.x = x; b.y = Math.max(.25, y); b.z = z; b.bate = .35 + .65 * (Math.sin(u * 5) > 0 ? 1 : 0); b.piu -= dt; if (b.piu < 0) { b.piu = ra(8, 30); toca(cAnd, .16, ra(.9, 1.1), x, z); } return; }
    b.t -= dt; const lib = b.tipo === 0;
    if (b.pousada > 0) { b.pousada -= dt; b.bate = lib ? 0 : .15; if (dEu(b.x, b.z) < 2.2) b.pousada = 0; if (b.pousada <= 0) b.t = 0; else return; }
    if (b.t <= 0) { const c = b.casa; if (lib && pousos.length && R() < .16) { const p = pousos[R() * pousos.length | 0]; if (Math.hypot(p[0] - b.x, p[2] - b.z) < 9 && dEu(p[0], p[2]) > 3) { b.ax = p[0]; b.ay = p[1] + .02; b.az = p[2]; b.vaiPousar = 1; b.t = 5; return; } }
      for (let k = 0; k < 6; k++) { const a = ra(0, TAU), r = ra(.3, c[2] + 1.6), x = c[0] + Math.cos(a) * r, z = c[1] + Math.sin(a) * r; if (dEu(x, z) > 2.5 && (lib ? beira(x, z) < .6 : beira(x, z) > .4)) { b.ax = x; b.az = z; b.ay = Math.max(chao(x, z), 0) + (lib ? ra(.25, 1.2) : ra(.35, 1.5)); break; } } b.t = lib ? ra(.6, 2.6) : ra(1.5, 4); b.vaiPousar = 0; }
    const dx = b.ax - b.x, dy = b.ay - b.y, dz = b.az - b.z, l = Math.hypot(dx, dy, dz), v = lib ? Math.min(6, l * 5) : 1.1; b.bate = 1;
    if (l > .03) { const s = Math.min(l, v * dt) / l; b.x += dx * s; b.y += dy * s; b.z += dz * s; if (Math.hypot(dx, dz) > .05) { const al = Math.atan2(dx, dz); let e = al - b.rumo; e = Math.atan2(Math.sin(e), Math.cos(e)); b.rumo += clamp(e, -9 * dt, 9 * dt); } } else if (b.vaiPousar) { b.pousada = ra(5, 14); b.vaiPousar = 0; }
    if (!lib) { b.y += Math.sin(t * 7 + b.f) * .5 * dt; b.x += Math.sin(t * 2.3 + b.f) * .4 * dt; b.z += Math.cos(t * 1.9 + b.f) * .4 * dt; } else if (l < .05) { b.x += Math.sin(t * 9 + b.f) * .02 * dt; } };

  // ---------- peixe que sobe e deixa anel; lambaris na beira ----------
  let tSobe = ra(4, 9), tLamb = ra(2, 5); const beiras = (margem && margem.beira || []).filter(p => margem.sossego(p.x, p.z) > .4);
  const sobe = () => { for (let k = 0; k < 12; k++) { const a = ra(0, TAU), r = ra(9, 34), x = eu.x + Math.cos(a) * r, z = eu.z + Math.sin(a) * r; if (beira(x, z) > -2.5 || Math.hypot(x - eu.ix, z - eu.iz) < 7) continue; const f = R(); agua.gota(x, z, .16 + .25 * f, .22 + .5 * f); if (f > .7) agua.gota(x + ra(-.2, .2), z + ra(-.2, .2), .1, .2); const s = som(); if (s && s.toca && r < 26) try { s.toca('plop', .10 + .14 * f, ra(.7, 1.0), { x, z }); } catch (e) { } return; } };
  const lambari = () => { if (!beiras.length || !agua.gota) return; const p = beiras[R() * beiras.length | 0], d = ra(-1.1, -.35), x = p.x + p.nx * d, z = p.z + p.nz * d; if (dEu(x, z) < 3 || Math.hypot(x - eu.ix, z - eu.iz) < 4) return; for (let k = 0, n = 2 + R() * 4 | 0; k < n; k++) agua.gota(x + ra(-.3, .3), z + ra(-.3, .3), .035, .05 + .06 * R()); };

  // na chuva inseto se esconde, andorinha some, e os anéis ficam por conta dos pingos
  let tOlha = 0, n0 = 0, seco = 1; const chove = () => GL.clima === 'chuva' || !!(G.uMolhado && G.uMolhado.value > .55);
  const api = { grupo, pousosG, garcaVoa: true, /* false: a garça fica parada no primeiro pouso, como antes */ andorinhas: null, assobios: false, /* true liga os cantos feitos aqui (quero-quero, andorinha, irerê); desligados porque ninguém os ouviu ainda */ queros, bem, garca, patos, aves, bichos, postes, cantos: [cBem, cQuero, cAnd, cIre].map(Boolean), atualizar(dt, t) {
    tOlha -= dt; if (tOlha < 0) { tOlha = .25; olha(); }
    for (const q of queros) passoQuero(q, dt, t); passoBem(dt, t); passoGarca(dt, t); passoPatos(dt, t); aves.poe();
    const ch = chove(); seco = clamp(seco + (ch ? -dt / 4 : dt / 6)); const ta = tarde() && !ch; let n = 0; for (const b of bichos) { if (b.tipo === 2 ? !(ta || b.dia && !ch && api.andorinhas !== false) : seco <= 0) continue; passoBicho(b, dt, t); iP[n * 3] = b.x; iP[n * 3 + 1] = b.y; iP[n * 3 + 2] = b.z; iQ[n * 4] = b.rumo; iQ[n * 4 + 1] = b.tipo === 2 ? (b.pit || 0) : 0; iQ[n * 4 + 2] = b.tam * (b.tipo === 2 ? 1 : seco); iQ[n * 4 + 3] = b.tipo; iF[n * 4] = b.f; iF[n * 4 + 1] = b.bate; iF[n * 4 + 2] = b.cor; n++; }
    bichos.g.instanceCount = n; for (const a of bichos.at) a.needsUpdate = true;
    tSobe -= dt; if (tSobe < 0) { tSobe = ch ? ra(14, 30) : ra(5, 14); sobe(); } tLamb -= dt; if (tLamb < 0) { tLamb = ra(2.5, 7); if (!ch) lambari(); }
  } };
  // entra na roda de quadros pelo mesmo caminho da estrutura: depois do cenário de perto
  // se alguma coisa aqui der errado no meio do jogo, os bichos somem e a pescaria continua
  const at = perto.atualizar; let vivo = true; perto.atualizar = (dt, t) => { at(dt, t); if (vivo) try { api.atualizar(dt, t); } catch (e) { vivo = false; grupo.visible = false; console.warn('bichos pararam', e); } };
  return api;
}
