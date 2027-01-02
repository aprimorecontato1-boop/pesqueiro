// Do relógio e do clima (tempo.js) para a luz da cena: a cada quadro monta um registro igual aos da tabela TEMPO (glob.js), misturando a hora, a nuvem, a chuva e a névoa.
// As cores aprovadas da tabela são as âncoras: sol a 31° = 'sol', a 20° = 'tarde', céu fechado = 'chuva', manhã fria = 'nevoa'. O resto do dia sai delas.
import * as THREE from './three.module.js';
import { G, TEMPO, auto, tempo, clamp, lerp, sstep } from './glob.js'; import { semNoite, tempoFixo } from './lagos.js'; // lago2
import { criarTempo, rumo, LUGAR } from './tempo.js'; import { REPRESA } from './lago.js';
const val = v => ({ value: v }), v3 = (a = 0, b = a, c = a) => val(new THREE.Vector3(a, b, c));
// valores a mais, só do tempo automático. uAuto: quanto do céu novo aparece. uEnvT: tinta da luz do ambiente. uNuA e uNuS: nuvem na sombra e no sol. uTeto2: teto de chuva (quanto, vindo ou indo, abertura junto do sol, clarão)
Object.assign(G, { uAuto: val(0), uNuA: v3(.42, .47, .56), uNuS: v3(.42, .38, .33), uTeto2: val(new THREE.Vector4()), uTeC: v3(1), uArco: val(0), uNoite: val(0), uMataF: val(.10), uCasaL: v3(1), uRaio: val(new THREE.Vector4()), uGotaS: v3(0), uLuaD: v3(0, -1, 0), uLuaL: v3(0, 0, 1), uCeuK: val(1), uLuaC: val(0), mEst: val(new THREE.Matrix3()), uSolR: v3(0, 1, 0), uSolCor: v3(1), uCob: val(.2) });
const T = criarTempo(); export const relogio = T;
const mis = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k, vz = (a, k) => a.map((v, i) => v * (Array.isArray(k) ? k[i] : k)), mais = (a, b) => a.map((v, i) => v + b[i]);
// o que a tabela não tem: et = tinta do ambiente, na/ns = nuvem na sombra/no sol, ck = força do céu calculado
const E = { d31: { et: [1, 1, 1], na: [.36, .41, .50], ns: [.50, .46, .40], ck: 1 }, d20: { et: [1, .98, .96], na: [.36, .38, .46], ns: [.56, .47, .35], ck: 1 } };
let ANC = null; const monta = () => { const S = { ...TEMPO.sol, ...E.d31, ...(auto.rio ? auto.rio.base : null) }, A = { ...TEMPO.tarde, ...E.d20 }, q = (b, o) => ({ ...b, ...o });
  // graus do sol → registro de céu limpo. Abaixo do horizonte a luz direta some e fica a do céu, cada vez mais fria
  ANC = [[-90, 0], [-17, q(A, { s: [0, 0, 0], g: [2.3, 2.3, 2.3], ce: [.20, .29, .50], fc: [.062, .094, .160], am: [.20, .265, .41], ts: [.44, .58, .86], ta: [.46, .62, .94], mt: [.38, .52, .80], ms: 3.4, tv: [.020, .031, .040], b: .30, ar: .0013, ct: [1, 1, 1], cl: [0, 0, 0], pi: [.13, .16, .20], et: [.23, .30, .46], na: [.15, .19, .28], ns: [0, 0, 0], ck: .012, nu: 0 })],
    [-11, q(A, { s: [0, 0, 0], g: [2.0, 2.0, 2.0], ce: [.23, .31, .53], fc: [.085, .115, .180], am: [.215, .275, .42], ts: [.40, .50, .72], ta: [.40, .52, .78], mt: [.32, .43, .65], ms: 3.4, tv: [.021, .031, .038], b: .33, ar: .0013, ct: [1, 1, 1], cl: [0, 0, 0], pi: [.12, .145, .18], et: [.25, .32, .47], na: [.13, .165, .24], ns: [.05, .022, .010], ck: .14, nu: 0 })],
    [-6, q(A, { s: [0, 0, 0], g: [1.95, 1.95, 1.95], ce: [.36, .40, .60], fc: [.125, .165, .235], am: [.29, .33, .46], ts: [.48, .60, .82], ta: [.52, .68, .98], mt: [.40, .54, .78], ms: 3.4, tv: [.023, .034, .040], b: .44, ar: .0014, ct: [1, 1, 1], cl: [0, 0, 0], pi: [.09, .105, .115], et: [.33, .36, .48], na: [.100, .130, .185], ns: [.60, .22, .030], ck: .62, nu: 0 })],
    [-1.5, q(A, { s: [.02, .008, .001], g: [1.36, 1.36, 1.36], ce: [.74, .70, .82], fc: [.27, .285, .30], am: [.52, .54, .68], ts: [.76, .77, .72], ta: [.58, .74, .96], mt: [.47, .56, .68], ms: 3.6, tv: [.032, .043, .043], b: .67, ar: .0015, ct: [1, 1, 1], cl: [0, 0, 0], pi: [.085, .095, .085], et: [.62, .60, .66], na: [.15, .19, .27], ns: [1.15, .46, .07], ck: .88, nu: 0 })],
    [3, q(A, { s: [.62, .27, .075], g: [1.06, 1.06, 1.06], ce: [1.0, .90, 1.08], fc: [.50, .33, .22], am: [.68, .68, .86], ts: [.90, .68, .46], ta: [.44, .50, .60], mt: [.38, .36, .42], ms: 4.2, tv: [.046, .041, .021], b: .84, ar: .0016, ct: [1, 1, 1], cl: [0, 0, 0], et: [.84, .76, .80], na: [.27, .23, .28], ns: [.80, .36, .16], ck: 1, nu: 0 })],
    [9, q(A, { s: [1.05, .66, .29], g: [1.09, 1.09, 1.09], ce: [1.18, 1.14, 1.44], fc: [.53, .39, .27], am: [.84, .87, 1.06], ts: [1.08, .92, .60], ta: [.54, .63, .73], mt: [.46, .44, .47], ms: 4.5, b: .96, cl: [0, 0, 0], ct: [1, 1, 1], et: [.95, .90, .90], na: [.33, .31, .37], ns: [.76, .46, .24], ck: 1 })],
    [20, q(A, { cl: [0, 0, 0] })], [31, q(S, { cl: [0, 0, 0] })], [62, q(S, { s: [1.10, 1.03, .88], ce: [1.08, 1.30, 1.86], fc: [.35, .42, .49], am: [.80, .87, 1.0], cl: [0, 0, 0], na: [.36, .42, .52], ns: [.54, .51, .46] })], [91, 0]]; ANC[0][1] = ANC[1][1]; ANC[ANC.length - 1][1] = ANC[ANC.length - 2][1]; };
