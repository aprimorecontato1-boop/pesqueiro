// Arremesso: velocidade de saída pela vara, peso da isca e jeito do corpo; depois voo com gravidade, ar, puxão da linha, vento e o dedo no carretel. Só conta; não desenha nada.
/* De onde vêm os números. A conta do voo segue o modelo comum de arremesso: a linha que sai também freia a isca (arrasto do ar + força para desenrolar; core.ac.uk/download/37776458.pdf).
   As distâncias foram acertadas pelo que guias de pesca contam: cevadeira de 50 a 60 g, 40 a 50 m em pé; isca leve, 20 a 30; chumbo, 45 a 55. São relatos, não medição.
   Sentado o corpo não entra no arremesso: 80 a 85% da distância; no caiaque, 75 a 80%. */
import { REPRESA } from './lago.js';
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, G = 9.81;
// o que voa: peso em gramas (boia + isca + chumbinho) e frente para o ar em cm² já com o coeficiente de arrasto
export const VOA = { artificial: [14, 4.0], helice: [17, 4.8], meiaagua: [13, 3.1], popper: [14, 4.4], stick: [15, 3.7], sapo: [15, 5.2], rato: [20, 7.2], helicona: [40, 8.6], spinner: [17, 6.6], colher: [18, 3.4], jig: [14, 3.5], milhoverde: [24, 8.7], folha: [22, 9], bolinha: [25, 9.2], fruta: [26, 9.8], massaagua: [42, 7.6], racao: [50, 6.0], chicotinho: [50, 6.0], viva: [75, 11], massafundo: [70, 4.6], minhocucu: [60, 4.6], salsicha: [65, 4.8], milhofundo: [55, 4.4], vivafundo: [85, 6.5], espera: [90, 5.0] };
const POR_PEIXE = { tambaqui: 'racao', tambacu: 'chicotinho', pacu: 'bolinha', matrinxa: 'fruta', pirarucu: 'viva', carpa: 'massafundo', cabecuda: 'massaagua', capim: 'milhoverde', dourado: 'artificial', tucunare: 'artificial', trairao: 'helicona', pintado: 'espera', siluro: 'espera', marlim: 'espera', listrado: 'stick', mahi: 'popper', galo: 'stick', perca: 'meiaagua', tigre: 'colher', vundu: 'espera', africano: 'espera', taimen: 'helicona', lenok: 'spinner', timalo: 'spinner', bass: 'sapo', crappie: 'jig', amia: 'espera', esturjao: 'espera', salmao: 'colher', truta: 'spinner', piraiba: 'espera', jau: 'espera', pirarara: 'espera' };
// comprimento em metros e a faixa de peso, em gramas, em que a vara carrega bem
const VARA = { leve: [1.8, 5, 26], media: [1.9, 8, 45], pesada: [2.1, 15, 75], extra: [2.0, 35, 200], fundo: [2.1, 45, 150] };
const LINHA = { l30: [.30, .000081], l40: [.40, .000145], l50: [.50, .000226], l80: [.80, .000577], m20: [.23, .000040], m65: [.40, .000122] }; // diâmetro em mm e kg por metro
export const JEITO = { pe: 1, sentado: .875, caiaque: .835 }; // quanto da velocidade sobra sem as pernas e o tronco
export const CHEIA = 1.35, FOLGA = .45, PASSA = 1.6; // segundos até a carga cheia; quanto dá para segurar sem perder; quanto leva para perder o máximo

/* coleção: o que a peça promete na tela ("joga 10% mais longe") é distância na água. O ar freia cada vez mais, então acho a saída que entrega isso */
const AL = new Map(); function alonga(c, lg) { const k = [c.m, c.k, c.lin, c.fio, c.car, c.saida, lg].join(); let v = AL.get(k); if (v) return v; const d = voo(c, c.saida, .56, 2.5).d * lg; let a = c.saida, b = a * 2; for (let i = 0; i < 12; i++) { const q = (a + b) / 2; voo(c, q, .56, 2.5).d < d ? a = q : b = q; } if (AL.size > 40) AL.clear(); AL.set(k, v = (a + b) / 2); return v; }
/** junta tudo que decide o arremesso. m: conjunto de equipe.js ou null */
export function conjunto({ isca, especie, m, cheia = 0, jeito = 'pe', chicote = 1 }) {
  const id = VOA[isca] ? isca : POR_PEIXE[especie] || 'fruta', [g, f] = VOA[id], ceva = id === 'racao' || id === 'chicotinho', peso = g + (ceva ? 12 * cheia : 0), frente = f + (ceva ? 2.6 * cheia : 0);
  const v = VARA[m && m.vara] || VARA[peso > 80 ? 'fundo' : peso > 40 ? 'pesada' : 'media'], l = LINHA[m && m.linha] || LINHA.l40, mol = !!(m && m.carretel === 'molinete');
  const fora = peso < v[1] ? cl(1 - .16 * Math.log2(v[1] / peso), .7) : peso > v[2] ? cl(1 - .14 * Math.log2(peso / v[2]), .72) : 1; // vara dura não carrega com isca leve; vara fina não aguenta soltar tudo no peso
  const saida = 9.8 * (v[0] + .95) * fora / Math.sqrt(1 + peso / 420) * JEITO[jeito] * Math.sqrt(chicote); // ponta da vara: giro do corpo e dos punhos vezes o braço de alavanca
  const r = { id, m: peso / 1000, k: .6 * frente * 1e-4, lin: l[1], fio: l[0] * 1e-3, car: mol ? .012 + .09 * Math.max(0, l[0] - .35) : .034, saida }; const lg = m && m.modelo ? m.modelo.lance : 1; if (lg !== 1) r.saida = alonga(r, lg); return r; } // car: força para girar o carretel (carretilha) ou soltar as voltas (molinete), em newtons

