// Qual lago está aberto e as medidas de cada um. É o primeiro arquivo do jogo a decidir isso: todos os outros perguntam aqui.
// Quem abre o jogo escolhe com globalThis.LAGO = 'pesqueiro' | 'represa' antes de carregar os módulos (ou #lago=represa no endereço). Sem escolha, é o 'pesqueiro' (chave antiga guardada no aparelho do jogador): hoje, o Lago da cabana.
import { altura, margem } from './terreno_represa.js';
import { altura as altCasa, CASA, daCasa } from './terreno_casa.js';
// paredes, guarda-corpo, esteios e caminhonete da cabana como rodinhas em fila [x, z, raio], no lugar em que estão no desenho
const fila = (u0, v0, u1, v1, r, p = r * 1.5) => { const n = Math.ceil(Math.hypot(u1 - u0, v1 - v0) / p); return Array.from({ length: n + 1 }, (_, i) => [...daCasa(u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n), r]); };
const CASA_FINA = [...fila(-2.6, -2.15, 1.9, -2.15, .15), ...fila(-2.6, -5.85, 1.9, -5.85, .15), ...fila(-2.6, -2.15, -2.6, -5.85, .15), ...fila(1.9, -2.15, 1.9, -5.85, .15), ...fila(-2.75, -.19, -1.95, -.19, .06), ...fila(-.73, -.19, 2.05, -.19, .06), ...fila(-2.75, -.19, -2.75, -2, .06), ...fila(2.05, -.19, 2.05, -2, .06), ...fila(4.45, -2.0, 4.45, 1.25, .82, .6), ...[[2.9, 2.03], [6.16, 2.03], [2.9, -2.58], [6.16, -2.58]].map(([u, v]) => [...daCasa(u, v), .1])];
import { TOCOS, PONTAS } from './tocos_represa.js';
import { BATE, FRENTE } from './recantos.js'; // natureza: plantas dos recantos do lago da cabana
const opcao = n => { try { return new URLSearchParams(location.search + '&' + location.hash.slice(1)).get(n); } catch (e) { return null; } };
const pedido = () => { if (typeof globalThis.LAGO === 'string') return globalThis.LAGO; try { return new URLSearchParams(location.search + '&' + location.hash.slice(1)).get('lago') || 'pesqueiro'; } catch (e) { return 'pesqueiro'; } };
export const LAGO = globalThis.LAGO = pedido() === 'represa' ? 'represa' : 'pesqueiro', REPRESA = LAGO === 'represa';
// arquivos que só existem para o lago novo; o resto (ondas, detalhe do chão, pedras, folhas, sons) é o mesmo dos dois
const PROPRIO = /^(dados\/(longe(_i|_ceu|_ceu_i|_faixa)?|perto_(chao|grama|pier|arv2)|meio_\w+)\.json|img\/(meio_\w+|longe_(ceu|env|luz|beira|m\d+[ca]|c\d+c|faixa[ca]?)|estr_(sol|amb|masc)|perto_(ter1|ter2|lama|planks|planks_n|poles|poles_n|obj|obj_n|psol|pamb|ramos|grama|casca2))\.webp)$/;
// o lago da cabana tem trapiche (js/trapiche_casa.js), luz, máscaras e mata próprias
const DA_CASA = /^(dados\/(mata|mata_i|chao|cabana|arvores|obra_leve)\.json|img\/(estr_(sol|amb|masc)|longe_beira|cabana_\w+|obra_\w+)\.webp)$/;
/** endereço do arquivo no lago aberto */
export const arq = p => { if (!REPRESA) return DA_CASA.test(p) ? 'lagocasa/' + p : p; /* pasta fora de lagos/: o que está lá só baixa para quem pede a represa */ if (!PROPRIO.test(p)) return p; if (MEIO) p = p.replace(/longe(_i)?\.json/, 'meio_longe$1.json').replace('longe_faixa', 'meio_faixa'); return 'lagos/represa/' + p; };
/** pedaço do mundo que tem luz calculada (imagens tSol e tAmb): canto e tamanho em metros */
export const REG = REPRESA ? { x0: -24, z0: -9, w: 48, h: 25 } : { x0: -68, z0: -84, w: 136, h: 108 };
const f1 = v => v.toFixed(1);
/** a mesma conta para os desenhos: do ponto do mundo para a imagem de luz, com o nome que cada arquivo usa. Na represa a borda do fundo é espelhada */
export const luzUV = n => `vec2 ${n}(vec2 xz){${REPRESA ? 'float z=xz.y>15.3?30.6-xz.y:xz.y;return vec2((xz.x+24.)/48.,(z+9.)/25.);' : `return vec2((xz.x+${f1(-REG.x0)})/${f1(REG.w)},(xz.y+${f1(-REG.z0)})/${f1(REG.h)});`}}`;
/** da imagem de luz para o mundo: x e z a partir de u */
export const LUZXZ = [`(u.x*${f1(REG.w)}${REG.x0 < 0 ? '-' : '+'}${f1(Math.abs(REG.x0))})`, `(u.y*${f1(REG.h)}-${f1(-REG.z0)})`];