const limpo = el => { let i = 0; while (i < ANC.length - 2 && el >= ANC[i + 1][0]) i++; const a = ANC[i], b = ANC[i + 1], k = clamp((el - a[0]) / (b[0] - a[0])), r = {}; for (const c in a[1]) r[c] = mis(a[1][c], b[1][c], k); return r; };
const lum = c => c[0] * .25 + c[1] * .65 + c[2] * .1;
// ---------- relâmpago: hora sorteada, clarão que pisca, trovão atrasado pela distância ----------
let prox = 3, fl = 9, dist = 1; const troveja = []; auto.trovoes = troveja; // troveja: [segundos que faltam, volume, lado]
const raio = (dt, forca) => { fl += dt; if (forca > .15 && (prox -= dt) < 0) { prox = lerp(16, 5.5, forca) * (.5 + 1.1 * Math.random()); fl = 0; dist = .25 + .75 * Math.random(); const az = (Math.random() - .5) * 1.9; G.uRaio.value.set(0, az, Math.random() < .55 ? 1 : 0, Math.random() * 50); troveja.push([.6 + 4.6 * dist, 1.05 - .55 * dist, clamp(az, -.8, .8)]); } if (forca <= .15) prox = Math.min(prox, 4);
  const q = t => t < 0 ? 0 : t < .03 ? t / .03 : Math.exp(-(t - .03) * 11); return (G.uRaio.value.x = Math.min(1, q(fl) + .65 * q(fl - .13) + .45 * q(fl - .27)) * (1.15 - .7 * dist)); };
