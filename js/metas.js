// O que mostrar para o jogador ter vontade de voltar: missões de hoje, semana de pesca e o quanto faltou para o recorde. As contas são do caderno (diario.js); aqui é só texto e desenho.
import { atual } from './semana.js'; import { hoje } from './recado.js'; import { linha as doMes } from './temporada.js';
const n = v => v.toFixed(v < .995 ? 2 : 1).replace('.', ','), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
/** quanto faltou, do jeito que se fala: 400 g ou 1,2 kg */
export const falta = d => d < .995 ? `${Math.max(10, Math.round(d * 100) * 10)} g` : `${n(d)} kg`;
/** uma frase só na foto do peixe, a mais importante. q: o que diario.pegou devolveu */
export function frase(q, kg, nome) {
  if (q.tres) return 'As três missões de hoje cumpridas!';
  if (q.desafios && q.desafios.length) return `Missão cumprida: ${q.desafios[0].toLowerCase()}`;
  if (q.recorde) return `Seu recorde! O anterior tinha ${n(q.antes)} kg`;
  if (q.primeiro) return `${nome} novo no seu caderno`.replace(/^(Matrinxã|Tilápia|Carpa[^ ]*|Pirarara)( cabeçuda| húngara)? novo/, '$1$2 nova');
  const d = q.antes - kg; if (q.antes && d >= 0 && d < q.antes * .25) return `Faltaram ${falta(Math.max(.01, d))} para o seu recorde`;
  return q.anda && q.anda[0] || '';
}
const gigante = () => { try { const g = atual(); return `<p class="sem">${g.pego ? 'Peixe da semana: você pegou!' : `Peixe da semana ${g.lugar}<b>${g.nome} de ${n(g.kg)} kg, ${g.onde}</b>`}</p>`; } catch (e) { return ''; } };
const recado = () => { try { const r = hoje(); return `<p class="sem rec">Recado do caseiro, ${r.onde}<b>${r.texto}</b></p>`; } catch (e) { return ''; } };
const mes = () => { try { return `<p class="sem mes">Temporada do mês<b>${doMes()}</b></p>`; } catch (e) { return ''; } };
/** quadro da primeira tela */
export function quadroHoje(D) {
  if (!D) return ''; let ds, sm; try { ds = D.desafios(); sm = D.semana(); } catch (e) { return ''; } const f = ds.filter(d => d.pronto).length, k = sm.filter(d => d.fez).length;
  return `<section class="hoje" aria-label="Missões de hoje"><header><b>${f === 3 ? 'Missões de hoje cumpridas' : 'Missões de hoje'}</b><ol aria-label="Pescou em ${k} dos últimos 7 dias">${sm.map(d => `<li class="${d.fez ? 'fez' : ''}${d.hoje ? ' h' : ''}">${d.dia}</li>`).join('')}</ol></header><ul>${ds.map(d => `<li class="${d.pronto ? 'ok' : ''}"><i></i><span>${esc(d.texto)}</span>${d.pronto || d.alvo < 2 ? '' : `<em>${Math.floor(d.feito)} de ${d.alvo}</em>`}</li>`).join('')}</ul>${recado()}${gigante()}${mes()}</section>`;
}
