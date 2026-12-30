// iPhone, jogo aberto pelo ícone: o Safari às vezes entrega a página sem a altura da barra de cima e sobra uma faixa preta embaixo.
// Aqui a altura passa a ser a da tela inteira. Em qualquer outro aparelho este arquivo não faz nada.
(() => {
  const teste = /[#&]faixa=(\d+)/.exec(location.hash), icone = navigator.standalone === true;
  if (!icone && !teste) return;
  const raiz = document.documentElement, d = Object.getOwnPropertyDescriptor(window, 'innerHeight'); if (!d || !d.get || !d.configurable) return;
  const real = () => d.get.call(window), alto = () => { const h = real(); if (teste) return h + +teste[1]; if (innerWidth >= h) return h; const t = Math.max(screen.width, screen.height), f = t - h; return f > 0 && f <= 90 && Math.abs(Math.min(screen.width, screen.height) - innerWidth) < 2 ? t : h; };
  const digita = () => /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '');
  let u = 0; const poe = () => { if (digita()) return; const a = alto(); if (a === u) return; u = a; raiz.style.setProperty('--alto', a + 'px'); raiz.classList.toggle('cheia', a !== real()); };
  Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => u || real() });
  poe(); addEventListener('resize', poe, true); addEventListener('orientationchange', () => { for (const t of [60, 300, 800]) setTimeout(() => { const a = u; poe(); if (u !== a) dispatchEvent(new Event('resize')); }, t); });
  // ao virar o celular, o iPhone às vezes entrega largura e altura em momentos diferentes e não avisa de novo: confere sempre, custa quase nada
  setInterval(() => { const a = u; poe(); if (u !== a) dispatchEvent(new Event('resize')); }, 500);
  addEventListener('pageshow', () => setTimeout(() => { const a = u; poe(); if (u !== a) dispatchEvent(new Event('resize')); }, 200));
})();
