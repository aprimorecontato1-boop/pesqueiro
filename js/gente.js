// Pessoas do pesqueiro: corpo com textura de foto e movimento gravado de gente real (Microsoft Rocketbox, licença MIT).
// O jogo mistura os movimentos, prende as mãos na vara e os pés no chão.
import { bin } from './pacote.js';
import * as THREE from './three.module.js';
import { fx, clamp, lerp, damp, sstep } from './glob.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
const tl = new THREE.TextureLoader(), cacheT = {};
export const tex = (u, cor = true, rep = false) => cacheT[u] ||= tl.loadAsync(u).then(t => { if (cor) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
const abre = ab => { const n = new DataView(ab).getUint32(0, true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), 4 + n]; };
const cacheB = {}, molde = u => cacheB[u] ||= bin(u).then(ab => {
  const [cab, o] = abre(ab), geo = p => {
    const g = new THREE.BufferGeometry(), pos = new Uint16Array(ab, o + p.pos, p.n * 4), f = new Float32Array(p.n * 3); for (let i = 0; i < p.n; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = pos[i * 4 + k] / 65535 * p.esc + p.min[k];
    const ib = new THREE.InterleavedBuffer(new Int8Array(ab, o + p.nor, p.n * 4), 4);
    g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 0, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(ab, o + p.uv, p.n * 2), 2, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(ab, o + p.oi, p.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(ab, o + p.op, p.n * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(ab, o + p.ind, p.t * 3), 1)); g.boundingSphere = new THREE.Sphere(new V3(0, 1, 0), 2.2); return g;
  }; cab.cheia = geo(cab.partes[0]); cab.leve = geo(cab.leve[0]); return cab;
});
let MV = null; const movimentos = () => MV ||= bin('gente/movimentos.json').then(ab => {
  const [cab, o] = abre(ab), nb = cab.ossos.length; for (const k in cab.clips) { const c = cab.clips[k]; c.q = Float32Array.from(new Int16Array(ab, o + c.o, c.n * nb * 4), v => v / 32767); c.p = Float32Array.from(new Int16Array(ab, o + c.t, c.n * 3), v => v / 8192); c.v = c.passo / c.dur; c.nb = nb; } return cab;
});

const b1 = new V3(), b2 = new V3(), b3 = new V3(), m4 = new THREE.Matrix4(), qa = new Q4(), qb = new Q4(), qc = new Q4(), t1 = new V3(), t2 = new V3(), t3 = new V3(), t4 = new V3(), eu = new THREE.Euler();
const base = (d, p, q) => { b1.copy(d).normalize(); b2.copy(p).addScaledVector(b1, -p.dot(b1)); if (b2.lengthSq() < 1e-8) b2.set(b1.y, -b1.x, .01); b2.normalize(); b3.crossVectors(b1, b2); return q.setFromRotationMatrix(m4.makeBasis(b1, b2, b3)); };
const ANDAR = ['devagar', 'anda', 'corre', 'corre2'];

export class Pessoa {
  constructor(cab, mov, mat, { parado = 'parado', leve = false } = {}) {
    this.cab = cab; this.mov = mov; this.grp = new THREE.Group(); this.corpo = new THREE.Group(); this.grp.add(this.corpo); this.J = cab.juntas.map(j => new V3(...j)); this.i = Object.fromEntries(cab.ossos.map((o, i) => [o[0], i])); this.pai = cab.ossos.map(o => o[1]); this.parado = parado;
    this.b = cab.ossos.map((o, i) => { const b = new THREE.Bone(); b.name = o[0]; b.position.copy(this.J[i]); if (o[1] >= 0) b.position.sub(this.J[o[1]]); return b; }); this.b.forEach((b, i) => this.pai[i] >= 0 ? this.b[this.pai[i]].add(b) : this.corpo.add(b));
    this.corpo.updateMatrixWorld(true); this.esq = new THREE.Skeleton(this.b); this.q = this.b.map(() => new Q4()); this.p = this.J.map(j => j.clone());
    const m = this.malha = new THREE.SkinnedMesh(leve ? cab.leve : cab.cheia, mat); m.bind(this.esq, new THREE.Matrix4()); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; m.userData.pessoa = this; this.corpo.add(m);
    const J = n => this.J[this.i[n]]; this.dir = {}; this.polo = {};
    for (const s of 'LR') { const k = s === 'L' ? 1 : -1, D = (a, b) => t1.subVectors(J(b), J(a)).normalize().clone(); this.dir['braco' + s] = D('braco' + s, 'ante' + s); this.dir['ante' + s] = D('ante' + s, 'mao' + s); this.dir['mao' + s] = D('mao' + s, 'd31' + s); this.dir['coxa' + s] = D('coxa' + s, 'perna' + s); this.dir['perna' + s] = D('perna' + s, 'pe' + s);
      this.polo['cot' + s] = new V3(.36 * k, -.16, -.92); this.polo['joe' + s] = new V3(.28 * k, -.07, .96); // para onde cotovelo e joelho dobram neste corpo
      const n = t2.subVectors(J('d21' + s), J('mao' + s)).cross(t3.subVectors(J('d51' + s), J('mao' + s))).normalize().clone(); if (n.dot(t2.subVectors(J('d33' + s), J('d31' + s))) < 0) n.negate(); this['palma' + s] = n; this['lb' + s] = J('braco' + s).distanceTo(J('ante' + s)); this['la' + s] = J('ante' + s).distanceTo(J('mao' + s)); this['lc' + s] = J('coxa' + s).distanceTo(J('perna' + s)); this['lp' + s] = J('perna' + s).distanceTo(J('pe' + s)); this['curl' + s] = t2.crossVectors(this.dir['mao' + s], n).normalize().clone(); }
    this.altQ = J('quadril').y; this.altPe = J('peL').y; this.esc = this.altQ / .89518; this.fase = 0; this.vel = 0; this.olha = new V3(0, 0, 1); this.dedos = { L: .3, R: .3 }; this.dedoA = { L: .3, R: .3 }; this.camada = {}; this.mi = mov.ossos.map(n => this.i[n]); this.ac = new Float32Array(this.mi.length * 4); this.ini = Math.random() * 9; this.peP = { L: new V3(), R: new V3() }; this.peQ = { L: new Q4(), R: new Q4() };
  }
  nivel(leve) { const g = leve ? this.cab.leve : this.cab.cheia; if (this.malha.geometry !== g) this.malha.geometry = g; }
  o(n) { return this.q[this.i[n]]; }
  poe(n) { const i = this.i[n], a = this.pai[i]; return this.p[i].copy(this.J[i]).sub(this.J[a]).applyQuaternion(this.q[a]).add(this.p[a]); }
  // braço ou perna alcança um ponto, com cotovelo ou joelho puxado para 'polo'
  alcanca(a, b, c, alvo, polo, la, lb, eixo) {
    const p0 = this.poe(a), d = t1.subVectors(alvo, p0); let L = d.length(); const mx = (la + lb) * .998; if (L > mx) { d.multiplyScalar(mx / L); L = mx; } L = Math.max(L, Math.abs(la - lb) + .02); d.normalize(); const ca = clamp((la * la + L * L - lb * lb) / (2 * la * L), -1, 1), sa = Math.sqrt(1 - ca * ca); t2.copy(polo).addScaledVector(d, -polo.dot(d)).normalize();
    const dir1 = t3.copy(d).multiplyScalar(ca).addScaledVector(t2, sa), joe = t4.copy(p0).addScaledVector(dir1, la), pl = t2.clone(), fim = p0.clone().addScaledVector(d, L); base(this.dir[a], eixo, qa); base(dir1, pl, qb); this.o(a).copy(qb).multiply(qa.invert()); const dir2 = fim.sub(joe).normalize(); { const c = dir2.dot(d), e = dir2.dot(pl); pl.multiplyScalar(c).addScaledVector(d, -e); } /* passo: com a perna toda dobrada a canela rodava 180 graus de uma vez */ base(this.dir[b], eixo, qa); base(dir2, pl, qb); this.o(b).copy(qb).multiply(qa.invert()); this.poe(b); this.poe(c);
  }
  mao(s, frente, palma) { base(this.dir['mao' + s], this['palma' + s], qa); base(frente, palma, qb); const m = this.o('mao' + s).copy(qb).multiply(qa.invert()), a = this.o('ante' + s), e = this.dir['ante' + s]; // metade da torção do pulso vai para o antebraço, como no osso de verdade
    qa.copy(a).invert().multiply(m); if (this.novo) return; /* pescador novo: carne2.js espalha a torção pelo antebraço */ const w = 2 * Math.atan2(qa.x * e.x + qa.y * e.y + qa.z * e.z, qa.w), t = Math.atan2(Math.sin(w), Math.cos(w)); a.multiply(qa.setFromAxisAngle(e, clamp(t, -1.7, 1.7) * .5)); }
  dedosDe(s, k) { // 0 aberta, 1 agarrada
    const m = this.o('mao' + s), e = this['curl' + s]; for (let d = 2; d <= 5; d++) { let q = m; for (let j = 1; j <= 3; j++) { const n = this.o(`d${d}${j}${s}`); n.copy(q).multiply(qa.setFromAxisAngle(e, k * [0, 1.05, 1.32, .86][j] + (d - 2) * .02 * j)); q = n; } }
    let q = m; const p = qc.setFromAxisAngle(this.dir['mao' + s], (s === 'L' ? 1 : -1) * k * .5); for (let j = 1; j <= 3; j++) { const n = this.o(`d1${j}${s}`); n.copy(q); if (j === 1) n.multiply(p); n.multiply(qa.setFromAxisAngle(e, k * [0, .2, .42, .5][j])); q = n; }
  }
  soma(c, u, w) { // acumula um quadro (interpolado) de um movimento gravado
    const n = c.n, f = (((u % 1) + 1) % 1) * n, a = Math.floor(f) % n, b = (a + 1) % n, k = f - Math.floor(f), A = this.ac, q = c.q, nb = c.nb; for (let i = 0; i < nb; i++) { const p = (a * nb + i) * 4, r = (b * nb + i) * 4, o = i * 4; const sd = q[p] * q[r] + q[p + 1] * q[r + 1] + q[p + 2] * q[r + 2] + q[p + 3] * q[r + 3] < 0 ? -k : k; const x = q[p] * (1 - k) + q[r] * sd, y = q[p + 1] * (1 - k) + q[r + 1] * sd, z = q[p + 2] * (1 - k) + q[r + 2] * sd, v = q[p + 3] * (1 - k) + q[r + 3] * sd, s = A[o] * x + A[o + 1] * y + A[o + 2] * z + A[o + 3] * v < 0 ? -w : w; A[o] += x * s; A[o + 1] += y * s; A[o + 2] += z * s; A[o + 3] += v * s; }
    const pa = a * 3, pb = b * 3; this.rx += w * lerp(c.p[pa], c.p[pb], k); this.ry += w * lerp(c.p[pa + 1], c.p[pb + 1], k); this.rz += w * lerp(c.p[pa + 2], c.p[pb + 2], k);
  }
  aplica() { for (let i = 0; i < this.b.length; i++) { const a = this.pai[i]; if (a < 0) { this.b[i].quaternion.copy(this.q[i]); this.b[i].position.copy(this.p[i]); } else this.b[i].quaternion.copy(qa.copy(this.q[a]).invert()).multiply(this.q[i]); } }
  /* e: { vel, vara, maos:{L,R}, olha, pose, carga, gira, lado, curva, giro, clip } — frente = +Z da pessoa */
  atualizar(dt, e = {}) {
    const C = this.mov.clips, v = this.vel = damp(this.vel, e.vel || 0, 10, dt), pose = e.pose || 'pe', alvo = {}, pise = pose === 'pe' ? clamp(Math.abs(e.giro || 0) * .55 - .12, 0, .45) * (v < .3 ? 1 : 0) : 0;
    if (pose === 'cadeira') alvo.senta = 1; else if (pose === 'joelhos') alvo.agacha = 1; else {
      const and = clamp(v / .55); alvo[e.clip || this.parado] = 1 - and; if (and > 0) { let k = 0; while (k < 2 && v > C[ANDAR[k + 1]].v) k++; const u = clamp((v - C[ANDAR[k]].v) / (C[ANDAR[k + 1]].v - C[ANDAR[k]].v)); alvo[ANDAR[k]] = and * (1 - u); alvo[ANDAR[k + 1]] = and * u; } if (pise > 0) { for (const n in alvo) alvo[n] *= 1 - pise; alvo.devagar = (alvo.devagar || 0) + pise; }
    }
    for (const n in alvo) if (!this.camada[n]) this.camada[n] = { w: 0, t: this.ini / C[n].dur % 1 }; let tot = 0, passo = 0, pw = 0; for (const n in this.camada) { const c = this.camada[n]; c.w = this.solto ? damp(c.w, alvo[n] || 0, 9, dt) : alvo[n] || 0; if (c.w < .003 && !alvo[n]) { delete this.camada[n]; continue; } tot += c.w; if (C[n].passo) { passo += c.w * C[n].passo; pw += c.w; } } this.solto = 1;
    this.fase = (this.fase + (pw > .01 ? dt * Math.max(v, pise * 1.3) * pw / passo : 0)) % 1; this.ac.fill(0); this.rx = this.ry = this.rz = 0;
    for (const n in this.camada) { const c = this.camada[n], K = C[n]; if (!K.passo) c.t = (c.t + dt / K.dur) % 1; this.soma(K, K.passo ? this.fase + K.f0 / K.n : c.t, c.w / tot); }
    const A = this.ac; for (let i = 0; i < this.mi.length; i++) this.q[this.mi[i]].set(A[i * 4], A[i * 4 + 1], A[i * 4 + 2], A[i * 4 + 3]).normalize(); this.p[0].set(this.rx, this.ry * this.esc, this.rz * .5);
    // pés: onde o movimento gravado pisa, ou a base firme de quem está pescando
    const car = this.car = damp(this.car || 0, clamp(e.carga || 0), 7, dt), firme = this.firme = damp(this.firme || 0, pose === 'pe' && e.vara && v < .15 ? 1 : 0, 5, dt), gira = this.gira = damp(this.gira || 0, e.gira || 0, 9, dt), curva = this.curva = damp(this.curva || 0, e.curva || 0, 9, dt), lado = this.lado = damp(this.lado || 0, e.lado || 0, 9, dt), mexe = pose === 'pe' && (firme > .01 || car > .01 || Math.abs(gira) > .01 || Math.abs(lado) > .01);
    if (mexe) for (const s of 'LR') { this.poe('coxa' + s); this.poe('perna' + s); this.peP[s].copy(this.poe('pe' + s)); this.peQ[s].copy(this.o('pe' + s)); const k = s === 'L' ? 1 : -1, f = firme * (1 - pise * 2); if (f > .01) { this.peP[s].lerp(t1.set(k * (.15 + car * .05), this.altPe, s === 'L' ? .17 + car * .1 : -.13 - car * .1), f); this.peQ[s].slerp(qa.setFromAxisAngle(Y, s === 'L' ? .12 : -.62), f); } }
    // tronco: balanço do corpo contra o peixe, giro para o arremesso
    const D = qc.setFromEuler(eu.set(-car * .1, gira * .35, lado * .07, 'YXZ')).clone(), soma = n => { const q = this.o(n); q.premultiply(D); }; soma('quadril'); const inc = (x, y, z) => D.multiply(qa.setFromEuler(eu.set(x, y, z, 'YXZ')));
    if (mexe) { this.p[0].y -= (car * .085 + firme * .018); this.p[0].z -= car * .10 - firme * .015; } const cur = curva + car * -.12 + clamp(v - 2) * .04;
    inc(cur * .35, gira * .2, lado * .02); soma('lombar'); inc(cur * .35, gira * .22, lado * .02); soma('torax'); inc(cur * .3, gira * .23, 0); for (const n of ['peito', 'pescoco', 'cabeca', 'clavL', 'bracoL', 'anteL', 'maoL', 'clavR', 'bracoR', 'anteR', 'maoR']) soma(n); for (const n of ['lombar', 'torax', 'peito', 'pescoco', 'cabeca']) this.poe(n);
    for (const s of 'LR') { if (mexe) { this.alcanca('coxa' + s, 'perna' + s, 'pe' + s, t4.copy(this.peP[s]).clone(), t2.set(s === 'L' ? .22 : -.4, 0, 1).clone(), this['lc' + s], this['lp' + s], this.polo['joe' + s]); this.o('pe' + s).copy(this.peQ[s]); this.o('ponta' + s).slerp(this.peQ[s], firme); } else { this.poe('coxa' + s); this.poe('perna' + s); this.poe('pe' + s); } this.poe('ponta' + s); }
    // cabeça: procura o alvo sem perder o balanço natural
    const ol = this.olha.lerp(t1.copy(e.olha || Z).normalize(), 1 - Math.exp(-dt * 5)).normalize(), yw = clamp(Math.atan2(ol.x, ol.z), -1.1, 1.1), pt = clamp(-Math.asin(clamp(ol.y, -1, 1)), -.55, .6), kO = e.livre ? 0 : .85; qa.setFromEuler(eu.set(pt * .5, yw * .5, 0, 'YXZ')); this.o('pescoco').slerp(qa, kO * .55); this.poe('cabeca'); qa.setFromEuler(eu.set(pt, yw, 0, 'YXZ')); this.o('cabeca').slerp(qa, kO);
    // braços: presos na vara, ou soltos no movimento gravado
    const pq = this.o('peito'); for (const s of 'LR') { const k = s === 'L' ? 1 : -1, h = e.maos && e.maos[s]; this.poe('clav' + s);
      if (h) { const cl = this.o('clav' + s); const omb = this.poe('braco' + s), al = t2.copy(h.p).clone(), sob = clamp((al.y - omb.y + .15) * 1.2), fr = clamp((al.z - .3) * 1.2); cl.premultiply(qa.setFromAxisAngle(Z, k * sob * .3)).premultiply(qa.setFromAxisAngle(Y, -k * fr * .25)); this.alcanca('braco' + s, 'ante' + s, 'mao' + s, al, t3.copy(h.polo || t3.set(k * .55, -1, -.35)).applyQuaternion(pq).clone(), this['lb' + s], this['la' + s], this.polo['cot' + s]); this.mao(s, h.f, h.n); this.dedoA[s] = h.pega ?? .85; }
      else { this.poe('braco' + s); this.poe('ante' + s); this.poe('mao' + s); this.dedoA[s] = lerp(.32, .72, sstep(2, 3, v)); }
      this.dedos[s] = damp(this.dedos[s], this.dedoA[s], 12, dt); this.dedosDe(s, this.dedos[s]);
    }
    this.aplica();
  }
}

/* ---------- materiais ---------- */
const TINTA = `#include <map_fragment>
{float mk=clamp((1.-diffuseColor.a)*2.,0.,1.);vec4 tc=vMapUv.x<.5?uCamisa:uBone;float lm=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));vec3 td=tc.rgb*(lm/tc.a);diffuseColor.rgb=mix(diffuseColor.rgb,td,mk);diffuseColor.a=1.;}`;
// a cor escolhida tinge só o tecido: dobras, costuras e botões da foto continuam
export async function materialPescador(cor) {
  const [m, n] = await Promise.all([tex('gente/tiao.webp'), tex('gente/tiao_n.webp', false)]), U = { uCamisa: { value: new THREE.Vector4() }, uBone: { value: new THREE.Vector4() } };
  const mat = fx(new THREE.MeshStandardMaterial({ map: m, normalMap: n, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .82, envMapIntensity: 1 }), s => { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uCamisa,uBone;').replace('#include <map_fragment>', TINTA).replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;mapN.z=sqrt(max(.04,1.-dot(mapN.xy,mapN.xy)));')).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=texture2D(normalMap,vMapUv).b;'); }, 'pescador');
  mat.userData.U = U; vestir(mat, cor); return mat;
}
const linear = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export function vestir(m, r) { const U = m.userData.U; U.uCamisa.value.set(...linear(r.camisa), r.lc ?? .42); U.uBone.value.set(...linear(r.bone), r.lb ?? .42); }
export async function materialGente(nome) {
  const t = await tex(`gente/${nome}.webp`), m = fx(new THREE.MeshStandardMaterial({ map: t, roughness: .8, alphaTest: .42, side: THREE.DoubleSide, envMapIntensity: 1 }), null, 'npc'); m.userData.luz = { uLz: { value: new THREE.Vector2(1, 1) }, uLA: { value: new V3() } }; return m;
}
export const carregarPessoa = async (arq, mat, op) => { const [c, v] = await Promise.all([molde(`gente/${arq}.json`), movimentos()]); return new Pessoa(op && op.juntas ? { ...c, juntas: op.juntas(c.juntas, c.ossos) } : c, v, mat, op); };