/** voo passo a passo. Devolve distância e tempo; com "guarda", o caminho inteiro de 0,02 em 0,02 s [distância, altura] */
export function voo(c, v0, ang, h0, vento = 0, guarda = null) {
  let x = 0, y = h0, vx = v0 * Math.cos(ang), vy = v0 * Math.sin(ang), t = 0; const dt = .02; if (guarda) guarda.push(x, y);
  while (t < 9) { const rx = vx - vento, v = Math.hypot(rx, vy), vl = Math.hypot(vx, vy) || 1, ar = c.k * v / c.m, fio = (c.lin * vl * vl + c.car + .6 * .011 * c.fio * Math.min(60, x) * vl * vl) / c.m / vl; // a linha que já está no ar raspa nele
    let ax = -ar * rx - fio * vx, ay = -G - (ar + fio) * vy; if (vy < 0 && y < 2.6) { const q = Math.min(13, vx * 1.6); ax -= q; } // o dedo no carretel: a isca chega freada e a linha esticada
    const nx = vx + ax * dt, ny = vy + ay * dt, y1 = y + (vy + ny) * .5 * dt, x1 = x + (vx + nx) * .5 * dt; if (y1 <= 0) { const u = y / (y - y1 || 1); x += (x1 - x) * u; t += dt * u; if (guarda) guarda.push(x1, y1); return { d: x, t, vx: nx, vy: ny }; }
    x = x1; y = y1; vx = nx; vy = ny; t += dt; if (guarda) guarda.push(x, y); }
  return { d: x, t, vx, vy }; }
/** velocidade de saída com a carga de 0 a 1; passou: 0 a 1, quanto segurou além do ponto (perde até uns 15% da distância, nunca zera) */
export const saida = (c, carga, passou = 0) => c.saida * Math.sqrt(.07 + .93 * Math.pow(cl(carga), 1.2)) * (1 - .09 * cl(passou));
/** o mesmo voo com a força certa para cair em d: é a mão que dosa. Devolve o caminho para a isca seguir */
export function para(c, d, ang, h0, vento = 0) { let a = 1, b = 75; for (let i = 0; i < 11; i++) { const m = (a + b) / 2; voo(c, m, ang, h0, vento).d < d ? a = m : b = m; } const P = [], r = voo(c, b, ang, h0, vento, P), e = d / (r.d || 1); for (let i = 0; i < P.length; i += 2) P[i] *= e; return { P, T: r.t, v0: b, ang, d }; }
/** ponto do caminho no tempo t: escreve [distância, altura, velocidade para a frente, velocidade para cima] */
export function em(w, t, o) { const n = w.P.length / 2 - 1, f = cl(t / .02, 0, n), i = Math.min(n - 1, f | 0), u = f - i, P = w.P; o[0] = P[i * 2] + (P[i * 2 + 2] - P[i * 2]) * u; o[1] = P[i * 2 + 1] + (P[i * 2 + 3] - P[i * 2 + 1]) * u; o[2] = (P[i * 2 + 2] - P[i * 2]) / .02; o[3] = (P[i * 2 + 3] - P[i * 2 + 1]) / .02; return o; }
const _a = [0, 0, 0, 0];
/** altura do caminho quando passou pela distância x, e há quanto tempo foi */
export function altura(w, x, t) { let a = 0, b = Math.min(t, w.T); for (let i = 0; i < 12; i++) { const m = (a + b) / 2; em(w, m, _a)[0] < x ? a = m : b = m; } em(w, b, _a); return [_a[1], Math.max(0, t - b)]; }

