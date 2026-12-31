// Os lagos do jogo, para a cabana montar a escolha. peixes: peso relativo de cada espécie (quanto maior, mais aparece); espécie que o jogo ainda não tem é ignorada.
// pesos (kg): faixa própria do lago, no formato da FAIXA de tamanho.js: min = menor que morde, meio = o que mais sai, max = o maior que pode sair. Sem pesos, vale a FAIXA.
export const LAGOS = {
  pesqueiro: { nome: 'Lago da cabana', frase: 'Seu lago: a cabana na beira, trapiche e barranco livre.', peixes: { tambaqui: 1, tambacu: 1, pacu: 1, carpa: 1, capim: 1, cabecuda: 1, dourado: 1, tucunare: 1 /* artificial */, matrinxa: 1, pirarucu: 1, pirarara: 1, pintado: 1 /* couro */, tilapia: 1, piau: 1 } },
  rio: { nome: 'Rio de água preta', frase: 'Amazônia: praia, mata nos dois lados e tucunaré no pé da margem.', acampa: true, peixes: { tucunare: 6, matrinxa: 1.6, pacu: 1.3, piau: 1.6, pirarara: .7, tambaqui: .5, pirarucu: .12 },
    pesos: { tucunare: { min: .5, meio: 3, max: 12 }, matrinxa: { min: .4, meio: 1.6, max: 4 }, pacu: { min: .3, meio: 1.2, max: 4 }, piau: { min: .3, meio: 1, max: 3 }, pirarara: { min: 3, meio: 16, max: 45 }, tambaqui: { min: 2, meio: 9, max: 28 } } },
  represa: { emBreve: true /* fora do menu até ficar pronta; para trazer de volta, apague esta marca. Teste: #lago=represa no endereço */, nome: 'Represa', frase: 'Água grande: trapiche de tábua, caiaque e peixe maior.', peixes: { tilapia: 3, piau: 2.6, pacu: 1.5, carpa: 1.2, dourado: 1, pintado: .8, pirarara: .3, capim: .5, cabecuda: .4, matrinxa: .5, tambacu: .45, tambaqui: .35, pirarucu: .1, tucunare: 1.6 }, clima: 'sol',
    pesos: { tucunare: { min: .4, meio: 1.9, max: 6 }, tilapia: { min: .3, meio: 1.3, max: 6 }, piau: { min: .35, meio: 1.6, max: 5.3 }, matrinxa: { min: .5, meio: 2.3, max: 6 }, pacu: { min: .8, meio: 4.8, max: 20 }, dourado: { min: 1, meio: 7, max: 25.3 }, carpa: { min: 1, meio: 7, max: 34.3 },
      capim: { min: 1.5, meio: 9, max: 39.7 }, cabecuda: { min: 2, meio: 13, max: 44 }, tambacu: { min: 2, meio: 13, max: 40 }, tambaqui: { min: 2, meio: 15, max: 46 }, pintado: { min: 2, meio: 13, max: 100 }, pirarara: { min: 2.5, meio: 17, max: 70 }, pirarucu: { min: 12, meio: 58, max: 200 } } },
};
/** faixa de peso da espécie no lago aberto: junta por cima da FAIXA de tamanho.js. Nada no lago = objeto vazio */
export const pesosDoLago = id => ((LAGOS[globalThis.LAGO] || {}).pesos || {})[id] || {};
/** a represa não tem tempo automático nem noite: a luz das margens dela foi calculada com o sol parado. Lá o automático vira o tempo fixo mais perto da hora */
export const semNoite = l => l === 'represa' || l === 'rio' /* rio: por enquanto só de manhã */;
export const tempoFixo = (n, h) => { if (h === undefined) { const q = /[#&?]tempoh=([\d.]+)/.exec(globalThis.location ? location.href : ''); h = q ? +q[1] : new Date().getHours() + new Date().getMinutes() / 60; } return n === 'auto' ? h >= 5 && h < 16 ? 'sol' : 'tarde' : n === 'noite' ? 'tarde' : n === 'solchuva' ? 'garoa' : n; };
