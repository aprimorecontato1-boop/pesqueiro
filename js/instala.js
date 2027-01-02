// Instalar no celular (só Android). O Chrome avisa cedo que dá para instalar; aqui o aviso fica guardado até a pessoa tocar no botão da abertura (js/fluxo.js).
// Sem esse aviso, o botão baixa o instalador (Pesqueiro.apk, na raiz do site). Dentro do aplicativo não há o que instalar.
// Entra antes de tudo (index.html) para não perder esse aviso. No iPhone e no computador não faz nada.
(() => {
  if (!/Android/.test(navigator.userAgent) || /PesqueiroApp\//.test(navigator.userAgent)) return;
  const CH = 'pesqueiro.instalado', le = () => { try { return !!localStorage.getItem(CH); } catch (e) { return false; } }, poe = v => { try { if (v) localStorage.setItem(CH, 1); else localStorage.removeItem(CH); } catch (e) { /* sem guardar */ } };
  const icone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement; if (icone) poe(1);
  let oferta = null; const I = window.INSTALA = { mudou: null, get falta() { return !icone && !le(); }, async pede() { // devolve a frase para mostrar
    const o = oferta; oferta = null; if (o) try { await o.prompt(); const r = await o.userChoice; return r && r.outcome === 'accepted' ? 'Instalando. O ícone do Fish Simulator aparece na tela do celular.' : ''; } catch (e) { /* baixa o instalador */ }
    if (!navigator.onLine) return 'Sem internet agora. Conecte e toque de novo.';
    const a = document.createElement('a'); a.href = './Pesqueiro.apk'; a.download = 'FishSimulator.apk'; document.body.append(a); a.click(); a.remove(); return 'Abra o arquivo baixado e toque em Instalar'; } };
  const avisa = () => I.mudou && I.mudou();
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); oferta = e; if (!icone) { poe(0); avisa(); } }); // ofereceu: não está instalado
  addEventListener('appinstalled', () => { oferta = null; poe(1); avisa(); });
})();