/** onde a isca cai no lago de verdade. mira(x, z, h): primeiro rumo com água, { h, d }; molha, margem: água; perto: obstáculos [x, z, raio, topo], madeira, teto */
export function criarLance({ mira, molha, margem, perto }) {
  const O = { cheio: null }, ANG = [.56, .40, .27, .15];
  // margem numa grade de meio metro que se enche sozinha: a conta corre a cada quadro enquanto ele carrega
  const gr = new Map(), no = (i, k) => { const c = i * 4096 + k; let v = gr.get(c); if (v === undefined) gr.set(c, v = margem(i * .5, k * .5)); return v; }, mg = (x, z) => { const a = x * 2, b = z * 2, i = Math.floor(a), k = Math.floor(b), f = a - i, g = b - k; return (no(i, k) * (1 - f) + no(i + 1, k) * f) * (1 - g) + (no(i, k + 1) * (1 - f) + no(i + 1, k + 1) * f) * g; };
  // copa, tronco, telhado e cerca: blocos de meio metro tirados das malhas que já estão na cena. Assim vale para qualquer lago, sem lista à mão
  const X0 = REPRESA ? -34 : -70, Z0 = REPRESA ? -72 : -90, NX = REPRESA ? 144 : 280, NZ = REPRESA ? 216 : 240, NY = 24; /* cabana: o lago inteiro */ let B = null;
  O.mapa = (cena, V) => { B = new Uint8Array(NX * NZ * NY); let n = 0; const v = new V(); cena.updateMatrixWorld(true); cena.traverse(o => { const q = /^(folhas|tronco|estr_|cerca|casa_)/.exec(o.name || ''); if (!q || !o.isMesh || !o.visible || o.isInstancedMesh) return; const P = o.geometry.attributes.position; if (!P || P.itemSize < 3) return; const folha = q[1] === 'folhas', p = folha ? 3 : 1, w = folha ? 1 : 3; for (let i = 0; i < P.count; i += p) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const a = Math.floor((v.x - X0) * 2), b = Math.floor((v.z - Z0) * 2), c = Math.floor(v.y * 2); if (a < 0 || b < 0 || c < 0 || a >= NX || b >= NZ || c >= NY) continue; const k = (c * NZ + b) * NX + a; if (B[k] < 250) B[k] += w; } n++; }); O.malhas = n; guarda.clear(); let j = 0; const N = NX * 200, lote = () => { for (let e = 0; e < 60 && j < N; e++, j++) no(X0 * 2 + j % NX, Z0 * 2 + 20 + (j / NX | 0)); if (j < N) setTimeout(lote, 25); }; O.lote = lote; setTimeout(lote, 3000); }; // a grade da margem se enche aos poucos, sem travar quadro
  const tem = (x, y, z) => { if (!B) return 0; const a = Math.floor((x - X0) * 2), b = Math.floor((z - Z0) * 2), c = Math.floor(y * 2); return a >= 0 && b >= 0 && c >= 0 && a < NX && b < NZ && c < NY && B[(c * NZ + b) * NX + a] > 2 ? 1 : 0; };
  const tab = (x, z) => !perto.madeira || perto.madeira(x, z) || perto.madeira(x + .9, z) || perto.madeira(x - .9, z) || perto.madeira(x, z + .9) || perto.madeira(x, z - .9); // molha é cara; longe do tablado a grade da margem já responde
  // até onde a água vai sem interrupção naquele rumo (terra, píer e tablado param o lance), e o que há no caminho
  function raia(x, z, h, d0) { const s = Math.sin(h), c = -Math.cos(h); let fim = d0, bom = 0, meu = perto.madeira && perto.madeira(x, z), pier = 0; for (let d = .5; d < 62; d += .5) { const X = x + s * d, Z = z + c * d; if (perto.madeira && d < 30) { const t = perto.madeira(X, Z); if (!t) meu = false; if (t && !meu) { if (d > d0) break; pier = 1; } } if (d < d0) continue; const m = mg(X, Z); if (m > -.3 || d < 30 && tab(X, Z) && !molha(X, Z)) { if (d > d0 + .5) break; continue; } fim = d; if (m < -1.15) bom = d; }
    const L = []; for (const o of perto.obstaculos || []) { if (!(o[2] > 0) || o[0] > 900) continue; const dx = o[0] - x, dz = o[1] - z, a = dx * s + dz * c, l = Math.abs(dx * -c + dz * s), topo = o[3] ?? 6; if (a < .4 || a > fim + 1 || l > o[2] + .25) continue; L.push([a - o[2] - .2, a + o[2] + .2, topo + .3]); }
    return { x, z, h, d0, fim: bom, pier, L, s, c }; }
  // o caminho passa livre? devolve 0 ou a distância onde bate
  function bate(r, P, ini = 2) { const D = P[P.length - 2] || 1, o = Math.min(1.6, D * .3); /* o voo começa na ponta da vara, à frente dele */ for (let i = 0; i < P.length; i += 2) { const d = o + P[i] * (1 - o / D), y = P[i + 1]; for (const q of r.L) if (d > q[0] && d < q[1] && y < q[2]) return d; const X = r.x + r.s * d, Z = r.z + r.c * d; if (d > ini && tem(X, y, Z)) return d; if (perto.teto && d < 40 && (ini < 3 || d > ini)) { const t = perto.teto(X, Z); if (t < 99 && y > t - .15 && y < t + 1.6) return d; } } return 0; }
  const cabe = (r, d) => { const lo = r.d0 + 1.4; d = Math.max(lo, d); if (d > r.fim) d = Math.max(r.d0 + .7, r.fim); for (let X, Z; d > lo && (X = r.x + r.s * d, Z = r.z + r.c * d, mg(X, Z) > -1.1 || d < 30 && tab(X, Z) && !molha(X, Z)); ) d -= .3; return d; };
  function tenta(r, cfg, v0, h0, vt, enc = 1, ini = 2) { for (const ang of ANG) { const G = [], n = voo(cfg, v0, ang, h0, vt, G).d, d = cabe(r, n * enc), P = Math.abs(d - n) < .02 ? G : para(cfg, d, ang, h0, vt).P; if (!bate(r, P, ini)) return { d, ang }; } return null; }
  // o rumo é escolhido uma vez, com a força toda, e vale para qualquer carga: a vara não fica pulando de lado enquanto ele carrega
  const guarda = new Map(); function rumo(x, z, m, cfg, h0, vento, outros) { const c = [x, z, m.h].map(q => Math.round(q * 25)).join() + (outros ? 'p' : 's') + cfg.id + Math.round(cfg.saida * 4) + Math.round(vento[0] * 4), g = guarda.get(c); if (g) return g; if (guarda.size > 60) guarda.clear(); let r = null, r0 = null, r1 = null;
    for (let k = 0; k <= (outros ? 9 : 0) && !r; k++) for (const sg of k ? [1, -1] : [1]) { const q = k ? outros(m.h + sg * k * .06) : m; if (!q || k && Math.abs(q.h - m.h) > .7) continue; const e = raia(x, z, q.h, q.d); r0 ||= e; if (k && e.fim < r0.fim * .6) continue; if (tenta(e, cfg, cfg.saida, h0, vento[0] * e.s + vento[1] * e.c)) { if (!e.pier) { r = e; break; } r1 ||= e; } }
    r ||= r1 || r0; guarda.set(c, r); return r; }
  /** x, z: pescador; m: { h, d } do rumo; cfg: conjunto(); h0: altura da ponta da vara sobre a água */
  O.esquece = () => guarda.clear();
  O.cai = (x, z, m, cfg, { carga = 1, passou = 0, h0 = 2.6, vento = [0, 0], outros = null } = {}) => { let r = rumo(x, z, m, cfg, h0, vento, outros), vt = vento[0] * r.s + vento[1] * r.c, e = null; const v0 = saida(cfg, carga, passou);
    if (outros && voo(cfg, v0, ANG[0], h0, vt).d > r.fim * 1.25) { // o píer ou uma ponta de terra corta o lance: até 10 graus para o lado, se ali a água segue bem mais longe
      if (r.alt === undefined) { r.alt = null; for (let k = 1; k <= 3 && !r.alt; k++) for (const sg of [1, -1]) { const h = r.h + sg * k * .06, q = outros(h); if (!q || Math.abs(q.h - h) > .02) continue; const a = raia(x, z, h, q.d); if (a.pier || a.fim < r.fim * 1.5 || r.alt && a.fim < r.alt.fim) continue; if (tenta(a, cfg, cfg.saida, h0, vento[0] * a.s + vento[1] * a.c)) r.alt = a; } }
      if (r.alt) { r = r.alt; vt = vento[0] * r.s + vento[1] * r.c; } }
    for (const [k, ini] of [[1, 2], [.85, 2], [.7, 2], [1, 5], [.75, 5], [.5, 2], [.3, 2]]) if (e = tenta(r, cfg, v0, h0, vt, k, ini)) break; /* 5: debaixo de telhado ou de copa baixa ele lança por baixo, rente; os primeiros metros são os que a própria vara já varre */ const preso = e ? 0 : 1; e ||= { d: cabe(r, voo(cfg, v0, .15, h0, vt).d * .5), ang: .15 }; return { h: r.h, d: e.d, x: x + r.s * e.d, z: z + r.c * e.d, ang: e.ang, vt, vl: -vento[0] * r.c + vento[1] * r.s, lim: r.fim, preso }; };
  return O; }
