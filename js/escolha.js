// Escolha da modalidade e da isca: abre pelo nome do peixe no alto da tela. Os dados vêm de dados/iscas.json.
import { iscasDaCasa } from './equipe.js';
export async function criarEscolha({ painel, P, aoEscolher, tem = {} }) {
  const D = await (await fetch('dados/iscas.json')).json(), el = document.createElement('div'); el.className = 'p-esc'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Modalidade e isca');
  iscasDaCasa(D); for (const e of D.estilos) e.iscas = e.iscas.filter(i => !i.precisa || tem[i.precisa]); // isca de um módulo que não está no jogo não aparece
  const E = { D, aju: 0, aberto: 0, est: D.estilos[0].id, isca: D.estilos[0].iscas[0].id, fixo: 0 }, estilo = id => D.estilos.find(e => e.id === id), dado = () => estilo(E.est).iscas.find(i => i.id === E.isca); E.dado = dado; E.peso = D.peso;
  el.innerHTML = `<div class="ab" role="tablist">${D.estilos.map(e => `<button role="tab" data-e="${e.id}">${e.nome}</button>`).join('')}</div><div class="li"></div>`; painel.append(el); for (const n of ['touchstart', 'touchmove']) el.addEventListener(n, e => e.stopPropagation(), { passive: true }); /* deitado, o menu rola com o dedo */ const li = el.querySelector('.li'); let ver = E.est;
  const pinta = () => { for (const b of el.querySelectorAll('.ab button')) { const s = b.dataset.e === ver; b.classList.toggle('on', s); b.setAttribute('aria-selected', s); } li.innerHTML = estilo(ver).iscas.map(i => `<button data-i="${i.id}" class="${ver === E.est && i.id === E.isca ? 'on' : ''}"><b>${i.nome}</b><small>${i.peixe}</small></button>${i.ajuste ? `<div class="aj" role="group" aria-label="${i.ajuste.nome}">${i.ajuste.opcoes.map((o, k) => `<button data-i="${i.id}" data-k="${k}" class="${k === E.aju ? 'on' : ''}" aria-pressed="${k === E.aju}">${o}</button>`).join('')}</div>` : ''}`).join(''); };
  E.abre = v => { v = !!v; if (v === !!E.aberto) return; E.aberto = v; el.hidden = !v; if (v) { ver = E.est; pinta(); } };
  E.poe = (est, isca, avisa = 1) => { E.est = est; E.isca = isca; E.fixo = dado().escolhe || 0; if (E.aberto) pinta(); if (avisa) aoEscolher(est, dado(), E.aju); };
  E.segue = esp => { if (E.est !== D.estilos[0].id || dado().especie === esp) return; const i = D.estilos[0].iscas.find(i => i.especie === esp); if (i) E.isca = i.id; }; // troca automática de peixe: a isca marcada acompanha
  let id = null, bt = null, y0 = 0; el.addEventListener('pointerdown', e => { e.stopPropagation(); bt = e.target.closest('button'); id = e.pointerId; y0 = e.clientY; P.aoTocar && P.aoTocar(); });
  const usa = b => { if (b.dataset.e) { ver = b.dataset.e; pinta(); P.aoFreio && P.aoFreio(); } else { if (b.dataset.k) E.aju = +b.dataset.k; E.poe(ver, b.dataset.i); if (!b.dataset.k) E.abre(0); } };
  el.addEventListener('pointerup', e => { const b = e.target.closest('button'); if (b && b === bt && e.pointerId === id && Math.abs(e.clientY - y0) < 14) usa(b); bt = null; });
  el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName === 'BUTTON') { e.preventDefault(); e.stopPropagation(); usa(e.target); } if (e.key === 'Escape') E.abre(0); });
  painel.addEventListener('pointerdown', e => { if (E.aberto && !el.contains(e.target) && !e.target.closest('.p-isca')) E.abre(0); }, true); return E;
}
