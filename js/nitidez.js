// Nitidez. O jogador escolhe até onde ela pode ir: automática (2 pontos por ponto da tela), alta (2) ou máxima (2,6; a tela sai com todos os pontos do iPhone
// e, nas fotos comparadas, desenhar 3 custava o dobro de 2 sem diferença que se visse).
// A escolha é um TETO. Quem manda é o ritmo: abaixo de uns 50 quadros por segundo por alguns segundos ela desce um degrau; só sobe com folga prolongada,
// e cada vez mais devagar se já desceu por ali, para o celular não esquentar num jogo comprido.
// Se o jogo cair logo depois de abrir com a nitidez manual, na próxima vez ele volta sozinho para a automática.
const CX = 'pesqueiro.nitidez', RI = 'pesqueiro.nitidez.risco', DE = 'pesqueiro.nitidez.degrau', EC = 'pesqueiro.economia', le = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, poe = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* sem guardar */ } };
export const NOMES = { auto: 'Automática', alta: 'Alta', max: 'Máxima' };
let modo = le(CX); if (!NOMES[modo]) modo = 'auto'; if (le(RI)) { modo = 'auto'; poe(CX, modo); poe(RI, null); poe(DE, null); }
export const modoNit = () => modo;
export const proxNit = () => { const k = Object.keys(NOMES); modo = k[(k.indexOf(modo) + 1) % k.length]; poe(CX, modo); return modo; };
let t = 0; const solta = () => poe(RI, null);
export const vigiaNit = () => { clearTimeout(t); if (modo === 'auto') return solta(); poe(RI, '1'); t = setTimeout(solta, 20000); };
addEventListener('pagehide', solta); document.addEventListener('visibilitychange', () => { if (document.hidden) solta(); });

// economia de bateria: 30 quadros por segundo e nitidez parada no degrau de base
let eco = le(EC) === '1', mudouEco = null;
export const economia = v => { if (v !== undefined && !!v !== eco) { eco = !!v; poe(EC, eco ? '1' : null); mudouEco && mudouEco(); } return eco; };
/** falta = tempo (ms) desde o último quadro; responde se já é hora do próximo. Tela de 120 por segundo joga a 60; economia joga a 30 */
export const horaDoQuadro = falta => falta >= (eco ? 27.5 : 10.5) || falta < 0;

const aviso = txt => { const d = document.createElement('div'); d.setAttribute('role', 'status'); d.textContent = txt; d.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 64px);transform:translateX(-50%);max-width:82vw;padding:8px 14px;border-radius:8px;background:rgba(14,20,14,.72);color:#f3f1e8;font:600 17px/1.25 "Barlow Condensed",Barlow,sans-serif;text-align:center;pointer-events:none;z-index:60;opacity:0;transition:opacity .4s'; document.body.append(d); requestAnimationFrame(() => { d.style.opacity = 1; }); setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 500); }, 4200); };

/** Degraus de nitidez (pontos desenhados por ponto da tela). BASE é o de sempre; abaixo dele N.grau passa a 1 e 2, e o resto do jogo também alivia.
 *  muda(d, grau) é chamada quando troca; quem desenha aplica no quadro seguinte, antes de desenhar, e por isso não pisca. */
export function criarRitmo({ dpr, base = 1.6, muda, avisa = aviso }) {
  const E = [2.6, 2.25, 2, 1.8, 1.6].filter(d => d <= dpr + .01); if (!E.length || E[0] < Math.min(2.6, dpr) - .05) E.unshift(Math.min(2.6, dpr)); const nb = E.length - 1, B = E[nb]; E.push(B * .87, B * .77);
  const op = (location.hash.match(/nit=([01])/) || [])[1], O = { get d() { return E[i]; }, get grau() { return Math.max(0, i - nb); }, degraus: E, get i() { return i; } };
  const perto = d => { let k = 0; while (k < nb && E[k] > d + .01) k++; return k; }, sobeAte = () => op === '0' || eco ? nb : perto(modo === 'max' ? 3 : 2);
  // onde começa: no degrau que deu certo da última vez (vale 3 dias); sem isso, 2 na alta e na máxima e a base na automática
  const lembra = () => { try { const g = JSON.parse(le(DE)); return g && Date.now() - g.dia < 2592e5 ? perto(g.d) : -1; } catch (e) { return -1; } };
  let i = 0, teto = 0, espera = 0, bom = 0, mau = 0, pula = 2, preso = false, noDegrau = 0, quedas = [], soma = 0, n = 0, feio = 0, treme = 0, avisou = 0, prova = false, longos = 0, rel = 0;
  const vai = (k, guarda = 1) => { i = k; pula = 2; bom = mau = noDegrau = 0; if (guarda && i <= nb) poe(DE, JSON.stringify({ d: E[i], dia: Date.now() })); muda(E[i], O.grau); };
  O.comeca = novo => { teto = sobeAte(); espera = 12; quedas = []; preso = false; const l = novo ? -1 : lembra(); i = Math.max(teto, op === '1' ? perto(2) : l >= 0 ? l : modo === 'auto' ? nb : perto(2)); bom = mau = noDegrau = 0; pula = 2; avisou = 0; muda(E[i], O.grau); };
  mudouEco = () => O.comeca();
  /** a cada quadro, com o tempo real que ele levou (s) */
  O.quadro = dt => { if (dt <= .25) longos = 0; else if (dt > 2 || ++longos < 5) { rel = soma = n = feio = treme = 0; pula = Math.max(pula, 1); return; } /* um engasgo só não conta; vários seguidos, sim */ const q = Math.min(dt, .07); soma += q; rel += dt; n++; if (q > .021) feio++; if (q < .030 || q > .037) treme++; if (rel < .8 || n < 6) return;
    const m = soma / n, f = feio / n, tr = treme / n, s = Math.min(rel, 2); rel = soma = n = feio = treme = 0; if (pula > 0) { pula--; return; } noDegrau += s;
    if (preso && m < .029) preso = false; // celular em modo de pouca energia: 30 cravados não é lentidão
    const lim = eco || preso ? .040 : .0202; if (m > lim) { bom = 0; mau += s;
      if (mau < (m > .030 ? 1.5 : 3)) return; const cravado = !eco && !preso && tr < .15 && Math.abs(m - .0333) < .0015;
      if (i >= E.length - 1) { mau = 0; if (cravado && prova) { preso = true; vai(nb); } return; } // nem no degrau mais leve saiu dos 30: é o celular em pouca energia, volta para a base
      if (i >= nb && cravado) { prova = true; vai(E.length - 1); return; } prova = false;
      const k = i < nb ? Math.min(nb, i + (m > .030 ? 2 : 1)) : i + 1; // desceu depois de um tempo bom neste degrau: é calor; demora mais para voltar
      espera = Math.min(900, Math.max(60, noDegrau > 60 ? 240 : espera * 2.5)); quedas[i] = (quedas[i] || 0) + 1; if (quedas[i] > 1) teto = Math.max(teto, Math.min(nb, i + 1));
      vai(k); if (i >= nb && modo !== 'auto' && !avisou) { avisou = 1; modo = 'auto'; poe(CX, modo); solta(); teto = Math.max(teto, perto(2)); avisa('Nitidez automática, para o jogo correr liso'); } return; }
    mau = 0; if (eco || preso || op != null) return; bom = m < .0178 && f < .03 ? bom + s : Math.max(0, bom - s * 3); if (bom > espera && i > teto) { vai(i - 1); espera = Math.max(espera, i < perto(2) ? 40 : 15); } };
  return O;
}
