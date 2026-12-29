// Passagem suave quando o tempo muda de uma vez (o sol troca de lugar): guarda a última imagem do lago por cima da tela e dissolve essa imagem enquanto a nova hora aparece por baixo.
export function criarFusao({ tela, pode, repete, tempo }) {
  let c = null, x = null, op = 0, lento = 0;
  const larga = () => { op = 0; if (c) { c.remove(); c.width = c.height = 0; c = null; x = null; } };
  /** chamada antes de qualquer valor mudar. refaz = desenhar de novo o quadro de agora antes de copiar */
  tempo.guarda = refaz => { if (!pode()) return; try { if (refaz) repete(); if (!c) { const r = tela.getBoundingClientRect(); c = document.createElement('canvas'); c.width = tela.width; c.height = tela.height; c.setAttribute('aria-hidden', 'true'); c.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;pointer-events:none;z-index:${getComputedStyle(tela).zIndex}`; x = c.getContext('2d', { alpha: false }); tela.after(c); op = 0; }
    x.globalAlpha = 1 - op; x.drawImage(tela, 0, 0, c.width, c.height); x.globalAlpha = 1; op = 1; c.style.opacity = 1; } catch (e) { larga(); } };
  addEventListener('resize', larga); // virou o celular: a imagem guardada já não serve
  return () => { if (!c) return; if (!pode()) return larga(); const e = tempo.esc; op = Math.min(op, e); if (op <= .004) larga(); else c.style.opacity = op.toFixed(3); };
}
