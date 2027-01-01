// Balde de isca viva: a tilápia miúda que você pega no lago da cabana pode ir para o balde e virar isca. Com ele no anzol vem peixe maior; quando um peixe toma a isca, gasta uma.
/* Só no lago da cabana: soltar peixe de um lago em outro rio é errado também na pesca de verdade. O peso 20% maior é estimativa do jogo. */
const CH = 'pesqueiro.balde.1', MIUDO = { tilapia: 1 }, VIVA = { viva: 1, vivafundo: 1 }; export const CABE = 5, ATE = .5;
let n = 0; try { n = Math.max(0, Math.min(CABE, Math.floor(+localStorage.getItem(CH)) || 0)); } catch (e) { /* balde vazio */ }
const casa = () => (globalThis.LAGO || 'pesqueiro') === 'pesqueiro', salva = () => { try { localStorage.setItem(CH, String(n)); } catch (e) { /* vale até fechar */ } };
export const tem = () => casa() ? n : 0;
export const serve = p => casa() && !!p && !!MIUDO[p.especie] && p.kg <= ATE && n < CABE;
export const guarda = () => { if (n < CABE) { n++; salva(); } return n; };
/** a isca escolhida usa o balde? */
export const usa = d => !!d && !!VIVA[d.id] && tem() > 0;
export const gasta = () => { if (n > 0) { n--; salva(); } return n; };
