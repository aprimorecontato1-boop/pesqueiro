/* Um peixe vivo: nado, briga, salto e respingos. (dono: movimento)
   ====== O QUE A FORMA (js/peixeforma.js) PRECISA ENTREGAR ======
   Uso assim: F = await carregarForma(especie); malha = criarForma(F, {}) (SEM dobra). Se falhar (dados ainda não existem), caio na forma antiga (fish.js).
     malha  : Object3D com 1 a 3 Mesh. Eu ponho a dobra sozinho em CADA material (js/espinha.js, função dobrar): o seu onBeforeCompile continua valendo.
     posição em repouso, em "comprimento padrão" = 1: focinho em x=0, base da cauda em x=1, nadadeira caudal até ~1,17 a 1,3; y para cima; z para os lados (+z = esquerda).
     F.C.comp = x da ponta da cauda (uso para achar os metros do comprimento padrão). O perfil (alto, baixo, largura) eu meço no grupo 0 da malha.
     atributos: position, normal, uv (os seus) e os três abaixo (peixeforma.js já entrega nas 4 espécies; sem eles a peitoral não abre para frear e a boca não abre no salto):
       aFlex (float) 0 na raiz da nadadeira .. 1 na borda  -> a borda atrasa com o nado
       aRaiz (vec4)  xyz = ponto da raiz desse raio; w = +1 peitoral esquerda, -1 peitoral direita, +0.5/-0.5 pélvicas, 0 as outras -> abre e bate as nadadeiras
       aCara (vec2)  x = 0..1 queixo (desce quando a boca abre; dobradiça em x=0,11), y = 0..1 tampa da brânquia (abre para o lado)
     uniforms que eu passo (não precisa declarar): uEs[17], uLa[17], uC, uPt, uBG. Tamanho final já sai em metros: deixe scale=1. frustumCulled=false.
   ====== USO (pescaria.js) ======
   const p = await criarPeixe({...}); p.posicionar(x,y,z,rumo) no começo; p.atualizar(dt,t,e) por quadro; p.pular({altura,rumo}) -> { aviso: s até sair da água, voo: s no ar }.
   e.estado aceita também: vira, circula, sobe, vem, respira. p.aoSair/aoCair/aoRabada/aoRebojo/aoRespirar(x,z,forca). p.salto = faixa da espécie. p.boca = ponta da linha.
   Fontes do comportamento: dourado salta sacudindo a cabeça como tarpão, 4 a 5 vezes em 5 min num peixe de 11 kg (Field & Stream; Game & Fish), a maioria se solta nos primeiros 30-60 s (Fishwest);
   pirarucu salta inteiro com brânquia aberta batendo a cabeça (The Fly Shop; In the Loop); altura de salto por comprimento cai com o tamanho, H/L ~ L^(-1/3) (PMC6451394); salmão até 2,7 corpos (Fishes 2023);
   cauda varre até ~1/5 do corpo e a velocidade sobe com o ritmo (Bainbridge 1958). Matrinxã: sem medida publicada, valores de jogo.  */
