// Hora e tempo de verdade: onde estão o sol e a lua agora e como está o clima, tudo só com conta (sem desenho, sem internet, sem pedir localização).
// Mesma data e hora dão sempre o mesmo tempo: quem sai e volta encontra a chuva onde ela estaria.
const R = Math.PI / 180, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, DIA = 864e5;
export const LUGAR = { lat: -22, oeste: -80 }; // interior de São Paulo. oeste: graus que o oeste fica à direita de quem olha do píer para o lago
// longitude pelo fuso do aparelho (horário de verão não conta): no Brasil dá 45° oeste
const fusoLon = d => { const y = d.getFullYear(), z = Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset()); return -z / 4; };
const sideral = (dias, lon) => (280.46061837 + 360.98564736629 * dias + lon) * R;
const noCeu = (ra, de, dias, lon, lat = LUGAR.lat) => { const H = sideral(dias, lon) - ra, f = lat * R, y = Math.sin(f) * Math.sin(de) + Math.cos(f) * Math.cos(de) * Math.cos(H); return { el: Math.asin(cl(y, -1, 1)) / R, az: Math.atan2(-Math.cos(de) * Math.sin(H), Math.sin(de) * Math.cos(f) - Math.cos(de) * Math.cos(H) * Math.sin(f)) / R }; }; // az: do norte para o leste
const doSol = n => { const L = 280.46 + .9856474 * n, g = (357.528 + .9856003 * n) * R, lb = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = (23.439 - 4e-7 * n) * R; return { lb, e, ra: Math.atan2(Math.cos(e) * Math.sin(lb), Math.cos(lb)), de: Math.asin(Math.sin(e) * Math.sin(lb)) }; };
/** rumo do astro no jogo: x para a direita, -z para o lago */
export const rumo = (el, az) => { const a = (az - 270 + LUGAR.oeste) * R, e = el * R; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };
/** sol, lua (com fase) e giro das estrelas na data */
export function astros(d) {
  const n = d.getTime() / DIA - 10957.5, lon = fusoLon(d), S = doSol(n), s = noCeu(S.ra, S.de, n, lon);
  s.el += s.el > -1 ? 1.02 / Math.tan((s.el + 10.3 / (s.el + 5.11)) * R) / 60 : 0; // o ar levanta o sol no horizonte
  const L = (218.316 + 13.176396 * n) * R, M = (134.963 + 13.064993 * n) * R, F = (93.272 + 13.22935 * n) * R, D = (297.85 + 12.190749 * n) * R, Ms = (357.528 + .9856003 * n) * R;
  const lm = L + (6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + .658 * Math.sin(2 * D) + .214 * Math.sin(2 * M) - .186 * Math.sin(Ms)) * R, bt = 5.128 * Math.sin(F) * R, e = S.e;
  const m = noCeu(Math.atan2(Math.sin(lm) * Math.cos(e) - Math.tan(bt) * Math.sin(e), Math.cos(lm)), Math.asin(Math.sin(bt) * Math.cos(e) + Math.cos(bt) * Math.sin(e) * Math.sin(lm)), n, lon); m.el -= .95 * Math.cos(m.el * R);
  const c = Math.cos(bt) * Math.cos(lm - S.lb); m.fase = (1 - c) / 2; m.cresce = Math.sin(lm - S.lb) > 0;
  return { sol: s, lua: m, sideral: sideral(n, lon) };
}
// ---------- clima ----------
// sorteio que depende só do número (dia, hora)
const sorte = (a, b = 0) => { let t = Math.imul(a ^ 0x9E3779B9, 1597334677) ^ Math.imul(b + 0x6D2B79F5, 3812015801); t = Math.imul(t ^ t >>> 15, 2246822519); t = Math.imul(t ^ t >>> 13, 3266489917); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
// por mês, jan a dez: chance de chuva a cada 48 min na hora mais chuvosa da tarde; o quanto a tarde concentra; dia com névoa cedo. Fontes no LEIAME
export const MES = { chove: [.80, .76, .60, .30, .16, .10, .08, .09, .22, .46, .60, .78], tarde: [1, 1, 1, .9, .6, .4, .4, .5, .8, .9, 1, 1], nevoa: [.10, .12, .20, .45, .60, .65, .60, .40, .22, .14, .10, .08] };
const CADA = 48;
const PASSO = { // minutos: [céu fecha, chove, abre], quanto fecha, quanto chove, vento a mais, raio, sol que continua (furo)
  solchuva: [[3, 4], [4, 6], [2.5, 3.5], .40, [.32, .55], .35, 0, 1], pancada: [[3, 4], [5, 8], [3, 4], .86, [.50, .72], .9, .25, .45], temporal: [[3.5, 4.5], [5, 8], [3.5, 4.5], 1, [.88, 1], 1.5, 1, .55], garoa: [[4, 6], [6, 10], [4, 6], .78, [.14, .24], .1, 0, .1], nuvens: [[4, 6], [4, 8], [4, 6], .62, [0, 0], .35, 0, .5] };
export const TIPOS = Object.keys(PASSO);
const faz = (tipo, t0, r) => { const p = PASSO[tipo], q = (a, k) => a[0] + (a[1] - a[0]) * r(k), a = q(p[0], 11), b = q(p[1], 12), c = q(p[2], 13); return { tipo, t0, a, b, c, fim: t0 + a + b + c, fecha: p[3], chove: q(p[4], 14), vento: p[5], raio: p[6], furo: p[7] * (.8 + .4 * r(15)) }; };
// tudo o que acontece no dia, em minutos desde a meia-noite
const guarda = new Map();
export function eventos(dia) { // dia: Date à meia-noite local
  const k = dia.getFullYear() * 372 + dia.getMonth() * 31 + dia.getDate(); if (guarda.has(k)) return guarda.get(k); const m = dia.getMonth(), L = [], hum = sorte(k, 900), solto = hum < .2 ? .45 : hum > .75 ? 1.3 : 1; // dia seco, comum ou instável
  for (let i = 0; i < 1440 / CADA; i++) { const r = q => sorte(k, i * 32 + q), h = (i + .5) * CADA / 60, conc = MES.tarde[m], hora = (1 - conc) * .5 + conc * (.16 + .84 * Math.exp(-(((h - 16.2) / 2.7) ** 2)) + .16 * Math.exp(-(((h - 21) / 2.5) ** 2))), ch = MES.chove[m] * hora * solto, x = r(1), t0 = i * CADA + 2 + r(2) * 22; let tipo = null;
    if (x < ch) { const y = r(3), inv = m > 3 && m < 9, tq = h > 12 && h < 20; tipo = inv ? y < .55 ? 'garoa' : y < .85 ? 'solchuva' : 'pancada' : tq ? y < .36 ? 'solchuva' : y < .72 ? 'pancada' : 'temporal' : y < .45 ? 'garoa' : y < .75 ? 'pancada' : 'solchuva'; } else if (x < ch + .22) tipo = 'nuvens';
    if (tipo) L.push(faz(tipo, t0, r)); }
  const nv = sorte(k, 901) < MES.nevoa[m] ? { a: 60 * (3.6 + .8 * sorte(k, 902)), b: 60 * (7.5 + 1.3 * sorte(k, 903)), f: .7 + .3 * sorte(k, 904) } : null, R1 = { L, nv, base: .10 + .22 * sorte(k, 905) }; if (guarda.size > 6) guarda.clear(); guarda.set(k, R1); return R1;
}
const nada = () => ({ nuvem: 0, chuva: 0, gorda: 0, vento: 0, nevoa: 0, raio: 0, furo: 0, vem: 0, sai: 0 });
// um acontecimento visto no minuto t: o vento vem na frente, o céu fecha, caem pingos grossos, firma, rareia e abre
export function visto(e, t, o = nada()) { const x = t - e.t0; if (x <= 0 || t >= e.fim) return o; const fim = e.a + e.b, nu = e.fecha * ss(0, e.a, x) * (1 - ss(fim - .4, fim + e.c, x)), ch = e.chove * ss(e.a - .3, e.a + Math.min(1.6, e.b * .3), x) * (1 - ss(fim - Math.min(2, e.b * .35), fim + .2, x));
  o.vem = Math.max(o.vem, e.chove); if (nu > o.nuvem) { o.furo = e.furo; o.sai = x > e.a + e.b * .5 ? 1 : 0; } o.nuvem = Math.max(o.nuvem, nu); if (e.chove > 0) { o.chuva = Math.max(o.chuva, ch, e.chove > .3 ? .045 * ss(e.a - 1, e.a - .6, x) * (1 - ss(fim - 1, fim, x)) : 0); o.gorda = Math.max(o.gorda, e.chove > .3 ? ss(e.a - 1, e.a - .6, x) * (1 - ss(e.a + .1, e.a + 1, x)) : 0); }
  o.vento = Math.max(o.vento, e.vento * ss(e.a * .35, e.a * .8, x) * (1 - .45 * ss(e.a + 1, e.a + 3, x)) * (1 - ss(fim - 1, fim + e.c * .7, x))); o.raio = Math.max(o.raio, e.raio * ss(e.a * .6, e.a + .5, x) * (1 - ss(fim - .5, fim + 1.5, x))); return o; }
/** nome de um dos seis tempos do jogo (peixe, desafio, som) a partir do estado */
export const nomeDe = (c, el, manha) => c.chuva >= .8 ? 'temporal' : c.chuva >= .3 ? 'chuva' : c.chuva > .03 ? 'garoa' : c.nevoa > .35 ? 'nevoa' : !manha && el < 22 && el > -7 ? 'tarde' : 'sol';
export function criarTempo() {
  const T = { vezes: 1, fixo: null, hora: null, chamado: null }; let agora0 = Date.now(), jogo0 = agora0;
  /** data do jogo: a do aparelho, a menos que um teste peça outra ou o tempo acelerado */
  T.data = () => new Date(T.vezes === 1 && jogo0 === agora0 ? Date.now() : jogo0 + (Date.now() - agora0) * T.vezes); T.poeData = d => { jogo0 = +d; agora0 = Date.now(); }; T.anda = s => { jogo0 += s * 1000; };
  T.poeVezes = v => { const d = +T.data(); jogo0 = d; agora0 = Date.now(); T.vezes = v; };
  /** começa um acontecimento agora (botão e testes); min: já passados tantos minutos */
  T.chama = (tipo, min = 0) => { const d = T.data(), q = +d; T.chamado = PASSO[tipo] ? { q, e: faz(tipo, -min, i => sorte(q / 6e4 | 0, i)) } : null; return T.chamado; };
  T.estado = () => { const d = T.data(), c = nada(), D = new Date(d.getFullYear(), d.getMonth(), d.getDate()), t = (d - D) / 6e4, E = eventos(D), O = eventos(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)); const h = T.hora == null ? d : new Date(+D + T.hora * 36e5), a = astros(h);
    c.nuvem = 0; let base = E.base; if (!T.fixo) { if (T.chamado) { const m = (d - T.chamado.q) / 6e4; if (m > T.chamado.e.fim || m < T.chamado.e.t0) T.chamado = null; else visto(T.chamado.e, m, c); } else { for (const e of E.L) visto(e, t, c); for (const e of O.L) visto(e, t + 1440, c); } if (E.nv && t > E.nv.a - 60 && t < E.nv.b + 40) c.nevoa = E.nv.f * ss(E.nv.a - 50, E.nv.a + 20, t) * (1 - ss(E.nv.b - 40, E.nv.b + 30, t)); } else { Object.assign(c, T.fixo); base = T.fixo.base ?? .15; }
    c.base = base; c.sol = a.sol; c.lua = a.lua; c.sideral = a.sideral; c.manha = h.getHours() < 12; c.data = h; c.noite = ss(-3, -9, a.sol.el); c.nome = nomeDe(c, a.sol.el, c.manha); return c; };
  return T;
}
