// Peixe marcado: um peixe por dia volta para a água com marca. De outro dia em diante ele pode morder de novo, mais pesado. Não cria peixe a mais: só vem quando a espécie dele já ia morder naquele lago.
/* Estimativa do jogo: cresce 1% por dia, até 25%; volta em 1 de cada 5 vezes que a espécie dele vem. Guarda os 12 mais novos, só neste aparelho. */
import { maximo } from './tamanho.js';
const CH = 'pesqueiro.marcado.1', DIA = 864e5, MAX = 12, lago = () => globalThis.LAGO || 'pesqueiro';
let D = []; try { const q = JSON.parse(localStorage.getItem(CH)); if (Array.isArray(q)) D = q.filter(m => m && m.especie && m.lago && m.kg > 0 && m.h > 0).slice(-MAX); } catch (e) { /* começa vazio */ }
const salva = () => { try { localStorage.setItem(CH, JSON.stringify(D)); } catch (e) { /* vale até fechar */ } }, n = v => v.toFixed(v < .995 ? 2 : 1).replace('.', ',');
const dia = h => { const d = new Date(h); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }, data = h => { const d = new Date(h); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`; };
let cur = null;
/** a espécie que vai morder é a de um marcado? Devolve o peso de agora, ou nada */
export function volta(especie, r = Math.random(), h = Date.now()) {
  const l = D.filter(m => m.especie === especie && m.lago === lago() && dia(h) > dia(m.h)); if (!l.length || r >= .2) return null;
  const m = l[Math.floor(r / .2 * l.length)], teto = maximo(especie), dias = Math.round((dia(h) - dia(m.h)) / DIA); cur = { m, especie, kg: +Math.max(m.kg, Math.min(teto, m.kg * (1 + Math.min(.25, .01 * dias)))).toFixed(2) }; return cur;
}
export const ele = p => !!cur && !!p && p.especie === cur.especie && Math.abs(p.kg - cur.kg) < 1e-6;
/** pegou: devolve a frase do reencontro; se for o primeiro bom do dia, marca este e conta */
export function pegou(p, classe, h = Date.now()) {
  if (ele(p)) { const m = cur.m; cur = null; const f = `Peixe marcado! Em ${data(m.h)} ele tinha ${n(m.kg)} kg`; Object.assign(m, { kg: p.kg, h, vezes: (m.vezes || 1) + 1 }); salva(); return { volta: 1, frase: f }; }
  if (classe === 'jovem' || D.some(m => dia(m.h) === dia(h) && m.lago === lago())) return null;
  D.push({ especie: p.especie, lago: lago(), kg: +p.kg.toFixed(2), h, vezes: 1 }); if (D.length > MAX) D.shift(); salva(); return { frase: 'Ganhou uma marca: outro dia ele pode voltar maior' };
}
export const lista = () => D.slice().reverse();
