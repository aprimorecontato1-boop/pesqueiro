// O peixe da semana: um gigante por semana, tucunaré na Amazônia ou dourado no Pantanal, que só ataca num tipo de lugar. Não vende vantagem: vem para quem insiste no lugar certo.
/* Peso: há relato de tucunaré de 14 kg e 87 cm no rio Marié, AM, em 22/11/2017 (Florida Sportsman; Instituto Socioambiental). Dourado: lista da IGFA traz um de 23,59 kg (La Zona, Argentina, 2023); o daqui vai de 15 a 18 kg. A chance por arremesso é estimativa do jogo. */
const CH = 'pesqueiro.semana.1', LUGAR = { galhada: 'na galhada', capim: 'na beira do capim', boca: 'na boca do corixo' }, R = Math.random;
const segunda = () => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return Math.round(d.getTime() / 864e5 / 7); };
let D = { s: 0, pego: 0, tenta: 0 }; try { const q = JSON.parse(localStorage.getItem(CH)); if (q && q.s) D = { s: +q.s || 0, pego: +q.pego || 0, tenta: +q.tenta || 0 }; } catch (e) {}
const salva = () => { try { localStorage.setItem(CH, JSON.stringify(D)); } catch (e) {} };
/** o desta semana: { especie, kg, tipo, onde, pego } */
export function atual() { const s = segunda(); if (D.s !== s) { D = { s, pego: 0, tenta: 0 }; salva(); } const a = Math.abs(Math.sin(s * 12.9898) * 43758.5453) % 1; const par = (s >> 1) % 2; if (s >= 2975 && s % 2) { const t = par ? 'galhada' : 'boca'; return { especie: 'dourado', lago: 'pantanal', lugar: 'no Pantanal', nome: 'Dourado', kg: Math.round(150 + a * 30) / 10, tipo: t, onde: LUGAR[t], pego: D.pego }; } /* semana sim, semana não */ return { especie: 'tucunare', lago: 'rio', lugar: 'na Amazônia', nome: 'Tucunaré', kg: Math.round(126 + a * 14) / 10, tipo: par ? 'galhada' : 'capim', onde: LUGAR[par ? 'galhada' : 'capim'], pego: D.pego }; }
/** a isca caiu: ele vem? Cada arremesso certo sem ele aumenta um pouco a chance (4% no primeiro, até 20%) */
export function vem(recanto, r = R()) { const p = atual(); if (globalThis.LAGO !== p.lago || p.pego || !recanto || recanto.tipo !== p.tipo || recanto.k < .35) return null; D.tenta++; salva(); return r < Math.min(.2, .03 + .01 * D.tenta) ? p : null; }
export const ele = p => { const q = atual(); return !!p && globalThis.LAGO === q.lago && p.especie === q.especie && Math.abs(p.kg - q.kg) < 1e-6; };
export const pegou = () => { atual(); D.pego = 1; salva(); };
