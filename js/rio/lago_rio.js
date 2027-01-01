// O rio no formato de js/lago.js: o jogo (pescador, caiaque, pescaria) pergunta tudo aqui. Água para -z; a praia do acampamento é a origem. O terreno já tem de estar carregado e alinhado (jogo_rio.js faz isso antes).
import * as T from './terreno_rio.js';
import { RIO_JOGO } from './qual_rio.js';
export const LAGO = globalThis.LAGO = RIO_JOGO.id, REPRESA = false, RIO = true;
export const arq = p => /^(dados\/(mata|mata_i|chao|cabana|arvores|obra_leve)\.json|img\/(estr_(sol|amb|masc)|longe_beira|cabana_\w+|obra_\w+)\.webp)$/.test(p) ? 'lagocasa/' + p : p;
export const REG = { x0: -68, z0: -84, w: 136, h: 108 };
export const luzUV = n => `vec2 ${n}(vec2 xz){return vec2(.5);}`, LUZXZ = ['0.', '0.'];
/* sem trapiche: dois tablados de mentira, longe do mapa, porque a conta da linha espera achar dois */ const LG = 9000; export const DEQUES = [[LG, LG + 1.5, LG, LG + 3], [LG - 1, LG + 3, LG - 2, LG]], DECK_R = .52, SUPORTE = { x: 3.2, z: .9, rumo: 0 }, CERCA = [-60, 60, 40, 0], AREA = [-60, 60, 40];
export const ASSENTOS = [], CADEIRAS = [], LAMPIOES = [], TRONCOS = [], OBST = [], MIUDOS = [], CAPIM_FORA = [];
export const BEIRA = { folhas: [], tocos: [], raiz: 0, taboa: [], garca: [], pouso: [] };
const E = T.CAB.eixo, X = E.map(p => p[0]), Z = E.map(p => p[1]);
export const NAVEGA = { x0: Math.min(...X) - 90, x1: Math.max(...X) + 90, z0: Math.min(...Z) - 90, z1: Math.max(...Z) + 90 };
export const MEIO = { ...NAVEGA, livre: 1 };
export const fundo = (x, z) => -T.altura(x, z);
export const tocos = [], RECANTOS_R = null, PAUS_R = [], EMBARQUE = { x: -4.6, z: (() => { let z = 0; while (z > -14 && fundo(-4.6, z) < .175) z -= .05; return z; })(), rumo: .9 /* na praia rasa o caiaque espera onde já boia; ele vai com a água na canela */ }, PONTOS = [], OESTE = 0, CABANA = null;
export const ajustaTempo = T => T, AGUA = { cor: RIO_JOGO.agua, turva: RIO_JOGO.turva };
