/* A remada: move o corpo sentado e o remo juntos, no referencial do barco (x = esquerda, y = cima, z = proa). (dono: caiaque)
   Técnica copiada de manual de canoagem e de clipes reais de remador de passeio: pá entra ao lado do pé, puxa rente ao casco, sai na altura do quadril;
   a força vem do giro do tronco; a mão de cima vai do ombro para a frente, na altura do queixo; o pé do lado que rema empurra o apoio.
   const R = criarRemada(ps);  R.passo(dt, { frente: -1..1, vira: -1..1 (+ = direita), vel: m/s do barco, colo: 0..1 }) -> move tudo e devolve R
   R.forcas = [[N para a frente, distância à esquerda], ...]; R.pas = { L, R } com { p, v, funda 0..1, dentro, entrou, saiu }; R.C e R.Q = meio e giro do remo; R.peso = [lado, frente]. */
import * as THREE from './three.module.js';
import { clamp, lerp, damp, sstep } from './glob.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI, G = PI / 180;
// medidas do barco (py/casco.py)
export const MED = { quadril: [0, .314, -.215], pedal: [.186, .632], piso: .062, meia: 1.21, pa: .235, cano: .0148, pega: .375 };
/* chaves de meia remada, do lado que rema: hora (0 = pá entra), giro do remo (+ = pá à frente), pá para baixo, meio do remo (para o lado, altura, à frente do quadril), giro dos ombros, tronco à frente, tronco para o lado */
const RETA = [[0, 34, 42, .080, .655, .362, 33, 9, 2], [.30, 4, 52, .125, .652, .352, 4, 7, 5], [.60, -29, 36, .115, .680, .335, -27, 4.5, 2.5], [.80, -39, 1, .010, .700, .360, -34, 6, 0]];
// remada larga de um lado só: arco aberto da proa à popa e volta por cima da água
const ARCO = [[0, 35, 34, .115, .590, .378, 37, 9, 2], [.40, 2, 37, .175, .578, .372, 8, 9, 5.5], [.80, -40, 33, .15, .590, .350, -32, 6, 3.5], [1.08, -40, 5, .05, .655, .350, -28, 5, 0], [1.50, 8, -5, .02, .685, .370, 6, 6, -1], [1.84, 35, 9, .09, .660, .385, 35, 8, 0]];
const NV = 8, espelha = v => [-v[0], -v[1], -v[2], v[3], v[4], -v[5], v[6], -v[7]]; // tudo que tem lado troca de sinal
const lados = k => [k[1], k[2], k[3], k[4], k[5], k[6], k[7], k[8]];
const PER = 2, monta = L => { const o = L.slice().sort((a, b) => a.h - b.h), n = o.length; // inclinações sem passar do ponto
  for (let i = 0; i < n; i++) { const a = o[(i + n - 1) % n], b = o[(i + 1) % n], c = o[i]; c.m = []; const da = (c.h - a.h + PER) % PER, db = (b.h - c.h + PER) % PER; for (let k = 0; k < NV; k++) { const sa = (c.v[k] - a.v[k]) / da, sb = (b.v[k] - c.v[k]) / db; c.m[k] = sa * sb <= 0 && k !== 3 ? 0 : (sa * db + sb * da) / (da + db); } } return o; };
const T_RETA = monta([...RETA.map(k => ({ h: k[0], v: lados(k) })), ...RETA.map(k => ({ h: k[0] + 1, v: espelha(lados(k)) }))]), T_ESQ = monta(ARCO.map(k => ({ h: k[0], v: lados(k) }))), T_DIR = monta(ARCO.map(k => ({ h: (k[0] + 1) % 2, v: espelha(lados(k)) })));
const le = (T, h, o) => { h = ((h % PER) + PER) % PER; let i = T.length - 1; while (i > 0 && T[i].h > h) i--; if (T[0].h > h) i = T.length - 1; const a = T[i], b = T[(i + 1) % T.length], d = (b.h - a.h + PER) % PER, u = ((h - a.h + PER) % PER) / d, u2 = u * u, u3 = u2 * u; for (let k = 0; k < NV; k++) o[k] = (2 * u3 - 3 * u2 + 1) * a.v[k] + (u3 - 2 * u2 + u) * d * a.m[k] + (-2 * u3 + 3 * u2) * b.v[k] + (u3 - u2) * d * b.m[k]; return o; };
// parado: remo atravessado na frente da barriga; no colo: deitado em cima das coxas
const PARADO = [0, 3, 0, .585, .300, 0, 3, 0], COLO = [4, 1, .02, .512, .235, 0, 1, 0];