// ---------- medidas do trapiche (o mesmo nos dois lagos) e da represa (metros; x direita, z negativo para a água) ----------
/** piso do trapiche: tábuas por onde se anda [x0, x1, z0, z1]. O primeiro é a passarela, o segundo a ponta */
export const DEQUES = [[.15, 1.65, -1.8, 2.05], [-1.12, 2.92, -3.9, -1.7]], DECK_R = .52;
/** barranco firme com água funda logo na frente: lugar bom para fincar o suporte de vara (rumo 0 = virado para a água) */
export const SUPORTE = { x: 7.3, z: 2.2, rumo: 0 };
/** cerca do fundo [x da esquerda, x da direita, z do fundo, x da porteira]; quem anda para a 44 cm dela */
export const CERCA = [-16.64, 17.84, 14.35, .42], AREA = [CERCA[0] + .44, CERCA[1] - .44, CERCA[2] - .44];
/** lugares de sentar. Represa: banquinho dobrável na ponta do trapiche e banco de tábua no barranco, do lado do suporte de vara. Cabana: dois bancos de tronco serrado (js/trapiche_casa.js), um na ponta do trapiche e outro na beira */
export const ASSENTOS = !REPRESA ? [{ x: 2.32, z: -2.62, rumo: 0, altura: .44, tipo: 'banco', largo: .98 }, { x: 5.35, z: 2.25, rumo: .06, altura: .44, tipo: 'banco', largo: 1.35 }, { x: 10.2, z: .75, rumo: -.30, altura: .44, tipo: 'banco', largo: 1.5, tora: 1 }] : [{ x: 2.30, z: -2.55, rumo: 0, altura: .44, tipo: 'banqueta' }, ...[{ x: 8.55, z: 3.16, rumo: 0, altura: .44, tipo: 'banco', vara: [7.3, .9, 2.2] }, { x: 9.25, z: 3.13, rumo: 0, altura: .44, tipo: 'banco' }]];
/** a cadeira de madeira mora na varanda, virada para a água; ele pode levar para onde quiser, como antes. No barranco fica a tora com o guarda-varas (tora: 1, acima) */
export const CADEIRAS = REPRESA ? [] : [(([x, z]) => ({ x, z, y: CASA.y + .46, rumo: -CASA.giro - .25, altura: .447, tipo: 'cadeira' }))(daCasa(1.35, -1.25))];
/** lampiões [onde fica a chama]: em cima da estaca alta da ponta do trapiche e pendurado na travessa da varanda (js/trapiche_casa.js; a luz deles: js/noite.js) */
const LV = [-.86, 2.03, -.25];
export const LAMPIOES = REPRESA ? [] : [{ x: 2.99, y: 1.215, z: -3.65 }, (([x, z]) => ({ x, y: CASA.y + LV[1], z }))(daCasa(LV[0], LV[2]))];
/** troncos caídos na beira, meio na terra, meio na água: [x, z do pé, x, z da ponta, raio] */
export const TRONCOS = REPRESA ? [] : [[-8.1, 2.75, -11.3, -.75, .21], [25.5, -1.6, 29.0, -5.0, .19], [4.7, -59.9, 3.8, -55.8, .23]];
/** o que não se atravessa [x, z, raio, altura do topo]: estacas, barco, isopor, banco. Troncos e moitas entram sozinhos (perto.js) */
const BARCO = REPRESA ? [[-5.98, -2.51, 0.62, 0.62], [-5.83, -1.93, 0.62, 0.62], [-5.67, -1.35, 0.62, 0.62], [-5.52, -0.77, 0.62, 0.62], [-5.36, -0.19, 0.62, 0.62], [-5.21, 0.39, 0.62, 0.62], [-5.05, 0.97, 0.62, 0.62], [-4.91, 1.5, 0.62, 0.62]] : [];
export const OBST = [[-1.19, -3.65, .12, 1.07], [2.99, -3.65, .12, 1.07], ...BARCO, ...REPRESA ? [[2.30, -2.55, .27, .96], [-.62, -3.42, .27, .82]] : ASSENTOS.flatMap(a => [-.5, 0, .5].map(k => [a.x + Math.cos(a.rumo) * k * (a.largo - .34), a.z + Math.sin(a.rumo) * k * (a.largo - .34), a.tora ? .21 : .17, a.x < 3 ? .96 : 1.12])), ...REPRESA ? [[8.40, 3.14, .27, 1.12], [8.90, 3.15, .27, 1.12], [9.42, 3.16, .27, 1.12]] : [], ...REPRESA ? [] : [[-1.5, -3.1], [.8, -3.1], [-1.5, -4.9], [.8, -4.9]].map(([u, v]) => [...daCasa(u, v), 1.05, 4.6]), ...REPRESA ? [] : [-1.3, 0, 1].map(v => [...daCasa(4.45, v - .3), .7, 2.3]), ...TRONCOS.flatMap(([x, z, a, b, r]) => [.02, .13, .24, .35].map(k => [x + (a - x) * k, z + (b - z) * k, r + .02, .8]))];
/** coisas finas, só para quem anda (raio negativo = passa rente ao ombro): estaca e corda do barco */
export const MIUDOS = !REPRESA ? [...CASA_FINA, [8.68, 1.07, .05], [9.20, .91, .05]] : [[-3.83, 2.88, -.06], [-4.1, 2.6, -.1], [-4.35, 2.3, -.1], [-4.6, 2.0, -.1]];
/** capim que sai: ['c', x, z, raio] = nada; ['g', x, z, raio] = pisado */
export const CAPIM_FORA = [...!REPRESA ? [] : [['c', -5.98, -2.51, 0.66], ['c', -5.83, -1.93, 0.66], ['c', -5.67, -1.35, 0.66], ['c', -5.52, -0.77, 0.66], ['c', -5.36, -0.19, 0.66], ['c', -5.21, 0.39, 0.66], ['c', -5.05, 0.97, 0.66], ['c', -4.91, 1.5, 0.66]], ...REPRESA ? [['c', -3.83, 2.88, .07]] : [['g', 5.35, 2.0, 1.0], ['c', 4.95, 2.25, .2], ['c', 5.75, 2.27, .2], ['g', 10.05, .35, .9], ['c', 10.2, .75, .5]], ...REPRESA ? [['c', 8.40, 3.14, .17], ['c', 9.42, 3.16, .17], ['g', 8.9, 2.75, .95]] : [], ['g', 7.3, 2.9, .7], ['c', 7.3, 2.2, .06]];
/** beira: árvores que largam folha [x, z, raio, quanto], tocos [x, distância da água, tamanho, giro, enterrado], raiz perto de x, taboa [x, rx, rz, quantas, distância], pouso de garça (x) e de bem-te-vi (ponta de tronco seco) */
export const BEIRA = { folhas: [[-10.4, 7.2, 3.2, .8], [10.9, 8.6, 3.4, .9], [-13.6, 4.9, 3, .8], [-8.2, 12.2, 3, .7], [-15.2, 10.8, 2.8, .6], [-12.2, 2.6, 1.3, .4]],
  tocos: [[-12.4, 1.2, .8, 1.2, .1], [12.2, .9, .72, 4.1, .12], [-18.9, -.1, .9, 2.6, .3]], raiz: -12.4,
  taboa: [[-3.0, .8, .45, 22, -.7], [4.9, .9, .45, 24, -.6], [-20.4, 2.6, .9, 62], [-14.7, 1.1, .5, 20], [13.7, 1.3, .6, 30], [20.6, 2.4, .9, 60], [-9.6, .7, .4, 9]], garca: [-27, -18.2, 23, 34], pouso: PONTAS };
