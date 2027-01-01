// Os lagos do jogo, para a cabana montar a escolha. peixes: peso relativo de cada espécie (quanto maior, mais aparece); espécie que o jogo ainda não tem é ignorada.
// pesos (kg): faixa própria do lago, no formato da FAIXA de tamanho.js: min = menor que morde, meio = o que mais sai, max = o maior que pode sair. Sem pesos, vale a FAIXA.
export const LAGOS = {
  pesqueiro: { nome: 'Lago da cabana', frase: 'Seu lago: a cabana na beira, trapiche e barranco livre.', peixes: { tambaqui: 1, tambacu: 1, pacu: 1, carpa: 1, capim: 1, cabecuda: 1, dourado: 1, tucunare: 1 /* artificial */, matrinxa: 1, pirarucu: 1, pirarara: 1, pintado: 1 /* couro */, tilapia: 1, piau: 1 } },
  rio: { nome: 'Rio de água preta', frase: 'Amazônia: praia, mata nos dois lados e tucunaré e trairão no pé da margem.', acampa: true, peixes: { tucunare: 5, trairao: 3.2, matrinxa: 1.6, pirarara: 1.2, pirarucu: .12 },
    /* regra do dono (31/12/2026): no rio só vara de artificial e vara pesada de couro com isca viva. Sem boia, sem ceva, sem vara de mão */
    regra: { iscas: { carretilha: ['artificial', 'popper', 'stick', 'helice', 'helicona', 'sapo', 'meiaagua', 'spinner', 'colher', 'jig'], espera: ['tuvira', 'minhocucu'] }, nomes: { carretilha: 'Isca artificial', espera: 'Peixe de couro' } },
    pesos: { tucunare: { min: .5, meio: 3, max: 12 }, trairao: { min: 1, meio: 5.5, max: 25 }, matrinxa: { min: .4, meio: 1.6, max: 4 }, pacu: { min: .3, meio: 1.2, max: 4 }, piau: { min: .3, meio: 1, max: 3 }, pirarara: { min: 3, meio: 16, max: 45 }, tambaqui: { min: 2, meio: 9, max: 28 } } },
  pantanal: { nome: 'Pantanal, rio Paraguai', frase: 'Corumbá: braço de rio ao pé da serra, com dourado, pintado e pacu.', acampa: true, peixes: { dourado: 4.5, pintado: 3, pacu: 1.6 }, quem: { tuvira: { dourado: .34 }, minhocucu: { pacu: .30 } } /* tuvira é isca de dourado no Pantanal; a chance é estimativa */,
    conj: [{ nome: 'Dourado', vara: 'media', carretel: 'carretilha', linha: 'l40', lider: 'aco', isca: 'meiaagua', ajuste: 0 }, { nome: 'Pintado', vara: 'fundo', carretel: 'carretilha', linha: 'l80', lider: 'aco', isca: 'tuvira', ajuste: 0 }, { nome: 'Dourado grande', vara: 'pesada', carretel: 'carretilha', linha: 'l50', lider: 'aco', isca: 'colher', ajuste: 0 }],
    regra: { iscas: { carretilha: ['artificial', 'popper', 'stick', 'helice', 'helicona', 'sapo', 'meiaagua', 'spinner', 'colher', 'jig'], espera: ['tuvira', 'minhocucu'] }, nomes: { carretilha: 'Isca artificial', espera: 'Peixe de couro' } },
    pesos: { dourado: { min: 1, meio: 5, max: 20 }, pintado: { min: 3, meio: 14, max: 65 }, pacu: { min: .8, meio: 4.5, max: 14 } } },
  marias: { nome: 'Três Marias', frase: 'Minas Gerais: represa no cerrado, pau seco em pé na água e tucunaré no meio deles.', acampa: true, peixes: { tucunare: 5.5, trairao: 2.2, pintado: 1 },
    conj: [{ nome: 'Tucunaré', vara: 'media', carretel: 'carretilha', linha: 'l40', lider: 'sem', isca: 'stick', ajuste: 0 }, { nome: 'Trairão', vara: 'media', carretel: 'carretilha', linha: 'l50', lider: 'aco', isca: 'sapo', ajuste: 0 }, { nome: 'Surubim', vara: 'fundo', carretel: 'carretilha', linha: 'l80', lider: 'aco', isca: 'tuvira', ajuste: 0 }],
    regra: { iscas: { carretilha: ['artificial', 'popper', 'stick', 'helice', 'helicona', 'sapo', 'meiaagua', 'spinner', 'colher', 'jig'], espera: ['tuvira', 'minhocucu'] }, nomes: { carretilha: 'Isca artificial', espera: 'Peixe de couro' } },
    pesos: { tucunare: { min: .4, meio: 1.9, max: 6.5 }, trairao: { min: .8, meio: 3.2, max: 12 }, pintado: { min: 2, meio: 10, max: 55 } } /* estimativa do jogo: peixe de represa menor que o da Amazônia */ },
  represa: { emBreve: true /* fora do menu até ficar pronta; para trazer de volta, apague esta marca. Teste: #lago=represa no endereço */, nome: 'Represa', frase: 'Água grande: trapiche de tábua, caiaque e peixe maior.', peixes: { tilapia: 3, piau: 2.6, pacu: 1.5, carpa: 1.2, dourado: 1, pintado: .8, pirarara: .3, capim: .5, cabecuda: .4, matrinxa: .5, tambacu: .45, tambaqui: .35, pirarucu: .1, tucunare: 1.6 }, clima: 'sol',
    pesos: { tucunare: { min: .4, meio: 1.9, max: 6 }, tilapia: { min: .3, meio: 1.3, max: 6 }, piau: { min: .35, meio: 1.6, max: 5.3 }, matrinxa: { min: .5, meio: 2.3, max: 6 }, pacu: { min: .8, meio: 4.8, max: 20 }, dourado: { min: 1, meio: 7, max: 25.3 }, carpa: { min: 1, meio: 7, max: 34.3 },
      capim: { min: 1.5, meio: 9, max: 39.7 }, cabecuda: { min: 2, meio: 13, max: 44 }, tambacu: { min: 2, meio: 13, max: 40 }, tambaqui: { min: 2, meio: 15, max: 46 }, pintado: { min: 2, meio: 13, max: 100 }, pirarara: { min: 2.5, meio: 17, max: 70 }, pirarucu: { min: 12, meio: 58, max: 200 } } },
};
/** faixa de peso da espécie no lago aberto: junta por cima da FAIXA de tamanho.js. Nada no lago = objeto vazio */
export const pesosDoLago = id => ((LAGOS[globalThis.LAGO] || {}).pesos || {})[id] || {};
/** a represa não tem tempo automático nem noite: a luz das margens dela foi calculada com o sol parado. Lá o automático vira o tempo fixo mais perto da hora */
const SO_RIO = ['popper', 'stick', 'sapo', 'helicona', 'spinner', 'colher', 'jig'];
/** o que vale em cada lago: sem regra, vale tudo */
export const podeEstilo = (l, est) => { const r = (LAGOS[l] || {}).regra; return !r || !!r.iscas[est]; };
export const podeIsca = (l, est, id) => { const r = (LAGOS[l] || {}).regra; return r ? !!r.iscas[est] && r.iscas[est].includes(id) : !SO_RIO.includes(id); };
export const podeVara = (l, v) => v !== 'mao' || podeEstilo(l, 'mao');
export const semCeva = l => !!(LAGOS[l] || {}).regra;
export const semNoite = l => l === 'represa' || !!(LAGOS[l] || {}).acampa /* rio: por enquanto só de manhã */;
export const tempoFixo = (n, h) => { if (h === undefined) { const q = /[#&?]tempoh=([\d.]+)/.exec(globalThis.location ? location.href : ''); h = q ? +q[1] : new Date().getHours() + new Date().getMinutes() / 60; } return n === 'auto' ? h >= 5 && h < 16 ? 'sol' : 'tarde' : n === 'noite' ? 'tarde' : n === 'solchuva' ? 'garoa' : n; };
