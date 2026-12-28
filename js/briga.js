// Regras da briga: linha elástica, freio que cede, peixe com força, fôlego e gênio próprios. Não desenha nada; só decide.
// Distâncias em metros, forças em quilos na linha, tempo em segundos. Rumo 0 = olhando para -z, cresce para +x (igual ao corpo.js).
import { FAIXA, sorteia, metros } from './tamanho.js'; // redondos
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, PASSO = 1 / 120, TAU = Math.PI * 2;
const ang = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };

// Vara escolhida pela espécie: quanto a linha aguenta (kg), velocidade da carretilha (m/s) e curso da ponta até o limite (m).
export const ESPECIES = {
  // vara de mao: pesos típicos da pesquisa; forca, vel, folego, tempos e janela são estimativa minha.
  tilapia: { nome: 'Tilápia', kg: [.35, 3.2], tipico: 1, vara: 'mão', max: 5.2, rec: 1.3, curso: 1, forca: [1.55, .6], vel: 2.7, folego: 19, k: 19, isca: 'Massa', rig: 'boia', beliscos: [1, 3], entre: [.5, 1.1], janela: 1.35, tomada: 'afunda', boca: .8, espera: [5, 11], corrida: [.9, 1.8], vira: .8, circula: .5, cabeca: .15, vem: .15, poste: .1, saltos: null, fundo: .8, arranque: .3 }, // vara de mao
  piau: { nome: 'Piau', kg: [.5, 3.2], tipico: 1.3, vara: 'mão', max: 5.2, rec: 1.4, curso: 1, forca: [1.75, .55], vel: 3.7, folego: 18, k: 14, isca: 'Milho verde', rig: 'boia', beliscos: [1, 3], entre: [.22, .5], janela: .95, tomada: 'dispara', boca: 1, espera: [5, 12], corrida: [.8, 1.7], vira: .9, circula: .4, cabeca: .2, vem: .15, poste: .1, saltos: null, fundo: .7, arranque: .35 }, // vara de mao
  tambaqui: { nome: 'Tambaqui', kg: [8, 28], tipico: 14, vara: '30 lb', max: 13.6, rec: 1.25, curso: 1.2, forca: [2.2, .62], vel: 3.4, folego: 21.5, k: 26,
    isca: 'Ração na boia', rig: 'cevadeira', beliscos: [2, 4], entre: [.55, 1.15], janela: 1.25, tomada: 'afunda', boca: 1.25, espera: [5, 11],
    corrida: [2.6, 4.6], vira: .75, circula: .5, cabeca: .2, vem: .15, poste: .45, saltos: null, fundo: .95, arranque: .38 },
  // ceva: tambacu (tambaqui x pacu). k vem do modelo; o resto são estimativas a partir do tambaqui: corre mais comprido e pesado, não pula
  tambacu: { nome: 'Tambacu', kg: [6, 25], tipico: 12, vara: '30 lb', max: 13.6, rec: 1.25, curso: 1.2, forca: [2.3, .62], vel: 3.5, folego: 22.5, k: 27, // ceva
    isca: 'Miçanga na superfície', rig: 'cevadeira', beliscos: [1, 2], entre: [.7, 1.4], janela: 1.3, tomada: 'dispara', boca: 1.6, mole: 2.8, espera: [20, 38], // ceva
    corrida: [2.8, 4.7], vira: .68, circula: .42, cabeca: .22, vem: .13, poste: .45, saltos: null, fundo: .8, arranque: .4 }, // ceva
  // redondos: pacu. Mastiga e acomoda a isca antes de correr, boca dura; briga curta e forte para o tamanho, sem salto. forca, vel e folego são estimativa a partir do tambaqui
  pacu: { nome: 'Pacu', kg: [1.5, 9], tipico: 4, vara: '20 lb', max: 9, rec: 1.35, curso: 1.1, forca: [2.4, .62], vel: 3.8, folego: 18.5, k: 25,
    isca: 'Bolinha de massa', rig: 'boia', beliscos: [2, 4], entre: [.35, .85], janela: 1.05, tomada: 'afunda', boca: 1.45, espera: [4, 9],
    corrida: [1.7, 3.2], vira: .82, circula: .5, cabeca: .22, vem: .15, poste: .35, saltos: null, fundo: .85, arranque: .36 },
  matrinxa: { nome: 'Matrinxã', kg: [1, 4], tipico: 2, vara: '14 lb', max: 6.4, rec: 1.45, curso: 1.05, forca: [2.3, .7], vel: 4.1, folego: 15.5, k: 17,
    isca: 'Fruta na boia leve', rig: 'boia', beliscos: [1, 2], entre: [.22, .42], janela: .78, tomada: 'dispara', boca: 1.05, espera: [3.5, 8],
    corrida: [1.1, 2.1], vira: .9, circula: .22, cabeca: .22, vem: .16, poste: .12, fundo: .4, arranque: .3,
    saltos: { ini: .75, chance: .3, perto: .35, max: 4, h: [.35, .75], pausa: 2.2, aviso: .6, solta: [.36, .62] } },
  dourado: { nome: 'Dourado', kg: [3, 12], tipico: 6, vara: '25 lb', max: 11.3, rec: 1.45, curso: 1.15, forca: [2.35, .66], vel: 4.7, folego: 13, k: 15.5,
    isca: 'Isca artificial', rig: 'artificial', beliscos: [0, 0], entre: [.3, .4], janela: .8, tomada: 'explode', boca: 1.2, espera: [2.5, 6],
    corrida: [1.6, 3], vira: .7, circula: .16, cabeca: .3, vem: .1, poste: .2, fundo: .35, arranque: .35,
    saltos: { ini: 1, chance: .42, perto: .8, max: 7, h: [.7, 1.35], pausa: 1.5, aviso: .62, solta: [.32, .72] } },
  // carpas: pesos e jeito com fonte no OBSERVADO.md da frente carpas; forca, vel, folego e tempos são estimativa minha a partir do tambaqui
  // comum: pesada, corrida reta e firme, e de vez em quando encosta o focinho no fundo (fuca = chance)
  carpa: { nome: 'Carpa húngara', kg: [1.5, 18], tipico: 5, vara: '20 lb', max: 9.1, rec: 1.3, curso: 1.2, forca: [2.05, .62], vel: 2.9, folego: 24, k: 17, // carpas
    isca: 'Massa no fundo', rig: 'boia', beliscos: [3, 6], entre: [.4, 1.1], janela: 1.4, tomada: 'afunda', boca: 2.2, dura: .52, espera: [7, 15], fuca: .24,
    corrida: [2.6, 4.6], vira: .35, circula: .5, cabeca: .14, vem: .1, poste: .3, saltos: null, fundo: 1, arranque: .4 },
  // capim: vem mansa (manso = quanto da força usa de longe) até ver o pescador; aí explode (perto = metros, u = força, folego = o que recupera, salta = chance de sair da água)
  capim: { nome: 'Carpa capim', kg: [2, 22], tipico: 7, vara: '20 lb', max: 9.1, rec: 1.45, curso: 1.2, forca: [1.9, .62], vel: 4.4, folego: 17, k: 11.5, // carpas
    isca: 'Milho verde na boia', rig: 'boia', beliscos: [1, 3], entre: [.6, 1.3], janela: 1.4, tomada: 'arrasta', boca: 2, dura: .36, espera: [6, 13], mole: 2.6, manso: .48, explode: { perto: 6.6, u: 2.1, tempo: [2.8, 4], folego: .6, salta: .4 },
    corrida: [1.8, 3.4], vira: .55, circula: .3, cabeca: .12, vem: .3, poste: .2, fundo: .5, arranque: .6,
    saltos: { ini: 0, chance: 0, perto: .3, max: 2, h: [.2, .55], pausa: 3, aviso: .5, solta: [.26, .42] } },
  // cabeçuda: massa na meia-água, chupa a isca; pesada e lenta, não pula
  cabecuda: { nome: 'Carpa cabeçuda', kg: [3, 30], tipico: 10, vara: '25 lb', max: 11.3, rec: 1.2, curso: 1.25, forca: [1.8, .62], vel: 2.4, folego: 25, k: 12.5, // carpas
    isca: 'Massa na meia-água', rig: 'boia', beliscos: [2, 5], entre: [.5, 1.2], janela: 1.5, tomada: 'afunda', boca: 1.85, dura: .55, espera: [8, 17], mole: 2.6,
    corrida: [2.2, 4], vira: .35, circula: .42, cabeca: .16, vem: .18, poste: .2, saltos: null, fundo: .55, arranque: .28 },
  pirarucu: { nome: 'Pirarucu', kg: [25, 90], tipico: 45, vara: '80 lb', max: 36.2, rec: 1.05, curso: 1.3, forca: [2.35, .64], vel: 3.7, folego: 28, k: 8.6,
    isca: 'Tilápia na boia', rig: 'boia', beliscos: [1, 1], entre: [.9, 1.5], janela: 1.35, tomada: 'arrasta', boca: 1.5, espera: [6, 12],
    corrida: [3, 5], vira: .45, circula: .38, cabeca: .34, vem: .07, poste: .25, fundo: .8, arranque: .4, respira: .16, mole: 2.5,
    saltos: { ini: .8, chance: .15, perto: .35, max: 3, h: [.55, 1.05], pausa: 9, aviso: .95, solta: [.48, .43] } },
};
export const FREIOS = [.27, .39, .52, .66, .82]; // cinco pontos do freio, em fração do que a linha aguenta
// redondos: 'kg' acima é o porte comum (a base das contas de salto e linha frouxa); o peso sorteado vai do filhote ao recorde (js/tamanho.js)
const porte = (s, kg) => cl((kg - s.kg[0]) / (s.kg[1] - s.kg[0]));
export const comprimento = (e, kg) => metros(e, kg, ESPECIES[e].k);
export const sorteiaPeso = (e, R = Math.random, isca) => { if (FAIXA[e]) return sorteia(e, isca, R); /* redondos */ const s = ESPECIES[e], g = Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(TAU * R()); return cl(s.tipico * Math.exp(g * .38), ...s.kg); };
const CORRE = { corre: 1, vira: 1, sobe: 1 };

