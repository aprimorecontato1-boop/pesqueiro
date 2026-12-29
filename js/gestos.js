// Gestos medidos em vídeo real (briga, fisgada e arremesso): onde a mão, o tronco e o joelho estão em cada instante. Só diz a pose; quem move é corpo.js.
// Regra do dono: a vara é do jogador. O ciclo daqui só entra quando ele está recolhendo ou sem mandar; mandando, a vara vai aonde ele quer e o corpo acompanha a mão.
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, G = Math.PI / 180, mole = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/* cada linha: [instante, vara em graus, mão para o lado, altura e frente da pega (m), tronco (+ = para a frente), giro do ombro, joelho (m que o quadril desce), giro do quadril, quanto o cotovelo da vara abre, e o da manivela, peso para a frente (m)] */
export const POSES = {
  bomba: [[0, 31, -0.215, 0.622, 0.293, 0.321, 0.127, -0.016, 0.382, 0.139, 1.695, 0.109], [0.55, 51, -0.04, 0.506, 0.443, -0.073, 0.014, -0.043, 0.593, 0.233, 0.573, -0.01], [1, 60, 0.085, 0.473, 0.663, -0.231, -0.073, -0.047, 0.534, -0.357, 0.836, -0.02]],
  aguenta: [[0, 30, -0.158, 0.915, 0.107, 0.577, 0.151, 0.05, 0.31, -0.648, 1.117, 0.066], [0.33, 45, -0.188, 0.968, 0.178, 0.248, 0.044, 0.05, 0.102, -1.473, 0.664, 0.07], [0.62, 56, -0.211, 0.994, 0.117, 0.023, -0.073, 0.039, 0.021, -0.861, -0.412, 0.081], [1, 69, -0.215, 1.05, 0.133, -0.16, -0.007, 0.05, 0.003, -1.3, -0.247, 0.083]],
  couro: [[0, 70, -0.099, 0.938, 0.354, 0.121, 0.157, 0.049, -0.173, 0.617, 0.46, 0.075], [0.5, 75, -0.048, 1.156, 0.417, -0.003, -0.034, 0.02, -0.322, 0.735, 0.786, 0.088], [1, 80, -0.048, 1.156, 0.417, -0.1, -0.034, 0.02, -0.322, 0.735, 0.786, 0.088]],
  couroDesce: [[0, 57, -0.16, 1.043, 0.477, 0.409, -0.045, 0.033, -0.09, 2.924, 0.329, 0.039], [1, 57, -0.16, 1.043, 0.477, 0.409, -0.045, 0.033, -0.09, 2.924, 0.329, 0.039]],
  couroRecolhe: [[0, 73, -0.131, 0.37, 0.58, -0.042, -0.167, 0.048, 0.082, 2.463, 0.361, 0.065], [1, 73, -0.131, 0.37, 0.58, -0.042, -0.167, 0.048, 0.082, 2.463, 0.361, 0.065]],
  fisga: [[0, 15, 0.184, 0.767, 0.343, 0.08, -0.215, -0.022, 0.146, -0.31, 1.553, -0.028], [0.23, 20, 0.207, 0.771, 0.392, 0.238, -0.464, -0.014, 0.178, -0.209, 1.459, 0.05], [0.56, 50, 0.208, 0.813, 0.445, 0.348, -0.495, -0.092, 0.241, -1.253, 1.948, 0.063], [0.9, 80, 0.214, 0.779, 0.371, 0.503, -0.478, -0.037, 0.33, -0.755, 1.617, 0.055], [1.3, 100, 0.21, 0.785, 0.338, 0.114, -0.392, -0.04, 0.332, -0.3, 2.092, 0.07]],
  lance: [[-1, 21, -0.142, 0.887, 0.071, -0.094, 0.49, -0.018, -0.183, 1.594, -0.273, 0.068], [0, 104, -0.145, 1.122, 0.354, -0.194, 0.615, -0.022, -0.3, 2.016, 1.021, 0.036], [0.34, 61, 0.177, 1.131, 0.232, 0.089, 0.591, -0.012, -0.267, 0.837, 0.962, 0.096], [0.62, 46, 0.14, 1.103, 0.226, 0.037, 0.457, -0.016, -0.388, 0.931, 0.888, 0.067], [1.3, 40, 0.149, 1.106, 0.196, 0.007, 0.457, -0.018, -0.33, 0.962, 0.989, 0.067]],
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