// ---------- água navegável (caiaque) ----------
/** caixa da água por onde o caiaque anda; null = só se pesca do trapiche e do barranco */
export const NAVEGA = opcao('semcaiaque') !== null ? null : REPRESA ? { x0: -165, x1: 135, z0: -185, z1: -2 } : { x0: -57, x1: 59, z0: -76, z1: 3 };
/** água navegável da represa: aí entram as margens de verdade (meio_represa.js) e o fundo longe do braço inteiro */
export const MEIO = REPRESA ? { x0: -165, x1: 135, z0: -185, z1: -2 } : null;
/** metros de água embaixo do ponto (negativo = terra) */
const PF = .4, FX0 = -168, FZ0 = -190, FN = 767, FM = 486, malhaF = REPRESA ? new Float32Array(FN * FM).fill(NaN) : null, noNo = (i, k) => { const n = k * FN + i, v = malhaF[n]; return v === v ? v : malhaF[n] = -altura(FX0 + i * PF, FZ0 + k * PF); }; // a conta do chão é cara para refazer a cada quadro: guarda numa grade de 40 cm, feita só por onde o barco passa
export const fundo = REPRESA ? (x, z) => { const u = (x - FX0) / PF, w = (z - FZ0) / PF, i = Math.floor(u), k = Math.floor(w); if (!(i >= 0 && k >= 0 && i < FN - 1 && k < FM - 1)) return -altura(x, z); const f = u - i, g = w - k; return (noNo(i, k) * (1 - f) + noNo(i + 1, k) * f) * (1 - g) + (noNo(i, k + 1) * (1 - f) + noNo(i + 1, k + 1) * f) * g; } : (x, z) => -altCasa(x, z);
/** tudo que bate no casco [x, z, raio]: troncos em pé e caídos, estacas do trapiche */
export const tocos = [...REPRESA ? TOCOS : [], [.06, -1.4, .10], [1.74, -1.4, .10], [-1, -1.95, .10], [2.8, -1.95, .10], [.9, -3.65, .10], [-1.19, -3.65, .12], [2.99, -3.65, .12]];
tocos.push(...TRONCOS.flatMap(([x, z, a, b, r]) => [.55, .75, .95].map(k => [x + (a - x) * k, z + (b - z) * k, r + .08])));
if (!REPRESA && opcao('semenseadas') === null) tocos.push(...BATE, ...FRENTE.map(v => [v[0], v[1], v[2] * .7])); // natureza: o casco desvia das folhas e do galho
/** cantos onde o peixe da represa costuma ficar, no formato de js/recantos.js: os troncos da pauleira e a taboa da beira */
export const RECANTOS_R = !REPRESA ? null : [...TOCOS.map(([x, z, r]) => ({ x, z, raio: r + .5, tipo: 'galhada' })), ...BEIRA.taboa.map(([x, rx, , , d]) => { let z = 6; while (z > -40 && margem(x, z) > (d || -.3)) z -= .1; return { x, z, raio: Math.min(rx, 1.2), tipo: 'taboa' }; })];
/** o que faz marola miúda e sombra de contato na água perto do trapiche */
export const PAUS_R = tocos.filter(t => t[1] < -1. && Math.hypot(t[0] - .9, t[1] + 6) < 34).sort((a, b) => Math.hypot(a[0] - .9, a[1] + 6) - Math.hypot(b[0] - .9, b[1] + 6)).slice(0, 32);
/** onde o caiaque fica encostado: do lado esquerdo da ponta do trapiche, de proa para a água aberta */
export const EMBARQUE = { x: -1.85, z: -2.55, rumo: 0 };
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
/** troca só o que muda na represa; no lago da cabana o sol da névoa e da chuva fica ligado, com a sombra desenhada na hora (não há sombra calculada antes) */
export const ajustaTempo = T => { if (REPRESA) { for (const k in TEMPO_R) Object.assign(T[k], TEMPO_R[k]); for (const k in T) if (T[k].tv) { T[k].tv = AGUA.cor.map(v => v * (T[k].c ? 1.5 : T[k].n ? 1.3 : 1)); T[k].tu = AGUA.turva; } } else { for (const k in T) if (!T[k].gi) T[k].gi = -.0001; for (const k of ['sol', 'tarde']) { const q = k === 'sol' ? .86 : .95; T[k].am = T[k].am.map(v => v * q); T[k].s = T[k].s.map(v => v * 1.06); } /* sombra mais funda */ } return T; };
/** cor da água (e quanto ela turva por metro): a da represa é mais limpa e puxa para o verde-garrafa */
export const AGUA = REPRESA ? { cor: [.024, .030, .016], turva: 1.6 } : { cor: [.112, .124, .050], turva: 2.2 };

// ---------- a cabana ----------
/** medidas da casa por fora (metros, no sentido de quem olha a varanda): paredes, varanda, telheiro, piso e onde se pisa */
export const CABANA = REPRESA ? null : { ...CASA, x0: -2.75, x1: 2.05, z0: -6, z1: -2, v0: -2.87, v1: 2.17, vf: -.15, piso: .46, escada: [-1.92, -.76], garagem: [2.78, 6.28, -2.7, 2.15], chamine: [.95, 5.73, -4.75], lampada: LV, daCasa };
