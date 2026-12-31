/* Física do caiaque, sem desenho nenhum: roda igual no jogo e no teste (node). (dono: caiaque)
   Referencial do barco: frente = (sen r, -cos r), esquerda = (-cos r, -sen r) no plano (x, z) do jogo; rumo 0 = -z, cresce para +x (direita).
   const F = criarFisica({ fundo(x, z) -> metros de água (negativo = terra), tocos: [[x, z, raio]], caixa: { x0, x1, z0, z1 } });
   F.poe(x, z, rumo);  F.passo(dt, { rema: [força para a frente em N, distância lateral em m (+ = esquerda), força de lado], vento: [vx, vz], puxa: [fx, fz, px, pz], onda, peso: [lado, frente], trava: freio extra em N por m/s (pescando, a âncora de deriva segura o barco) });
   F.x F.z F.rumo F.u (m/s para a frente) F.v (m/s para a esquerda) F.w (giro, rad/s, + = direita) F.rola F.arfa F.sobe; F.bateu = força da batida no quadro; F.encosta = 0..1 casco na margem. */
export const BARCO = { proa: 1.74, popa: -1.70, boca: .40, calado: .104, massa: 128, quadril: -.215 };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
// casco visto de cima em círculos: [posição ao longo, raio]. Nada enrosca porque não há quina
export const BOLAS = [[1.60, .13], [1.34, .235], [1.0, .32], [.55, .38], [0, .40], [-.55, .395], [-1.0, .36], [-1.32, .30], [-1.54, .16]];

