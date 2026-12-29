// Nitidez escolhida pelo jogador: automática (o jogo decide), alta (2 pontos por ponto da tela) ou máxima (todos os pontos da tela).
// Se o jogo cair logo depois de abrir com a nitidez manual, na próxima vez ele volta sozinho para a automática.
const CX = 'pesqueiro.nitidez', RI = 'pesqueiro.nitidez.risco', le = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, poe = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* sem guardar */ } };
export const NOMES = { auto: 'Automática', alta: 'Alta', max: 'Máxima' };
let modo = le(CX); if (!NOMES[modo]) modo = 'auto'; if (le(RI)) { modo = 'auto'; poe(CX, modo); poe(RI, null); }
export const modoNit = () => modo, pontosNit = () => modo === 'max' ? 4 : modo === 'alta' ? 2 : 0;
export const proxNit = () => { const k = Object.keys(NOMES); modo = k[(k.indexOf(modo) + 1) % k.length]; poe(CX, modo); return modo; };
let t = 0; const solta = () => poe(RI, null);
export const vigiaNit = () => { clearTimeout(t); if (modo === 'auto') return solta(); poe(RI, '1'); t = setTimeout(solta, 20000); };
addEventListener('pagehide', solta); document.addEventListener('visibilitychange', () => { if (document.hidden) solta(); });
