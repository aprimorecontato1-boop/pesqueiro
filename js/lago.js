// Qual lago está aberto e as medidas de cada um. É o primeiro arquivo do jogo a decidir isso: todos os outros perguntam aqui.
// Quem abre o jogo escolhe com globalThis.LAGO = 'pesqueiro' | 'represa' antes de carregar os módulos (ou #lago=represa no endereço). Sem escolha, é o pesqueiro.
import { altura, margem } from './terreno_represa.js';
import { altura as altCasa } from './terreno_casa.js';
import { TOCOS, PONTAS } from './tocos_represa.js';
import { BATE } from './recantos.js'; // natureza: plantas das enseadas do pesqueiro
const opcao = n => { try { return new URLSearchParams(location.search + '&' + location.hash.slice(1)).get(n); } catch (e) { return null; } };
const pedido = () => { if (typeof globalThis.LAGO === 'string') return globalThis.LAGO; try { return new URLSearchParams(location.search + '&' + location.hash.slice(1)).get('lago') || 'pesqueiro'; } catch (e) { return 'pesqueiro'; } };
export const LAGO = globalThis.LAGO = pedido() === 'represa' ? 'represa' : 'pesqueiro', REPRESA = LAGO === 'represa';
// arquivos que só existem para o lago novo; o resto (ondas, detalhe do chão, pedras, folhas, sons) é o mesmo dos dois
const PROPRIO = /^(dados\/(longe(_i|_ceu|_ceu_i|_faixa)?|perto_(chao|grama|pier|arv2)|meio_\w+)\.json|img\/(meio_\w+|longe_(ceu|env|luz|beira|m\d+[ca]|c\d+c|faixa[ca]?)|estr_(sol|amb|masc)|perto_(ter1|ter2|lama|planks|planks_n|poles|poles_n|obj|obj_n|psol|pamb|ramos|grama|casca2))\.webp)$/;
/** endereço do arquivo no lago aberto */
export const arq = p => { if (!REPRESA || !PROPRIO.test(p)) return p; if (MEIO) p = p.replace(/longe(_i)?\.json/, 'meio_longe$1.json').replace('longe_faixa', 'meio_faixa'); return 'lagos/represa/' + p; };

// ---------- medidas da represa (metros; x direita, z negativo para a água) ----------
/** piso do trapiche: tábuas por onde se anda [x0, x1, z0, z1]. O primeiro é a passarela, o segundo a ponta */
export const DEQUES = [[.15, 1.65, -1.8, 2.05], [-1.12, 2.92, -3.9, -1.7]], DECK_R = .52;
/** barranco firme com água funda logo na frente: lugar bom para fincar o suporte de vara (rumo 0 = virado para a água) */
export const SUPORTE = { x: 7.3, z: 2.2, rumo: 0 };
/** cerca do fundo [x da esquerda, x da direita, z do fundo, x da porteira]; quem anda para a 44 cm dela */
export const CERCA = [-16.64, 17.84, 14.35, .42], AREA = [CERCA[0] + .44, CERCA[1] - .44, CERCA[2] - .44];
/** lugares de sentar: banquinho dobrável na ponta do trapiche e banco de tábua no barranco, do lado do suporte de vara */
export const ASSENTOS = [{ x: 2.30, z: -2.55, rumo: 0, altura: .44, tipo: 'banqueta' }, { x: 8.55, z: 3.16, rumo: 0, altura: .44, tipo: 'banco', vara: [7.3, .9, 2.2] }, { x: 9.25, z: 3.13, rumo: 0, altura: .44, tipo: 'banco' }];
/** o que não se atravessa [x, z, raio, altura do topo]: estacas, barco, isopor, banco. Troncos e moitas entram sozinhos (perto.js) */
export const OBST = [[-1.19, -3.65, .12, 1.07], [2.99, -3.65, .12, 1.07],
  [-5.98, -2.51, 0.62, 0.62], [-5.83, -1.93, 0.62, 0.62], [-5.67, -1.35, 0.62, 0.62], [-5.52, -0.77, 0.62, 0.62], [-5.36, -0.19, 0.62, 0.62], [-5.21, 0.39, 0.62, 0.62], [-5.05, 0.97, 0.62, 0.62], [-4.91, 1.5, 0.62, 0.62], [2.30, -2.55, .27, .96], [-.62, -3.42, .27, .82], [8.40, 3.14, .27, 1.12], [8.90, 3.15, .27, 1.12], [9.42, 3.16, .27, 1.12]];
