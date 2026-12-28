/* Subir e descer do caiaque: agacha na beira, põe um pé no fundo do barco, passa o peso, traz o outro pé, senta, estica as pernas e pega o remo. (dono: caiaque)
   Tudo no referencial do barco (x = esquerda, y = cima, z = proa), que é também o do corpo. Descer é o mesmo caminho de volta.
   const E = criarEmbarque(ps);  E.passo(u, { lado: +1 beira à esquerda | -1 à direita, longe: m do meio do barco até onde ele está, alto: m do chão da beira acima da água, remo: { C, eixo } })  u = 0 em pé na beira .. 1 sentado com o remo no colo.
   E.remoK = 0 remo deitado na borda .. 1 no colo (caiaque.js desenha o remo por aí). E.dentro = quanto do peso já está no barco. */
import * as THREE from './three.module.js';
import { clamp, lerp } from './glob.js';
import { MED } from './remada.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, S5 = u => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); }, fx = (t, a, b) => S5((t - a) / (b - a));
export const DURA = 5.2; // segundos do caminho inteiro
export const GUARDADO = { C: s => [-s * .285, .232, .12], eixo: [0, 0, 1] }; // remo deitado na borda do lado de fora, enquanto ninguém está no barco
// curva suave por pontos: [hora, valores...]
const curva = L => { const n = L[0].length - 1; return (t, o) => { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const a = L[i], b = L[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u, p = L[i - 1], q = L[i + 2]; for (let k = 1; k <= n; k++) { const d = (b[k] - a[k]) / h, m = (x, y) => !x || !y ? 0 : x * y <= 0 ? 0 : 2 * x * y / (x + y), ma = p ? m((a[k] - p[k]) / (a[0] - p[0]), d) : 0, mb = q ? m(d, (q[k] - b[k]) / (q[0] - b[0])) : 0; o[k - 1] = (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * ma + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * h * mb; } return o; }; };
export function criarEmbarque(ps) {
  const E = { remoK: 0, dentro: 0, erro: 0, mao: { L: new V3(), R: new V3() } }, e = new THREE.Euler(), q = new Q4(), q2 = new Q4(), t1 = new V3(), t2 = new V3(), t3 = new V3(), t4 = new V3(), X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), o = n => ps.o(n), gira = (x, y, z, r = q) => r.setFromEuler(e.set(x, y, z, 'YXZ'));
  let chave = '', cB = null; const v = new Array(6), [QX, QY, QZ] = MED.quadril, FY = MED.piso + .008;
  // bacia: x, y, z, inclinação da bacia, tronco à frente, tronco para o lado (+ = para a beira)
  const monta = (s, d, h) => { const H = Math.min(h + .60, .93), hb = Math.min(h + .40, .83); return curva([[0, s * d, h + .893, -.05, .02, .04, 0], [.13, s * (d - .05), h + .70, -.10, .22, .34, .02], [.27, s * lerp(d, .30, .55), Math.min(H, h + .50, .88), -.06, .36, .66, .09], [.33, s * .36, Math.min(hb + .015, .83), -.04, .37, .72, .12], [.40, s * .30, hb, -.02, .36, .74, .12], [.53, s * .09, .765, -.02, .32, .72, .02], [.62, 0, .66, -.08, .24, .62, 0], [.74, 0, .345, -.20, -.12, .30, 0], [.80, QX, QY, QZ, -.24, .12, 0], [1, QX, QY, QZ, -.26, .05, 0]]); };
  const pes = { L: [0, 0, 0, 0, 0], R: [0, 0, 0, 0, 0] };
  const pv = [0, 0, 0, 0], cP = { L: null, R: null };
  // caminho do pé: levanta, atravessa por cima da beira e da borda do barco, desce no fundo. [hora, x, y, z, ponta para baixo]
  const caminho = (k, s, d, h) => { const l = k === 'L' ? 1 : -1, dentro = l !== s, x0 = s * d + l * .105, x1 = l * .10, z0 = dentro ? -.02 : -.06, z1 = dentro ? .17 : .20, bor = .285, alto = Math.max(h + .075, bor), xe = s * Math.min(.40, d - .22); return curva([[0, x0, h + .006, z0, 0], [.20, lerp(x0, xe, .10), Math.max(h + .05, lerp(h, alto, .75)), z0, .22], [.52, xe, alto, lerp(z0, z1, .45) + .03, .12], [.70, lerp(xe, x1, .5), lerp(FY, Math.max(alto, bor), .56), lerp(z0, z1, .8) + .02, -.06], [1, x1, FY, z1, 0]]); };
  function pe(k, u, s, d, h) { // [x, y, z, giro para fora, ponta para baixo]
    const f = pes[k], l = k === 'L' ? 1 : -1, dentro = l !== s, a = dentro ? .15 : .42, b = dentro ? .385 : .635, w = clamp((u - a) / (b - a)); // dentro: o pé do lado do barco, que entra primeiro
    cP[k](w, pv); f[0] = pv[0]; f[1] = pv[1]; f[2] = pv[2]; f[3] = .10 * l; f[4] = pv[3];
    // estica a perna até o pedal, um pé de cada vez, arrastando o calcanhar
    const g = fx(u, dentro ? .80 : .85, dentro ? .92 : .97); if (g > 0) { const [px, pz] = MED.pedal; f[0] = lerp(f[0], l * px, g); f[2] = lerp(f[2], pz - .055, g); f[1] = lerp(f[1], MED.piso + .012, g) + .035 * Math.sin(Math.PI * g); f[4] = lerp(f[4], -.92, S5(g)); f[5] = g; } else f[5] = 0; return f; }
  const alvoCano = (s, C, eixo, off, m) => { const pg = t1.copy(C).addScaledVector(eixo, off), an = t2.copy(pg).sub(ps.p[ps.i['braco' + s]]).normalize(); an.addScaledVector(eixo, -an.dot(eixo)).normalize(); const n = t3.crossVectors(eixo, an).normalize(); m.f.copy(an).multiplyScalar(.98).addScaledVector(n, -.2).normalize(); m.n.crossVectors(eixo, m.f).normalize(); m.p.copy(pg).addScaledVector(m.f, -.082).addScaledVector(m.n, -.040); return m; };
  const M = { L: { p: new V3(), f: new V3(0, 0, 1), n: new V3(0, -1, 0) }, R: { p: new V3(), f: new V3(0, 0, 1), n: new V3(0, -1, 0) } }, W = { p: new V3(), f: new V3(), n: new V3() }, eixoL = new V3(), mb = new THREE.Matrix4(), qa = new Q4(), qb = new Q4(), base = (m, r) => r.setFromRotationMatrix(mb.makeBasis(t1.crossVectors(m.n, m.f).normalize(), m.n, m.f)), mis = (m, w, k) => { m.p.lerp(w.p, k); base(m, qa); base(w, qb); qa.slerp(qb, k); m.f.set(0, 0, 1).applyQuaternion(qa); m.n.set(0, 1, 0).applyQuaternion(qa); };
  E.passo = (u, d) => {
    const s = d.lado, ch = s + '|' + d.longe.toFixed(3) + '|' + d.alto.toFixed(3); if (ch !== chave) { chave = ch; cB = monta(s, d.longe, d.alto); for (const k of 'LR') cP[k] = caminho(k, s, d.longe, d.alto); } cB(u, v); const [bx, by, bz, bac, inc, lat] = v, la = -lat * s, gy = -s * .28 * fx(u, .10, .30) * (1 - fx(u, .50, .66)); // olha e vira um pouco para o barco
    ps.p[0].set(bx, by, bz); o('quadril').copy(gira(bac * .8, gy * .5, la * .4)); o('lombar').copy(gira(bac * .3 + inc * .35, gy * .7, la * .7)); o('torax').copy(gira(inc * .72, gy * .9, la * .9)); o('peito').copy(gira(.09 + inc, gy, la)); for (const n of ['lombar', 'torax', 'peito', 'pescoco']) ps.poe(n);
    const ol = fx(u, .04, .14) * (1 - fx(u, .86, .98)); o('pescoco').copy(gira(.10 + inc * .55 + ol * .14, gy * .8 - s * .16 * ol * (1 - fx(u, .4, .6)), la * .4)); ps.poe('cabeca'); o('cabeca').copy(gira(.08 + ol * .42, gy - s * .30 * ol * (1 - fx(u, .4, .6)), 0));
    let err = 0; for (const k of 'LR') { const l = k === 'L' ? 1 : -1, f = pe(k, u, s, d.longe, d.alto); ps.poe('coxa' + k); const qp = o('pe' + k); qp.setFromAxisAngle(Y, f[3]).multiply(q.setFromAxisAngle(X, f[4])); const n = t1.set(0, 1, 0).applyQuaternion(qp), fr = t2.set(0, 0, 1).applyQuaternion(qp), alvo = t3.set(f[0], f[1], f[2]).addScaledVector(n, .100).addScaledVector(fr, .050 * f[5]).clone();
      ps.alcanca('coxa' + k, 'perna' + k, 'pe' + k, alvo, t1.set(l * lerp(.42, .07, f[5]), lerp(.15, 1, fx(u, .62, .84)), 1).clone(), ps['lc' + k], ps['lp' + k], ps.polo['joe' + k]); err = Math.max(err, ps.poe('pe' + k).distanceTo(alvo)); ps.poe('pe' + k); o('ponta' + k).copy(qp); ps.poe('ponta' + k); } E.erro = err;
    // mãos: a do lado da beira apoia nela e depois na borda do barco; a outra vai para a borda de fora; no fim as duas pegam o remo
    E.remoK = fx(u, .885, .985); for (const k of 'LR') { const l = k === 'L' ? 1 : -1, m = M[k], deBeira = l === s; o('clav' + k).copy(o('peito')); ps.poe('clav' + k); ps.poe('braco' + k); const om = ps.p[ps.i['braco' + k]];
      // solta ao lado do corpo
      m.p.copy(om).add(t1.set(l * .10, -.50, .10 + .06 * inc)); m.f.set(l * .06, -1, .18).normalize(); m.n.set(-l, 0, .1).addScaledVector(m.f, -m.n.dot(m.f)).normalize(); let dedo = .34;
      const ap = (x, y, z, a, b, c, g, w = W) => { const kk = fx(u, a, b) * (1 - fx(u, c, g)); if (kk <= 0) return 0; w.f.set(l * -.25, -.12, .95).normalize(); w.n.set(0, -1, 0).addScaledVector(w.f, w.f.y).normalize(); w.p.set(x, y, z).addScaledVector(w.f, -.082).addScaledVector(w.n, -.030); mis(m, w, kk); return kk; }; const bo = .186;
      if (deBeira) { ap(s * Math.max(d.longe - .16, .52), Math.max(d.alto + .01, -.05), .22, .14, .27, .40, .52); ap(s * .365, bo, .02, .50, .62, .76, .86); } else { ap(-s * .355, bo, .10, .30, .43, .80, .90); }
      if (deBeira) { const kk = fx(u, .77, .88); if (kk > 0) { const cx = ps.p[ps.i['coxa' + k]]; W.p.set(l * .125, .455, cx.z + .22); W.f.set(-l * .25, -.10, 1).normalize(); W.n.set(0, -1, 0).addScaledVector(W.f, W.f.y).normalize(); mis(m, W, kk); } }
      if (d.remo) { const pega = deBeira ? fx(u, .90, .985) : fx(u, .77, .885); if (pega > 0) { eixoL.copy(d.remo.eixo); alvoCano(k, d.remo.C, eixoL, deBeira ? l * MED.pega : lerp(-.10, l * MED.pega, fx(u, .885, .96)), W); mis(m, W, pega); dedo = lerp(dedo, .93, pega); } }
      ps.alcanca('braco' + k, 'ante' + k, 'mao' + k, t4.copy(m.p).clone(), t1.set(l * .9, -.6, -.7).applyQuaternion(o('peito')).clone(), ps['lb' + k], ps['la' + k], ps.polo['cot' + k]); ps.mao(k, m.f, m.n); ps.poe('mao' + k); ps.dedosDe(k, dedo); E.mao[k].copy(ps.p[ps.i['mao' + k]]); }
    E.dentro = fx(u, .30, .56); ps.aplica(); return E; };
  return E;
}
