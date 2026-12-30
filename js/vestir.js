// ABA PESCADOR da cabana: retrato com as peças por cima e a escolha de cabeça, bandana de rosto e óculos. O retrato são fotos do próprio jogo, em camadas.
import { ler, gravar, CABECAS, CORES, ROSTO, OCULOS } from './acessorios.js';
export function criaVestir({ el, corpo }) {
  const pal = document.createElement('div'); pal.className = 'c-pal r-pal'; pal.innerHTML = '<img alt="Retrato do pescador"><img alt=""><img alt="">'; el.insertBefore(pal, el.querySelector('.c-qd')); const [f, r, o] = pal.children, B = 'img/roupa/';
  const poe = (i, n) => { const u = n ? B + n + '.webp' : ''; if (i.dataset.u === u) return; i.dataset.u = u; if (u) i.src = u; else i.removeAttribute('src'); i.style.visibility = u ? '' : 'hidden'; };
  const bola = (tipo, [id, nome, cor], on) => `<button class="r-cor${id === 'nada' ? ' r-sem' : ''}" data-veste="${tipo}" data-v="${id}" aria-pressed="${on}" aria-label="${nome}"><i style="background:${cor || 'none'}"></i></button>`;
  const nomeDe = (L, id) => (L.find(c => c[0] === id) || L[0])[1];
  return {
    tela: () => { const q = ler(), C = CORES[q.cabeca]; return `<h3>Cabeça${C ? `<span>${nomeDe(C, q.cor)}</span>` : ''}</h3><div class="c-seg r-cab">${CABECAS.map(c => `<button data-veste="cabeca" data-v="${c[0]}" aria-pressed="${c[0] === q.cabeca}">${c[1]}</button>`).join('')}</div>
<div class="r-cores r-c1">${C ? C.map(c => bola('cor', c, c[0] === q.cor)).join('') : '<p class="c-nota">Escolha uma peça para ver as cores.</p>'}</div>
<h3>Bandana de rosto<span>${nomeDe(ROSTO, q.rosto)}</span></h3><div class="r-cores">${ROSTO.map(c => bola('rosto', c, c[0] === q.rosto)).join('')}</div>
<h3>Óculos polarizado<span>${nomeDe(OCULOS, q.oculos)}</span></h3><div class="r-cores">${OCULOS.map(c => bola('oculos', c, c[0] === q.oculos)).join('')}</div>`; },
    mostra: v => { pal.classList.toggle('v', v); el.classList.toggle('vestir', v); if (!v) return; el.classList.add('bancada'); const q = ler(); poe(f, q.cabeca + (q.cor ? '_' + q.cor : '')); poe(r, q.rosto === 'nada' ? '' : 'r_' + q.rosto); poe(o, q.oculos === 'nada' ? '' : 'o_' + q.oculos); },
    toque: d => { if (!d.veste) return false; gravar(d.veste === 'cabeca' ? { cabeca: d.v, cor: '' } : { [d.veste]: d.v }); return true; } };
}