/** coisas finas, só para quem anda (raio negativo = passa rente ao ombro): estaca e corda do barco */
export const MIUDOS = [[-3.83, 2.88, -.06], [-4.1, 2.6, -.1], [-4.35, 2.3, -.1], [-4.6, 2.0, -.1]];
/** capim que sai: ['c', x, z, raio] = nada; ['g', x, z, raio] = pisado */
export const CAPIM_FORA = [...[['c', -5.98, -2.51, 0.66], ['c', -5.83, -1.93, 0.66], ['c', -5.67, -1.35, 0.66], ['c', -5.52, -0.77, 0.66], ['c', -5.36, -0.19, 0.66], ['c', -5.21, 0.39, 0.66], ['c', -5.05, 0.97, 0.66], ['c', -4.91, 1.5, 0.66]], ['c', -3.83, 2.88, .07], ['c', 8.40, 3.14, .17], ['c', 9.42, 3.16, .17], ['g', 8.9, 2.75, .95], ['g', 7.3, 2.9, .7], ['c', 7.3, 2.2, .06]];
/** beira: árvores que largam folha [x, z, raio, quanto], tocos [x, distância da água, tamanho, giro, enterrado], raiz perto de x, taboa [x, rx, rz, quantas, distância], pouso de garça (x) e de bem-te-vi (ponta de tronco seco) */
export const BEIRA = { folhas: [[-10.4, 7.2, 3.2, .8], [10.9, 8.6, 3.4, .9], [-13.6, 4.9, 3, .8], [-8.2, 12.2, 3, .7], [-15.2, 10.8, 2.8, .6], [-12.2, 2.6, 1.3, .4]],
  tocos: [[-12.4, 1.2, .8, 1.2, .1], [12.2, .9, .72, 4.1, .12], [-18.9, -.1, .9, 2.6, .3]], raiz: -12.4,
  taboa: [[-3.0, .8, .45, 22, -.7], [4.9, .9, .45, 24, -.6], [-20.4, 2.6, .9, 62], [-14.7, 1.1, .5, 20], [13.7, 1.3, .6, 30], [20.6, 2.4, .9, 60], [-9.6, .7, .4, 9]], garca: [-27, -18.2, 23, 34], pouso: PONTAS };