export function criarFisica({ fundo = () => 3, tocos = [], caixa = null, casco = null } = {}) {
  const F = { x: 0, z: 0, rumo: 0, u: 0, v: 0, w: 0, rola: 0, arfa: 0, sobe: 0, vr: 0, va: 0, vs: 0, bateu: 0, batX: 0, batZ: 0, encosta: 0, raspa: 0 };
  // massa com a água que vai junto: pouco de frente, muito de lado
  const K9 = casco, M = K9 ? K9.massa : BARCO.massa, MU = M * 1.06, MV = M * 1.65, IY = K9 ? K9.giro : 98, IR = 13, IP = 62, BL = K9 ? K9.bolas : BOLAS, RASO = K9 ? K9.raso : .12;
  F.poe = (x, z, r = F.rumo) => { F.x = x; F.z = z; F.rumo = r; F.u = F.v = F.w = 0; F.vr = F.va = F.vs = 0; };
  F.mundo = (l, f) => { const s = Math.sin(F.rumo), c = Math.cos(F.rumo); return [F.x + s * f - c * l, F.z - c * f - s * l]; }; // (esquerda, frente) -> (x, z)
  F.local = (x, z) => { const s = Math.sin(F.rumo), c = Math.cos(F.rumo), a = x - F.x, b = z - F.z; return [-c * a - s * b, s * a - c * b]; };
  // onde a linha puxa o barco: a vara fica apontada mais para a proa do que para o lado, e é isso que vira o barco para o peixe
  F.puxao = (x, z) => { const a = Math.atan2(x - F.x, -(z - F.z)) - F.rumo, r = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.1, 1.1); return F.mundo(-Math.sin(r) * 1.1, BARCO.quadril + .55 + Math.cos(r) * 1.1); };
  // empurrão num ponto do casco (N·s), com o giro que ele causa
  const empurra = (jx, jz, l, f) => { const s = Math.sin(F.rumo), c = Math.cos(F.rumo), jf = s * jx - c * jz, jl = -c * jx - s * jz; F.u += jf / MU; F.v += jl / MV; F.w += (jf * l - jl * f) / IY; };
  const solido = (x, z) => { // quanto de terra ou raso há no ponto: menos de 12 cm de água encosta o casco
    let d = fundo(x, z); if (caixa) d = Math.min(d, (x - caixa.x0) * .6 + .12, (caixa.x1 - x) * .6 + .12, (z - caixa.z0) * .6 + .12, (caixa.z1 - z) * .6 + .12); return d; };
  function choques(dt) {
    F.encosta = Math.max(0, F.encosta - dt * 2.5); for (const [f, r] of BL) {
      let [bx, bz] = F.mundo(0, f);
      for (const t of tocos) { const dx = bx - t[0], dz = bz - t[1], d = Math.hypot(dx, dz) || 1e-4, p = r + t[2] - d; if (p > 0) toque(dx / d, dz / d, p, f, r, .18, .10, dt); }
      // margem: olha a água no contorno do círculo e sai para o lado mais fundo
      const lim = RASO; let nx = 0, nz = 0, pior = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, cx = Math.cos(a), cz = Math.sin(a), d = solido(bx + cx * r, bz + cz * r); if (d < lim) { const q = lim - d; nx -= cx * q; nz -= cz * q; if (q > pior) pior = q; } }
      if (pior > 0) { const n = Math.hypot(nx, nz); if (n > 1e-5) { nx /= n; nz /= n; const e = .12, gr = Math.max(.25, Math.hypot(solido(bx + e, bz) - solido(bx - e, bz), solido(bx, bz + e) - solido(bx, bz - e)) / (2 * e)); F.encosta = Math.min(1, F.encosta + dt * 8); toque(nx, nz, Math.min(pior / gr, .08), f, r, .02, .35, dt); } }
    }
  }
  function toque(nx, nz, p, f, r, volta, atrito, dt) {
    const s = Math.sin(F.rumo), c = Math.cos(F.rumo), nf = s * nx - c * nz, nl = -c * nx - s * nz, l = -nl * r, ff = f - nf * r; // ponto do casco que toca
    F.x += nx * p; F.z += nz * p; const vf = F.u + F.w * l, vl = F.v - F.w * ff, vn = vf * nf + vl * nl;
    const bra = nf * l - nl * ff, k = 1 / MU * nf * nf + 1 / MV * nl * nl + bra * bra / IY; let jn = 0; if (vn < 0) { const j = jn = -(1 + volta) * vn / k; empurra(nx * j, nz * j, l, ff); if (j > F.bateu) { F.bateu = j; F.batX = F.x + s * ff - c * l; F.batZ = F.z - c * ff - s * l; } }
    const tx = -nz, tz = nx, tf = s * tx - c * tz, tl = -c * tx - s * tz, vt = (F.u + F.w * l) * tf + (F.v - F.w * ff) * tl, bt = tf * l - tl * ff, kt = 1 / MU * tf * tf + 1 / MV * tl * tl + bt * bt / IY, mx = atrito * (jn + 14 * dt), jt = clamp(-vt / kt, -mx, mx); empurra(tx * jt, tz * jt, l, ff); F.raspa = Math.max(F.raspa, Math.abs(vt) * (volta < .1 ? 1 : .6));
  }
  F.passo = (dt, e = {}) => {
    F.bateu = 0; F.raspa = 0; const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) miudo(h, e); return F;
  };
  function miudo(h, e) {
    const s = Math.sin(F.rumo), c = Math.cos(F.rumo); let ff = 0, fl = 0, t = 0;
    if (e.rema) for (const [f, l, lado = 0, onde = 0] of Array.isArray(e.rema[0]) ? e.rema : [e.rema]) { ff += f; fl += lado; t += f * l - lado * onde; }
    // peixe puxando: a força entra onde a linha sai da vara
    if (e.puxa) { const [fx, fz, px, pz] = e.puxa, [l, f] = F.local(px, pz), af = s * fx - c * fz, al = -c * fx - s * fz; ff += af; fl += al; t += af * l - al * f; }
    // vento no corpo e no casco: empurra devagar e vira a proa um pouco para fora do vento
    if (e.vento) { const wx = e.vento[0] - (s * F.u - c * F.v), wz = e.vento[1] - (-c * F.u - s * F.v), q = .6 * Math.hypot(wx, wz), wf = s * wx - c * wz, wl = -c * wx - s * wz; ff += q * .42 * wf; fl += q * .95 * wl; t += -q * .95 * wl * .10; }
    if (K9) return K9.agua(F, e, h, { ff, fl, t, MU, MV, IY, s, c, choques });
    // água: de frente escorrega, de lado segura; o quilhote põe o apoio de lado mais para trás, e a proa procura o lado para onde o barco vai
    const u = F.u, v = F.v, w = F.w, en = 1 + F.encosta * 5; ff -= ((6.6 * Math.abs(u) + 4.6) * en + (e.trava || 0)) * u; { const q = Math.abs(u) - 1.75 - (e.forte || 0) * .45; if (q > 0) ff -= Math.sign(u) * q * q * 300; } /* perto da velocidade do casco ele empurra a própria onda: rebocado não passa de uns 2,3 m/s */ const la = (165 * Math.abs(v) + 46) * v * (1 + F.encosta * 2); fl -= la; t -= la * .42; t -= (150 * Math.abs(w) + 34 + 20 * Math.abs(u)) * w * (1 + F.encosta * 3);
    F.u += (ff / MU + v * w * -.4) * h; F.v += (fl / MV + u * w * .25) * h; F.w += t / IY * h;
    const an = F.u * (1 + ((e.vai || 1) - 1) * Math.min(1, Math.max(0, (Math.abs(F.u) - .45) / .6))); /* vai: no rio, longe da margem, cada remada rende mais chão (viagem comprida); encostar e pescar seguem na medida real */ F.x += (s * an - c * F.v) * h; F.z += (-c * an - s * F.v) * h; F.rumo += F.w * h; if (F.rumo > Math.PI) F.rumo -= 2 * Math.PI; if (F.rumo < -Math.PI) F.rumo += 2 * Math.PI;
    choques(h);
    // balanço: rola (+ = para a direita), arfa (+ = proa sobe), sobe. e.onda = [altura no centro, inclinação de lado, inclinação de frente]; e.peso = [corpo para a direita em m, corpo para a frente em m]
    const o = e.onda || [0, 0, 0], p = e.peso || [0, 0]; const tr = 780 * p[0] + (e.tomba || 0) - F.w * F.u * M * .10, tp = -780 * p[1] + ff * .10;
    F.vr += ((o[1] - F.rola) * 330 + tr - F.vr * 46) / IR * h; F.rola += F.vr * h; F.va += ((o[2] - F.arfa) * 1450 + tp - F.va * 330) / IP * h; F.arfa += F.va * h; F.vs += ((o[0] - F.sobe) * 145 - F.vs * 14) * h; F.sobe += F.vs * h;
    F.rola = clamp(F.rola, -.10, .10); F.arfa = clamp(F.arfa, -.032, .032); F.sobe = clamp(F.sobe, -.014, .03);
  }
  return F;
}
