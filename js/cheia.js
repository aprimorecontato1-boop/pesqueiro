// iPhone, jogo aberto pelo ícone: o Safari às vezes entrega a página sem a altura da barra de cima e sobra uma faixa preta embaixo.
// Em pé, a altura é TRAVADA na tela inteira uma única vez. Não pode voltar atrás: esticar a página faz o iPhone entregar a tela toda, e se
// aqui a altura fosse medida de novo ela encolheria, a faixa voltaria e a tela ficaria pulando. Fora do ícone este arquivo não faz nada.
(() => {
  const teste = /[#&]faixa=(\d+)/.exec(location.hash), modo = q => { try { return matchMedia(`(display-mode:${q})`).matches; } catch (e) { return false; } };
  const icone = navigator.standalone === true || 'standalone' in navigator && (modo('standalone') || modo('fullscreen'));
  if (!icone && !teste) return;
  const raiz = document.documentElement, MENOR = Math.min(screen.width, screen.height), MAIOR = Math.max(screen.width, screen.height); // o aparelho não muda de tamanho
  const regua = document.createElement('div'); regua.id = 'regua'; regua.setAttribute('aria-hidden', 'true');
  regua.style.cssText = 'position:fixed;top:0;bottom:0;left:0;width:1px;visibility:hidden;pointer-events:none;z-index:-1'; raiz.appendChild(regua);
  const d = Object.getOwnPropertyDescriptor(window, 'innerHeight'), diz = d && d.get ? () => d.get.call(window) : () => (window.visualViewport || {}).height || 0;
  const real = () => Math.round(regua.getBoundingClientRect().height) || diz(), digita = () => /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '');
  let u = 0, trava = 0, preso = false, ultW = 0, ultH = 0;
  const mede = () => { // a decisão de estar em pé olha só a largura, que não depende do que é esticado aqui
    if (Math.abs(innerWidth - MENOR) >= 2) return 0; if (trava) return trava; const h = real(), t = teste ? h + +teste[1] : MAIOR, f = t - h; return trava = f >= 0 && f <= 90 ? t : 0; };
  const troca = () => { // innerHeight passa a dizer a altura usada; se o navegador não deixar trocar a função, troca o valor
    if (preso) return; try { Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => u || diz() }); preso = window.innerHeight === (u || diz()); } catch (e) { /* tenta pelo valor */ }
    if (!preso) try { window.innerHeight = u || diz(); } catch (e) { /* fica o do navegador */ } };
  const poe = () => { if (digita() && !trava) return; const t = mede(), a = t || real(); if (raiz.classList.contains('cheia') !== !!t) raiz.classList.toggle('cheia', !!t); if (a === u) return; u = a; raiz.style.setProperty('--alto', a + 'px'); troca(); };
  poe(); troca(); ultW = innerWidth; ultH = u;
  // o iPhone avisa "mudou de tamanho" mesmo quando nada mudou para o jogo: esse aviso para aqui, senão a imagem é refeita e pisca
  addEventListener('resize', e => { poe(); if (innerWidth === ultW && u === ultH) return e.stopImmediatePropagation(); ultW = innerWidth; ultH = u; }, true);
  const confere = () => { poe(); if (innerWidth !== ultW || u !== ultH) dispatchEvent(new Event('resize')); };
  addEventListener('orientationchange', () => { for (const t of [60, 300, 800]) setTimeout(confere, t); }); setInterval(confere, 1000); // deitado o iPhone às vezes muda e não avisa
  addEventListener('pageshow', () => setTimeout(confere, 200)); document.addEventListener('visibilitychange', () => setTimeout(confere, 200));
  window.telaCheia = () => `tela ${screen.width}x${screen.height}, medida ${real()}, informada ${diz()}, usada ${u}${trava ? ', travada' : ''}`; // para o quadro de teste
})();
