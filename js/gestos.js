// Gestos medidos em vídeo real (briga, fisgada e arremesso): onde a mão, o tronco e o joelho estão em cada instante. Só diz a pose; quem move é corpo.js.
// Regra do dono: a vara é do jogador. O ciclo daqui só entra quando ele está recolhendo ou sem mandar; mandando, a vara vai aonde ele quer e o corpo acompanha a mão.
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, G = Math.PI / 180, mole = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/* cada linha: [instante, vara em graus, mão para o lado, altura e frente da pega (m), tronco (+ = para a frente), giro do ombro, joelho (m que o quadril desce), giro do quadril, quanto o cotovelo da vara abre, e o da manivela, peso para a frente (m)] */
export const POSES = {
  bomba: [[0, 32, -0.137, 0.745, 0.085, 0.4, 0.09, 0.02, 0.4, 0.465, 1.236, 0.07], [0.55, 57, -0.02, 0.8, 0.13, -0.05, -0.08, 0.0, 0.44, 1.2, 1.839, 0.09], [1, 64, 0.03, 0.84, 0.116, 0.0, -0.2, -0.002, 0.4, 1.246, 2.6, 0.07]],
  aguenta: [[0, 30, -0.156, 0.967, 0.133, 0.458, 0.223, 0.044, 0.278, -1.142, 0.066, 0.077], [0.33, 47, -0.231, 1.012, 0.183, 0.197, 0, 0.05, 0.171, -1.563, 1, 0.078], [0.62, 55, -0.21, 0.978, 0.243, 0.198, -0.191, 0.05, 0.113, -1.115, 0.892, 0.071], [1, 68, -0.329, 1.034, 0.082, -0.096, -0.312, 0.05, 0.309, -1.063, -0.789, 0.093]],
  couro: [[0, 72, -0.12, 1.02, 0.185, 0.17, 0.12, 0.05, -0.25, 0.7, 2.4, 0.02], [0.5, 76, -0.05, 1.07, 0.16, 0.02, 0.08, 0.05, -0.3, 0.85, 2.5, 0.03], [1, 82, -0.02, 1.09, 0.18, 0.0, 0.08, 0.045, -0.3, 0.7, 2.4, 0.03]],
  couroDesce: [[0, 58, -0.016, 1.044, 0.196, 0.41, -0.1, 0.035, -0.29, 0.236, 2.7, 0.1], [1, 58, -0.016, 1.044, 0.196, 0.41, -0.1, 0.035, -0.29, 0.236, 2.7, 0.1]],
  couroRecolhe: [[0, 73, -0.131, 0.37, 0.58, -0.042, -0.167, 0.048, 0.082, 2.463, 0.361, 0.065], [1, 73, -0.131, 0.37, 0.58, -0.042, -0.167, 0.048, 0.082, 2.463, 0.361, 0.065]],
  fisga: [[0, 15, 0.215, 0.93, -0.03, 0.06, -0.3, 0.035, 0.36, -0.18, 1.25, -0.094], [0.23, 19, 0.2, 0.97, -0.01, 0.18, -0.53, -0.02, 0.36, -0.177, 0.5, -0.12], [0.56, 50, 0.12, 0.89, 0.2, 0.31, -0.55, -0.12, 0.44, -0.3, 0, -0.02], [0.9, 80, 0.1, 0.82, 0.35, 0.44, -0.52, -0.09, 0.37, 0, 0.3, 0.0], [1.3, 102, 0.08, 0.92, 0.32, 0.0, -0.37, -0.09, 0.34, 0.4, 0.6, 0.02]],
  lance: [[-1, 20, -0.022, 0.936, 0.194, -0.05, 0.55, -0.019, -0.397, 2.66, -0.071, 0.064], [0, 104, -0.146, 1.121, 0.309, -0.18, 0.68, -0.03, -0.3, 1.064, 0.955, 0.05], [0.34, 61, 0.143, 1.091, 0.272, 0.04, 0.58, 0.0, -0.3, 1.276, 1.015, 0.03], [0.62, 48, 0.14, 1.101, 0.226, 0.02, 0.63, -0.02, -0.372, 1.253, 1.006, 0.046], [1.3, 41, 0.151, 1.108, 0.214, 0.02, 0.582, -0.023, -0.459, 1.351, 1.301, 0.05]],
};
/** pose no instante u, com passagem macia entre as linhas */
export function pose(nome, u, o) { const K = POSES[nome]; let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = cl((u - a[0]) / (b[0] - a[0])); o.el = (a[1] + (b[1] - a[1]) * k) * G; let j = 2; for (const c of ['x', 'y', 'z', 'inc', 'tor', 'py', 'quad', 'abE', 'abD', 'pz']) { o[c] = a[j] + (b[j] - a[j]) * k; j++; } return o; }
const CH = ['el', 'x', 'y', 'z', 'inc', 'tor', 'py', 'quad', 'abE', 'abD', 'pz'];
export function criarGestos() {
  const o = {}, r = { on: 0, solto: 0 }, p = { bomba: 0, aguenta: 0, couro: 0, couroDesce: 0, couroRecolhe: 0, manda: 0 }; let seg = 0, puxo = 0, ag = 0; for (const c of CH) r[c] = 0;
  const G9 = { fisgou: 9, r };
  /** briga: e = estado que vem do jogo, el = altura que o dedo pediu (rad), livre = quanto o jogador (ou a vara deitada, ou a ponta na água) está mandando, de 0 a 1 */
  G9.briga = (dt, e, el, h, livre, forca) => {
    const f = e.fase, couro = e.couro && (e.kg || 0) > 12, leve = f === 'leve', corre = (e.solta || 0) > .12, segura = f === 'segura'; seg = segura && corre ? seg + dt : segura ? seg : Math.max(0, seg - dt * 4);
    const quer = f === 'mando' ? 'manda' : segura ? 'aguenta' : couro ? f === 'desce' ? 'couroDesce' : f === 'baixo' ? 'couroRecolhe' : 'couro' : leve ? 'manda' : 'bomba', v = quer === 'couroDesce' || quer === 'couroRecolhe' ? 7 : 5; let s = 0; for (const n in p) { p[n] += ((n === quer ? 1 : 0) - p[n]) * (1 - Math.exp(-v * dt)); s += p[n]; }
    puxo += dt; ag = segura ? ag + cl(cl((h - .15) / .5) - ag, -1.2 * dt, .5 * dt) : cl((r.el / G - 30) / 39); /* a vara leva 2 s para subir de 30 a 70 graus com o peixe correndo */ for (const c of CH) r[c] = 0; const u = cl((h - .15) / .73);
    for (const n in p) { const w = p[n] / s; if (w < .004) continue; if (n === 'manda') { pose('bomba', cl((el / G - 31) / 29, 0, 1.25), o); o.el = el; } else { pose(n, n === 'aguenta' ? ag : u, o); if (n === 'aguenta') { const pu = Math.sin(puxo * 6) * cl((seg - .8) / .8) * (corre ? 1 : .3); o.el += pu * 6 * G; o.inc -= pu * .04; } /* puxadinhas de 1 s */ } for (const c of CH) r[c] += o[c] * w; }
    r.on = 1 - livre; return r; };
  /** fisgada: o ombro gira, o joelho dobra e só então a vara sobe. t = segundos desde a ferrada; de lado = varrida curta com a vara na linha da água */
  G9.fisga = (t, lado) => { pose('fisga', t + .08, r); if (lado) { r.el = (15 + 30 * mole(.05, .42, t)) * G; r.py *= .5; } r.az = lado ? -.75 * mole(.02, .40, t) : 0; r.on = 1 - mole(1.15, 1.6, t); return r; };
  /** arremesso: t < 0 carregando (k = 0 ponta baixa, 1 lá atrás); depois a ida para a frente */
  G9.lance = (t, k) => { if (t < 0) pose('lance', k - 1, r); else { pose('lance', t, r); const f = 1 - mole(0, .30, t); if (k < 1 && f > 0) { pose('lance', k - 1, o); const m = {}; pose('lance', 0, m); for (const c of CH) r[c] += (o[c] - m[c]) * f; } } r.on = 1; return r; };
  return G9;
}