// ---------- água navegável (caiaque) ----------
/** caixa da água por onde o caiaque anda; null = só se pesca do trapiche e do barranco */
export const NAVEGA = opcao('semcaiaque') !== null ? null : REPRESA ? { x0: -165, x1: 135, z0: -185, z1: -2 } : { x0: -44, x1: 48, z0: -61, z1: 2 };
/** água navegável da represa: aí entram as margens de verdade (meio_represa.js) e o fundo longe do braço inteiro */
export const MEIO = REPRESA ? { x0: -165, x1: 135, z0: -185, z1: -2 } : null;
/** metros de água embaixo do ponto (negativo = terra) */
const PF = .4, FX0 = -168, FZ0 = -190, FN = 767, FM = 486, malhaF = REPRESA ? new Float32Array(FN * FM).fill(NaN) : null, noNo = (i, k) => { const n = k * FN + i, v = malhaF[n]; return v === v ? v : malhaF[n] = -altura(FX0 + i * PF, FZ0 + k * PF); }; // a conta do chão é cara para refazer a cada quadro: guarda numa grade de 40 cm, feita só por onde o barco passa
export const fundo = REPRESA ? (x, z) => { const u = (x - FX0) / PF, w = (z - FZ0) / PF, i = Math.floor(u), k = Math.floor(w); if (!(i >= 0 && k >= 0 && i < FN - 1 && k < FM - 1)) return -altura(x, z); const f = u - i, g = w - k; return (noNo(i, k) * (1 - f) + noNo(i + 1, k) * f) * (1 - g) + (noNo(i, k + 1) * (1 - f) + noNo(i + 1, k + 1) * f) * g; } : (x, z) => -altCasa(x, z) - .45;
/** tudo que bate no casco [x, z, raio]: troncos em pé e caídos, estacas do trapiche */
export const tocos = REPRESA ? [...TOCOS, [.06, -1.4, .10], [1.74, -1.4, .10], [-1, -1.95, .10], [2.8, -1.95, .10], [.9, -3.65, .10], [-1.19, -3.65, .12], [2.99, -3.65, .12]] : [[-.08, -1.88, .12], [1.88, -1.88, .12], [-.08, -4.77, .125], [1.89, -4.77, .12], [-.085, -7.66, .12], [1.89, -7.67, .125], [1.88, -8.05, .105], [-.08, -8.07, .095], [1.52, -8.93, .16], [.24, -8.93, .14], [9.5, -14, .14], [-8.5, -17, .16], [-2.9, -2.3, 1.05], [4.9, -3.0, 1.1]];
if (!REPRESA && opcao('semenseadas') === null) tocos.push(...BATE); // natureza: o casco desvia das folhas e do galho
/** cantos onde o peixe da represa costuma ficar, no formato de js/recantos.js: os troncos da pauleira e a taboa da beira */
export const RECANTOS_R = !REPRESA ? null : [...TOCOS.map(([x, z, r]) => ({ x, z, raio: r + .5, tipo: 'galhada' })), ...BEIRA.taboa.map(([x, rx, , , d]) => { let z = 6; while (z > -40 && margem(x, z) > (d || -.3)) z -= .1; return { x, z, raio: Math.min(rx, 1.2), tipo: 'taboa' }; })];
/** o que faz marola miúda e sombra de contato na água perto do trapiche */
export const PAUS_R = !REPRESA ? [] : tocos.filter(t => t[1] < -1. && Math.hypot(t[0] - .9, t[1] + 6) < 34).sort((a, b) => Math.hypot(a[0] - .9, a[1] + 6) - Math.hypot(b[0] - .9, b[1] + 6)).slice(0, 32);
/** onde o caiaque fica encostado: do lado esquerdo da ponta do trapiche, de proa para a água aberta */
export const EMBARQUE = REPRESA ? { x: -1.85, z: -2.55, rumo: 0 } : { x: -.82, z: -6.0, rumo: 0 };
/** pesqueiros da represa: lugares com cara própria. peixes: quanto cada espécie aparece a mais (1 = igual ao resto do lago) */
export const PONTOS = !REPRESA ? [] : [
  { nome: 'Pauleira', x: -34, z: -92, r: 26, peixes: { tilapia: 1.8, piau: 1.5, dourado: 1.3, pacu: 1.2 } },
  { nome: 'Boca do córrego', x: -108, z: -44, r: 18, peixes: { tilapia: 1.6, piau: 1.8, matrinxa: 2.2, carpa: 1.5 } },
  { nome: 'Barranco fundo', x: 59, z: -45, r: 16, peixes: { pintado: 2.4, dourado: 1.8, pacu: 1.4, pirarucu: 1.6 } },
  { nome: 'Canal aberto', x: 24, z: -128, r: 34, peixes: { pintado: 1.7, dourado: 1.6, tambaqui: 1.5, tambacu: 1.5, tilapia: .5 } },
  { nome: 'Ilha', x: -74, z: -150, r: 15, peixes: { carpa: 1.8, tilapia: 1.4, pacu: 1.6, tambaqui: 1.3 } },
];
/** rumo do poente em graus, do eixo -z para +x (frente do tempo): na represa o sol se põe na frente, à direita */
export const OESTE = REPRESA ? 35 : 0;
// tempos da represa: manhã de sol baixo, vindo da esquerda, por trás da mata; no fim de tarde o sol desce na frente, à direita
const D = [-.923, .346, -.168];
const TEMPO_R = {
  sol: { d: D, s: [1.41, 1.06, .71], fc: [.42, .49, .59], fd: .0009, ar: .0023, nc: [.62, .66, .70], nu: .35, pi: [.060, .052, .038] },
  tarde: { d: [.55, .26, -.794], gi: -.3178, ar: .0016, fd: .0008, fc: [.42, .47, .58] },
  nevoa: { d: D, ar: .0036, fd: .0042, nh: 2.2 },
  chuva: { d: D, ar: .0030, fd: .0036 },
};
/** troca só o que muda na represa; no pesqueiro a tabela sai como entrou */
export const ajustaTempo = T => { if (REPRESA) { for (const k in TEMPO_R) Object.assign(T[k], TEMPO_R[k]); for (const k in T) if (T[k].tv) { T[k].tv = AGUA.cor.map(v => v * (T[k].c ? 1.5 : T[k].n ? 1.3 : 1)); T[k].tu = AGUA.turva; } } return T; };
/** cor da água (e quanto ela turva por metro): a da represa é mais limpa e puxa para o verde-garrafa */
export const AGUA = REPRESA ? { cor: [.024, .030, .016], turva: 1.6 } : { cor: [.112, .124, .050], turva: 2.2 };