// a lua do jogo: o sol segue o relógio de verdade, a lua não. Ela fica sempre alta do lado do lago, quase cheia, e anda devagar da direita para a esquerda, para toda noite dar pesca
const luaDoJogo = d => { const h = d.getHours() + d.getMinutes() / 60, u = clamp((h - 18.6 + 24) % 24 / 11), p = Math.sin(Math.PI * u) ** 8; return { el: 12.6 + 20 * p, az: 270 - LUGAR.oeste + 7 - 24 * u }; };
// ---------- registro ----------
let modo = 'auto', kA = 0, c = null, kC = null; const L = { noite: 0 }; export const luz = L; auto.c = null;
/** os tempos deste módulo: automático, e dois a mais que o botão oferece com hora e clima parados */
export const MEUS = { auto: null, solchuva: { hora: 16.35, fixo: { nuvem: .34, chuva: .5, gorda: 0, vento: .35, nevoa: 0, raio: 0, furo: 1, vem: .5, sai: 0, base: .25 } }, noite: { hora: 21, fixo: { nuvem: 0, chuva: 0, gorda: 0, vento: 0, nevoa: 0, raio: 0, furo: 0, vem: 0, sai: 0, base: .1 } } };
auto.pede = n => { if (!(n in MEUS)) return false; modo = n; const m = MEUS[n]; if (!L.travado) { T.hora = m ? m.hora : null; T.fixo = m ? m.fixo : null; if (m) T.chamado = null; } auto.modo = n; if (!auto.on) kC = null; auto.registro(0); return true; };
const perto = s => { const d = L.d; return !d || Math.abs(s.x - d[0]) + Math.abs(s.y - d[1]) + Math.abs(s.z - d[2]) < .12; }; auto.perto = perto;
const CANAIS = ['nuvem', 'chuva', 'gorda', 'vento', 'nevoa', 'raio', 'furo', 'base', 'vem'];
auto.registro = dt => {
  if (!ANC) monta(); const e = T.estado(); // quando o botão troca, os canais andam até o novo valor em vez de pular
  if (auto.pula) kC = null; if (!kC || !dt) { if (!kC) kC = { ...e }; } else { const q = 1 - Math.exp(-dt / (T.vezes > 1 ? .25 : 2.2)); for (const n of CANAIS) kC[n] += (e[n] - kC[n]) * q; } kC.sai = e.sai; c = { ...e }; for (const n of CANAIS) c[n] = Math.abs(kC[n] - e[n]) < .004 ? e[n] : kC[n]; c.nome = modo === 'solchuva' ? 'chuva' : e.nome; auto.c = c;
  const el = c.sol.el, r = limpo(el), dia = lum(r.am) / lum(TEMPO.sol.am), qd = Math.min(1, dia), frio = sstep(-1, -8, el); // dia: quanto da luz do dia existe a esta hora
  // lua: entra quando o sol já não ilumina
  const lua = luaDoJogo(c.data), fL = sstep(-4, -11, el), usaLua = el < -4; L.lua = fL;
  // céu fechado: cinza e sem sombra; com sol pela fresta a cena continua clara
  const nu = c.nuvem, F = sstep(.28, .95, nu) * (1 - .52 * c.furo), pa = clamp(1 - nu * 1.02) , V = lerp(pa * pa, 1 - .22 * nu, c.furo), tx = c.chuva, forte = sstep(.55, 1, tx), Ch = TEMPO.chuva, Tp = TEMPO.temporal || Ch;
  const cor = lerp(1, .8, 1 - qd), dN = lerp(qd, qd * .8, frio), tint = [lerp(1, .95 * cor, 1 - qd), lerp(1, .98, 1 - qd), lerp(1, 1.25, frio)], esc = vz(tint, dN);
  if (F > .001) { const f = n => mis(Ch[n], Tp[n], forte), g = f('g'), kg = lerp(1, 0, 1 - F); for (const n of ['ce', 'fc', 'am', 'ts', 'ta', 'nc']) r[n] = mis(r[n], vz(f(n), esc), F); r.mt = mis(r.mt, vz(f('mt'), esc), F); r.g = mis(r.g, g, kg); r.b = lerp(r.b, f('b') * lerp(.5, 1, qd), F); r.tv = mis(r.tv, vz(f('tv'), lerp(.4, 1, qd)), F); r.pi = mis(r.pi, vz(f('pi'), lerp(.35, 1, qd)), F); r.ms = lerp(r.ms, 1, F * (1 - V)); r.et = mis(r.et, vz([1, 1, 1], esc), F); }
  r.s = mais(vz(r.s, V), vz(Ch.s, F * (1 - V) * qd)); r.ns = vz(r.ns, V); r.fe = .965 * F * (1 - .35 * c.furo); r.fd = lerp(r.fd, lerp(Ch.fd, Tp.fd, forte), clamp(Math.max(F * .9, tx * .55)) * sstep(0, .5, tx) * (1 - .85 * c.furo * V)); r.ar = lerp(r.ar, Ch.ar, Math.max(F, tx * .5) * (1 - .5 * c.furo * V)); r.tu = lerp(r.tu, 2, F * sstep(.1, .5, tx));
  r.nu = lerp(.45 * qd, .85, sstep(0, .3, nu)) * (1 - F) * sstep(4, 14, el); r.f = 0; r.c = F * sstep(.02, .35, tx); r.m = 0; r.n = 0; r.v = lerp(1, .75, frio) * (1 + c.vento * .8);
  // névoa cedo: véu frio, ar leitoso, sol fraco e baço
  const N = c.nevoa; if (N > .002) { const B = TEMPO.nevoa, e2 = vz([1, 1, 1], esc); r.n = N; for (const n of ['ce', 'fc', 'am', 'nc', 'ta', 'ts', 'mt']) r[n] = mis(r[n], vz(B[n], mis([qd, qd, qd], e2, .5)), N * .85); r.fd = lerp(r.fd, B.fd, N); r.ar = lerp(r.ar, B.ar, N); r.nd = B.nd * N; r.nh = B.nh; r.v = lerp(r.v, B.v, N); r.s = vz(r.s, lerp(1, .42, N)); r.fe = Math.max(r.fe, B.fe * N * .8); r.g = mis(r.g, B.g, N); r.b = lerp(r.b, B.b * lerp(.3, 1, qd), N); r.tv = mis(r.tv, vz(B.tv, lerp(.3, 1, qd)), N); r.f = .02 * N; }
  // luar: fraco, azulado, com sombra de verdade
  if (fL > 0) { const l = fL * lerp(1, .12, nu); r.s = mais(r.s, vz([.062, .080, .118], l)); for (const n of ['am', 'ta', 'ts', 'mt', 'ce', 'et', 'fc']) r[n] = vz(r[n], 1 + .30 * l); }
  const fr = raio(dt, c.raio) * (T.vezes > 4 ? .5 : 1); if (fr > .003) { const k = fr * lerp(.9, .35, qd); for (const n of ['am', 'ta', 'ts', 'mt', 'fc', 'ce', 'et']) r[n] = mais(r[n], vz([.62, .68, .85], k * (n === 'ce' ? 1.2 : n === 'fc' ? .35 : .8))); }
  let mf = .10, cs = [1, 1, 1]; if (!REPRESA) { // lago da cabana (dono): de manhã o sol nasce atrás da mata e a cabana fica na sombra, então o céu claro ilumina mais; a pino, um pouco; de noite só a mata de longe clareia
    const x = rumo(Math.max(c.sol.el, 0), c.sol.az)[0], mn = sstep(.25, .75, x) * sstep(3, 12, el) * (1 - sstep(48, 68, el)), pi = .30 * sstep(50, 75, el), k = Math.max(mn, pi) * (1 - F) * (1 - .8 * N);
    if (k > 0) { r.am = vz(r.am, [1 + .24 * k, 1 + .18 * k, 1 + .04 * k]); r.mt = vz(r.mt, [1 + .62 * k, 1 + .56 * k, 1 + .30 * k]); r.ta = vz(r.ta, 1 + .25 * k); cs = [1 + .82 * k, 1 + .88 * k, 1 + .90 * k]; /* mato, copa e tronco sobem pouco e sem azul (senão parece geada); o resto da luz é só da cabana (uCasaL) */ } r.mt = vz(r.mt, 1 + 1.85 * frio); mf = .10 + .46 * k + .10 * frio; } G.uMataF.value = L.mf = mf; L.cs = cs; G.uCasaL.value.set(...cs);
  r.mt = vz(r.mt, 1 / Math.max(r.b, .1)); r.tv = vz(r.tv, 1 / Math.max(r.b, .1)); if (qd > .97 && F < .01 && N < .01) { /* céu limpo de dia: igual à tabela */ }
  // de onde vem a luz: o sol e, de noite, a lua. Nunca rente ao chão (a sombra seria infinita)
  const as = usaLua ? lua : c.sol, d = rumo(Math.max(as.el, 3.6), as.az); r.d = d; r.gi = -((as.az - 270 + LUGAR.oeste) + 113) / 360; r.nome = c.nome; L.d = d; L.el = el; L.registro = r;
  if (auto.rio) auto.rio.ajusta(r, el, F); // rio: a água, o ar e o vento de cada lugar
  // valores a mais
  if (auto.pula) { auto.pula = false; kA = 1; } kA = auto.on ? Math.min(1, kA + dt / 5) : kA; const U = (n, a, neutro) => { const v = G[n].value; v.set(...(neutro ? mis(neutro, a, kA) : a)); };
  U('uEnvT', r.et, [1, 1, 1]); U('uNuA', r.na); U('uNuS', r.ns); U('uTeC', vz(esc, 1 + .4 * fL)); U('uSolR', rumo(c.sol.el, c.sol.az)); U('uSolCor', vz(limpo(Math.max(el, -.5)).s, sstep(-1.2, 1.5, el) * V)); G.uCeuK.value = r.ck; G.uCob.value = c.base; G.uAuto.value = tempo.b >= 0 ? kA : 0; G.uNoite.value = sstep(-3.5, -10.5, el) * (1 - .97 * sstep(.1, .8, nu)) * (1 - .8 * N);
  G.uTeto2.value.set(sstep(.12, 1, nu), c.sai ? 1 : 0, c.furo, fr); G.uArco.value = clamp(tx * 2.4) * sstep(-.5, 4, el) * V * (1 - sstep(40, 43, el)); { const l = lum(r.s) * 9 * sstep(.02, .3, tx); U('uGotaS', vz(r.s, 9 * l / Math.max(l, 1e-4))); }
  U('uLuaD', rumo(lua.el, lua.az)); { const q = rumo(lua.el, lua.az), l = [-q[2], 0, q[0]]; U('uLuaL', q.map((v, i) => -v * .80 + l[i] * .60)); } G.uLuaC.value = sstep(-.5, -8, el) * (1 - .92 * sstep(.15, .8, nu)); 
  { const s = c.sideral, f = LUGAR.lat * Math.PI / 180, o = (LUGAR.oeste - 270) * Math.PI / 180, cs = Math.cos(s), sn = Math.sin(s), cf = Math.cos(f), sf = Math.sin(f), ca = Math.cos(o), sa = Math.sin(o); // do céu das estrelas (x = ponto vernal, z = polo norte) para o jogo
    const zen = [cf * cs, cf * sn, sf], les = [-sn, cs, 0], nor = [-sf * cs, -sf * sn, cf]; /* x = sin(az+o), -z = cos(az+o) */ G.mEst.value.set(...les.map((v, i) => v * ca + nor[i] * sa), ...zen, ...les.map((v, i) => -(nor[i] * ca - v * sa))); }
  L.noite = c.noite; { /* luz de rosto do pescador: cheia de dia, mais baixa de noite */ const k = 1 - .38 * clamp(c.noite || 0), g = globalThis; (g.LUZP = g.LUZP || { value: 0 }).value = 4.2 * k; (g.LUZB = g.LUZB || { value: 0 }).value = 3.6 * k; } L.F = F; L.V = V; return r;
};
/** com o tempo manual: devolve aos poucos os valores a mais ao neutro */
export const semAuto = dt => { if (auto.on || kA <= 0 && G.uTeto2.value.w === 0) return; kA = Math.max(0, kA - dt / 1.2); G.uAuto.value = kA; const r = L.registro; G.uMataF.value = .10 + ((L.mf || .10) - .10) * kA; G.uCasaL.value.set(...mis([1, 1, 1], L.cs || [1, 1, 1], kA)); if (r) G.uEnvT.value.set(...mis([1, 1, 1], r.et, kA)); G.uGotaS.value.multiplyScalar(kA); G.uNoite.value *= kA; if (kA <= 0) { auto.c = null; G.uTeto2.value.w = 0; } };
/** relâmpago também no temporal escolhido na mão */
export const raioManual = (dt, tx) => { if (!auto.on) { const f = raio(dt, sstep(.75, 1, tx)); G.uTeto2.value.w = f; return f; } return 0; };
/** um dos seis nomes que o resto do jogo conhece, para qualquer escolha do botão */
export const nomeAgora = (n, l = globalThis.LAGO) => semNoite(l) ? tempoFixo(n) : n === 'solchuva' ? 'chuva' : n === 'noite' ? 'sol' : n === 'auto' ? T.estado().nome : n;
/** qual das fotos da cabana combina com agora: de noite, a de fim de tarde */
export const vistaAgora = n => { const x = nomeAgora(n); return !semNoite(globalThis.LAGO) && x === 'sol' && (n === 'noite' || n === 'auto' && T.estado().sol.el < 0) ? 'tarde' : x; };
/** opções da linha de endereço, só para teste: tempoh=18.5 (hora), dia=2026-12-21, clima=temporal@5 (acontecimento e minuto), vezes=60 (tempo acelerado) */
export const opcoes = op => { const h = op.get('tempoh'), d = op.get('dia'), q = op.get('clima'), v = op.get('vezes'); if (h || d) { const D = d ? new Date(d + 'T12:00:00') : new Date(), x = h ? +h : D.getHours() + D.getMinutes() / 60; D.setHours(0, 0, 0, 0); T.poeData(new Date(+D + x * 36e5)); } if (q) { const [n, m] = q.split('@'); T.chama(n, +m || 0); } if (v) T.poeVezes(+v); };
if (typeof window !== 'undefined') window.TEMPO_J = { T, luz: L, auto };
