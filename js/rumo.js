// Vai para o rio? Decide antes de qualquer módulo: o rio usa o mesmo jogo com o chão, a água e a luz dele no lugar dos do lago (mapa de endereços).
(() => { const le = f => { try { return f(); } catch (e) { return null; } }, pode = !!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('importmap')); window.TEM_RIO = pode;
  if (!pode || (le(() => sessionStorage.getItem('pesqueiro.ida')) || (/[#&?]lago=rio\b/.test(location.href) ? 'rio' : location.hash.slice(1))) !== 'rio') return; window.RIO = 1; const m = {}; for (const n of ['glob', 'lago', 'terreno', 'recantos']) m[`./js/${n}.js`] = `./js/rio/${n}_rio.js`;
  const s = document.createElement('script'); s.type = 'importmap'; s.textContent = JSON.stringify({ imports: m }); document.head.append(s); })();
