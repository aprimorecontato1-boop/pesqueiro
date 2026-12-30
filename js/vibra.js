// Tremida do aparelho. Android: navigator.vibrate. iPhone: o navegador não deixa vibrar; em alguns iOS um interruptor escondido ainda dá um estalo, nos outros não acontece nada (e nada quebra).
const P = { pega: [70, 40, 110], ferrou: [40], corre: [30, 60, 30], estourou: [180], soco: [22], limite: [14, 40, 14], estala: [30] }; let chave = null, ult = 0, qual = '';
export function vibra(q) {
  try { if (localStorage.getItem('pesqueiro.vibra') === '0') return; } catch (e) { /* sem ajuste guardado */ }
  const p = P[q] || [30], ag = Date.now(); if (q === qual && ag - ult < 120) return; ult = ag; qual = q;
  try {
    if (navigator.vibrate) { navigator.vibrate(p); return; }
    if (!/iPhone|iPad/.test(navigator.userAgent) || q === 'soco' || q === 'limite') return; // pesca75: no iPhone só os avisos raros tentam o estalo
    if (!chave) { chave = document.createElement('label'); chave.style.display = 'none'; chave.setAttribute('aria-hidden', 'true'); const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; chave.append(i); document.body.append(chave); }
    for (let k = 0; k < (p.length + 1) / 2; k++) setTimeout(() => chave.click(), k * 90);
  } catch (e) { /* sem vibração: segue o jogo */ }
}
