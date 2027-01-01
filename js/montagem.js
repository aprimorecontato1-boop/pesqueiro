// O que vai na ponta da linha: com boia, sem boia ou artificial. A vara é a mesma; aqui fica a regra de trocar a ponta sem perder a isca, para a cabana e para a beira do lago.
import { ISCAS } from './equipe.js';
export const GRUPOS = [['boia', 'Com boia', 'cponta_boia'], ['fundo', 'Sem boia', 'cponta_chumbada'], ['artificial', 'Artificial', 'cisca_carretilha_artificial']];
/** a mesma isca, com e sem boia */
const PAR = { bolinha: 'massafundo', massaagua: 'massafundo', milhoverde: 'milhofundo', viva: 'vivafundo' }, CH = 'pesqueiro.montagem.1';
const volta = id => Object.keys(PAR).filter(k => PAR[k] === id); let U = null;
const le = () => { if (U) return U; U = {}; try { const q = JSON.parse(localStorage.getItem(CH) || 'null'); if (q && typeof q === 'object') for (const k in q) if (typeof q[k] === 'string') U[k] = q[k]; } catch (e) { /* vale até fechar */ } return U; };
export const grupo = (est, id) => est === 'mao' ? 'mao' : (ISCAS[est + '_' + id] || {}).montagem || 'boia';
export const doGrupo = (est, iscas, g) => iscas.filter(i => grupo(est, i.id) === g);
/** só os jeitos que têm isca aqui (cada lago tem a sua regra) */
export const gruposDe = (est, iscas) => GRUPOS.filter(q => iscas.some(i => grupo(est, i.id) === q[0]));
export const lembra = (est, id) => { const k = est + '.' + grupo(est, id); if (le()[k] === id && U[est] === id) return; U[k] = U[est] = id; try { localStorage.setItem(CH, JSON.stringify(U)); } catch (e) { /* segue */ } };
export const ultima = (est, iscas) => iscas.find(i => i.id === le()[est]) || iscas[0];
/** trocou a ponta: fica a mesma isca se ela serve; se não, a última usada daquele jeito */
export function troca(est, iscas, de, g) { const L = doGrupo(est, iscas, g); if (!L.length) return null; const ult = L.find(i => i.id === le()[est + '.' + g]), ps = [PAR[de], ...volta(de)].filter(Boolean), pares = L.filter(i => ps.includes(i.id)); return pares.find(i => i === ult) || pares[0] || ult || L[0]; }
export const curto = (est, i) => i.n0 && i.nome !== i.n0 ? i.nome /* nome de lá */ : (ISCAS[est + '_' + i.id] || {}).curto || i.curto || i.nome;