export class Briga {
  /* mundo: { agua(x,z) -> tem água para nadar?, postes: [[x,z,raio]] }, qualidade: fisgada 0..1 */
  constructor({ especie, kg, x, z, px, pz, mundo, qualidade = .8, facil = 0, rnd = Math.random, ficha = null }) {
    const s = this.sp = ficha || ESPECIES[especie]; /* ficha: a mesma espécie com a força da tralha montada (js/equipe.js) */ Object.assign(this, { especie, kg, x, z, px, pz, mundo, facil, R: rnd });
    this.F = s.forca[0] * Math.pow(kg, s.forca[1]); this.massa = kg * 1.6; this.vmax = s.vel * (.92 + .08 * Math.min(2, kg / s.tipico)); this.c = this.F / (this.vmax * this.vmax);
    this.comp = comprimento(especie, kg); this.tau = s.folego * Math.pow(kg, .335); this.e = 1; this.vx = this.vz = 0; this.rumo = Math.atan2(x - px, -(z - pz)); this.quer = this.rumo; this.dir = rnd() < .5 ? -1 : 1;
    this.L = this.dist; this.h = .45; this.T = 0; this.pico = 0; this.prende = 0; this.solta = 0; this.puxa = 0; this.furo = .42 * (1 - qualidade); this.gasto = 0; this.excesso = 0; this.frouxa = 0; this.poste = 0; this.t = 0; this.resto = 0;
    this.saltos = 0; this.ultSalto = -99; this.contra = 0; this.arrancou = 0; this.mudancas = 0; this.fim = null; this.y = -.4; this.pulso = 0; this.parado = 0; this.cedeu = 0; this.eventos = []; this.dica = {}; this.maxD = 0;
    this.miudo = cl(1 - kg / s.kg[0]); const mx = (FAIXA[especie] || {}).max || s.kg[1]; this.enorme = kg > s.kg[1] ? cl(Math.log(kg / s.kg[1]) / Math.log(mx / s.kg[1])) : 0; // redondos: fora do porte comum. No porte comum os dois valem 0 e nada muda
    this.estado = ''; this.primeira = 1; const a = s.corrida; this.entra('corre', a[0] + (a[1] - a[0]) * (.55 + .45 * rnd()) * (kg > 18 ? 1.25 : 1)); this.quer = this.rumo + this.dir * .25; this.primSalto = s.saltos && rnd() < s.saltos.ini ? .7 + rnd() * .9 : 0;
  }
  get dist() { return Math.hypot(this.x - this.px, this.z - this.pz); }
  get dirLinha() { return Math.atan2(this.x - this.px, -(this.z - this.pz)); }
  get limite() { return this.sp.max * (1 - .5 * this.gasto); } // linha gasta aguenta menos
  get tensao() { return this.T / this.sp.max; }
  get forca() { return this.F * (.42 + .58 * Math.pow(this.e, .8)); }
  avisa(n, d) { this.eventos.push([n, d]); }
  entra(s, t) { if (s !== this.estado) this.mudancas++; this.antes = this.estado; this.estado = s; this.te = t; this.dur = t; this.idade = 0; this.avisa('estado', s); }
  /* i: { recolhe:0..1, lado:-1..1, altura:-1..1, freio:0..1, px, pz } */
  passo(dt, i) { if (this.fim) return; this.resto = Math.min(this.resto + dt, .12); while (this.resto >= PASSO && !this.fim) { this.resto -= PASSO; this._p(PASSO, i); } }
  _p(dt, i) {
    const s = this.sp, R = this.R; if (i.px !== undefined) { this.px = i.px; this.pz = i.pz; } this.t += dt; this.idade += dt; this.te -= dt; if (this.te <= 0) this._proximo();
    const S = this.estado, d = this.dist, a = this.dirLinha, F = this.forca, noAr = S === 'salto';
    // ---- peixe: para onde quer ir e com que força
    let u = 0, giro = 1.6;
    if (S === 'corre') { u = this.primeira ? 1.12 : 1; } else if (S === 'vira') { u = .95; giro = 3.2; } else if (S === 'circula') { u = .5 + .08 * Math.sin(this.t * 1.1); this.quer = a + this.dir * (1.5 - .1 * Math.sin(this.t * .7)); }
    else if (S === 'cabeceia') { u = this.T < .05 * s.max ? .65 : .36; } else if (S === 'cansa') { u = .1; this.quer = a + this.dir * 1.15; giro = .8; } else if (S === 'vem') { u = .2 + .1 * (this.kg < 5); this.quer = a + Math.PI - this.dir * .35; giro = 3; }
    else if (S === 'sobe') { u = .9; } else if (S === 'respira') { u = .14; } else if (S === 'vencido') { u = .03; this.quer = a + Math.PI; giro = 1; }
    else if (S === 'fuca') { u = .34; this.quer = a + this.dir * .9; giro = 1; } // carpas: colada no fundo, pesa mais do que corre
    if (s.manso && !this.furia && !this.explodiu && !this.primeira && d > s.explode.perto && S !== 'vencido' && !noAr) u *= s.manso; // carpas: capim mansa de longe
    if (this.furia > 0) { this.furia -= dt; if (this.furia > 0 && CORRE[S]) u = s.explode.u; } // carpas: e a explosão perto do pescador
    this.contra = Math.abs(i.lado) > .3 && (CORRE[S] || S === 'circula' || S === 'cabeceia') ? -Math.sign(i.lado) * Math.sign(ang(this.quer - a) || this.dir) : 0; const contra = this.contra > 0 && this.T > s.max * .12;
    if (contra) { this.virando = (this.virando || 0) + dt * (.6 + this.T / F); if (this.virando > 1.5 && S !== 'sobe') { this.virando = 0; this.dir *= -1; if (S === 'corre') this.quer = a + this.dir * .5; this.avisa('virou'); } } else this.virando = Math.max(0, (this.virando || 0) - dt);
    if (!noAr) { const g = ang(this.quer - this.rumo), m = giro * dt * (this.kg > 30 ? .7 : 1); this.rumo = ang(this.rumo + cl(g, -m, m)); }
    if (d < 2.6 && S !== 'vencido' && !noAr) { u = Math.max(u, .45); this.quer = a + this.dir * .9; }
    const f = noAr ? 0 : u * F, sx = Math.sin(this.rumo), sz = -Math.cos(this.rumo), lx = (this.px - this.x) / d, lz = (this.pz - this.z) / d;
    let v = Math.hypot(this.vx, this.vz), res = noAr ? 0 : this.c * v * (S === 'vencido' ? 3 : S === 'cansa' || S === 'respira' ? 4.5 : this.vx * lx + this.vz * lz > 0 && S !== 'vem' ? 3.5 : 1); // de lado ou puxado de ré, o corpo largo segura muito mais água
    const lat = noAr ? 0 : i.lado * .3 * this.T; // a vara de lado puxa a cabeça para o lado
    const k = 9.81 / this.massa * dt; this.vx += k * (sx * f + lx * this.T - lz * lat - res * this.vx); this.vz += k * (sz * f + lz * this.T + lx * lat - res * this.vz);
    if (S !== 'vencido' && !noAr && d < 3.2) { const vi = this.vx * lx + this.vz * lz; if (vi > 0) { const q = vi * Math.min(1, (3.2 - d) * 9 * dt); this.vx -= lx * q; this.vz -= lz * q; } if (d < 2.3) { this.vx -= lx * 6 * dt; this.vz -= lz * 6 * dt; } } // perto do pescador ele segura firme
    let nx = this.x + this.vx * dt, nz = this.z + this.vz * dt; const M = this.mundo;
    if (M && !M.agua(nx, nz)) { // beirada: raspa a margem e vira para o fundo
      if (M.agua(nx, this.z)) { nz = this.z; this.vz *= .4; } else if (M.agua(this.x, nz)) { nx = this.x; this.vx *= .4; } else { nx = this.x; nz = this.z; this.vx *= -.2; this.vz *= -.2; } if (!this.batia) { this.dir *= -1; this.batia = 1; this.quer = a + this.dir * 1.2; } } else this.batia = 0;
    this.x = nx; this.z = nz;
    // ---- vara: sobe e desce devagar; abaixar dá linha na hora
    const hq = cl(.45 + i.altura * .55), dh = cl(hq - this.h, -2.6 * dt, 1.25 * dt); this.h += dh;
    // ---- linha elástica, freio e carretilha
    const D0 = i.freio * s.max * (this.parado > .35 ? 1.2 : 1), Tl = this.dist + (this.h - .45) * 1.25 - this.L; let T = Math.max(0, Tl) * s.max / s.curso;
    if (S === 'cabeceia') { const q = Math.sin(this.idade * TAU * (this.kg > 20 ? 3.4 : 4.6)); this.pulso = q; T *= 1 + .26 * q * (.6 + .4 * this.e); } else this.pulso *= 1 - 8 * dt;
    const D = D0 * (1 + .85 * this.prende); let sol = 0; const r0 = T / s.max; if (T > D) { sol = (T - D) / (s.max / s.curso) * Math.min(1, 40 * dt); this.L += sol; } sol /= dt; this.solta += (sol - this.solta) * Math.min(1, 14 * dt); this.parado = this.solta > .08 ? 0 : this.parado + dt;
    this.prende = cl(this.prende + (i.recolhe && this.solta > .12 ? dt / .75 : -5 * dt)); let rec = 0; if (i.recolhe) { rec = s.rec * (r0 < .04 ? 1.55 : 1) * i.recolhe * Math.pow(cl(1 - T / (.96 * D)), .6); const m = S === 'vencido' ? 1.2 : 2.1; if (this.L > m) this.L = Math.max(m, this.L - rec * dt); } this.puxa += (rec - this.puxa) * Math.min(1, 12 * dt);
    this.T += (T - this.T) * Math.min(1, 45 * dt); T = this.T; const r = T / s.max; this.pico = Math.max(r, this.pico - .35 * dt); this.maxD = Math.max(this.maxD, d);
    // ---- fôlego: gasta com o que nada e com o que a linha segura
    const g = (.2 + .5 * u + .85 * Math.min(1.2, T / this.F) * (contra ? 1.4 : 1)) / this.tau; this.e = cl(this.e - g * dt + (T < .07 * F && !CORRE[S] && S !== 'vencido' ? .011 * dt : 0) + (S === 'respira' && r < .3 ? .03 * dt : 0));
    // ---- riscos
    if (i.recolhe && this.solta > .12) this.gasto = cl(this.gasto + dt * .13 * (1 - .4 * this.enorme) /* redondos */ * cl(this.F / s.max, .55, 1.5)); // recolher contra a corrida torce e gasta a linha
    if (s.frag && T > .3 * s.max) this.gasto = cl(this.gasto + dt * s.frag * (CORRE[S] || S === 'cabeceia' ? 1.6 : .7)); // tralha fraca para o peixe: a linha vai se gastando só de segurar
    const bk = s.boca * this.F * .95 + this.miudo * .3 * s.max /* redondos: o miúdo vem de arrasto, não rasga à toa */; let df = .07 / this.tau + .3 * Math.max(0, T / bk - .88); // freio demais para o tamanho do peixe rasga a boca
    this.teima = i.recolhe && (CORRE[S] || S === 'cabeceia') && T > .3 * F + this.miudo * .14 * s.max && (rec < .6 * s.rec || T > .9 * F) ? (this.teima || 0) + dt : Math.max(0, (this.teima || 0) - 3 * dt); if (this.teima > .55) df += .24 * (1 - (s.dura || 0)) /* carpas: beiço de borracha aguenta mais */ * cl((this.teima - .55) * 2) * (1 - .30 * this.enorme) /* redondos: anzol grande em boca grande demora mais a rasgar */; // insistir na manivela contra a corrida ou a cabeçada
    if (noAr) { const alta = this.h > .3 || i.recolhe; this.alta = alta; const w = porte(s, this.kg), so = s.saltos.solta; df = alta ? (so[0] + (so[1] - so[0]) * w) * (1 - .12 * this.enorme) /* redondos */ / Math.max(.6, this.durSalto) * (this.h > .6 ? 1.15 : 1) : .012; }
    this.depois = Math.max(0, (this.depois || 0) - dt); this.furo = cl(this.furo + df * dt * (1 - .65 * this.facil), 0, noAr || this.depois > .22 ? .99 : 1); if (this.furo >= (this.depois > 0 && this.depois < .22 ? .98 : 1)) return this.perde(noAr || this.depois > 0 ? 'cuspiu' : 'rasgou');
    const lim = this.limite; if (T > lim) { this.excesso += dt; if (this.excesso > .95 + .35 * this.facil) return this.perde(this.gasto > .45 ? 'gastou' : 'arrebentou'); } else this.excesso = Math.max(0, this.excesso - dt * 1.4);
    const mole = !noAr && r < .022; if (mole) { this.frouxa += dt; const leve = Math.max(0, 1 - porte(s, this.kg) / .55); /* peixe pequeno perdoa mais a linha frouxa; o grande continua igual */ if (this.frouxa > ((s.mole || 2) * (1 + .9 * leve) + .7 * this.facil) * (1 - .42 * this.furo)) return this.perde('escapou'); } else this.frouxa = Math.max(0, this.frouxa - dt * 3);
    let toca = 0; if (M && M.postes && T > .02 * s.max && d > 2) for (const p of M.postes) { const ex = this.x - this.px, ez = this.z - this.pz, q = cl(((p[0] - this.px) * ex + (p[1] - this.pz) * ez) / (d * d)), D2 = Math.hypot(this.px + ex * q - p[0], this.pz + ez * q - p[1]), alt = 2.3 * (1 - (q * d - 1.5) / (d - 1.5)); if (q < .985 && D2 < p[2] + .05 && alt < (p[3] ?? .95)) { toca = 1; this.qual = p; break; } } // só onde a linha já desceu abaixo do topo do poste
    this.poste = cl(this.poste + (toca ? dt / 1.7 * (.5 + r) * (contra ? .55 : 1) : -dt * .7)); this.toca = toca; if (this.poste >= 1) return this.perde('poste');
    // ---- fundura
    const raso = .1 + .16 * this.comp, fu = s.fundo * cl((this.e - .12) / .55) * cl((d - 2) / 6), al = { corre: .3 + fu * .35, vira: .25 + fu * .2, circula: .28 + fu, cabeceia: .2 + fu * .5, cansa: .2 + fu * .8, vem: .3 + fu * .3, sobe: .1, respira: .02, vencido: .02, fuca: .4 + fu * 1.3 /* carpas */ }[S];
    if (!noAr) this.y += (-(al + raso * (S === 'vencido' ? .2 : S === 'respira' ? .35 : 1)) - this.y) * Math.min(1, dt * (S === 'sobe' ? 4.5 : 1.5));
    if (s.explode && !this.explodiu && !this.arrancou2 && d < s.explode.perto && !noAr && S !== 'sobe') { // carpas: viu o pescador, dispara com tudo; às vezes sai da água
      const X = s.explode; this.explodiu = 1; this.pronto = 0; this.furia = X.tempo[0] + (X.tempo[1] - X.tempo[0]) * R(); this.e = Math.max(this.e, X.folego); this.avisa('viu'); this.dir = R() < .5 ? -1 : 1; if (R() < X.salta) this._sobe(); else { this.entra('corre', this.furia); this.quer = a + this.dir * .45; } return; }
    // ---- perto do pescador: arranca uma última vez; vencido e ao alcance, entrega
    if (d < 4.6 && !this.arrancou && !noAr && S !== 'sobe' && S !== 'vencido') { this.arrancou = 1; this.avisa('viu'); const q = s.saltos; if (q && R() < q.perto && this.saltos < q.max + 1) this._sobe(); else { this.dir = R() < .5 ? -1 : 1; this.entra('corre', 1.7 + R() * 1.1); this.quer = a + this.dir * .7; this.e = Math.max(this.e, .2); } }
    if (S === 'vencido' && d < 2.9) { if (!this.pronto) { this.pronto = 1; this.avisa('pronto'); } this.esp = (this.esp || 0) + dt; if (this.esp > 5 && !this.arrancou2) { this.arrancou2 = 1; if (R() < s.arranque) { this.pronto = 0; this.esp = 0; this.e = .13; this.entra('corre', 1.3 + R()); this.quer = a + this.dir * .8; } } } else if (d > 3.4) this.pronto = 0;
  }
  _sobe() { const s = this.sp.saltos, M = this.mundo; if (M && M.sob && M.sob(this.x, this.z)) { this.entra('corre', 1.2); this.quer = this.dirLinha + this.dir * .4; return; } // debaixo do píer não pula
    this.hSalto = (s.h[0] + (s.h[1] - s.h[0]) * this.R()) * (.72 + .28 * this.e) * (this.kg > 60 ? .85 : 1);
    // só pula para onde há água até o fim do voo: nem para a margem, nem para cima do píer
    const g = .85 + .55 * this.R(), a = this.dirLinha, livre = q => { for (let k = 0; k <= 7; k += 1) { const x = this.x + Math.sin(q) * k, z = this.z - Math.cos(q) * k; if (M && (M.agua && !M.agua(x, z) || M.sob && M.sob(x, z))) return false; } return true; };
    const q = [a + this.dir * g, a - this.dir * g, a + this.dir * .4].find(livre); if (q === undefined) { this.entra('corre', 1.2); this.quer = a; return; } this.entra('sobe', s.aviso); this.quer = q; }
  _proximo() {
    const s = this.sp, R = this.R, S = this.estado, a = this.dirLinha, e = this.e, q = s.saltos; const er = (lo, hi) => lo + (hi - lo) * R();
    if (S === 'sobe') { this.durSalto = 2 * Math.sqrt(2 * this.hSalto / 9.81) + .12; this.saltos++; this.ultSalto = this.t; this.alta = 0; this.furoIni = this.furo; this.entra('salto', this.durSalto); this.avisa('salto', this.hSalto); return; }
    if (S === 'salto') { this.depois = .5; this.y = -.25; this.avisa('caiu', this.hSalto); this.L = Math.min(this.L, this.dist + .3); const de = q.max > 4 && this.saltos < 3 && R() < .5 && this.t < 12; if (de) return this._sobe(); this.entra('corre', er(.9, 1.7)); this.quer = this.rumo; return; }
    if (e < .085 || S === 'vencido') { if (S !== 'vencido') this.avisa('vencido'); return this.entra('vencido', 9); }
    if (S === 'corre' && this.primeira) { this.primeira = 0; if (R() < s.vira) { this.dir *= -1; this.entra('vira', er(.8, 1.4)); this.quer = a + this.dir * er(1.1, 1.7); return; } }
    if (q && this.saltos < q.max && this.t - this.ultSalto > q.pausa && this.dist > 4 && e > .16 && R() < q.chance * (1 - .3 * this.enorme) /* redondos: gigante pula menos */) return this._sobe();
    this.dir = R() < .5 ? -1 : 1; const al = this.mundo && this.mundo.alvoPoste && e > .15 && S !== 'corre' && R() < s.poste ? this.mundo.alvoPoste(this) : null; if (al) { this.quer = Math.atan2(al[0] - this.x, -(al[1] - this.z)); this.dir = Math.sign(ang(this.quer - a)) || 1; this.avisa('poste'); return this.entra('corre', er(1.8, 3)); } // vai para debaixo do píer
    if (s.fuca && S !== 'fuca' && S !== 'cansa' && this.dist > 5 && e > .2 && R() < s.fuca) { this.avisa('fuca'); return this.entra('fuca', er(1.6, 3)); } // carpas
    const w = R(), can = .3 + .32 * (1 - e), calmo = S === 'cansa' || S === 'respira', T = this.kg > 50 ? 2 : this.kg > 35 ? 1.45 : this.kg > 18 ? 1.2 : 1;
    if (s.respira && e < .8 && R() < s.respira && this.t - (this.ultAr || 0) > 14) { this.ultAr = this.t; this.entra('respira', 1.5); this.avisa('respira'); return; }
    if (!calmo && w < can + .3) return this.entra('cansa', er(2.4, 4.2) * T * (1 + .7 * (1 - e))); if (w > 1 - s.vem && this.dist > 8 && e > .3) { this.avisa('vem'); return this.entra('vem', er(1.4, 2.4)); }
    const x = R() * (1.05 + s.circula + s.cabeca); if (x < s.circula + .25) return this.entra('circula', er(2.6, 5) * T); if (x < s.circula + .25 + s.cabeca) { this.quer = a + this.dir * .3; return this.entra('cabeceia', er(1.2, 2.2) * Math.sqrt(T)); }
    this.entra('corre', er(...s.corrida) * (.45 + .45 * e) * Math.sqrt(T)); this.quer = a + this.dir * er(.1, .95);
  }
  perde(c) { this.fim = c; this.avisa('perdeu', c); }
  // perigos que o jogador consegue ver e ouvir, de 0 a 1
  get perigo() { return { linha: cl(this.excesso / .95 + Math.max(0, this.T / this.limite - .86) * 3), frouxa: cl(this.frouxa / 1.4), anzol: this.estado === 'salto' && this.alta ? 1 : cl((this.furo - .62) / .3), poste: this.poste }; }
}
export const AVISO_MAO = { grande: ['Arrebentou', 'Peixe grande demais para a vara de mão'], ponteira: ['Quebrou a ponta', 'Não levante o peixe com a vara em pé'] }; // vara de mao
export const AVISO_PERDA = { arrebentou: ['Arrebentou', 'A linha passou do limite'], gastou: ['A linha partiu', 'Recolher contra a corrida gasta a linha'], escapou: ['Escapou', 'A linha ficou frouxa'], rasgou: ['Soltou o anzol', 'Freio apertado demais abre o furo'], cuspiu: ['Cuspiu o anzol', 'No salto, abaixe a vara'], poste: ['Cortou no poste', 'Leve o peixe para longe do píer'] };
