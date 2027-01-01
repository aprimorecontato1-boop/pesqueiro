// Recado do caseiro: todo dia ele conta onde um peixe está batendo. É verdade no jogo: naquele lugar, naquele dia, esse peixe vem mais e mais depressa (margempesca.js). Muda sozinho à meia-noite e é igual para todo mundo.
const LAGO = [['tilapia', 'taboa'], ['tucunare', 'galhada'], ['pacu', 'aguape'], ['carpa', 'taboa'], ['tambaqui', 'vitoria'], ['piau', 'galhada'], ['capim', 'aguape'], ['pirarucu', 'vitoria'], ['matrinxa', 'vitoria'], ['tilapia', 'aguape'], ['pirarara', 'galhada']];
const RIO = [['tucunare', 'boca'], ['trairao', 'galhada'], ['matrinxa', 'boca'], ['trairao', 'capim'], ['pirarara', 'boca'], ['tucunare', 'capim'], ['tucunare', 'galhada']];
const PANTANAL = [['dourado', 'boca'], ['pacu', 'aguape'], ['pintado', 'boca'], ['dourado', 'galhada'], ['pintado', 'galhada'], ['dourado', 'aguape']];
const MARIAS = [['tucunare', 'galhada'], ['trairao', 'capim'], ['pintado', 'galhada'], ['tucunare', 'capim'], ['trairao', 'galhada']];
const PATRIA = [['dourado', 'galhada'], ['pintado', 'aguape'], ['dourado', 'aguape'], ['pacu', 'aguape'], ['pintado', 'galhada']];
const EBRO = [['siluro', 'galhada'], ['carpa', 'capim'], ['siluro', 'capim']];
const NOME = { siluro: 'O siluro', dourado: 'O dourado', pintado: 'O pintado', tilapia: 'A tilápia', tucunare: 'O tucunaré', pacu: 'O pacu', carpa: 'A carpa', tambaqui: 'O tambaqui', piau: 'O piau', capim: 'A carpa-capim', pirarucu: 'O pirarucu', matrinxa: 'A matrinxã', pirarara: 'A pirarara', trairao: 'O trairão' };
const ONDE = { taboa: 'perto da taboa', galhada: 'na galhada', aguape: 'perto do aguapé', vitoria: 'perto da vitória-régia', boca: 'na boca do igarapé', capim: 'na beira do capim' };
const dia = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
/** o recado de hoje: um dia em cada lugar */
export function hoje(n = dia()) { const k = n > 20819 ? 6 : 3 /* Três Marias, Paso de la Patria e Ebro entram na roda em 02/01/2027, sem trocar o recado do dia */, q = n % k, L = [LAGO, RIO, PANTANAL, MARIAS, PATRIA, EBRO][q], [especie, tipo] = L[(n / k | 0) % L.length]; return { lago: ['pesqueiro', 'rio', 'pantanal', 'marias', 'patria', 'ebro'][q], especie, tipo, texto: `${NOME[especie]} está batendo ${q === 2 && tipo === 'boca' ? 'na boca do corixo' : q === 3 && tipo === 'galhada' ? 'nos paus secos' : q === 4 && tipo === 'aguape' ? 'perto do camalote' : q === 5 && tipo === 'capim' ? 'na beira do caniço' : ONDE[tipo]}`, onde: ['no seu lago', 'na Amazônia', 'no Pantanal', 'em Três Marias', 'em Paso de la Patria', 'no Rio Ebro'][q] }; }
/** vale para este peixe, neste lugar, no lago aberto? */
export const vale = (tipo, especie) => { const r = hoje(); return r.tipo === tipo && r.especie === especie && r.lago === (globalThis.LAGO || 'pesqueiro'); };