export function criarRemada(ps) {
  const R = { fase: .85, ritmo: 0, sentido: 1, C: new V3(), Q: new Q4(), forcas: [], peso: [0, 0], pas: {}, maos: { L: { p: new V3(), f: new V3(), n: new V3() }, R: { p: new V3(), f: new V3(), n: new V3() } }, eixo: new V3(1, 0, 0), erro: 0, remando: 0, carga: 0, olha: [0, 0], alvo: null };
  for (const s of 'LR') R.pas[s] = { p: new V3(), v: new V3(), ant: new V3(), funda: 0, dentro: false, entrou: false, saiu: false, solta: 9 };
  const a = new Array(NV), b = new Array(NV), c = new Array(NV), P = PARADO.slice(), D = new Array(NV).fill(0), DV = new Array(NV).fill(0), ant = PARADO.slice(), W = { reta: 0, esq: 0, dir: 0, par: 1, colo: 0 };
  let vf = 0, vv = 0, t = 0, sac = 1, pr = true, quieto = 0; const e = new THREE.Euler(), q = new Q4(), q2 = new Q4(), t1 = new V3(), t2 = new V3(), t3 = new V3(), t4 = new V3(), B = new THREE.Matrix4(), X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
  const gira = (x, y, z, o = q) => o.setFromEuler(e.set(x, y, z, 'YXZ'));
  R.zera = (colo = 0) => { pr = true; for (const k in W) W[k] = 0; W[colo ? 'colo' : 'par'] = 1; R.fase = .85; R.remando = R.ritmo = R.carga = 0; }; // colo: começa com o remo deitado nas coxas

  let fo = 0; /* remada forte: mais pás por minuto e o tronco mais à frente */
  R.passo = (dt, i = {}) => {
    t += dt; const f = clamp(i.frente || 0, -1, 1), g = clamp(i.vira || 0, -1, 1), forca = Math.min(1, Math.hypot(f, g)), quer = forca > .12 && !i.colo; vf = damp(vf, f, 5, dt); vv = damp(vv, g, 6, dt);
    // de um lado só quando ele quer virar mais do que andar
    const so = quer ? sstep(.42, .95, Math.abs(vv) / Math.max(.25, Math.hypot(vf, vv))) : 0, esq = vv > 0 ? so : 0, dir = vv < 0 ? so : 0; if (quer) { quieto = 0; const sn = vf < -.15 ? -1 : 1; if (sn !== R.sentido) R.sentido = sn; } else quieto += dt;
    const re = R.sentido < 0, kE = re ? dir : esq, kD = re ? esq : dir; // de ré, para virar à direita quem rema é o lado direito
    const w = { reta: quer ? 1 - kE - kD : 0, esq: quer ? kE : 0, dir: quer ? kD : 0, par: !quer && !i.colo ? 1 : 0, colo: i.colo ? 1 : 0 };
    // para de remar só com a pá fora da água: termina a remada que começou
    const dentro = R.pas.L.dentro || R.pas.R.dentro, solta = !quer && dentro && R.remando > .3 ? 0 : 1; let tot = 0; for (const k in W) { W[k] = damp(W[k], w[k], w[k] > W[k] ? 5.5 * solta : 4.5 * solta, dt); tot += W[k]; }
    R.remando = damp(R.remando, quer || !solta ? 1 : 0, 5, dt);
    // ritmo: 30 a 50 pas por minuto, como no video; no começo a água pesa e a pá anda mais devagar
    fo = damp(fo, quer ? i.forte || 0 : 0, 3, dt); const alvo = quer ? lerp(.29, .50, forca) * (1 + .22 * so) * (1 + .5 * fo) * (1 + .05 * Math.sin(t * .7)) : solta ? 0 : .42; R.ritmo = damp(R.ritmo, alvo, quer ? 3 : 6, dt); R.fase = (R.fase + dt * R.ritmo * PER * R.sentido * (1 - .38 * R.carga) + PER) % PER;
    le(T_RETA, R.fase, a); le(T_ESQ, R.fase, b); le(T_DIR, R.fase, c); const resp = Math.sin(t * 1.5) * .003;
    for (let k = 0; k < NV; k++) P[k] = (a[k] * W.reta + b[k] * W.esq + c[k] * W.dir + PARADO[k] * W.par + COLO[k] * W.colo) / tot;
    // uma remada nunca é igual à outra
    P[0] += Math.sin(R.fase * PI + t * .31) * 1.2 * R.remando; P[1] += Math.sin(t * .53) * .9 * R.remando; P[3] += resp + Math.sin(t * .41) * .006 * R.remando; P[6] += forca * (2.5 + 5 * fo) * R.remando; if (re) P[6] -= 5 * R.remando;
    corpo(P, dt, i); pas(dt, i); return R;
  };

  // remo e corpo a partir das oito medidas
  const u1 = new V3(), u2 = new V3(), u3 = new V3(), u4 = new V3();
  function corpo(P, dt, i) {
    const yw = P[0] * G, pt = P[1] * G, [hx, hy, hz] = MED.quadril; R.eixo.set(Math.cos(pt) * Math.cos(yw), -Math.sin(pt), Math.cos(pt) * Math.sin(yw)); R.C.set(P[2], P[3], hz + P[4]);
    // face da pá virada para trás, sempre em ângulo reto com o cano; no colo ela deita
    const cl = i.colo ? W.colo / (W.colo + W.par + W.reta + W.esq + W.dir) : 0; t1.set(0, .10 + .9 * cl, 1 - .75 * cl).addScaledVector(R.eixo, -(R.eixo.z * (1 - .75 * cl) + R.eixo.y * (.10 + .9 * cl))).normalize(); t2.crossVectors(t1, R.eixo).normalize(); R.Q.setFromRotationMatrix(B.makeBasis(R.eixo, t2, t1));
    // tronco: a bacia gira um pouco, o peito gira tudo. + = ombro esquerdo à frente
    const oy = damp(R.olha[0], clamp(i.olhaY || 0, -1.1, 1.1), 4, dt || 1), op = damp(R.olha[1], clamp(i.olhaP ?? .10, -.4, .6), 4, dt || 1); R.olha[0] = oy; R.olha[1] = op;
    tronco(-P[5] * G, P[6] * G, -P[7] * G, oy, op, P[7] * .0012, Math.abs(P[5]) * .00006);
    let er = 0; // se um braço não alcança, é o remo que vem: a mão nunca larga o cabo
    for (let volta = 0; volta < 4; volta++) { er = 0; const puxa = t4.set(0, 0, 0); for (const s of 'LR') { const k = s === 'L' ? 1 : -1, m = R.maos[s], pega = t1.copy(R.C).addScaledVector(R.eixo, k * MED.pega).clone(); ps.o('clav' + s).copy(ps.o('peito')); ps.poe('clav' + s); const om = ps.poe('braco' + s).clone();
      // ombro vai junto: sobe com a mão alta, avança com a mão longe
      const lo = ps.o('peito').clone().invert(), d = t2.copy(pega).sub(om).applyQuaternion(lo), sob = clamp((d.y + .20) * .75, -.05, .30), fr = clamp((d.z - .26) * 1.15, -.10, .36); q.setFromAxisAngle(Z, k * sob); q2.setFromAxisAngle(Y, -k * fr); ps.o('clav' + s).copy(ps.o('peito')).multiply(q2).multiply(q); ps.poe('braco' + s);
      if (!m.r) m.r = new V3(0, 0, 1); let polo = t3.set(k * lerp(.60, 1.35, clamp(d.y * 2.6 + .75, 0, 1)), -1, -.42).applyQuaternion(ps.o('peito')).clone();
      { /* mecanica75: o cotovelo roda em volta da linha ombro-mão até o antebraço cruzar o cabo com o punho menos torto */ const S9 = ps.p[ps.i['braco' + s]], la = ps['lb' + s], lb = ps['la' + s]; u1.subVectors(pega, S9); let L = u1.length() - .05; u1.normalize(); L = clamp(L, .12, (la + lb) * .995); const ca = clamp((la * la + L * L - lb * lb) / (2 * la * L), -1, 1), sa = Math.sqrt(1 - ca * ca); u2.copy(polo).addScaledVector(u1, -polo.dot(u1)).normalize(); if (volta === 0) { let me = 1e9, ms = 0; for (let j = -4; j <= 4; j++) { const sw = j * .25; u3.copy(u2).applyAxisAngle(u1, sw).multiplyScalar(sa * la).addScaledVector(u1, ca * la); u4.copy(u1).multiplyScalar(L).sub(u3).normalize(); const w9 = Math.asin(clamp(Math.abs(u4.dot(R.eixo)), 0, 1)), cr = Math.max(0, -k * u3.x / la - .05), al = Math.max(0, u3.y / la - .25), c9 = w9 * w9 * (1 + 2 * w9) + .16 * sw * sw + 3 * cr * cr + 3 * al * al; if (c9 < me) { me = c9; ms = sw; } } m.sw = m.sw === undefined ? ms : damp(m.sw, ms, 9, dt); } polo.copy(u2.applyAxisAngle(u1, m.sw)); }
      for (let v = 0; v < 3; v++) { // punho: a mão fica na linha do antebraço, um pouco dobrada para trás
        const an = v ? t1.subVectors(ps.p[ps.i['mao' + s]], ps.p[ps.i['ante' + s]]) : t1.subVectors(pega, ps.p[ps.i['braco' + s]]).add(t2.set(0, .10, 0)); an.normalize(); const des = clamp(an.dot(R.eixo), -.66, .66) * .85; an.addScaledVector(R.eixo, -an.dot(R.eixo)).normalize();
        const n = t2.crossVectors(R.eixo, an).normalize(); m.f.copy(an).multiplyScalar(Math.cos(.20)).addScaledVector(n, -Math.sin(.20)).normalize(); m.n.crossVectors(R.eixo, m.f).normalize(); m.f.addScaledVector(R.eixo, des).normalize(); m.p.copy(pega).addScaledVector(m.f, -.082).addScaledVector(m.n, -.040);
        ps.alcanca('braco' + s, 'ante' + s, 'mao' + s, m.p.clone(), polo, ps['lb' + s], ps['la' + s], ps.polo['cot' + s]); }
      ps.mao(s, m.f, m.n); ps.poe('mao' + s); ps.dedosDe(s, i.solta && i.solta[s] ? 1 - i.solta[s] : .93); const pm = ps.p[ps.i['mao' + s]]; m.erro = t1.copy(pm).addScaledVector(m.f, .082).addScaledVector(m.n, .040).distanceTo(pega); if (m.erro > er) puxa.copy(t1).sub(pega); er = Math.max(er, m.erro); m.pega = pega; } if (er < .0008) break; R.C.addScaledVector(puxa, 1.08); }
    R.erro = er; if (ps.novo) { const N = ps.novo, o = s => i.solta && i.solta[s] > .5 ? null : N.tubo(s, R.C, R.eixo, (s === 'L' ? 1 : -1) * MED.pega, .0165, 'remo'); N.noBarco(dt, { L: o('L'), R: o('R') }); } /* dedos em volta do cabo do remo */ ps.aplica();
  }
  // corpo sentado sem os braços: giro (+ = para a esquerda), tronco à frente, tronco para o lado (+ = para a direita dele), cabeça. Também é usado por js/caiaquepesca.js
  function tronco(gy, inc, lat, oy, op, dx = 0, dy = 0) { const [hx, hy, hz] = MED.quadril, o = n => ps.o(n); ps.p[0].set(hx + dx, hy + dy, hz + .004 + inc * .03);
    o('quadril').copy(gira(-.26, gy * .16, lat * .25)); o('lombar').copy(gira(-.17 + inc * .30, gy * .40, lat * .55)); o('torax').copy(gira(.02 + inc * .72, gy * .74, lat * .85)); o('peito').copy(gira(.09 + inc * 1.05, gy, lat)); for (const n of ['lombar', 'torax', 'peito', 'pescoco']) ps.poe(n);
    // cabeça olha para onde vai; acompanha um nada do tronco
    o('pescoco').copy(gira(.10 + inc * .5 + op * .3, gy * .42 + oy * .5, lat * .5)); ps.poe('cabeca'); o('cabeca').copy(gira(op, gy * .10 + oy, lat * .12)); pernas(P); }
  /* R.assento = { pe: [para o lado, para a frente], piso }: sentado em cadeira, joelho dobrado e sola no convés (js/lancha.js) */ R.tronco = tronco; R.pernas = () => pernas(P);
  // pernas esticadas no apoio de pé; quem rema de um lado empurra com o pé daquele lado
  function pernas(P) { for (const s of 'LR') { const k = s === 'L' ? 1 : -1, V9 = R.assento, [px, pz] = V9 ? V9.pe : MED.pedal, PE = V9 ? 0 : .92, emp = clamp(P[1] * k / 45, 0, 1) * R.remando; ps.poe('coxa' + s); const qp = ps.o('pe' + s); qp.setFromAxisAngle(Y, k * .10).multiply(q.setFromAxisAngle(X, -PE + emp * .05));
    // sola encostada no pedal, calcanhar no piso
    if (V9 && V9.joelho) { qp.setFromAxisAngle(X, 1.2); ps.alcanca('coxa' + s, 'perna' + s, 'pe' + s, t3.set(k * .15, V9.piso + .10, MED.quadril[2] - .30).clone(), t1.set(k * .10, -.25, 1).clone(), ps['lc' + s], ps['lp' + s], ps.polo['joe' + s]); ps.poe('pe' + s); ps.o('ponta' + s).copy(qp); ps.poe('ponta' + s); continue; } const n = t1.set(0, 1, 0).applyQuaternion(qp), fr = t2.set(0, 0, 1).applyQuaternion(qp), alvo = t3.set(k * px, (V9 ? V9.piso : MED.piso) + .012, pz - .055).addScaledVector(n, .100).addScaledVector(fr, .050).clone();
    ps.alcanca('coxa' + s, 'perna' + s, 'pe' + s, alvo, t1.set(k * .07, 1, .12).clone(), ps['lc' + s], ps['lp' + s], ps.polo['joe' + s]); ps.poe('pe' + s); ps.o('ponta' + s).copy(qp); ps.poe('ponta' + s); } }
  // as pás: onde estão, a que velocidade, quanto entraram na água; e a força que fazem
  function pas(dt, i) { const u = i.vel || 0; R.forcas.length = 0; let car = 0; for (const s of 'LR') { const k = s === 'L' ? 1 : -1, p = R.pas[s]; p.p.copy(R.C).addScaledVector(R.eixo, k * (MED.meia - MED.pa)); if (pr) p.ant.copy(p.p); p.v.subVectors(p.p, p.ant).multiplyScalar(dt > 0 ? 1 / dt : 0); p.ant.copy(p.p);
      const rol = i.rola || 0, y = p.p.y - p.p.x * rol * -1, inc = Math.abs(R.eixo.y); p.funda = clamp((MED.pa * inc + .06 - y) / (2 * MED.pa * inc + .06), 0, 1); const d = p.funda > .22; p.entrou = d && !p.dentro; p.saiu = !d && p.dentro; p.dentro = d; p.solta = d ? 0 : p.solta + dt;
      if (d) { const rel = u + p.v.z * 1.44 /* menos remadas, cada uma empurra mais: o caiaque anda igual */, F = clamp(-rel * Math.abs(rel) * 330, -120, 120) * p.funda * sstep(0, .25, R.remando); R.forcas.push([F, p.p.x]); car = Math.max(car, Math.abs(F) / 120); } }
    R.carga = damp(R.carga, car, 9, dt); R.peso = [-P[7] * .0045 - P[2] * .10 * R.remando, P[6] * G * .20]; pr = false; }
  R.pose = P; return R;
}
