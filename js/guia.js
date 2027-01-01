// Guia: depois de perder o peixe, diz em uma frase o que fazer na próxima; se a tralha é fraca, oferece trocar de vara ali mesmo. Na espera comprida, sugere um lugar ou um jeito melhor. Só lê o jogo, não muda a briga.
const CH = 'pesqueiro.guia', le = () => { try { return JSON.parse(localStorage.getItem(CH) || '{}') || {}; } catch (e) { return {}; } };
const FAZ = {
  arrebentou: 'Quando ele correr, solte o botão. Recolha só quando ele parar.', gastou: 'Não recolha enquanto ele corre. Solte, espere e recolha quando ele parar.',
  escapou: 'Quando ele vier na sua direção, recolha rápido: dois toques e segure.', rasgou: 'Baixe um ponto do freio, os tracinhos em cima do botão.',
  cuspiu: 'Quando ele pular, leve a alavanca para baixo e solte o botão.', dente: 'Trairão corta a linha no dente. Na tralha, escolha o líder de aço.', poste: 'Puxe a vara para o lado contrário do píer.' };
const FRACO = { vara: 'Essa vara é fraca para ele. Use uma mais pesada.', linha: 'Essa linha é fina para ele. Use a vara com linha mais grossa.', lider: 'O líder é fraco para ele. Use um conjunto mais pesado.', freio: 'O molinete não segura esse peixe. Use a carretilha.' };
export function criarGuia({ painel, P }) {
  const el = document.createElement('div'); el.className = 'p-guia'; el.hidden = true; el.setAttribute('role', 'status'); el.innerHTML = '<p><small>Da próxima vez</small><span></span></p><button type="button">Trocar de vara</button>'; painel.append(el);
  const bt = el.querySelector('button'), tx = el.querySelector('span'), vistos = le(); let prox = null, t = 0, seguidas = 0, tE = 0, falou = 0, id = null;
  const fecha = () => { el.hidden = true; t = 0; painel.classList.remove('com-guia'); }, varas = () => painel.querySelector('.p-troca');
  bt.addEventListener('pointerdown', e => { e.stopPropagation(); id = e.pointerId; }); bt.addEventListener('pointerup', e => { e.stopPropagation(); if (e.pointerId === id) { const v = varas(); fecha(); if (v) v.dispatchEvent(new CustomEvent('abre')); } id = null; });
  bt.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); const v = varas(); fecha(); if (v) v.dispatchEvent(new CustomEvent('abre')); } });
  return {
    /** o peixe foi embora: c = causa; elo = peça que cedeu, quando a tralha era fraca demais */
    perdeu(c, elo) { seguidas++; const n = vistos[c] = (vistos[c] || 0) + 1; try { localStorage.setItem(CH, JSON.stringify(vistos)); } catch (e) { /* sem guardar */ } prox = elo && FRACO[elo] ? [FRACO[elo], 1] : FAZ[c] && (n <= 4 || seguidas > 1) ? [FAZ[c], 0] : null; },
    pegou() { seguidas = 0; prox = null; fecha(); },
    passo(dt, modo, e) {
      if (modo === 'livre' && prox) { tx.textContent = prox[0]; bt.hidden = !(prox[1] && varas() && !varas().hidden); el.hidden = false; painel.classList.add('com-guia'); t = bt.hidden ? 8 : 14; prox = null; }
      else if (t > 0 && ((t -= dt) <= 0 || modo !== 'livre' || painel.classList.contains('com-varas'))) fecha();
      if (modo !== 'esperar') { tE = falou = 0; return; }
      if (e.bateu) { tE = 0; return; } tE += dt; if (falou || P.dicando() || tE < (e.art ? 14 : 30)) return; falou = 1;
      P.dica(e.art && !e.mexe ? 'Isca parada não chama. Segure, solte e segure de novo' : !e.lugar ? window.RIO ? 'Nada ainda? Jogue mais perto do capim ou da galhada' : 'Nada ainda? Jogue mais perto das plantas ou da galhada' : 'O lugar é bom. Espere mais um pouco ou troque a isca, no alto da tela', 5);
    } };
}
