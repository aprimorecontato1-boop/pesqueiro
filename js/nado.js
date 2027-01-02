// Física do corpo do peixe: ritmo da cauda, onda do corpo, peso fora da água, debate em rajadas e salto sem força de fora. (frente peixefis)
// Só conta: não desenha, não decide a briga. Unidade s = fração do comprimento padrão (0 focinho, 1 base da cauda); C = esse comprimento em metros; TL = comprimento total.
// De onde vêm os números: cauda varre perto de 0,2 do comprimento em quase todo peixe (Sánchez-Rodríguez 2023; Saadat 2017); Strouhal (batida x varrida / velocidade) entre 0,2 e 0,4 (Triantafyllou 1993; Taylor 2003);
// onda do corpo perto de um comprimento (Videler e Hess 1984) e mais curta em quem ondula inteiro; peixe grande bate mais devagar, perto de 1/comprimento. Debate na rede: uma batida a cada 0,2 a 0,3 s, 3 s parado entre rajadas (vídeo real 2yTc, jc/video).
import { NE, DS } from './espinha.js';
const PI = Math.PI, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, R = Math.random, G9 = 9.81;
/* varre: varrida da cauda em cruzeiro (p-p / TL); onda: comprimento da onda / C; s0, ex: de onde o corpo começa a ondular e quanto cresce até a cauda; cab: balanço do focinho; St; peit: quanto rema com a peitoral parado;
   plana: fração do tempo planando em paz; mole: 1 = corpo comum, mais = cede mais fora da água; deb: força do debate */
