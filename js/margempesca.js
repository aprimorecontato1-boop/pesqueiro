// Peixe que fica na margem: em que recanto a isca caiu e quanto isso muda a chance e a espera de cada peixe. Só conta, não desenha nada.
/* Os recantos vêm de js/recantos.js: RECANTOS = [{ x, z, raio, tipo }], em metros do mundo. Sem o arquivo, nada muda.
   peso: vezes a chance da isca (1 = igual). espera: vezes o tempo. TODOS os números são estimativa do jogo; o que tem fonte está em PESQUISA_RECANTOS.md. */
import { vale } from './recado.js';
export const FOLGA = 1.5; // a isca cai ao lado da planta: a influência some 1,5 m depois da borda
export const TIPOS = {
  galhada: { onde: 'na galhada', peso: { trairao: 2.6, tucunare: 2.2, piau: 1.5, pirarara: 1.4, tilapia: 1.2, matrinxa: 1.1, carpa: .8, cabecuda: .7, dourado: .5 }, espera: { trairao: 0.65, tucunare: .7, piau: .85, pirarara: .85, dourado: 1.2 } },
  taboa: { onde: 'perto da taboa', peso: { tilapia: 1.9, capim: 1.8, carpa: 1.6, tucunare: 1.3, piau: 1.2, tambaqui: .8, tambacu: .8, cabecuda: .6, dourado: .4 }, espera: { tilapia: .75, capim: .75, carpa: .8, tucunare: .9, dourado: 1.2 } },
  aguape: { onde: 'perto do aguapé', peso: { tilapia: 1.7, capim: 1.5, tambaqui: 1.3, pacu: 1.3, tucunare: 1.3, pirarucu: 1.2, dourado: .4 }, espera: { tilapia: .8, capim: .85, tambaqui: .9, pacu: .9, tucunare: .9, dourado: 1.2 } },
  vitoria: { onde: 'perto da vitória-régia', peso: { pirarucu: 1.7, tucunare: 1.6, tambaqui: 1.4, matrinxa: 1.3, pacu: 1.3, tilapia: 1.3, pirarara: 1.2, dourado: .5 }, espera: { pirarucu: .75, tucunare: .8, tambaqui: .85, matrinxa: .9, pacu: .9, dourado: 1.2 } },
  /* rio. Boca de lago e remanso são lugar típico de tucunaré: guia de recordes do IBAMA, 2009. Peixe miúdo se cria no capim (INPA, UFRJ) e o predador vem atrás: dedução. Os números são estimativa do jogo */
  capim: { onde: 'na beira do capim', peso: { trairao: 1.8, tucunare: 1.7, piau: 1.4, matrinxa: 1.2, pacu: 1.2, pirarucu: 1.2 }, espera: { trairao: 0.75, tucunare: .8, piau: .85, matrinxa: .9, pacu: .9 } },
  boca: { onde: 'na boca do igarapé', peso: { trairao: 1.5, tucunare: 2, matrinxa: 1.6, pirarara: 1.4, pirarucu: 1.3, piau: 1.2 }, espera: { trairao: 0.85, tucunare: .7, matrinxa: .8, pirarara: .85, pirarucu: .85 } },
  aberto: { onde: '', peso: { dourado: 1.3 }, espera: { dourado: .85 } } }; // longe de toda planta
