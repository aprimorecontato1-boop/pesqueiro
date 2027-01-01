// Escolha da modalidade e da isca: abre pelo nome do peixe no alto da tela. Os dados vêm de dados/iscas.json.
import { carregaColecao } from './colecao.js';
import { iscasDaCasa } from './equipe.js'; import { LAGOS, podeEstilo, podeIsca } from './lagos.js';
import { tem as temChicote, le as leChicote, texto as textoChicote } from './chicotedados.js'; // chicote
import { ISCAS, carregaPecas } from './equipe.js';
import { GRUPOS, grupo, gruposDe, doGrupo, troca, lembra, ultima, curto } from './montagem.js';
export async function criarEscolha({ painel, P, aoEscolher, tem = {} }) {
  if (!Object.keys(ISCAS).length) { await carregaColecao(); carregaPecas(await (await fetch('dados/pecas.json')).json()); } /* entrou direto, sem passar pela cabana */
  const D = await (await fetch('dados/iscas.json')).json(), el = document.createElement('div'); el.className = 'p-esc'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Modalidade e isca');
  iscasDaCasa(D); for (const e of D.estilos) e.iscas = e.iscas.filter(i => !i.precisa || tem[i.precisa]); // isca de um módulo que não está no jogo não aparece
  const LG = globalThis.LAGO, RG = (LAGOS[LG] || {}).regra; for (const e of D.estilos) if (podeEstilo(LG, e.id)) { e.iscas = e.iscas.filter(i => podeIsca(LG, e.id, i.id)); if (RG) e.nome = RG.nomes[e.id] || e.nome; }
  const E = { D, aju: 0, aberto: 0, est: D.estilos[0].id, isca: D.estilos[0].iscas[0].id, fixo: 0 }, estilo = id => D.estilos.find(e => e.id === id), dado = () => estilo(E.est).iscas.find(i => i.id === E.isca); E.dado = dado; E.peso = D.peso;
  // de cima para baixo: o que vai na ponta da linha, a isca em foto e, por último, trocar de vara. A mesma vara aceita todas as pontas
  el.innerHTML = '<div class="po" role="group" aria-label="Na ponta da linha"></div><div class="li"></div><div class="va" role="group" aria-label="Vara"></div>'; painel.append(el); const li = el.querySelector('.li'), po = el.querySelector('.po'), va = el.querySelector('.va'); for (const n of ['touchstart', 'touchmove']) li.addEventListener(n, e => e.stopPropagation(), { passive: true }); /* a lista rola com o dedo */
  const NV = { carretilha: 'Carretilha' }, varas = D.estilos.filter(e => podeEstilo(LG, e.id)), foto = n => `<img src="img/tralha/${n}.webp" alt="" draggable="false">`;
  const pinta = () => { const e = estilo(E.est), g = grupo(E.est, E.isca), G2 = gruposDe(e.id, e.iscas), k = E.est + '_' + E.isca; po.hidden = e.id === 'mao' || G2.length < 2; po.style.setProperty('--n', G2.length); po.innerHTML = G2.map(q => `<button data-g="${q[0]}" aria-pressed="${q[0] === g}" class="${q[0] === g ? 'on' : ''}">${foto(q[2])}<b>${q[1]}</b></button>`).join('');
    li.innerHTML = `<div class="gr">${doGrupo(e.id, e.iscas, g).map(i => `<button data-i="${i.id}" aria-pressed="${i.id === E.isca}" class="${i.id === E.isca ? 'on' : ''}">${foto('cisca_' + e.id + '_' + i.id)}<b>${curto(e.id, i)}</b></button>`).join('')}</div><p>${dado().peixe}</p>${temChicote(k) ? `<div class="aj um"><button class="ch-e" data-ch="1"><span>Chicote</span><b>${textoChicote(leChicote(k))}</b></button></div>` : ''}`;
    va.hidden = varas.length < 2; va.innerHTML = '<span>Vara</span>' + varas.map(q => `<button data-e="${q.id}" aria-pressed="${q.id === E.est}" class="${q.id === E.est ? 'on' : ''}">${RG ? q.nome : NV[q.id] || q.nome.replace('Vara ', '').replace(/^de /, '').replace(/^./, c => c.toUpperCase())}</button>`).join(''); };
  E.abre = v => { v = !!v; if (v === !!E.aberto) return; E.aberto = v; el.hidden = !v; if (v) pinta(); };
  E.poe = (est, isca, avisa = 1) => { if (!podeEstilo(LG, est)) est = D.estilos[0].id; if (!estilo(est).iscas.some(i => i.id === isca)) isca = estilo(est).iscas[0].id; /* escolha guardada que não vale neste lago */ E.est = est; E.isca = isca; lembra(est, isca); E.fixo = dado().escolhe || 0; if (E.aberto) pinta(); if (avisa) aoEscolher(est, dado(), E.aju); };
  E.segue = esp => { const I = D.estilos[0].iscas, m = I.filter(i => i.especie === esp), L = m.length ? m : I.filter(i => i.quem && i.quem[esp]); if (E.est !== D.estilos[0].id || !L.length || dado().especie === esp || dado().quem && dado().quem[esp]) return; E.isca = L[0].id; /* // iscas: a principal dele; se não tem, uma que o chame */ }; // troca automática de peixe: a isca marcada acompanha
  let id = null, bt = null, y0 = 0; el.addEventListener('pointerdown', e => { e.stopPropagation(); bt = e.target.closest('button'); id = e.pointerId; y0 = e.clientY; P.aoTocar && P.aoTocar(); });
  const usa = b => { const q = b.dataset; if (q.ch) { E.abre(0); E.aoChicote && E.aoChicote(); } else if (q.g) { const e = estilo(E.est), i = troca(e.id, e.iscas, E.isca, q.g); if (i) E.poe(E.est, i.id); } else if (q.e) { if (q.e !== E.est) E.poe(q.e, ultima(q.e, estilo(q.e).iscas).id); } else { E.poe(E.est, q.i); E.abre(0); } };
  el.addEventListener('pointerup', e => { const b = e.target.closest('button'); if (b && b === bt && e.pointerId === id && Math.abs(e.clientY - y0) < 14) usa(b); bt = null; });
  el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName === 'BUTTON') { e.preventDefault(); e.stopPropagation(); usa(e.target); } if (e.key === 'Escape') E.abre(0); });
  painel.addEventListener('pointerdown', e => { if (E.aberto && !el.contains(e.target) && !e.target.closest('.p-isca')) E.abre(0); }, true); return E;
}