const P0 = { varre: .19, onda: 1.05, s0: .25, ex: 1.45, cab: .010, St: .29, peit: .6, plana: .35, mole: 1, reto: 1, deb: 1 };
export const JEITO = {
  tambaqui: { varre: .175, onda: 1.25, s0: .34, ex: 1.7, cab: .007, St: .30, peit: 1, plana: .42, mole: .22, reto: .2, deb: .85 }, // corpo alto: só o terço de trás trabalha, rema com a peitoral
  tambacu: { varre: .18, onda: 1.2, s0: .33, ex: 1.65, cab: .007, St: .30, peit: .95, plana: .4, mole: .22, reto: .2, deb: .9 },
  pacu: { varre: .175, onda: 1.22, s0: .35, ex: 1.7, cab: .007, St: .30, peit: 1.1, plana: .42, mole: .22, reto: .2, deb: 1 },
  dourado: { varre: .20, onda: 1.0, s0: .22, ex: 1.45, cab: .012, St: .27, peit: .3, plana: .25, deb: 1.2 }, // corredor
  matrinxa: { varre: .20, onda: 1.0, s0: .22, ex: 1.45, cab: .012, St: .27, peit: .35, plana: .28, deb: 1.25 },
  pirarucu: { varre: .21, onda: .90, s0: .06, ex: 1.25, cab: .018, St: .31, peit: .45, plana: .2, mole: 1.25, deb: .9 }, // ondula o corpo inteiro
  trairao: { varre: .20, onda: .96, s0: .28, ex: 1.35, cab: .012, St: .29, peit: .6, plana: .25, mole: .95, deb: 1.05 },
  tilapia: { varre: .185, onda: 1.12, s0: .32, ex: 1.6, cab: .008, St: .30, peit: 1.1, plana: .4, mole: .8, deb: 1.1 },
  piau: { varre: .195, onda: 1.02, s0: .25, ex: 1.5, St: .28, peit: .5, plana: .35, deb: 1.15 },
  carpa: { varre: .18, onda: 1.05, s0: .24, ex: 1.4, cab: .012, St: .31, peit: .8, plana: .45, mole: .95, deb: .8 },
  capim: { varre: .19, onda: 1.0, s0: .22, ex: 1.4, St: .29, peit: .5, plana: .35 }, cabecuda: { varre: .18, onda: 1.05, s0: .32, ex: 1.5, peit: .7, plana: .4, deb: .9 },
  pirarara: { varre: .19, onda: .95, s0: .26, ex: 1.35, cab: .012, St: .32, peit: .5, plana: .3, mole: 1.15, deb: .8 }, salmao: { varre: .20, onda: .98, s0: .22, ex: 1.4, cab: .011, St: .28, peit: .3, plana: .25, deb: 1.1 }, truta: { varre: .20, onda: 1.0, s0: .22, ex: 1.4, cab: .012, St: .28, peit: .3, plana: .2, deb: 1.2 }, esturjao: { varre: .205, onda: .86, s0: .24, ex: 1.25, cab: .010, St: .29, peit: .3, plana: .45, mole: .5, deb: .8 }, bass: { varre: .205, onda: 1.02, s0: .26, ex: 1.4, cab: .012, St: .29, peit: .6, plana: .25, deb: 1.1 }, crappie: { varre: .19, onda: 1.05, s0: .28, ex: 1.45, cab: .011, St: .29, peit: .6, plana: .2, deb: 1.0 }, amia: { varre: .205, onda: .88, s0: .24, ex: 1.3, cab: .012, St: .30, peit: .5, plana: .3, mole: .9, deb: 1.0 }, taimen: { varre: .20, onda: .92, s0: .26, ex: 1.35, cab: .011, St: .29, peit: .5, plana: .3, deb: 1.0 }, lenok: { varre: .20, onda: .98, s0: .27, ex: 1.4, cab: .012, St: .29, peit: .55, plana: .25, deb: 1.0 }, timalo: { varre: .195, onda: 1.02, s0: .28, ex: 1.45, cab: .011, St: .29, peit: .6, plana: .3, deb: 1.0 }, tigre: { varre: .20, onda: 1.02, s0: .24, ex: 1.45, cab: .012, St: .28, peit: .3, plana: .25, deb: 1.2 }, vundu: { varre: .205, onda: .86, s0: .26, ex: 1.25, cab: .009, St: .31, peit: .5, plana: .3, mole: 1.15, deb: .8 }, africano: { varre: .21, onda: .82, s0: .25, ex: 1.2, cab: .010, St: .31, peit: .5, plana: .3, mole: 1.1, deb: .8 }, perca: { varre: .205, onda: .96, s0: .26, ex: 1.4, cab: .010, St: .29, peit: .55, plana: .25, deb: 1.0 }, marlim: { varre: .17, onda: 1.1, s0: .32, ex: 1.7, cab: .006, St: .27, peit: .2, plana: .35, deb: 1.3 }, listrado: { varre: .175, onda: 1.1, s0: .32, ex: 1.7, cab: .006, St: .27, peit: .2, plana: .35, deb: 1.3 }, mahi: { varre: .20, onda: 1.0, s0: .22, ex: 1.35, cab: .012, St: .27, peit: .3, plana: .25, deb: 1.2 }, galo: { varre: .18, onda: 1.1, s0: .30, ex: 1.6, cab: .008, St: .27, peit: .25, plana: .25, deb: 1.2 }, siluro: { varre: .215, onda: .80, s0: .22, ex: 1.15, cab: .010, St: .31, peit: .5, plana: .3, mole: 1.2, deb: .8 }, piraiba: { varre: .20, onda: .90, s0: .28, ex: 1.35, cab: .009, St: .30, peit: .5, plana: .35, mole: 1.05, deb: .8 }, jau: { varre: .195, onda: .93, s0: .30, ex: 1.35, cab: .011, St: .32, peit: .5, plana: .3, mole: 1.15, deb: .8 }, pintado: { varre: .205, onda: .88, s0: .24, ex: 1.25, cab: .012, St: .30, peit: .4, plana: .3, mole: 1.15 },
};
export const jeito = e => ({ ...P0, ...JEITO[e] });
/** maior batida (Hz) que o músculo dá neste tamanho (estimativa); 9 é o teto que ainda se lê a 30 quadros por segundo */
export const batidaMax = TL => Math.min(9, 5.6 * Math.pow(TL, -.72));
/** batida e tamanho da varrida para nadar a v m/s sem patinar. o = { f, a }; a = 1 é a varrida de cruzeiro da espécie */
export function ritmo(J, TL, v, o) {
  const b = v / TL, fm = batidaMax(TL); let a = cl(.62 + .22 * b, .62, 1.18), f = J.St * v / (J.varre * a * TL); if (f > fm) { a = Math.min(1.45, a * Math.pow(f / fm, .8)); f = fm; } o.a = a; o.f = f; return o; }
/** ângulo de cada vértebra para a onda que desce o corpo, na medida da varrida da espécie. comp = ponta da cauda em C */
export function criarOnda(J, comp = 1.18) {
  const w = 2 * PI / J.onda, A = new Float64Array(NE), D = new Float64Array(NE), q = J.varre * comp * .53 / Math.pow(comp - J.s0, J.ex); for (let i = 0; i < NE; i++) { const s = i * DS, k = Math.max(0, s - J.s0), h = Math.max(0, .24 - s); A[i] = J.cab * (.4 + 10 * h * h) + q * Math.pow(k, J.ex); D[i] = -J.cab * 20 * h + (k > 0 ? q * J.ex * Math.pow(k, J.ex - 1) : 0); }
  return (i, fase) => { const g = w * i * DS - fase; return D[i] * Math.sin(g) + A[i] * w * Math.cos(g); }; }
/** O corpo como viga: apoiado em a e b, cada vértebra cede com o próprio peso. peso = fração da massa por vértebra; alt, larg = altura e largura em metros.
    ang[i] = quanto cada vértebra inclina (focinho para cima = +) para a gravidade puxar g vezes, deitado (0 em pé .. 1 de lado) */