/* Pantanal: dourado caça rente ao pau caído e na boca do corixo; pacu come debaixo do aguapé. Os números são estimativa do jogo */
if (globalThis.LAGO === 'pantanal' || globalThis.LAGO === 'patria') { const P = (t, e, p, w) => { TIPOS[t].peso[e] = p; TIPOS[t].espera[e] = w; }; P('galhada', 'dourado', 1.9, .75); P('boca', 'dourado', 2, .7); P('aguape', 'dourado', 1.3, .9); P('capim', 'dourado', 1.2, .9); P('aguape', 'pacu', 2, .8); P('galhada', 'pintado', 1.5, .85); P('boca', 'pintado', 1.6, .8); P('aguape', 'pintado', 1.3, .9); TIPOS.boca.onde = 'na boca do corixo'; if (LAGO === 'patria') TIPOS.aguape.onde = 'perto do camalote'; }
/* Kenai: o rei sobe pelo canal fundo e descansa atrás do pau caído; a truta fica colada na margem e na galhada. Estimativa */
if (globalThis.LAGO === 'kenai') { TIPOS.capim.onde = 'na beira do junco'; TIPOS.galhada.peso.truta = 1.7; TIPOS.galhada.espera.truta = .75; TIPOS.galhada.peso.salmao = 1.3; TIPOS.galhada.espera.salmao = .85; TIPOS.capim.peso.truta = 1.6; TIPOS.capim.espera.truta = .8; TIPOS.aberto.peso.salmao = 1.5; TIPOS.aberto.espera.salmao = .85; }
/* Fraser: o esturjão anda no fundo do canal e no remanso atrás do pau caído; salmão no canal; truta na margem. Estimativa */
if (globalThis.LAGO === 'fraser') { TIPOS.capim.onde = 'na beira do junco'; TIPOS.aberto.peso.esturjao = 1.7; TIPOS.aberto.espera.esturjao = .8; TIPOS.galhada.peso.esturjao = 1.3; TIPOS.galhada.espera.esturjao = .85; TIPOS.galhada.peso.truta = 1.7; TIPOS.galhada.espera.truta = .75; TIPOS.capim.peso.truta = 1.6; TIPOS.capim.espera.truta = .8; TIPOS.aberto.peso.salmao = 1.4; }
/* Okeechobee: bass colado no junco, na taboa e debaixo do aguapé; crappie na água aberta perto do pau; amia no mato fechado. Estimativa */
if (globalThis.LAGO === 'okeechobee') { TIPOS.capim.onde = 'na beira do junco'; for (const t of ['capim', 'taboa', 'aguape', 'galhada']) if (TIPOS[t]) { TIPOS[t].peso.bass = t === 'galhada' ? 1.6 : 1.9; TIPOS[t].espera.bass = .7; TIPOS[t].peso.amia = t === 'galhada' ? 1.2 : 1.6; TIPOS[t].espera.amia = .8; } TIPOS.galhada.peso.crappie = 1.8; TIPOS.galhada.espera.crappie = .75; TIPOS.aberto.peso.crappie = 1.3; }
/* Mongólia: taimen na corrente funda e atrás do tronco caído; lenok no pau; tímalo na água aberta rasa. Estimativa */
if (globalThis.LAGO === 'mongolia') { TIPOS.capim.onde = 'na beira da moita'; TIPOS.galhada.peso.taimen = 1.7; TIPOS.galhada.espera.taimen = .75; TIPOS.aberto.peso.taimen = 1.4; TIPOS.aberto.espera.taimen = .85; TIPOS.galhada.peso.lenok = 1.6; TIPOS.galhada.espera.lenok = .8; TIPOS.capim.peso.lenok = 1.4; TIPOS.aberto.peso.timalo = 1.6; TIPOS.aberto.espera.timalo = .8; }
/* Zambeze: tigre na corrente aberta e na quebra do banco de areia; vundu no fundo perto do tronco; bagre-africano na beira da moita. Estimativa */
if (globalThis.LAGO === 'zambeze') { TIPOS.capim.onde = 'na beira da moita'; TIPOS.aberto.peso.tigre = 1.7; TIPOS.aberto.espera.tigre = .75; TIPOS.galhada.peso.tigre = 1.3; TIPOS.galhada.espera.tigre = .9; TIPOS.galhada.peso.vundu = 1.7; TIPOS.galhada.espera.vundu = .8; TIPOS.capim.peso.africano = 1.7; TIPOS.capim.espera.africano = .8; }
/* Ebro: siluro na sombra do pau caído e no canal fundo; carpa na beira do caniço. Estimativa */
if (globalThis.LAGO === 'ebro') { TIPOS.capim.onde = 'na beira do caniço'; TIPOS.galhada.peso.siluro = 1.8; TIPOS.galhada.espera.siluro = .75; TIPOS.capim.peso.siluro = 1.2; TIPOS.capim.peso.carpa = 1.9; TIPOS.capim.espera.carpa = .75; TIPOS.aberto.peso.siluro = 1.3; TIPOS.aberto.espera.siluro = .9; }
/* Piraíba é do canal aberto e fundo (SeriouslyFish); jaú no poço, perto de pau: isso e os números são estimativa do jogo */
if (['rio', 'pantanal', 'patria'].includes(globalThis.LAGO)) { TIPOS.aberto.peso.piraiba = 1.8; TIPOS.aberto.espera.piraiba = .8; TIPOS.galhada.peso.piraiba = .7; TIPOS.capim.peso.piraiba = .6; TIPOS.galhada.peso.jau = 1.9; TIPOS.galhada.espera.jau = .75; TIPOS.boca.peso.jau = 1.3; TIPOS.capim.peso.jau = .8; }
if (globalThis.LAGO === 'marias') { TIPOS.galhada.onde = 'nos paus secos'; TIPOS.galhada.peso.tucunare = 2.5; TIPOS.galhada.espera.tucunare = .65; TIPOS.galhada.peso.pintado = 1.2; }
const suave = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
/** o recanto que manda neste ponto: { tipo, k } com k de 0 a 1, ou null */
export function onde(L, x, z) { if (!L || !L.length) return null; let m = 1e9, tipo = ''; for (const r of L) { if (!TIPOS[r.tipo]) continue; const d = Math.hypot(x - r.x, z - r.z) - r.raio; if (d < m) { m = d; tipo = r.tipo; } } if (!tipo) return null; if (m < FOLGA) return { tipo, k: suave(1 - m / FOLGA) }; const k = suave((m - 4) / 4); return k > 0 ? { tipo: 'aberto', k } : null; }
const vezes = (v, k) => 1 + ((v ?? 1) - 1) * k;
export const peso = (o, e) => o ? vezes(TIPOS[o.tipo].peso[e], o.k) * (vale(o.tipo, e) ? 1 + .6 * o.k : 1) /* recado do caseiro */ : 1;
export const espera = (o, e) => o ? vezes(TIPOS[o.tipo].espera[e], o.k) * (vale(o.tipo, e) ? 1 - .3 * o.k : 1) : 1;
/** frase curta: só fala dos peixes que esta isca chama. Fora de recanto, nada */
export function frase(o, L, nome) { if (!o || o.tipo === 'aberto' || o.k < .35) return ''; const N = L.map(([e, p]) => [e, p * peso(o, e), peso(o, e)]).filter(x => x[2] > 1.15).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => nome(x[0]).toLowerCase()), l = 'A isca caiu ' + TIPOS[o.tipo].onde; return N.length ? `${l}. Bom para ${N.join(' e ')}` : l; }
