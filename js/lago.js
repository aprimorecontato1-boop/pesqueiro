// Água por onde o caiaque anda no pesqueiro (lago de casa). Mesmo contrato do lago.js da represa. (dono: caiaque)
import { altura } from './terreno.js';
import { BATE } from './recantos.js'; // natureza: plantas das enseadas
const op = new URLSearchParams(location.search + '&' + location.hash.slice(1));
/** caixa da água navegável; #semcaiaque no endereço tira o caiaque (null = nada dele é baixado) */
export const NAVEGA = op.has('semcaiaque') ? null : { x0: -44, x1: 48, z0: -61, z1: 2 };
/** metros de água para o casco: descontados 45 cm, porque na beira rasa ficam a taboa, o aguapé e as pedras */
export const fundo = (x, z) => -altura(x, z) - .45;
/** o que bate no casco [x, z, raio]: estacas do píer, tocos da água e as duas touceiras de taboa ao lado do píer */
export const tocos = [[-.08, -1.88, .12], [1.88, -1.88, .12], [-.08, -4.77, .125], [1.89, -4.77, .12], [-.085, -7.66, .12], [1.89, -7.67, .125], [1.88, -8.05, .105], [-.08, -8.07, .095], [1.52, -8.93, .16], [.24, -8.93, .14], [9.5, -14, .14], [-8.5, -17, .16], [-2.9, -2.3, 1.05], [4.9, -3.0, 1.1]];
if (!op.has('semenseadas')) tocos.push(...BATE); // natureza: o casco desvia das folhas e do galho
/** onde ele fica amarrado: do lado esquerdo do píer, no meio de duas estacas (a cadeira fica do lado direito) */
export const EMBARQUE = { x: -.82, z: -6.0, rumo: 0 };
export const PONTOS = [];