export function criarViga({ J, C, kg, peso, alt, larg }) {
  const M = new Float64Array(NE), K = new Float64Array(NE), dx = DS * C, E1 = 4e3 / J.mole, E2 = 2.2e3 / J.mole; // carne viva solta: rígida de pé, bem mais mole de lado (valores acertados a olho, sem medida publicada)
  return (a, b, g, deitado, duro, ang) => { const na = a / DS, nb = b / DS;
    const cant = (n, dir) => { let m = 0; for (let j = 0; j < NE; j++) { const d = dir > 0 ? n - j : j - n; if (d > 0) m += peso[j] * d; } return m * dx * kg * G9; }, mA = cant(na, 1), mB = cant(nb, -1);
    for (let i = 0; i < NE; i++) { if (i <= na) M[i] = cant(i, 1); else if (i >= nb) M[i] = cant(i, -1); else { const u = (i - na) / (nb - na), l = nb - na; let s = 0; for (let j = Math.ceil(na); j <= nb; j++) { const p = peso[j] * kg * G9 * dx, q = j - na; s += i < j ? p * (l - q) / l * (i - na) : p * q / l * (nb - i); } M[i] = mA * (1 - u) + mB * u - s; }
      const h = Math.max(alt[i], .05 * C), l = Math.max(larg[i], .022 * C), EI = (E1 * l * h * h * h * (1 - deitado) + E2 * h * l * l * l * 3 * deitado) / 12 * duro, m = (deitado * .11 + .045 + .042 * Math.min(1.4, Math.max(0, C - .3))) * J.reto, k = M[i] * g / EI * dx; K[i] = m * Math.tanh(k / m); }
    let q = 0, s = 0, n = 0; ang[0] = 0; for (let i = 1; i < NE; i++) ang[i] = ang[i - 1] + (K[i] + K[i - 1]) / 2; for (let i = 0; i < NE; i++) { const p = cl(i - na + .5) * cl(nb - i + .5); s += ang[i] * p; n += p; } q = n ? s / n : ang[7]; for (let i = 0; i < NE; i++) ang[i] -= q; return ang; }; }
/** Debate fora da água: rajadas que vão enfraquecendo, com descanso cada vez maior. d.anda(h) -> força 0..1 agora; d.fase = onda do debate */
export function criarDebate(J, TL) {
  const f0 = cl(1.55 * Math.pow(TL, -.42), 1.1, 3.4), d = { forca: 0, fase: 0, f: f0, t: 0 }; let resta = 0, pausa = .9 + R() * 1.4, alvo = 0, dur = 1;
  d.zera = () => { d.t = 0; d.forca = 0; resta = 0; pausa = .7 + R() * 1.6; };
  d.bate = q => { alvo = q; dur = resta = .9 + .8 * q; };
  d.anda = (h, m = 1) => { d.t += h; const vigor = .24 + .76 * Math.exp(-d.t / 16); if (resta > 0) { resta -= h; if (resta <= 0) pausa = (1.6 + R() * 2.2) * (1 + 1.6 * (1 - vigor)); } else if ((pausa -= h) <= 0 && m > .01) { alvo = cl(vigor * (.75 + .35 * R()) * m); dur = resta = (.9 + R() * 1.7) * (.55 + .45 * vigor) + .25; d.f = f0 * (.9 + .25 * R()); }
    const u = resta > 0 ? 1 - resta / dur : 1, env = resta > 0 ? Math.min(1, u * dur * 9) * (1 - .55 * u) * Math.min(1, resta * 5) : 0; d.forca += (alvo * env - d.forca) * Math.min(1, h * 16); d.fase += 2 * PI * d.f * (.7 + .3 * env) * h; return d.forca; };
  return d; }
/** formato do debate: C que troca de lado, a cauda chega atrasada e vai mais longe; entre os apoios quase não mexe */
export const chicote = (s, fase, a, b) => { const S = Math.sin(fase); return s < a ? (.40 + .7 * (a - s)) * S : s > b ? -.40 * S - 1.9 * (s - b) * Math.sin(fase - (s - b) * 2.2) : .40 * Math.cos(PI * (s - a) / Math.max(.1, b - a)) * S; };
/** No ar ninguém empurra o peixe: quando ele dobra para um lado, o resto do corpo vira para o outro. Guarda a forma e devolve o giro que zera a rotação total */
export function criarRecuo(peso) {
  const x0 = new Float64Array(NE), y0 = new Float64Array(NE), x1 = new Float64Array(NE), y1 = new Float64Array(NE); let tem = 0, rec = 0;
  return { zera: () => { tem = 0; rec = 0; }, gira: B => { let x = 0, y = 0, cx = 0, cy = 0; for (let i = 0; i < NE; i++) { if (i) { const t = (B[i] + B[i - 1]) / 2; x += Math.cos(t); y += Math.sin(t); } x1[i] = x; y1[i] = y; cx += x * peso[i]; cy += y * peso[i]; } let L = 0, I = 0; for (let i = 0; i < NE; i++) { const a = x1[i] - cx, b = y1[i] - cy; if (tem) L += peso[i] * (a * (b - y0[i]) - b * (a - x0[i])); I += peso[i] * (a * a + b * b); x0[i] = a; y0[i] = b; } if (tem) rec -= L / I; tem = 1; return rec; } }; }
