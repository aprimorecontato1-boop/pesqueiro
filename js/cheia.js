// iPhone, jogo aberto pelo ícone: o Safari às vezes entrega a página sem a altura da barra de cima e sobra uma faixa preta embaixo.
// Aqui a altura passa a ser a da tela inteira. Em qualquer outro aparelho este arquivo não faz nada.
// A altura entregue é MEDIDA numa peça presa em cima e embaixo; o número que o navegador informa (innerHeight) pode vir certo com a faixa na tela.
(() => {
  const teste = /[#&]faixa=(\d+)/.exec(location.hash), modo = q => { try { return matchMedia(`(display-mode:${q})`).matches; } catch (e) { return false; } };
  const icone = navigator.standalone === true || 'standalone' in navigator && (modo('standalone') || modo('fullscreen'));
  if (!icone && !teste) return;
  const raiz = document.documentElement, regua = document.createElement('div'); regua.id = 'regua'; regua.setAttribute('aria-hidden', 'true');
  regua.style.cssText = 'position:fixed;top:0;bottom:0;left:0;width:1px;visibility:hidden;pointer-events:none;z-index:-1'; raiz.appendChild(regua);
  const d = Object.getOwnPropertyDescriptor(window, 'innerHeight'), diz = d && d.get ? () => d.get.call(window) : () => (window.visualViewport || {}).height || 0;
  const real = () => Math.round(regua.getBoundingClientRect().height) || diz();
  const alto = () => { const h = real(); if (teste) return h + +teste[1]; if (innerWidth >= h) return h; const t = Math.max(screen.width, screen.height), f = t - h; return f > 0 && f <= 90 && Math.abs(Math.min(screen.width, screen.height) - innerWidth) < 2 ? t : h; };
  const digita = () => /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '');
  let u = 0, preso = false;
  const troca = () => { // innerHeight passa a dizer a altura usada; se o navegador não deixar trocar a função, troca o valor
    if (preso) return; try { Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => u || diz() }); preso = window.innerHeight === (u || diz()); } catch (e) { /* tenta pelo valor */ }
    if (!preso) try { window.innerHeight = u || diz(); } catch (e) { /* fica o do navegador */ } };
  const poe = () => { if (digita()) return; const a = alto(), c = a !== real(); if (a === u && raiz.classList.contains('cheia') === c) return; u = a; raiz.style.setProperty('--alto', a + 'px'); raiz.classList.toggle('cheia', c); troca(); };
  const confere = () => { const a = u; poe(); if (u !== a) dispatchEvent(new Event('resize')); };
  poe(); troca(); addEventListener('resize', poe, true); addEventListener('orientationchange', () => { for (const t of [60, 300, 800]) setTimeout(confere, t); });
  // ao virar o celular, ou quando o som aparece no alto da tela, o iPhone às vezes muda a altura e não avisa: confere sempre, custa quase nada
  setInterval(confere, 500); addEventListener('pageshow', () => setTimeout(confere, 200)); document.addEventListener('visibilitychange', () => setTimeout(confere, 200));
  window.telaCheia = () => `tela ${screen.width}x${screen.height}, medida ${real()}, informada ${diz()}, usada ${u}`; // para o quadro de teste
})();
