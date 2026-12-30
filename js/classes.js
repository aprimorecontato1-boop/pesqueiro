// As quatro classes de equipamento, como numa escolha de personagem: para que serve, no que é forte, no que é fraca e as barras. As barras saem da mesma conta da pesca (equipe.js), nunca de número inventado.
import { VARAS, IDEAL, monta, linha, lider, vara } from './equipe.js';
import { NOMES } from './diario.js';
const cl = x => Math.max(.06, Math.min(1, x));
export const CLASSES_EQ = [
  { id: 'leve', nome: 'Leve', papel: 'O arremessador', varas: ['leve'], conj: { vara: 'leve', carretel: 'molinete', linha: 'l30', lider: 'sem', isca: 'fruta' }, para: 'Isca leve e peixe esperto.', forte: 'Joga longe e a linha quase some na água.', fraco: 'Peixe grande quebra se você apertar o freio.' },
  { id: 'medio', nome: 'Médio', papel: 'O versátil', varas: ['media', 'pesada'], conj: { vara: 'media', carretel: 'carretilha', linha: 'l40', lider: 'sem', isca: 'artificial' }, para: 'Artificial, ração e massa. Serve para quase tudo.', forte: 'Recolhe rápido e troca de peixe sem trocar a tralha toda.', fraco: 'Não é o melhor em nada. Gigante passa do limite dele.' },
  { id: 'pesado', nome: 'Pesado', papel: 'O bruto', varas: ['extra', 'fundo'], conj: { vara: 'extra', carretel: 'carretilha', linha: 'l80', lider: 'sem', isca: 'viva' }, para: 'Gigante e peixe de couro. Também fica armado na espera.', forte: 'Segura a corrida de peixe que os outros não seguram.', fraco: 'Joga mais perto, e peixe menor enxerga a linha.' },
  { id: 'mao', nome: 'Mão', papel: 'O paciente', varas: ['mao'], conj: { vara: 'mao', carretel: 'carretilha', linha: 'l30', lider: 'sem', isca: 'minhoca' }, para: 'Tilápia e piau, na beirada.', forte: 'Você sente o toque e levanta na hora.', fraco: 'Não tem linha para soltar. Peixe grande quebra a vara.' }];
export const classeDaVara = v => CLASSES_EQ.find(c => c.varas.includes(v)) || CLASSES_EQ[1];
/** barras de 0 a 1 do conjunto q; peso: o da isca ('leve' ou 'pesada') */
export function barras(q, especie, peso) {
  const mao = q.vara === 'mao', m = monta(q.vara, q.linha, especie, { carretel: q.carretel, lider: q.lider, isca: peso }), max = mao ? vara('mao').max : m.max, ld = lider(q.lider), vista = mao ? linha('l30').max * .8 : ld.max ? Math.min(linha(q.linha).vista || linha(q.linha).max, ld.max) * .8 : linha(q.linha).vista || linha(q.linha).max;
  return [['Força', cl(Math.log2(max / 3) / Math.log2(36.2 / 3))], ['Arremesso', mao ? .16 : cl((m.lance * (linha(q.linha).tipo ? 1.12 : 1) /* fina, raspa menos no ar: 7 a 20% mais longe na conta de lance.js */ - .5) / .64)], ['Discrição', cl(1 - Math.log2(vista / 5) / Math.log2(50 / 5))], ['Rapidez', cl((m.rec - .8) / .7)], ['Sentir', cl(1 - .45 * (mao ? 4.5 * .06 : 20 * (linha(q.linha).tipo ? .015 : .06)))] /* metros que a linha estica: náilon 6%, trançada 1,5%, a 20 m; na vara de mão são só 4,5 m */];
}
export function criarClasses({ el, S, especieDe, pesoDe, usa }) {
  const cx = document.createElement('div'); cx.className = 'b-classe'; cx.hidden = true; cx.setAttribute('role', 'dialog'); cx.setAttribute('aria-label', 'Escolher equipamento'); el.append(cx); let ve = 'medio';
  const peixes = c => Object.keys(IDEAL).filter(p => c.varas.includes(IDEAL[p][0]) && NOMES[p]).map(p => NOMES[p]).join(', ');
  const pinta = () => { const c = CLASSES_EQ.find(q => q.id === ve), minha = classeDaVara(S.vara).id === ve, q = minha ? { vara: S.vara, carretel: S.carretel, linha: S.linha, lider: S.lider, isca: S.isca } : c.conj, V = VARAS.find(v => v.id === q.vara), B = barras(q, especieDe(q), pesoDe(q));
    cx.innerHTML = `<div class="k-abas" role="tablist">${CLASSES_EQ.map(k => `<button role="tab" data-k="${k.id}" class="${k.id === ve ? 'on' : ''}" aria-selected="${k.id === ve}">${k.nome}</button>`).join('')}</div>
<div class="k-meio"><div class="k-foto"><img src="img/tralha/cvara_${V.id}.webp" alt="" draggable="false"><div><b>${c.papel}</b><span>${c.para}</span></div></div>
<div class="k-dados"><ul class="k-bar">${B.map(([n, v]) => `<li><span>${n}</span><i><u style="width:${Math.round(v * 100)}%"></u></i></li>`).join('')}</ul>
<dl><dt>Forte</dt><dd>${c.forte}</dd><dt>Fraco</dt><dd>${c.fraco}</dd><dt>Peixes</dt><dd>${peixes(c)}</dd></dl></div></div>
<div class="k-pe"><button data-k="fecha">Voltar</button><button class="k-usa" data-k="usa" ${minha ? 'disabled' : ''}>${minha ? 'Já está usando' : `Usar no conjunto ${S.conj + 1}`}</button></div>`; };
  const abre = v => { if (v) { ve = classeDaVara(S.vara).id; pinta(); } cx.hidden = !v; };
  return { abre, toque: d => { if (d.classe) { abre(1); return true; } if (!d.k) return false; if (d.k === 'fecha') abre(0); else if (d.k === 'usa') { const c = CLASSES_EQ.find(q => q.id === ve); abre(0); usa(c.conj); } else { ve = d.k; pinta(); cx.querySelector('.k-meio').scrollTop = 0; } return true; }, get aberta() { return !cx.hidden; } };
}