import * as THREE from './three.module.js';
import { clamp, lerp, damp, sstep } from './glob.js';
import { NE, DS, criarEspinha, dobrar } from './espinha.js';
import { criarRespingos } from './respingo.js';
import { criarCasca } from './casca.js';
import { criarCarne, apoios, pegada } from './carne.js'; // peixefis
import { criarBarbas } from './barbilhao.js'; // couro
import { altura as fundoEm } from './terreno.js';
import { metros } from './tamanho.js'; // redondos
import { FAIXA } from './tamanho.js'; import { jeito, ritmo, batidaMax, criarOnda, criarViga, criarDebate, chicote, criarRecuo } from './nado.js'; // peixefis
const V3 = THREE.Vector3, PI = Math.PI, GRAV = 9.81, H = 1 / 120, ang = a => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; }, R = Math.random;
export const VIVO = {
  // vara de mao: jeito de nadar estimado por mim (sem medida publicada); k é o do modelo
  tilapia: { k: 19, varre: .95, vmax: 2.7, acel: 13, giro: 7, onda: 1.15, amp: [.011, 0, .12, .3, 1.5], banca: .55, dobra: .13, passada: .68, salto: null, sacode: 6.5 },
  piau: { k: 14, varre: 1, vmax: 3.7, acel: 21, giro: 9, onda: 1.02, amp: [.012, 0, .13, .25, 1.45], banca: .5, dobra: .16, passada: .72, salto: null, sacode: 7 },
  tambaqui: { k: 26, varre: .92, vmax: 3.3, acel: 9, giro: 4.6, onda: 1.2, amp: [.010, 0, .118, .3, 1.5], banca: .62, dobra: .115, passada: .68, salto: null, sacode: 3.4 },
  tambacu: { k: 27, varre: .94, vmax: 3.6, acel: 11, giro: 5, onda: 1.18, amp: [.010, 0, .120, .3, 1.5], banca: .62, dobra: .12, passada: .68, salto: null, sacode: 3.7 },
  pacu: { k: 25, varre: .94, vmax: 3.8, acel: 14, giro: 5.8, onda: 1.16, amp: [.010, 0, .122, .3, 1.5], banca: .62, dobra: .12, passada: .68, salto: null, sacode: 4.6 }, // redondos: menor e mais ligeiro que o tambaqui
  matrinxa: { k: 17, varre: 1, vmax: 4.1, acel: 24, giro: 9, onda: 1.02, amp: [.012, 0, .13, .25, 1.45], banca: .5, dobra: .16, passada: .72, salto: { alt: [.35, .75], ang: 62, vezes: [2, 4], sac: 6.2, sacA: .5, rola: 1.7, tomba: 1.6 }, sacode: 6 },
  dourado: { k: 15.5, varre: 1, vmax: 4.7, acel: 21, giro: 7.4, onda: 1.0, amp: [.013, 0, .13, .22, 1.4], banca: .5, dobra: .17, passada: .72, salto: { alt: [.7, 1.35], ang: 68, vezes: [3, 5], sac: 4.9, sacA: .72, rola: 1.45, tomba: 1.25 }, sacode: 4.8 },
  // carpas: k do modelo; velocidade, giro e batida estimados pelo jeito descrito na pesquisa (OBSERVADO.md da frente carpas), sem medida publicada
  carpa: { k: 17, varre: .93, vmax: 2.9, acel: 10, giro: 5, onda: 1.1, amp: [.011, 0, .122, .28, 1.45], banca: .55, dobra: .14, passada: .68, salto: null, sacode: 4.2 }, // carpas
  capim: { k: 11.5, varre: 1, vmax: 4.6, acel: 22, giro: 6.5, onda: .98, amp: [.012, 0, .13, .2, 1.4], banca: .5, dobra: .18, passada: .72, salto: { alt: [.2, .6], ang: 48, vezes: [1, 2], sac: 4.5, sacA: .55, rola: 1.3, tomba: 1.2 }, sacode: 5 }, // carpas
  cabecuda: { k: 12.5, varre: .86, vmax: 2.5, acel: 7, giro: 3.4, onda: 1.1, amp: [.010, 0, .112, .3, 1.5], banca: .5, dobra: .12, passada: .64, salto: null, sacode: 2.6 }, // carpas
  tucunare: { k: 14.6, varre: .96, vmax: 4.3, acel: 27, giro: 10, onda: 1.1, amp: [.012, 0, .125, .3, 1.5], banca: .52, dobra: .145, passada: .7, salto: { alt: [.3, .8], ang: 64, vezes: [3, 5], sac: 6.6, sacA: .66, rola: 1.4, tomba: 1.35 }, sacode: 6.6 }, // artificial: jeito de nadar estimado por mim; k é o do modelo
  pirarucu: { k: 8.6, varre: .86, vmax: 3.7, acel: 10, giro: 2.9, onda: .86, amp: [.012, 0, .115, .12, 1.3], banca: .35, dobra: .2, passada: .62, salto: { alt: [.55, 1.05], ang: 61, vezes: [1, 3], sac: 2.4, sacA: .62, rola: 1.45, tomba: -.32 }, sacode: 2.7 },
  // couro: cranio = parte da frente que é osso e não dobra; barriga = quanto vira de barriga para cima cansado; rabo = gosto por dar rabada na flor da água
  pirarara: { k: 18.5, varre: .9, vmax: 3.3, acel: 9.5, giro: 3.4, onda: 1.05, amp: [.007, 0, .135, .32, 1.4], banca: .28, dobra: .155, passada: .6, salto: null, sacode: 2.3, cranio: .28, barriga: 1, rabo: .6, firme: .45 },
  pintado: { k: 8.8, varre: .95, vmax: 4.3, acel: 16, giro: 4.6, onda: .95, amp: [.009, 0, .13, .30, 1.35], banca: .36, dobra: .175, passada: .68, salto: null, sacode: 3.8, cranio: .36, barriga: .7, rabo: .45, firme: 0, cai: .2 },
};
const EST = { livre: [.22, .75], corre: [1, 1.15], vira: [.95, 1.1], briga: [.55, 1], circula: [.55, .9], cabeceia: [.4, .6, 1], planta: [.5, .35], /* couro, video */ sobe: [.9, 1.1], cansa: [.25, .55, 0, .55], vem: [.4, .7], respira: [.2, .5], vencido: [.12, .16, 0, 1], rede: [.1, .1, 0, 1], salto: [.9, 1] };
EST.planta = [.5, .35]; // couro
EST.fuca = [.28, .5]; // carpas: focinho no fundo, devagar
// forma modelada (peixeforma.js); enquanto uma espécie não tiver dados, usa a forma antiga
async function formaNova({ especie, comprimento, kg }) {
  const m = await import('./peixeforma.js'); const F = await m.carregarForma(especie === 'carpa' && R() < .22 ? 'carpa_espelho' : especie) /* carpas: uma em cada cinco húngaras é espelho */, malha = m.criarForma(F, { kg }); /* redondos: corpo, olho e pintura do tamanho dele */ return { malha, padrao: comprimento / (malha.userData.comp || F.C.comp), perfil: medePerfil(malha.userData.malha.geometry), propria: malha.userData.propria };
}
function medePerfil(g) { const p = g.attributes.position, ix = g.index, gr = g.groups[0] || { start: 0, count: ix.count }, B = Array.from({ length: 21 }, (_, i) => [i / 20, -9, 9, .001]); for (let i = gr.start; i < gr.start + gr.count; i++) { const v = ix.getX(i), k = Math.round(p.getX(v) * 20); if (k < 0 || k > 20) continue; const b = B[k]; b[1] = Math.max(b[1], p.getY(v)); b[2] = Math.min(b[2], p.getY(v)); b[3] = Math.max(b[3], Math.abs(p.getZ(v))); } return B.filter(b => b[1] > -9); }
async function formaAntiga({ renderer, especie, comprimento }) {
  const [{ makeFish, carregarMedidas, carregarPele }, { SPECIES }] = await Promise.all([import('./fish.js'), import('./species.js')]); const sp = SPECIES.find(s => s.id === especie) || SPECIES.find(s => s.id === 'matrinxa');
  if (!sp.pronto) { sp.pronto = 1; await carregarMedidas([sp]); } await carregarPele(sp); return { malha: makeFish(renderer, sp, { quality: 1, size: 1024, hero: true }), perfil: sp.prof, padrao: comprimento / 1.17 };
}
export async function criarPeixe({ renderer, scene, agua, especie = 'tambaqui', kg = 12, Q = {} }) {
  const D = VIVO[especie], TL = metros(especie, kg, D.k) /* redondos */, ped = { renderer, especie, comprimento: TL, kg, Q }; let forma = null; try { forma = await formaNova(ped); } catch (e) { forma = await formaAntiga(ped); }
  const C = forma.padrao || TL / 1.17, U = criarEspinha(); U.uC.value = C; const S = await criarRespingos({ scene, agua, Q }); S.agua = agua || S.agua;
  const grupo = new THREE.Group(); grupo.name = 'peixe'; grupo.add(forma.malha); forma.malha.scale.setScalar(1); const malhas = []; forma.malha.traverse(o => { if (o.isMesh) { malhas.push(o); o.frustumCulled = false; for (const m of [].concat(o.material)) dobrar(m, U, o.geometry); } }); scene.add(grupo);
  const perfil = forma.perfil || [[0, .01, -.02, .02], [.4, .1, -.1, .06], [1, .04, -.04, .02]], per = (s, k) => { let i = 0; while (i < perfil.length - 2 && s > perfil[i + 1][0]) i++; const a = perfil[i], b = perfil[i + 1]; return lerp(a[k], b[k], clamp((s - a[0]) / (b[0] - a[0]))); };
  const topo = [], baixo = [], peso = []; let mt = 0; for (let i = 0; i < NE; i++) { const s = i * DS; topo.push(s <= 1 ? per(s, 1) * C : 0); baixo.push(s <= 1 ? per(s, 2) * C : 0); const m = s <= 1 ? (per(s, 1) - per(s, 2)) * per(s, 3) + 1e-5 : 1e-5; peso.push(m); mt += m; } for (let i = 0; i < NE; i++) peso[i] /= mt; const alt = Math.max(...topo), alb = -Math.min(...baixo), massa = kg;
  // peixefis: física do corpo (js/nado.js). nCr = vértebras dentro da cabeça, que é osso e não dobra (fim da tampa da guelra, lido do modelo)
  const JN = jeito(especie), ondaN = criarOnda(JN, TL / C), FO = forma.malha.userData.C, nCr = Math.round((D.cranio || Math.min(.32, (FO && FO.op || .3) * .8)) / DS) + 1, altV = topo.map((v, i) => v - baixo[i]), viga = criarViga({ J: JN, C, kg, peso, alt: altV, larg: topo.map((_, i) => i * DS <= 1 ? 2 * per(i * DS, 3) * C : 0) }), deb = criarDebate(JN, TL), recuo = criarRecuo(peso), RT = { a: 1, f: 1 }, fMax = batidaMax(TL), sacHz = Math.pow(kg / ((FAIXA[especie] || {}).tipico || kg), -.14), QV = new Float64Array(NE), QA = new Float64Array(NE), QL = new Float64Array(NE), VN = Array.from({ length: NE }, () => new V3());
  let gan = 0, ganV = 0, rcc = 0, tSolto = 0, sh0 = 0, shV = 0, giL = 0, pyV = 0, pyA = 0, py0 = null, fRem = R() * 6, fC = 0;
  // ---- estado
  const P = new V3(0, -.6, 0), V = new V3(), TH = new Float64Array(NE), PT = new Float64Array(NE), RO = new Float64Array(NE), B = new Float64Array(NE), X = Array.from({ length: NE }, () => new V3()), XA = Array.from({ length: NE }, () => new V3()), La = Array.from({ length: NE }, () => new V3()), T = Array.from({ length: NE }, () => new V3());
  const f = new V3(), l0 = new V3(), u0 = new V3(), l = new V3(), d = new V3(), vd = new V3(), dA = new V3(), vD = new V3(), com = new V3(), q = new V3(), pux = new V3();
  let psi = 0, om = 0, th = 0, omT = 0, rol = 0, omR = 0, fase = R() * 6, freq = 1, amp = .4, cst = 0, cstV = 0, cstAlvo = 0, tCst = 0, sac = 0, sacF = 0, resto = 0, J = null, est = 'livre', idade = 0, temD = 0, lado = R() < .5 ? 1 : -1, tRab = 1, tReb = 2, dEst = 0, tBig = 0, boc = 0, bocA = 0, abre = .15, gui = 0, fGui = R() * 6, plana = 0, tPl = 1, fs = 1, seco = 0, mao = null, tFlap = 2, flap = 0, emAr = 0, vfAnt = 0, tCS = 0, tr = R() * 90;
  const O = { grupo, boca: new V3(), pos: P, vel: V, noAr: false, comprimento: TL, padrao: C, kg, especie, altura: alt, barriga: alb, uniforms: U, respingos: S, salto: D.salto, espinha: X, lados: La, frequencia: 0, molhado: 1, aoSair: null, aoCair: null, aoRabada: null, aoRebojo: null, aoRespirar: null };
  let tEsc = 0, tEsc0 = 0, tomba = 0;
  const poe = () => { // monta a coluna a partir dos ângulos, com o centro de massa em P
    com.set(0, 0, 0); q.set(0, 0, 0); let cT = 0, cP = 0, cR = 0, cB = 0; for (let i = 0; i < nCr; i++) { cT += ang(TH[i] - TH[0]) / nCr; cP += PT[i] / nCr; cR += ang(RO[i] - RO[0]) / nCr; cB += B[i] / nCr; } cT += TH[0]; cR += RO[0];
    for (let i = 0; i < NE; i++) { const du = i < nCr, a0 = du ? cT : TH[i], a1 = du ? cP : PT[i], a2 = du ? cR : RO[i], a3 = du ? cB : B[i], cp = Math.cos(a1), sp = Math.sin(a1), cy = Math.cos(a0), sy = Math.sin(a0), cr = Math.cos(a2), sr = Math.sin(a2), cb = Math.cos(a3), sb = Math.sin(a3); f.set(-cp * sy, -sp, cp * cy); l0.set(-cy, 0, -sy); u0.crossVectors(l0, f); l.copy(l0).multiplyScalar(cr).addScaledVector(u0, sr); T[i].copy(f).multiplyScalar(cb).addScaledVector(l, sb); La[i].copy(l).multiplyScalar(cb).addScaledVector(f, -sb);
      if (i) q.addScaledVector(T[i], DS * C * .5).addScaledVector(T[i - 1], DS * C * .5); X[i].copy(q); com.addScaledVector(q, peso[i]); }
    for (let i = 0; i < NE; i++) X[i].sub(com).add(P);
  };
  const onda = i => Math.atan(ondaN(i, fase) * amp); // peixefis
  let gCorpo = null; if (forma.malha.userData.C) forma.malha.traverse(o => { if (o.isMesh && !gCorpo) gCorpo = o.geometry; }); const casca = O.casca = criarCasca({ g: gCorpo, C, X, T, La, perfil: per }), carne = O.carne = casca.carne = criarCarne({ U, C, kg, especie, op: (forma.malha.userData.C && forma.malha.userData.C.op) || .3, ventre: alb, La, T, raio0: casca.raio }); // peixefis
  O.pegada = (G, cfg, frente) => pegada(O, G, cfg, frente, C); const semToque = [], toca = (m, h, peso) => { const L = m.toca || apoios(kg, TL, m.apoio, C); for (const q of L) if (q.t === undefined) q.t = carne.baixo(q.s); carne.passo(h, X[7], peso, L); };
  const FC = forma.malha.userData.C, barbas = O.barbas = FC && FC.barb ? criarBarbas({ barb: FC.barb, C, U, X, T, La, casca, chao: fundoEm, prop: forma.malha.userData.prop, op: FC.op }) : null; // couro: barbilhões vivos
  const evento = (n, x, z, v) => { O[n] && O[n](x, z, v); };
  const energia = v => clamp(Math.pow(.5 * massa * v * v / 420, .42), .12, 1);
  function passo(h, e) {
    const E = EST[est] || EST.briga, fol = e.folego ?? 1, ten = e.tensao || 0; idade += h; tr += h;
    // ---- quanto do corpo está na água
    let sub = 0; for (let i = 0; i < NE; i++) sub += peso[i] * clamp(.5 - (X[i].y + (topo[i] + baixo[i]) * .5) / (topo[i] - baixo[i] + .02)); fs = sub;
    if (J) return salta(h, e);
    if (tEsc > 0) { // solto de cabeça dentro da água: dá duas rabadas e desce na direção do focinho
      tEsc -= h; const v = 1.0 + (tEsc0 - tEsc) * (tomba ? .9 : 1.9); if (tomba && P.y > -.2 && Math.abs(th) < .85) { const d = Math.sign(th) * h * .75; th += d; for (let i = 0; i < NE; i++) PT[i] += d; } /* peixe grande dos braços: a cabeça vai caindo e ele escorrega inteiro para a água */ if (P.y < -.3) tEsc = Math.min(tEsc, .3); const  y0 = fundoEm(P.x, P.z) + alb + .1; V.copy(T[0]).multiplyScalar(-v); if (P.y < y0 && V.y < 0) V.y *= .1; P.addScaledVector(V, h); amp = damp(amp, tomba && P.y > 0 ? .45 : .95, 9, h); freq = damp(freq, tomba && P.y > 0 ? 1.6 : 3.4, 9, h); fase += 2 * PI * freq * h; sac = cst = 0; for (let i = 0; i < NE; i++) { B[i] = onda(i); RO[i] *= Math.exp(-h * 3); } rol = RO[0]; if (P.y < -.25) { const k = Math.exp(-h * 3); th *= k; for (let i = 0; i < NE; i++) PT[i] *= k; } return; }
    // ---- para onde quer ir
    vd.set(0, 0, 0); const vm = D.vmax * E[0] * (.62 + .38 * fol), puxado = est === 'cansa' || est === 'vencido' || est === 'rede' || est === 'vem';
    if (temD) { d.subVectors(dA, P); vd.copy(vD).addScaledVector(d, puxado ? 2.2 : 2.8); const m = Math.hypot(vd.x, vd.z), mx = Math.max(vm * 1.5, vD.length() * 1.25); if (m > mx) { vd.x *= mx / m; vd.z *= mx / m; } }
    else { vd.set(Math.sin(psi + Math.sin(tr * .37) * .8) * vm, (-.6 - P.y) * .6, -Math.cos(psi + Math.sin(tr * .37) * .8) * vm); const c = psi; if (fundoEm(P.x + Math.sin(c) * 2, P.z - Math.cos(c) * 2) > -.7) vd.set(-P.x * .2, 0, (-14 - P.z) * .2); }
    const vh = Math.hypot(vd.x, vd.z); let alvoPsi = psi, dir = 1;
    if (puxado && ten > .02 && pux.lengthSq() > .1) alvoPsi = Math.atan2(pux.x, -pux.z) + (est === 'cansa' || est === 'vem' ? Math.sin(tr * 1.3) * .45 : Math.sin(tr * .8) * .12); else if (vh > .12) alvoPsi = Math.atan2(vd.x, -vd.z); if (est === 'cabeceia' && pux.lengthSq() > .1) alvoPsi = Math.atan2(pux.x, -pux.z) + PI * .75 * lado;
    // peixefis: anzol na boca. Se a linha o traz, ele vem de cabeça; se ele puxa, o pescoço entorta para o lado da linha
    const lp = Math.atan2(pux.x, -pux.z), ph = Math.hypot(pux.x, pux.z), fio = pux.lengthSq() > .1 && est !== 'livre' ? clamp(ten * 1.7) : 0; if (fio > .05 && !puxado && est !== 'cabeceia' && vh > .12) { const cx = (V.x * pux.x + V.z * pux.z) / Math.max(.1, ph * Math.hypot(V.x, V.z)); if (cx > .15) alvoPsi = Math.atan2(vd.x + pux.x / ph * vh * cx * 1.6, -(vd.z + pux.z / ph * vh * cx * 1.6)); }
    if (puxado && fio > .03 && vh > .1) { const k = est === 'vencido' || est === 'rede' ? .75 : 1.15, vx = V.x * .6 + vd.x * .4, vz = V.z * .6 + vd.z * .4, m = Math.hypot(vx, vz) || 1; alvoPsi = Math.atan2(pux.x / ph + vx / m * k, -(pux.z / ph + vz / m * k)) + Math.sin(tr * 1.3) * (est === 'vencido' || est === 'rede' ? .08 : .22); }
    { const g = fio * clamp(ang(lp - psi) * .55, -.62, .62), w = 15 / (.6 + TL); ganV += ((g - gan) * w * w - ganV * w * 1.3) * h; gan += ganV * h; }
    const er = ang(alvoPsi - psi), vf = V.x * Math.sin(psi) - V.z * Math.cos(psi);
    // arranque em C: o corpo fecha para um lado e abre de uma vez
    tCS -= h; if (Math.abs(er) > 1.25 && !puxado && vh > D.vmax * .3 && tCS <= 0 && est !== 'livre') { tCS = 1.1; tCst = .085 + .05 * TL; cstAlvo = Math.sign(er) * -Math.min(1.05, .55 + Math.abs(er) * .25) * (D.dobra / .17); }
    if (tCst > 0) { tCst -= h; if (tCst <= 0) cstAlvo = -cstAlvo * .45; } else cstAlvo *= Math.exp(-h * 9); const wc = 34 / (.5 + TL); cstV += ((cstAlvo - cst) * wc * wc - cstV * wc * 1.5) * h; cst += cstV * h;
    const gm = Math.min(D.giro * (tCS > .7 ? 1.7 : 1), 9 / Math.max(.5, Math.abs(vf)) + 1.2) * (puxado ? .8 : 1), od = clamp(er * 5.5, -gm, gm); om += clamp(od - om, -h * D.giro * 9, h * D.giro * 9); psi += om * h;
    const freiaQ = clamp((vf - vh) / .5);
    // ---- força para a frente, com massa: não muda de rumo na hora
    const uq = puxado ? 0 : vh * Math.max(.12, Math.cos(clamp(er, -1.5, 1.5))) * (est === 'livre' ? plana ? .72 : 1.16 : 1) /* peixefis: bate e plana, a velocidade sobe e cai */, sy = Math.sin(psi), cy = -Math.cos(psi); let lx = V.x - sy * vf, lz = V.z - cy * vf; const ac = D.acel * (.35 + .65 * fol) * (est === 'livre' ? .12 : 1) * (tCst > 0 ? .3 : 1), nv = vf + clamp(uq - vf, -h * (est === 'livre' && freiaQ < .5 ? .22 + .3 * TL : D.acel * .45), h * ac), kl = Math.exp(-h * (3.2 + 2 / TL)); lx *= kl; lz *= kl;
    if (puxado) { const k = 1 - Math.exp(-h * 3.2 / Math.sqrt(TL)); V.x += (vd.x - V.x) * k; V.z += (vd.z - V.z) * k; } else { V.x = sy * nv + lx; V.z = cy * nv + lz; }
    // ---- profundidade: dorso perto da superfície quando a regra pede, nunca dentro do chão
    let yq = temD ? dA.y : P.y; const chao = fundoEm(P.x, P.z) + alb + .06, meia = (alt + alb) * .5, deita = Math.min(1, Math.abs(rol) / 1.3), semi = lerp(alt, per(.4, 3) * C, deita), teto = est === 'vencido' || est === 'rede' ? -semi * .25 : est === 'cabeceia' ? -alt * .35 : est === 'respira' ? -alt * .55 : est === 'livre' || est === 'fuca' ? -alt - .02 : est === 'circula' || est === 'vem' || est === 'cansa' ? -alt * .92 : -alt * .8 /* peixefis: o dorso só rompe a água na corrida e na cabeçada */; yq = clamp(Math.min(yq, teto), Math.min(chao, teto), teto); const vy = clamp((yq - P.y) * 2.6, -1.6, 1.4) * (est === 'livre' ? .5 : 1); V.y += clamp(vy - V.y, -h * 7, h * 7); P.addScaledVector(V, h); if (P.y > teto + .05) P.y = damp(P.y, teto, 6, h);
    const thA = est === 'fuca' ? -.42 + .09 * Math.sin(tr * 2.3) /* carpas */ : est === 'respira' ? .32 * sstep(0, .5, idade) * (1 - sstep(1.1, 1.6, idade)) - .3 * sstep(1.3, 1.8, idade) : clamp(Math.atan2(V.y, Math.max(.7, Math.abs(nv))), -.6, .6) + (est === 'fuca' || est === 'respira' ? 0 : fio * .5 * clamp(Math.atan2(pux.y, ph), 0, 1)) /* peixefis: linha alta levanta a cabeça */; th += (thA - th) * (1 - Math.exp(-h * 5)); 
    // ---- rolagem: inclina na curva, deita quando cansa
    const alvoR = clamp(om * nv / GRAV * 1.6 * D.banca, -.7, .7) + (E[3] || 0) * lado * (est === 'cansa' ? .55 + .5 * Math.sin(tr * .9) + (D.barriga || 0) * 1.9 * Math.max(0, Math.sin(tr * .6)) ** 4 : 1.42 + .06 * Math.sin(tr * 1.7) + (D.barriga || 0) * (.75 + .45 * Math.sin(tr * .45)) /* couro: de barriga para cima */) * (est === 'cansa' ? 1 - fol * .5 : 1) + (est === 'livre' || puxado ? 0 : .5 * (1 - fol) ** 2 * Math.sin(tr * 1.15)) /* peixefis: cansado, perde o prumo */, wr = 4.2 / Math.sqrt(TL + .3); omR += ((alvoR - rol) * wr * wr - omR * wr * 1.7) * h; rol += omR * h;
    // ---- a coluna segue o caminho: o rumo da cabeça desce pelo corpo na velocidade do nado
    TH[0] = psi; PT[0] = th; RO[0] = rol; const kv = 1 - Math.exp(-Math.max(Math.abs(nv), .55 * C) / (DS * C) * h), mxd = D.dobra; for (let i = 1; i < NE; i++) { TH[i] += ang(TH[i - 1] - TH[i]) * kv; TH[i] = TH[i - 1] + clamp(ang(TH[i] - TH[i - 1]), -mxd, mxd); PT[i] += (PT[i - 1] - PT[i]) * kv; RO[i] += (RO[i - 1] - RO[i]) * (1 - Math.exp(-h * 38)); }
    // ---- ritmo da cauda: segue a velocidade de verdade; em paz, bate e plana
    const acf = (nv - vfAnt) / h; vfAnt = nv; // peixefis: Strouhal da espécie; parado contra a linha ele também bate, porque está fazendo força
    const vn = Math.abs(nv), ef = clamp(acf / D.acel); ritmo(JN, TL, vn + (puxado ? 0 : .55 * fio * D.vmax * E[0] * fol), RT); let fa = RT.f + ef * .4 * fMax, aa = RT.a * (.72 + .28 * fol) + ef * .3;
    if (est === 'livre') { tPl -= h; if (tPl <= 0) { plana = plana ? 0 : 1; tPl = plana ? (.5 + R()) * (.5 + JN.plana) * Math.sqrt(TL + .3) : (1.5 + R() * 2.5) / Math.max(.5, fa); } if (plana || freiaQ > .4) aa = .05; else if (vn < .25 * TL) aa *= .35; }
    if (est === 'vencido' || est === 'rede') { fa = .7 * Math.pow(TL, -.6); aa = .2 + .75 * Math.max(0, Math.sin(tr * 1.35)) ** 8; } else if (est === 'cansa' || est === 'vem') { fa = Math.max(fa, 1.05 * Math.pow(TL, -.6)); aa = (.3 + .75 * Math.max(0, Math.sin(tr * 1.9)) ** 2) * (.5 + .5 * fol); }
    freq = damp(freq, clamp(fa, .3, fMax), 9, h); amp = damp(amp, aa, 6, h); fase += 2 * PI * freq * h;
    // ---- cabeçada
    const sq = est === 'cabeceia' ? .36 * (.5 + .5 * fol) * (.55 + .45 * Math.max(0, Math.sin(tr * 2.1))) : 0; sac = damp(sac, sq, 7, h); sacF += 2 * PI * D.sacode * sacHz * h; rcc *= Math.exp(-h * 7);
    for (let i = 0; i < NE; i++) { const s = i * DS; B[i] = onda(i) + cst * Math.cos(PI * Math.min(1, s)) + sac * Math.sin(sacF - s * 1.2) * Math.cos(PI * Math.min(1.05, s) * .95) + rcc + (s < .62 ? gan * (1 - s / .62) ** 1.5 : 0); }
    // ---- boca, brânquias e peitorais
    bocA = est === 'respira' ? .55 * sstep(.45, .7, idade) * (1 - sstep(.95, 1.15, idade)) : est === 'cabeceia' ? .3 : est === 'vencido' || est === 'rede' || est === 'cansa' ? .10 + .09 * Math.sin(fGui) : .03; const freia = clamp((nv - uq) / 1.2); abre = damp(abre, freia > .25 ? 1.05 : clamp(1 - nv / 1.1) * .55 + .08, 6, h);
    fGui += h * (est === 'livre' ? 5 : 9 - 3 * (1 - fol)); gui = .35 + .35 * Math.sin(fGui) + (est === 'cabeceia' ? .5 : 0);
  }
  /* ---------- salto: corrida por baixo, saída de cabeça, voo com gravidade, queda de lado ---------- */
  function salta(h, e) {
    const j = J, a = j.ang, cx = Math.sin(j.rumo), cz = -Math.cos(j.rumo); j.t += h; const D1 = D.salto || { sac: 3, sacA: .3, rola: 1.4, tomba: .8 };
    if (j.fase === 'mergulha') { // ganha fundo para embalar
      const vx = cx * j.v0 * .5, vz = cz * j.v0 * .5, vy = -j.v0 * .55, k = h * D.acel * 1.2, dx = vx - V.x, dy = vy - V.y, dz = vz - V.z, m = Math.hypot(dx, dy, dz), s = m > k ? k / m : 1; V.x += dx * s; V.y += dy * s; V.z += dz * s; if (P.y <= j.fundo || j.t > .5) { j.fase = 'sobe'; j.t = 0; }
    } else if (j.fase === 'sobe') { const alvo = j.v0 * 1.02, vx = cx * Math.cos(a) * alvo, vz = cz * Math.cos(a) * alvo, vy = Math.sin(a) * alvo, k = h * D.acel * 2.4, dx = vx - V.x, dy = vy - V.y, dz = vz - V.z, m = Math.hypot(dx, dy, dz), s = m > k ? k / m : 1; V.x += dx * s; V.y += dy * s; V.z += dz * s;
      if (!j.saiu && X[0].y > 0) { j.saiu = 1; const E = energia(V.length()); j.E = E; S.saida(X[0].x, X[0].z, E, j.rumo, TL); evento('aoSair', X[0].x, X[0].z, E); }
      if (j.saiu && R() < h * 140) { const i = 2 + (R() * 8 | 0); if (X[i].y > 0 && X[i].y < .5) S.gota(X[i].x + La[i].x * .1, X[i].y, X[i].z + La[i].z * .1, V.x * .5 + (R() - .5) * 1.4, V.y * (.3 + .5 * R()), V.z * .5 + (R() - .5) * 1.4, .003 + .004 * R()); }
      if (fs < .42 || P.y > .02 || j.t > 1.6) { j.fase = 'ar'; recuo.zera(); fC = R() < .5 ? 0 : PI; j.dob = .75 + .4 * R(); j.t = 0; V.y = Math.sqrt(Math.max(.2, 2 * GRAV * (j.alt - P.y))); const vh = V.y / Math.tan(a); V.x = cx * vh; V.z = cz * vh; O.noAr = true; j.y0 = P.y; j.vy0 = V.y; j.pico = P.y; const Tv = (V.y + Math.sqrt(V.y * V.y + 2 * GRAV * Math.max(0, P.y + alt * .2))) / GRAV; j.voo = Tv; j.wp = (-(D1.tomba * (.75 + .5 * R())) - PT[4]) / Tv; j.wr = lado * D1.rola / Tv * (.85 + .3 * R()); j.seq = [X[NE - 1].x, X[NE - 1].z]; } }
    else { // voo: só gravidade; o que está na água freia
      const ag = fs; V.y -= GRAV * (1 - ag * (V.y < 0 || j.caiu ? 1 : 0)) * h; if (j.caiu || V.y < 0) { const k = ag * h; V.multiplyScalar(Math.exp(-k * 5.2)); } j.pico = Math.max(j.pico, P.y);
      if (!j.caiu && V.y < -.6 && ag > .14) { j.caiu = 1; j.tc = 0; const E = Math.max(j.E * .9, energia(Math.hypot(V.x * .5, V.y))); S.queda(P.x, P.z, E, TH[4], TL * .95, V.x, V.z); evento('aoCair', P.x, P.z, E); O.noAr = false; }
      if (j.caiu) { j.tc += h; if (P.y < -.25 - alt * .6 || j.tc > .7) { J = null; psi = TH[0] = ang(TH[0]); th = PT[0]; rol = ang(RO[0]); for (let i = 0; i < NE; i++) RO[i] = ang(RO[i]); om = omR = 0; vfAnt = 0; tReb = 1.5; O.ultimoPico = j.pico; O.saltou = { altura: j.pico - j.y0, vy0: j.vy0, voo: j.tVoo }; } } else { j.tVoo = j.t; emAr += h; if (R() < h * (60 + 60 * Math.min(2, TL)) * Math.max(0, 1 - j.t * .9)) { const i = 2 + (Math.sqrt(R()) * (NE - 3) | 0); S.pinga(q.copy(X[i]).addScaledVector(La[i], (R() - .5) * .1), VN[i], .0032); /* peixefis: a gota sai com a velocidade daquele pedaço do corpo */ } }
    }
    P.addScaledVector(V, h); const chao = fundoEm(P.x, P.z) + .12; if (P.y < chao) { P.y = chao; if (V.y < 0) V.y = 0; }
    // corpo
    const vv = V.length(), rumo = Math.atan2(V.x, -V.z), pit = Math.atan2(V.y, Math.hypot(V.x, V.z)); amp = damp(amp, j.fase === 'ar' ? .25 : 1.35, 10, h); freq = j.fase === 'ar' ? D1.sac * .6 : Math.min(6.2, vv / (D.passada * TL) + 1.2); fase += 2 * PI * freq * h;
    if (j.fase !== 'ar') { psi += clamp(ang((vv > .5 ? rumo : j.rumo) - psi) * 14 * h, -h * D.giro * 2.2, h * D.giro * 2.2); th += (pit - th) * (1 - Math.exp(-h * 30)); rol = damp(rol, 0, 6, h); TH[0] = psi; PT[0] = th; RO[0] = rol; const kv = 1 - Math.exp(-Math.max(vv, 1) / (DS * C) * h); for (let i = 1; i < NE; i++) { TH[i] += ang(TH[i - 1] - TH[i]) * kv; PT[i] += (PT[i - 1] - PT[i]) * kv; const m = D.dobra * 1.15; PT[i] = PT[i - 1] + clamp(PT[i] - PT[i - 1], -m, m); RO[i] += (RO[i - 1] - RO[i]) * .3; } if (j.fase === 'sobe') { const k = 1 - Math.exp(-h * (3 + 5 * TL)); for (let i = 1; i < NE; i++) PT[i] += (pit - PT[i]) * k; } /* peixefis: comprido também sai alinhado com o caminho */ sac = damp(sac, 0, 9, h); cst = damp(cst, 0, 8, h); gan = damp(gan, 0, 8, h); }
    else { let mp = 0, my = 0; for (let i = 0; i < NE; i++) { mp += PT[i] * peso[i]; my += ang(TH[i] - TH[4]) * peso[i]; } const k = (1 - Math.exp(-h * (j.caiu ? 2 : 5))) * clamp(1.2 - fs * 3), gira = j.caiu ? 1 : clamp(1.05 - fs * 5);
      // peixefis: solto no ar o giro é constante; a parte que toca a água primeiro é freada e roda o resto
      if (fs > .01 && (V.y < 0 || j.caiu)) { let tq = 0, I = 1e-6; const fx = Math.sin(TH[4]), fz = -Math.cos(TH[4]); for (let i = 0; i < NE; i++) { const dx = (X[i].x - P.x) * fx + (X[i].z - P.z) * fz, dy = X[i].y - P.y; I += peso[i] * (dx * dx + dy * dy); if (X[i].y < 0) tq += peso[i] * dx; } j.wp += clamp(-V.y * 5 * tq / I, -40, 40) * h; const k = Math.exp(-h * 9 * fs); j.wp *= k; j.wr *= k; } for (let i = 0; i < NE; i++) { PT[i] += ((j.solto ? -.12 : mp) - PT[i]) * k + j.wp * h * gira; TH[i] += (ang(TH[4] + my - TH[i])) * k; RO[i] += j.wr * h * gira * (1 - .25 * i / NE); } psi = TH[0]; sac = damp(sac, j.caiu ? .15 : j.solto ? .12 : D1.sacA * .8, 11, h); fC += 2 * PI * D1.sac * sacHz * .5 * h; const dq = j.solto ? .1 : j.caiu ? 0 : .58 * JN.deb * j.dob * clamp(j.t * 6); cst = damp(cst, dq * Math.sin(fC), j.caiu ? 6 : 22, h); }
    sacF += 2 * PI * D1.sac * sacHz * h; cstV = 0; for (let i = 0; i < NE; i++) { const s = i * DS; B[i] = onda(i) + cst * Math.cos(PI * Math.min(1, s)) + sac * Math.sin(sacF - s * .9) * Math.cos(PI * Math.min(1.05, s) * .95) + (j.fase !== 'ar' && s < .62 ? gan * (1 - s / .62) ** 1.5 : 0); }
    if (j.fase === 'ar' && !j.caiu) rcc = recuo.gira(B); else rcc *= Math.exp(-h * 7); for (let i = 0; i < NE; i++) B[i] += rcc; // peixefis: dobrou para um lado, o corpo vira para o outro
    bocA = j.fase === 'ar' ? .5 : .1; gui = j.fase === 'ar' ? .9 : .4; abre = damp(abre, j.fase === 'ar' ? .22 + .2 * Math.abs(Math.sin(fC)) : .1, 9, h);
  }
  /* ---------- nos braços do pescador ---------- */
  // peixefis: peso, debate e respiração fora da água, iguais na rede, na mão e no chão. Deixa em QD a inclinação de cada vértebra pelo peso e em QL a dobra do debate
  const pende = (p, q, x) => { const u = clamp((x - p) / (q - p)); return u * u * (3 - 2 * u); }; // couro: peixe reto entre as mãos, só a cabeça e o rabo caem além delas, mais no pesado
  function solto(m, h) {
    const [a, b] = m.apoio, bate = m.bate ?? 1, det = Math.abs(Math.sin(m.rola)); tSolto += h; if (py0 === null) py0 = m.p.y; const v = (m.p.y - py0) / Math.max(h, 1e-4); py0 = m.p.y; pyA = damp(pyA, clamp((v - pyV) / Math.max(h, 1e-4), -9, 9), 14, h); pyV = v;
    const f = deb.anda(h, bate), duro = 1 + 2.5 * f; flap = f * .9; viga(a, b, (D.firme ?? 1) * (m.cede ?? 1) * (1 - clamp(m.agua || 0)) * clamp(1 + pyA / GRAV * .8, .2, 2.2), det, duro, QA); const cai = (D.cai || 0) * clamp(m.cede ?? 1) * (1 - clamp(m.agua || 0)) * clamp(.5 + kg / 24, .5, 1.25) * clamp(1 + pyA / GRAV * .8, .2, 2);
    const n = Math.max(1, Math.ceil(h * 90)), dt = h / n, w = 2 * PI * clamp(2.7 * Math.pow(TL, -.6), 1.2, 5); for (let i = 0; i < NE; i++) { const alvo = QA[i] + (m.curva || 0) * (.5 - i * DS) + (cai ? cai * (pende(b - .16, 1.1, i * DS) - .7 * pende(a + .06, 0, i * DS)) : 0); for (let k = 0; k < n; k++) { QV[i] += ((alvo - QD[i]) * w * w - QV[i] * w * .62) * dt; QD[i] += QV[i] * dt; } }
    amp = damp(amp, .05, 4, h); fase += 2 * PI * .45 * h; const g = f * JN.deb * 1.05 * (.25 + .75 * JN.reto); for (let i = 0; i < NE; i++) QL[i] = onda(i) + g * chicote(i * DS, deb.fase, a, b);
    // as mãos seguram os apoios: quem vai para o lado é o meio do corpo, e a mão sente o tranco
    let y = 0, x = 0, yc = 0, ya = 0, yb = 0, li = 0; const na = a / DS, nb = b / DS; for (let i = 0; i < NE; i++) { const y1 = y; if (i) { y += Math.sin((QL[i] + QL[i - 1]) / 2) * DS * C; if (na > i - 1 && na <= i) ya = lerp(y1, y, na - i + 1); if (nb > i - 1 && nb <= i) yb = lerp(y1, y, nb - i + 1); } yc += y * peso[i]; li += y * peso[i] * (i * DS - .45) * C; }
    const sh = yc - (ya + yb) / 2, sv = (sh - sh0) / Math.max(h, 1e-4), ac = clamp((sv - shV) / Math.max(h, 1e-4), -60, 60); sh0 = sh; shV = sv; const TR = O.tranco; TR.lado = damp(TR.lado, -kg * ac, 25, h); const gl = li - giL; giL = li; TR.giro = damp(TR.giro, clamp(-kg * gl / Math.max(h, 1e-4) * deb.f * 6, -400, 400), 18, h); TR.i = clamp(Math.abs(TR.lado) / (kg * GRAV)); TR.f.copy(La[7]).multiplyScalar(TR.lado);
    // boca e guelra: puxa o ar devagar e cada vez mais espaçado
    fGui += h * (2.6 + 2.6 * Math.exp(-tSolto / 18)); const u = .5 + .5 * Math.sin(fGui); bocA = Math.max(m.boca || 0, especie === 'dourado' ? .42 + .10 * Math.sin(fGui) /* dourado: boca entreaberta com os dentes à mostra, como nas fotos reais */ : .05 + .20 * u * u); gui = .15 + .75 * (.5 + .5 * Math.sin(fGui - .9)); abre = damp(abre, .14 + .35 * f, 8, h); return sh;
  }
  const torce = i => deb.forca * JN.deb * (.06 + .30 * Math.max(0, i * DS - .3)) * Math.sin(deb.fase - .8 - i * DS); // o corpo também torce no debate
  function pingos(h) { if (mao && mao.agua > .5) return; if (R() < h * 26 * O.molhado * (1 + 3 * flap)) { const i = 3 + (R() * 11 | 0); q.copy(X[i]).addScaledVector(La[i], (R() - .5) * .05); q.y -= .5 * (topo[i] - baixo[i]); S.pinga(q, flap > .15 ? VN[i] : V, .0028); } O.molhado = Math.max(.15, O.molhado - h * .12); }
  function segura(h) { // mao: { p: meio do apoio, dir: para onde a cabeça aponta, rola, apoio:[s1,s2], agua: 0..1 quanto a água carrega o peso dele, boca: 0..1 abertura mínima }
    const sh = solto(mao, h), yaw = Math.atan2(mao.dir.x, -mao.dir.z), pit = Math.asin(clamp(mao.dir.y, -1, 1)), k9 = 1 - Math.exp(-h * 9), k12 = 1 - Math.exp(-h * 12);
    for (let i = 0; i < NE; i++) { TH[i] += ang(yaw - TH[i]) * k12; PT[i] += (pit + QD[i] - PT[i]) * k9; RO[i] += ang(mao.rola + torce(i) - RO[i]) * k9; B[i] += (QL[i] - B[i]) * (1 - Math.exp(-h * 30)); }
    psi = TH[0]; th = PT[0]; rol = RO[0]; V.set(0, 0, 0); P.lerp(q.copy(mao.p).addScaledVector(La[7], sh), 1 - Math.exp(-h * 30)); pingos(h);
  }
  /* nas mãos, sem atraso: m = { p, dir, rola, apoio:[s1,s2], cede, bate }; o corpo fica pronto para a mão medir neste mesmo quadro */
  const QD = new Float64Array(NE); let tPosa = 0, posou = 0;
  function posa(m, h) {
    if (!O.noColo) { tPosa = 0; QD.fill(0); QV.fill(0); comecaSolto(); } tPosa += h; J = null; O.noAr = false; O.noColo = 1; mao = m; posou = 1; V.set(0, 0, 0); psi = Math.atan2(m.dir.x, -m.dir.z); th = Math.asin(clamp(m.dir.y, -1, 1)); rol = m.rola; cst = sac = 0;
    // peixefis: entre as mãos o meio cede, cabeça e rabo caem além do apoio, na medida do peso e da grossura dele
    const sh = solto(m, h), k1 = 1 - Math.exp(-h * lerp(9, 90, clamp(tPosa * 1.4))), g = m.deita, kd = g ? g.k : 0; /* foto: deitado no tapete, cada vértebra tem a sua pose */
    for (let i = 0; i < NE; i++) { TH[i] += ang(psi - TH[i]) * k1; PT[i] += (th + QD[i] * (1 - kd) + (g ? g.pt[i] * kd : 0) - PT[i]) * k1; RO[i] += ang(rol + torce(i) * (1 - kd) + (g ? g.ro[i] * kd : 0) - RO[i]) * k1; B[i] += (QL[i] * (1 - kd) + (g ? g.b[i] * kd : 0) - B[i]) * k1; }
    P.copy(m.p).addScaledVector(La[7], sh * (1 - kd)); poe(); toca(m, h, Math.min(1, m.cede ?? 1) * (1 - clamp(m.agua || 0)) * (1 - .8 * kd)); pingos(h); O.flap = flap;
  }
  const comecaSolto = () => { deb.zera(); tSolto = 0; py0 = null; pyV = pyA = sh0 = shV = giL = rcc = gan = ganV = 0; };
  O.tranco = { lado: 0, giro: 0, i: 0, f: new V3() }; // peixefis: o que a mão sente. f = força em newtons no mundo, giro = torção em N.m, i = 0..1 (1 = o peso dele)
  O.posa = posa; O.move = d => { P.add(d); for (const p of X) p.add(d); };
  function superficie(dt, e) { // tudo o que a água mostra do peixe que está raso
    if (J || mao) return; const yt = P.y + lerp(alt, per(.4, 3) * C, Math.min(1, Math.abs(rol) / 1.3)), raso = sstep(-.55, -.02, yt), v = Math.hypot(V.x, V.z), F = energia(v * .9); if (raso < .02) return; dEst += v * dt;
    const g = raso * clamp(v / 3) * (.35 + .4 * Math.min(1.4, TL)); if (v > .25) { if (S.agua && S.agua.rastro) S.agua.rastro(X[0].x, X[0].z, Math.sin(psi), -Math.cos(psi), g); else if (dEst > .16 + .1 * TL) { dEst = 0; S.anel(X[1].x, X[1].z, .06 + .1 * TL, g * .7, 1.8, .55 + v * .12); } }
    tBig -= dt; if (yt > -.04 && !e.manso /* artificial */ && v > 1.1 && tBig <= 0) { tBig = .16 + R() * .30; const l = R() < .5 ? -1 : 1; S.rabada(X[2].x, X[2].z, clamp(F * .10 + .02), Math.sin(psi) * .5 + La[2].x * l * .5, -Math.cos(psi) * .5 + La[2].z * l * .5, 0); if (R() < .4) S.espuma(X[4].x + La[4].x * l * .08, X[4].z + La[4].z * l * .08, .09 + .1 * TL, .22 + .2 * F, 1.6, .25); } // água que o focinho abre
    tRab -= dt; tReb -= dt; const ativo = est === 'briga' || est === 'cabeceia' || est === 'corre' || est === 'vira' || est === 'circula', cd = X[14];
    if (est === 'cabeceia' && raso > .45 && tRab <= 0) { tRab = Math.max(.16, .5 / D.sacode); const s = Math.sign(Math.sin(sacF)), k = clamp(.25 + F * .6 + sac); S.rabada(X[0].x + La[0].x * s * .1, X[0].z + La[0].z * s * .1, k * .55, La[0].x * s, La[0].z * s); evento('aoRabada', X[0].x, X[0].z, k * .6); }
    else if (tRab <= 0 && !mao) { const vc = VN[15].dot(La[15]), fu = -(X[15].y + .12 * TL), k = clamp((Math.abs(vc) - .35) * .42 * Math.min(1.3, .4 + TL)) * Math.exp(-Math.max(0, fu) * 6) * (e.manso ? .4 : .8 + .8 * (D.rabo || .25)); if (k > .05) { tRab = Math.max(.14, .5 / Math.max(.6, freq)); const s = Math.sign(vc); if (k > .22 && ativo && !e.manso) { S.rabada(cd.x, cd.z, k, La[14].x * s, La[14].z * s); if (k > .34 && R() < .4) evento('aoRabada', cd.x, cd.z, k); } else S.anel(X[15].x + La[15].x * s * .05, X[15].z + La[15].z * s * .05, .05 + .08 * TL, k * 1.1, 1.6, .4); } } // peixefis: cada batida perto da superfície deixa a marca dela
    if (ativo && !e.manso /* artificial: seguindo a isca ele não faz espuma */ && tReb <= 0 && raso > .15) { tReb = 2.6 + R() * 3; const k = clamp(.3 + .5 * Math.min(1, massa / 40) + .2 * raso); S.rebojo(cd.x, cd.z, k); evento('aoRebojo', cd.x, cd.z, k); }
    if (est === 'respira' && idade > .55 && !O._r) { O._r = 1; S.anel(X[0].x, X[0].z, .18, .5, 2.4, .5); S.rabada(X[0].x, X[0].z, .16, Math.sin(psi), -Math.cos(psi)); evento('aoRespirar', X[0].x, X[0].z, .5); } if (est === 'respira' && idade > 1.75 && O._r === 1) { O._r = 2; S.rebojo(cd.x, cd.z, .7); evento('aoRebojo', cd.x, cd.z, .7); }
  }
  let camada = -1; const mostra = dt => {
    const U3 = U.uEs.value, U4 = U.uLa.value; grupo.position.copy(P); let ym = -9; for (let i = 0; i < NE; i++) { U3[i].subVectors(X[i], P); const vl = dt > 0 ? clamp(((X[i].x - XA[i].x) * La[i].x + (X[i].y - XA[i].y) * La[i].y + (X[i].z - XA[i].z) * La[i].z) / dt * .035 / C, -.09, .09) : 0; if (dt > 0) VN[i].subVectors(X[i], XA[i]).multiplyScalar(1 / dt).clampLength(0, 14); U4[i].set(La[i].x, La[i].y, La[i].z, damp(U4[i].w, -vl - (X[i].y > .02 ? La[i].y * .07 : 0) /* peixefis: fora da água a nadadeira cai */, 14, dt)); XA[i].copy(X[i]); ym = Math.max(ym, X[i].y + topo[i]); }
    boc = damp(boc, bocA, 14, dt); U.uBG.value.set(boc, clamp(gui) * .022, 0, 0); fRem += dt * 2 * PI * .95 * Math.pow(TL, -.35); const rem = mao || O.noColo || J ? 0 : JN.peit * clamp(1 - Math.hypot(V.x, V.z) / (.9 * TL)) * .34, ba = Math.sin(fRem - 1.2) * (.05 + rem * .8); U.uPt.value.set(Math.max(.03, abre + om * .10 + rem * Math.sin(fRem)), Math.max(.03, abre - om * .10 + rem * Math.sin(fRem + 2.7)), ba, .1 + abre * .3); /* peixefis: parado ele rema com as peitorais, uma de cada vez */ O.boca.copy(X[0]).addScaledVector(T[0], .012 * C); O.frequencia = freq; O.rumo = psi; O.rolagem = rol; O.dentro = fs;
    if (barbas) barbas.atualizar(dt, { vel: -V.dot(T[0]), boca: boc, calmo: mao ? .5 : est === 'livre' ? 1 : est === 'vencido' || est === 'rede' || est === 'cansa' ? .4 : .15, org: P }); // couro
    const c = ym > -.02 ? 0 : 1; if (c !== camada) { camada = c; for (const m of malhas) m.layers.set(c); }
  };
  O.posicionar = (x, y, z, rumo = 0) => { P.set(x, y, z); V.set(0, 0, 0); psi = rumo; TH.fill(rumo); PT.fill(0); RO.fill(0); om = th = rol = omR = 0; J = null; temD = 0; O.noAr = false; poe(); for (let i = 0; i < NE; i++) XA[i].copy(X[i]); mostra(0); };
  O.atualizar = (dt, t, e = {}) => {
    if (e.estado && e.estado !== est && EST[e.estado]) { if (e.estado === 'vencido') lado = Math.sin(rol) >= 0 ? 1 : -1; est = e.estado; idade = 0; O._r = 0; if (est === 'corre' && Math.abs(V.x) + Math.abs(V.z) < D.vmax * .45 && tCS <= 0) { tCS = 1; tCst = .08 + .05 * TL; cstAlvo = lado * .8 * (D.dobra / .17); } }
    if (e.puxa) pux.copy(e.puxa).normalize(); if (e.destino) { if (temD && dt > 0) { const k = 1 - Math.exp(-dt * 9); d.subVectors(e.destino, dA).multiplyScalar(1 / dt); if (d.length() > 12) d.set(0, 0, 0); vD.lerp(d, k); } dA.copy(e.destino); if (!temD || (!J && dA.distanceTo(P) > 6)) { if (temD) O.posicionar(dA.x, dA.y, dA.z, psi); temD = 1; dA.copy(e.destino); vD.set(0, 0, 0); } } else temD = 0;
    resto = Math.min(resto + dt, .1); const n = Math.floor(resto / H); for (let k = 0; k < n; k++) { resto -= H; if (posou) continue; if (mao) segura(H); else passo(H, e); poe(); } if (!posou) { carne.passo(dt, X[7], mao ? .5 : 0, semToque); } superficie(dt, e); mostra(dt); if (!mao) O.noColo = 0; O.flap = mao ? flap : 0; mao = null; posou = 0; S.atualizar(dt, t);
  };
  O.pular = ({ altura, rumo, ang: gr } = {}) => { if (J || mao) return null; const s = D.salto; if (!s) return null; const h = altura ?? lerp(s.alt[0], s.alt[1], R()), a = (gr ?? s.ang * (.92 + .16 * R())) * PI / 180, vy = Math.sqrt(2 * GRAV * h), v0 = vy / Math.sin(a); lado = R() < .5 ? 1 : -1; const cor = Math.min(1.35, v0 * v0 / (2 * D.acel * 2.4)), fundo = Math.max(fundoEm(P.x, P.z) + .3, -(.16 + TL * .30 + cor * .5)); J = { fase: P.y > fundo + .06 ? 'mergulha' : 'sobe', t: 0, alt: h, ang: a, v0, rumo: rumo ?? psi, fundo, saiu: 0, caiu: 0 }; return { aviso: .3 + v0 / (D.acel * 2.4) + (P.y - fundo) / (v0 * .5), voo: 2 * vy / GRAV, altura: h }; };
  O.naMao = m => { if (!O.noColo) { QD.fill(0); QV.fill(0); comecaSolto(); } mao = m; J = null; O.noAr = false; O.noColo = 1; }; O.meia = (s, k) => per(Math.min(1, s), k) * C; // k: 1 topo, 2 baixo, 3 meia largura
  O.solta = rampa => { O.noColo = 0; mao = null; if (rampa || X[0].y < -.06 && P.y > -.2) { tEsc = tEsc0 = rampa ? 1.6 : .55; tomba = rampa === 2; if (tomba) tEsc = tEsc0 = 1.9; psi = TH[0]; th = PT[0]; } else if (P.y > .02) J = { fase: 'ar', t: 0, alt: P.y, ang: 1, v0: 1, rumo: psi, fundo: -1, saiu: 1, caiu: 0, E: .22, wp: 0, wr: 0, voo: .2, pico: P.y, y0: P.y, vy0: 0, solto: 1 }; }; O.debate = f => deb.bate(f);
  O.livrar = () => { scene.remove(grupo); forma.livrar ? forma.livrar() : grupo.traverse(o => { if (o.isMesh) { for (const m of [].concat(o.material)) m.dispose(); if (!forma.padrao || forma.propria || o.geometry.attributes.aFin) o.geometry.dispose(); } }); };
  poe(); mostra(0); return O;
}
