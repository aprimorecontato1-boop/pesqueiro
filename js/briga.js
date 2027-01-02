// Regras da briga: linha elástica, freio que cede, peixe com força, fôlego e gênio próprios. Não desenha nada; só decide.
// Distâncias em metros, forças em quilos na linha, tempo em segundos. Rumo 0 = olhando para -z, cresce para +x (igual ao corpo.js).
import { FAIXA, sorteia, metros } from './tamanho.js'; // redondos
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, PASSO = 1 / 120, TAU = Math.PI * 2;
const ang = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };

// Vara escolhida pela espécie: quanto a linha aguenta (kg), velocidade da carretilha (m/s) e curso da ponta até o limite (m).
export const ESPECIES = {
  // vara de mao: pesos típicos da pesquisa; forca, vel, folego, tempos e janela são estimativa minha.
  tilapia: { nome: 'Tilápia', kg: [.35, 3.2], tipico: 1, vara: 'mão', max: 5.2, rec: 1.3, curso: 1, forca: [1.55, .6], vel: 2.7, folego: 19, k: 19, isca: 'Massa', rig: 'boia', beliscos: [1, 3], entre: [.5, 1.1], janela: 1.35, tomada: 'afunda', boca: 1.35, espera: [5, 11], corrida: [.9, 1.8], vira: .8, circula: .5, cabeca: .15, vem: .15, poste: .1, saltos: null, fundo: .8, arranque: .3 }, // vara de mao
  piau: { nome: 'Piau', kg: [.5, 3.2], tipico: 1.3, vara: 'mão', max: 5.2, rec: 1.4, curso: 1, forca: [1.75, .55], vel: 3.7, folego: 18, k: 14, isca: 'Milho verde', rig: 'boia', beliscos: [1, 3], entre: [.22, .5], janela: .95, tomada: 'dispara', boca: 1.7, espera: [5, 12], corrida: [.8, 1.7], vira: .9, circula: .4, cabeca: .2, vem: .15, poste: .1, saltos: null, fundo: .7, arranque: .35 }, // vara de mao
  tambaqui: { nome: 'Tambaqui', kg: [8, 28], tipico: 14, vara: '30 lb', max: 13.6, rec: 1.25, curso: 1.2, forca: [2.2, .62], vel: 3.4, folego: 21.5, k: 26,
    isca: 'Ração na boia', rig: 'cevadeira', beliscos: [2, 4], entre: [.55, 1.15], janela: 1.25, tomada: 'afunda', boca: 1.25, espera: [5, 11],
    corrida: [2.6, 4.6], vira: .75, circula: .5, cabeca: .2, vem: .15, poste: .45, saltos: null, fundo: .95, arranque: .38 },
  // ceva: tambacu (tambaqui x pacu). k vem do modelo; o resto são estimativas a partir do tambaqui: corre mais comprido e pesado, não pula
  tambacu: { nome: 'Tambacu', kg: [6, 25], tipico: 12, vara: '30 lb', max: 13.6, rec: 1.25, curso: 1.2, forca: [2.3, .62], vel: 3.5, folego: 22.5, k: 27, // ceva
    isca: 'Miçanga na superfície', rig: 'cevadeira', beliscos: [1, 2], entre: [.7, 1.4], janela: 1.3, tomada: 'dispara', boca: 1.6, mole: 2.8, espera: [20, 38], // ceva
    corrida: [2.8, 4.7], vira: .68, circula: .42, cabeca: .22, vem: .13, poste: .45, saltos: null, fundo: .8, arranque: .4 }, // ceva
  // redondos: pacu. Mastiga e acomoda a isca antes de correr, boca dura; briga curta e forte para o tamanho, sem salto. forca, vel e folego são estimativa a partir do tambaqui
  pacu: { nome: 'Pacu', kg: [1.5, 9], tipico: 4, vara: '20 lb', max: 9, rec: 1.35, curso: 1.1, forca: [2.4, .62], vel: 3.8, folego: 18.5, k: 25,
    isca: 'Bolinha de massa', rig: 'boia', beliscos: [2, 4], entre: [.35, .85], janela: 1.05, tomada: 'afunda', boca: 1.45, espera: [4, 9],
    corrida: [1.7, 3.2], vira: .82, circula: .5, cabeca: .22, vem: .15, poste: .35, saltos: null, fundo: .85, arranque: .36 },
  matrinxa: { nome: 'Matrinxã', kg: [1, 4], tipico: 2, vara: '14 lb', max: 6.4, rec: 1.45, curso: 1.05, forca: [2.3, .7], vel: 4.1, folego: 15.5, k: 17,
    isca: 'Fruta na boia leve', rig: 'boia', beliscos: [1, 2], entre: [.22, .42], janela: .78, tomada: 'dispara', boca: 1.05, espera: [3.5, 8],
    corrida: [1.1, 2.1], vira: .9, circula: .22, cabeca: .22, vem: .16, poste: .12, fundo: .4, arranque: .3,
    saltos: { ini: .75, chance: .3, perto: .35, max: 4, h: [.35, .75], pausa: 2.2, aviso: .6, solta: [.36, .62] } },
  dourado: { nome: 'Dourado', kg: [3, 12], tipico: 6, vara: '25 lb', max: 11.3, rec: 1.45, curso: 1.15, forca: [2.35, .66], vel: 4.7, folego: 13, k: 15.5,
    isca: 'Isca artificial', rig: 'artificial', beliscos: [0, 0], entre: [.3, .4], janela: .8, tomada: 'explode', boca: 1.2, espera: [2.5, 6],
    corrida: [1.6, 3], vira: .7, circula: .16, cabeca: .3, vem: .1, poste: .2, fundo: .35, arranque: .35,
    saltos: { ini: 1, chance: .42, perto: .8, max: 7, h: [.7, 1.35], pausa: 1.5, aviso: .62, solta: [.32, .72] } },
  // carpas: pesos e jeito com fonte no OBSERVADO.md da frente carpas; forca, vel, folego e tempos são estimativa minha a partir do tambaqui
  // comum: pesada, corrida reta e firme, e de vez em quando encosta o focinho no fundo (fuca = chance)
  carpa: { nome: 'Carpa húngara', kg: [1.5, 18], tipico: 5, vara: '20 lb', max: 9.1, rec: 1.3, curso: 1.2, forca: [2.05, .62], vel: 2.9, folego: 24, k: 17, // carpas
    isca: 'Massa no fundo', rig: 'boia', beliscos: [3, 6], entre: [.4, 1.1], janela: 1.4, tomada: 'afunda', boca: 2.2, dura: .52, espera: [7, 15], fuca: .24,
    corrida: [2.6, 4.6], vira: .35, circula: .5, cabeca: .14, vem: .1, poste: .3, saltos: null, fundo: 1, arranque: .4 },
  // capim: vem mansa (manso = quanto da força usa de longe) até ver o pescador; aí explode (perto = metros, u = força, folego = o que recupera, salta = chance de sair da água)
  capim: { nome: 'Carpa capim', kg: [2, 22], tipico: 7, vara: '20 lb', max: 9.1, rec: 1.45, curso: 1.2, forca: [1.9, .62], vel: 4.4, folego: 17, k: 11.5, // carpas
    isca: 'Milho verde na boia', rig: 'boia', beliscos: [1, 3], entre: [.6, 1.3], janela: 1.4, tomada: 'arrasta', boca: 2, dura: .36, espera: [6, 13], mole: 2.6, manso: .48, explode: { perto: 6.6, u: 2.1, tempo: [2.8, 4], folego: .6, salta: .4 },
    corrida: [1.8, 3.4], vira: .55, circula: .3, cabeca: .12, vem: .3, poste: .2, fundo: .5, arranque: .6,
    saltos: { ini: 0, chance: 0, perto: .3, max: 2, h: [.2, .55], pausa: 3, aviso: .5, solta: [.26, .42] } },
  // cabeçuda: massa na meia-água, chupa a isca; pesada e lenta, não pula
  cabecuda: { nome: 'Carpa cabeçuda', kg: [3, 30], tipico: 10, vara: '25 lb', max: 11.3, rec: 1.2, curso: 1.25, forca: [1.8, .62], vel: 2.4, folego: 25, k: 12.5, // carpas
    isca: 'Massa na meia-água', rig: 'boia', beliscos: [2, 5], entre: [.5, 1.2], janela: 1.5, tomada: 'afunda', boca: 1.85, dura: .55, espera: [8, 17], mole: 2.6,
    corrida: [2.2, 4], vira: .35, circula: .42, cabeca: .16, vem: .18, poste: .2, saltos: null, fundo: .55, arranque: .28 },
  // tucunaré-amarelo (Cichla kelberi): tamanho até 58,5 cm sem a cauda e 4,9 kg (FishBase); força e tempos são estimativa minha: arrancada curta e bruta, busca o poste, balança a cabeça, cansa rápido // artificial
  tucunare: { nome: 'Tucunaré', kg: [.3, 4.9], tipico: 1.4, vara: '14 lb', max: 6.4, rec: 1.45, curso: 1.05, forca: [2.9, .62], vel: 4.3, folego: 14.5, k: 14.6,
    isca: 'Isca artificial', rig: 'artificial', beliscos: [0, 0], entre: [.3, .4], janela: .85, tomada: 'explode', boca: 1.15, espera: [2.5, 6],
    corrida: [.8, 1.6], vira: .92, circula: .2, cabeca: .5, vem: .1, poste: .7, fundo: .55, arranque: .5,
    saltos: { ini: .7, chance: .34, perto: .6, max: 4, h: [.3, .8], pausa: 2, aviso: .5, solta: [.34, .66] } },
  // trairão (Hoplias aimara): caça de tocaia no pau e na pedra; tranco bruto, sacode a cabeça de boca aberta, pula pesado e volta para o esconderijo. Força e tempos são estimativa
  trairao: { nome: 'Trairão', dente: 1, kg: [1, 20], tipico: 6, vara: '30 lb', max: 13.6, rec: 1.2, curso: 1.15, forca: [2.75, .63], vel: 3.9, folego: 19, k: 14.8,
    isca: 'Isca artificial', rig: 'artificial', beliscos: [0, 0], entre: [.3, .4], janela: 1.05, tomada: 'explode', boca: 1.3, espera: [3, 7],
    corrida: [1, 2.1], vira: .8, circula: .18, cabeca: .62, vem: .06, poste: .85, fundo: .8, arranque: .6,
    saltos: { ini: .8, chance: .30, perto: .7, max: 4, h: [.25, .7], pausa: 2.4, aviso: .55, solta: [.38, .60] } },
  pirarucu: { nome: 'Pirarucu', kg: [25, 90], tipico: 45, vara: '80 lb', max: 36.2, rec: 1.05, curso: 1.3, forca: [2.35, .64], vel: 3.7, folego: 28, k: 8.6,
    isca: 'Tilápia na boia', rig: 'boia', beliscos: [1, 1], entre: [.9, 1.5], janela: 1.35, tomada: 'arrasta', boca: 1.5, espera: [6, 12],
    corrida: [3, 5], vira: .45, circula: .38, cabeca: .34, vem: .07, poste: .25, fundo: .8, arranque: .4, respira: .16, mole: 2.5,
    saltos: { ini: .8, chance: .15, perto: .35, max: 3, h: [.55, 1.05], pausa: 9, aviso: .95, solta: [.48, .43] } },
  // couro: peixes de fundo, sem salto. planta = vontade de grudar no fundo com peso parado; margem = quantas vezes volta a correr quando vê a beirada. Pesos com fonte em couro/LEIAME; o resto é estimativa.
  pirarara: { nome: 'Pirarara', kg: [6, 35], tipico: 15, vara: '60 lb', max: 27.2, rec: 1.05, curso: 1.3, forca: [2.75, .63], vel: 3.3, folego: 29, k: 18.5,
    isca: 'Pedaço de peixe no fundo', rig: 'boia', beliscos: [1, 2], entre: [.9, 1.8], janela: 1.6, tomada: 'arrasta', boca: 1.7, bocaMin: 17, bocaLeve: .7, /* video */ espera: [9, 20],
    corrida: [3.6, 6.2], vira: .35, circula: .22, cabeca: .10, vem: .05, poste: .4, saltos: null, fundo: 1.25, arranque: .55, mole: 2.6, planta: .62, margem: 3 },
  // siluro (Silurus glanis): corrida longa e pesada rente ao fundo, gruda e volta a correr; quase não cabeceia. Estimativa
  // salmão-rei (Oncorhynchus tshawytscha): corrida longa e repetida rio abaixo, cabeçada funda, pula pouco. Estimativa
  salmao: { nome: 'Salmão-rei', kg: [6, 30], tipico: 16, vara: '50 lb', max: 22.7, rec: 1.2, curso: 1.25, forca: [2.75, .64], vel: 5.0, folego: 22, k: 13.4,
    isca: 'Colher', rig: 'artificial', beliscos: [0, 0], entre: [.3, .4], janela: .95, tomada: 'dispara', boca: 1.3, espera: [5, 11],
    corrida: [2.8, 5.2], vira: .5, circula: .18, cabeca: .30, vem: .10, poste: .22, fundo: .8, arranque: .42,
    saltos: { ini: 2, chance: .16, perto: .3, max: 3, h: [.4, .95], pausa: 4, aviso: .6, solta: [.28, .56] } },
  // truta arco-íris (Oncorhynchus mykiss): leve, rápida, pula muito. Estimativa
  truta: { nome: 'Truta arco-íris', kg: [1, 6], tipico: 3, vara: '14 lb', max: 6.4, rec: 1.45, curso: 1.05, forca: [2.35, .68], vel: 4.6, folego: 14, k: 13.5,
    isca: 'Spinner', rig: 'artificial', beliscos: [0, 0], entre: [.25, .4], janela: .8, tomada: 'dispara', boca: 1.1, espera: [3.5, 8],
    corrida: [1.3, 2.6], vira: .85, circula: .2, cabeca: .26, vem: .12, poste: .14, fundo: .4, arranque: .32,
    saltos: { ini: .8, chance: .40, perto: .55, max: 6, h: [.45, 1.0], pausa: 1.7, aviso: .6, solta: [.34, .64] } },
  // esturjão-branco (Acipenser transmontanus): toque leve no fundo, corrida longa e pesada, às vezes sai inteiro da água. Estimativa
  esturjao: { nome: 'Esturjão-branco', kg: [12, 90], tipico: 38, vara: '80 lb', max: 36.3, rec: 1.05, curso: 1.35, forca: [2.60, .63], vel: 3.9, folego: 30, k: 7.6,
    isca: 'Peixe de isca no fundo', rig: 'boia', beliscos: [1, 3], entre: [.7, 1.5], janela: 1.5, tomada: 'arrasta', boca: 1.5, bocaMin: 16, bocaLeve: .7, espera: [8, 18],
    corrida: [3.8, 7.0], vira: .4, circula: .2, cabeca: .16, vem: .08, poste: .3, fundo: 1.25, arranque: .48, mole: 2.2, planta: .35, margem: 3,
    saltos: { ini: 4, chance: .10, perto: .2, max: 2, h: [.5, 1.0], pausa: 7, aviso: .8, solta: [.22, .44] } },
  // Lago Okeechobee. Black bass (Micropterus salmoides), crappie (Pomoxis nigromaculatus) e amia (Amia calva). Estimativa
  bass: { nome: 'Black bass', kg: [.6, 7.8], tipico: 2, vara: '14 lb', max: 6.4, rec: 1.45, curso: 1.05, forca: [2.75, .62], vel: 3.9, folego: 13.5, k: 18.3,
    isca: 'Isca artificial', rig: 'artificial', beliscos: [0, 0], entre: [.3, .4], janela: .85, tomada: 'explode', boca: 1.15, espera: [2.5, 6],
    corrida: [.8, 1.6], vira: .92, circula: .2, cabeca: .5, vem: .1, poste: .7, fundo: .55, arranque: .5,
    saltos: { ini: .7, chance: .34, perto: .6, max: 4, h: [.3, .8], pausa: 2, aviso: .5, solta: [.34, .66] } },
  crappie: { nome: 'Crappie', kg: [.2, 1.7], tipico: .5, vara: '14 lb', max: 6.4, rec: 1.45, curso: 1.05, forca: [2.1, .66], vel: 2.9, folego: 8, k: 13.1,
    isca: 'Isca artificial', rig: 'artificial', beliscos: [0, 0], entre: [.3, .4], janela: .85, tomada: 'explode', boca: 1.15, espera: [2.5, 6],
    corrida: [.8, 1.6], vira: .92, circula: .2, cabeca: .5, vem: .1, poste: .7, fundo: .55, arranque: .5,
    saltos: { ini: .7, chance: .34, perto: .6, max: 4, h: [.3, .8], pausa: 2, aviso: .5, solta: [.34, .66] } },
  amia: { nome: 'Amia', dente: 1, kg: [1, 8.6], tipico: 2.6, vara: '30 lb', max: 13.6, rec: 1.2, curso: 1.15, forca: [2.85, .63], vel: 3.6, folego: 18, k: 9.9,
    isca: 'Isca artificial', rig: 'artificial', beliscos: [0, 0], entre: [.3, .4], janela: 1.05, tomada: 'explode', boca: 1.3, espera: [3, 7],
    corrida: [1, 2.1], vira: .8, circula: .18, cabeca: .62, vem: .06, poste: .85, fundo: .8, arranque: .6,
    saltos: { ini: .8, chance: .30, perto: .7, max: 4, h: [.25, .7], pausa: 2.4, aviso: .55, solta: [.38, .60] } },
  // Rio Eg, Mongólia. Taimen (Hucho taimen), lenok (Brachymystax lenok) e tímalo (Thymallus baicalensis). Estimativa
  taimen: { nome: 'Taimen', kg: [5, 40], tipico: 17, vara: '50 lb', max: 22.7, rec: 1.2, curso: 1.25, forca: [2.8, .64], vel: 4.4, folego: 26, k: 8.7,
    isca: 'Colher', rig: 'artificial', beliscos: [0, 0], entre: [.3, .4], janela: .95, tomada: 'dispara', boca: 1.3, espera: [5, 11],
    corrida: [2.8, 5.2], vira: .5, circula: .18, cabeca: .30, vem: .10, poste: .22, fundo: .8, arranque: .42,
    saltos: { ini: 2, chance: .16, perto: .3, max: 3, h: [.4, .95], pausa: 4, aviso: .6, solta: [.28, .56] } },
  lenok: { nome: 'Lenok', kg: [.8, 6], tipico: 2, vara: '14 lb', max: 6.4, rec: 1.45, curso: 1.05, forca: [2.3, .68], vel: 4.0, folego: 13, k: 8.4,
    isca: 'Spinner', rig: 'artificial', beliscos: [0, 0], entre: [.25, .4], janela: .8, tomada: 'dispara', boca: 1.1, espera: [3.5, 8],
    corrida: [1.3, 2.6], vira: .85, circula: .2, cabeca: .26, vem: .12, poste: .14, fundo: .4, arranque: .32,
    saltos: { ini: .8, chance: .40, perto: .55, max: 6, h: [.45, 1.0], pausa: 1.7, aviso: .6, solta: [.34, .64] } },
  timalo: { nome: 'Tímalo', kg: [.3, 1.6], tipico: 0.7, vara: '14 lb', max: 4.5, rec: 1.45, curso: 1.05, forca: [2.1, .66], vel: 3.6, folego: 9, k: 7.5,
    isca: 'Spinner', rig: 'artificial', beliscos: [0, 0], entre: [.25, .4], janela: .8, tomada: 'dispara', boca: 1.1, espera: [3.5, 8],
    corrida: [1.3, 2.6], vira: .85, circula: .2, cabeca: .26, vem: .12, poste: .14, fundo: .4, arranque: .32,
    saltos: { ini: .8, chance: .40, perto: .55, max: 6, h: [.45, 1.0], pausa: 1.7, aviso: .6, solta: [.34, .64] } },
  // Rio Zambeze. Peixe-tigre (Hydrocynus vittatus), vundu (Heterobranchus longifilis) e bagre-africano (Clarias gariepinus). Estimativa
  tigre: { nome: 'Peixe-tigre', kg: [2, 11], tipico: 4.5, vara: '25 lb', max: 11.3, rec: 1.45, curso: 1.15, forca: [2.45, .68], vel: 5.3, folego: 12, k: 7.6, dente: 1,
    isca: 'Isca artificial', rig: 'artificial', beliscos: [0, 0], entre: [.3, .4], janela: .8, tomada: 'explode', boca: 1.2, espera: [2.5, 6],
    corrida: [1.6, 3], vira: .7, circula: .16, cabeca: .3, vem: .1, poste: .2, fundo: .35, arranque: .35,
    saltos: { ini: 1, chance: .42, perto: .8, max: 7, h: [.7, 1.35], pausa: 1.5, aviso: .62, solta: [.32, .72] } },
  vundu: { nome: 'Vundu', kg: [8, 45], tipico: 20, vara: '60 lb', max: 29, rec: 1.05, curso: 1.3, forca: [2.85, .63], vel: 3.3, folego: 30, k: 9.6,
    isca: 'Peixe inteiro no poço', rig: 'boia', beliscos: [1, 2], entre: [.9, 1.8], janela: 1.6, tomada: 'arrasta', boca: 1.7, bocaMin: 17, bocaLeve: .7, espera: [9, 21],
    corrida: [3.4, 5.8], vira: .33, circula: .2, cabeca: .14, vem: .05, poste: .44, saltos: null, fundo: 1.3, arranque: .5, mole: 2.6, planta: .66, margem: 3 },
  africano: { nome: 'Bagre-africano', kg: [2, 14], tipico: 5, vara: '80 lb', max: 18, rec: 1.05, curso: 1.35, forca: [2.55, .62], vel: 3.0, folego: 17, k: 7.4,
    isca: 'Peixe de isca no fundo', rig: 'boia', beliscos: [1, 2], entre: [.8, 1.6], janela: 1.5, tomada: 'arrasta', boca: 1.6, bocaMin: 16, bocaLeve: .7, espera: [9, 20],
    corrida: [3.8, 6.6], vira: .4, circula: .24, cabeca: .16, vem: .06, poste: .4, saltos: null, fundo: 1.3, arranque: .5, mole: 2.5, planta: .5, margem: 3 },
  // Lago Nasser. Perca-do-nilo (Lates niloticus). Estimativa
  perca: { nome: 'Perca-do-nilo', kg: [6, 62], tipico: 20, vara: '80 lb', max: 33, rec: 1.05, curso: 1.35, forca: [2.80, .63], vel: 3.7, folego: 25, k: 18.8,
    isca: 'Peixe de isca no fundo', rig: 'boia', beliscos: [1, 2], entre: [.8, 1.6], janela: 1.5, tomada: 'arrasta', boca: 1.6, bocaMin: 16, bocaLeve: .7, espera: [9, 20],
    corrida: [3.8, 6.6], vira: .4, circula: .24, cabeca: .16, vem: .06, poste: .4, saltos: null, fundo: 1.3, arranque: .5, mole: 2.5, planta: .5, margem: 3 },
  // Cabo San Lucas. Marlim-azul (Makaira nigricans), marlim-listrado (Kajikia audax), dourado-do-mar (Coryphaena hippurus) e peixe-galo (Nematistius pectoralis). Estimativa
  marlim: { nome: 'Marlim-azul', kg: [60, 240], tipico: 110, vara: '80 lb', max: 33, rec: 1.05, curso: 1.35, forca: [2.62, .64], vel: 5.6, folego: 22, k: 7.2,
    isca: 'Sardinha viva', rig: 'boia', beliscos: [0, 1], entre: [.7, 1.5], janela: 1.5, tomada: 'arrasta', boca: 1.5, bocaMin: 16, bocaLeve: .7, espera: [8, 18],
    corrida: [3.4, 5.8], vira: .4, circula: .2, cabeca: .16, vem: .08, poste: 0.12, fundo: 0.5, arranque: .48, mole: 2.2, planta: 0.04, margem: 3,
    saltos: { ini: 1, chance: 0.34, perto: .6, max: 9, h: [1.0, 1.9], pausa: 2.6, aviso: 0.8, solta: [.24, .58] } },
  listrado: { nome: 'Marlim-listrado', kg: [25, 110], tipico: 52, vara: '80 lb', max: 30, rec: 1.05, curso: 1.35, forca: [2.60, .65], vel: 5.8, folego: 17, k: 6.2,
    isca: 'Sardinha viva', rig: 'boia', beliscos: [0, 1], entre: [.7, 1.5], janela: 1.5, tomada: 'arrasta', boca: 1.5, bocaMin: 16, bocaLeve: .7, espera: [8, 18],
    corrida: [3.6, 6.4], vira: .4, circula: .2, cabeca: .16, vem: .08, poste: 0.1, fundo: 0.4, arranque: .48, mole: 2.2, planta: 0.02, margem: 3,
    saltos: { ini: 1, chance: 0.42, perto: .6, max: 11, h: [1.0, 2.0], pausa: 2.0, aviso: 0.7, solta: [.24, .58] } },
  mahi: { nome: 'Dourado-do-mar', kg: [3, 20], tipico: 8, vara: '40 lb', max: 15, rec: 1.45, curso: 1.15, forca: [2.45, .66], vel: 5.4, folego: 15, k: 5.9,
    isca: 'Isca artificial', rig: 'artificial', beliscos: [0, 0], entre: [.3, .4], janela: .8, tomada: 'explode', boca: 1.2, espera: [2.5, 6],
    corrida: [1.6, 3], vira: .7, circula: .16, cabeca: .3, vem: .1, poste: .2, fundo: .35, arranque: .35,
    saltos: { ini: 1, chance: 0.46, perto: .6, max: 9, h: [.9, 1.7], pausa: 1.4, aviso: 0.62, solta: [.24, .58] } },
  galo: { nome: 'Peixe-galo', kg: [4, 32], tipico: 12, vara: '40 lb', max: 18, rec: 1.45, curso: 1.15, forca: [2.70, .66], vel: 4.8, folego: 18, k: 8.7,
    isca: 'Isca artificial', rig: 'artificial', beliscos: [0, 0], entre: [.3, .4], janela: .8, tomada: 'explode', boca: 1.2, espera: [2.5, 6],
    corrida: [2.4, 4.6], vira: .7, circula: .16, cabeca: .3, vem: .1, poste: .2, fundo: .35, arranque: .35,
    saltos: { ini: 4, chance: 0.06, perto: .6, max: 1, h: [.3, .6], pausa: 6, aviso: 0.62, solta: [.24, .58] } },
  siluro: { nome: 'Siluro', kg: [8, 60], tipico: 24, vara: '80 lb', max: 36.3, rec: 1.05, curso: 1.35, forca: [2.85, .63], vel: 3.5, folego: 31, k: 6.7,
    isca: 'Peixe de isca no fundo', rig: 'boia', beliscos: [1, 2], entre: [.8, 1.6], janela: 1.5, tomada: 'arrasta', boca: 1.6, bocaMin: 16, bocaLeve: .7, espera: [9, 20],
    corrida: [3.8, 6.6], vira: .4, circula: .24, cabeca: .16, vem: .06, poste: .4, saltos: null, fundo: 1.3, arranque: .5, mole: 2.5, planta: .5, margem: 3 },
  // piraíba: corrida comprida rio abaixo, a maior de couro; jaú: bruto, desce e gruda no poço. Estimativa
  piraiba: { nome: 'Piraíba', kg: [10, 70], tipico: 30, vara: '60 lb', max: 27.2, rec: 1.05, curso: 1.35, forca: [2.75, .63], vel: 4, folego: 30, k: 8.6,
    isca: 'Peixe inteiro no canal', rig: 'boia', beliscos: [1, 2], entre: [.9, 1.8], janela: 1.5, tomada: 'arrasta', boca: 1.6, bocaMin: 16, bocaLeve: .7, espera: [10, 22],
    corrida: [4.2, 7], vira: .38, circula: .2, cabeca: .12, vem: .08, poste: .28, saltos: null, fundo: 1.3, arranque: .6, mole: 2.5, planta: .36, margem: 3 },
  jau: { nome: 'Jaú', kg: [6, 45], tipico: 18, vara: '60 lb', max: 27.2, rec: 1.05, curso: 1.3, forca: [2.85, .63], vel: 3.1, folego: 30, k: 16.5,
    isca: 'Peixe inteiro no poço', rig: 'boia', beliscos: [1, 2], entre: [.9, 1.8], janela: 1.6, tomada: 'arrasta', boca: 1.7, bocaMin: 17, bocaLeve: .7, espera: [9, 21],
    corrida: [3.4, 5.8], vira: .33, circula: .2, cabeca: .14, vem: .05, poste: .44, saltos: null, fundo: 1.3, arranque: .5, mole: 2.6, planta: .66, margem: 3 },
  pintado: { nome: 'Pintado', kg: [3, 22], tipico: 7, vara: '40 lb', max: 18.1, rec: 1.2, curso: 1.2, forca: [2.3, .64], vel: 4.3, folego: 19, k: 8.8,
    isca: 'Isca viva no fundo', rig: 'boia', beliscos: [1, 2], entre: [.5, 1.1], janela: 1.2, tomada: 'dispara', boca: 1.35, bocaMin: 11.5, espera: [8, 17],
    corrida: [1.8, 3.4], vira: .6, circula: .2, cabeca: .42, vem: .1, poste: .3, saltos: null, fundo: 1.1, arranque: .45, mole: 2.3, planta: .3, margem: 2 },
};
if (globalThis.LAGO === 'patria') ESPECIES.pintado.nome = 'Surubim';
if (globalThis.LAGO === 'marias') { ESPECIES.tucunare.nome = 'Tucunaré-azul'; ESPECIES.pintado.nome = 'Surubim'; } // como se chamam por lá
export const FREIOS = [.27, .39, .52, .66, .82]; // cinco pontos do freio, em fração do que a linha aguenta
// redondos: 'kg' acima é o porte comum (a base das contas de salto e linha frouxa); o peso sorteado vai do filhote ao recorde (js/tamanho.js)
const porte = (s, kg) => cl((kg - s.kg[0]) / (s.kg[1] - s.kg[0]));
export const comprimento = (e, kg) => metros(e, kg, ESPECIES[e].k);
export const sorteiaPeso = (e, R = Math.random, isca) => { if (FAIXA[e]) return sorteia(e, isca, R); /* redondos */ const s = ESPECIES[e], g = Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(TAU * R()); return cl(s.tipico * Math.exp(g * .38), ...s.kg); };
const CORRE = { corre: 1, vira: 1, sobe: 1 };
// video: o gênio de cada peixe, para dar para reconhecer sem ler o nome. Os números são estimativa minha a partir do jeito descrito nas pesquisas das espécies.
// arr = segundos da primeira arrancada | longa = chance de corrida comprida | zig = viradas súbitas por segundo de corrida | planta = vontade de parar pesado no fundo | cab = [batidas por segundo, força] da cabeçada
// finge = chance de fingir que cansou | medo = [a que distância vê o pescador, quantas vezes volta a correr] | pier = vontade de rodar embaixo do píer | surto = quanto a velocidade varia dentro da corrida
// briga64: pf = desenho da puxada na corrida: [tranco da saída, segundos até ele passar, força que fica, segundos para embalar]. cola = metros de fundura que o peixe de fundo não larga
// pesca75: vida = o que se sente na mão quando ele não está correndo: [de quantos em quantos segundos dá uma puxada, quanto ela dura, força, em quantos socos, batidas de rabo por segundo, quanto a batida aparece na ponta da vara]
const BASE = { vida: [2.4, .9, .65, 1, 2.2, .1], pf: [1.2, .5, 1, 0], arr: [2.4, 4], longa: .2, zig: .25, planta: .12, cab: [3.6, .36], finge: .22, medo: [6, 2], pier: .4, surto: .22 };
export const GENIO = {
  tilapia: { vida: [1.05, .32, .55, 2, 5.4, .16], pf: [1.25, .15, .85, 0], erra: { folga: .22, teima: 1.3, pena: 7 }, arr: [.7, 1.3], longa: .02, zig: 1.2, planta: 0, cab: [7, .6], cabCorre: 1, finge: .12, medo: [4.5, 2], pier: .1, surto: .30 }, // tremidinha curta e rápida
  piau: { vida: [.85, .26, .6, 2, 6.4, .18], pf: [1.4, .15, .85, 0], arr: [.6, 1.1], longa: .02, zig: 1.6, planta: 0, cab: [8.6, .6], cabCorre: 1, finge: .10, medo: [5, 2], pier: .1, surto: .42 }, // mais elétrico que a tilápia
  tambaqui: { vida: [2.5, 1.15, .72, 1, 1.9, .10], pf: [1.65, .55, 1.02, 0], erra: { folga: .6, teima: 1.3, pena: .2 }, /* briga68: segurar o botão sem parar não tira peixe */ cabCorre: .85, arr: [3.4, 5.8], longa: .30, zig: .10, planta: .12, cab: [2.5, .72], finge: .28, medo: [6.5, 2], pier: .55, surto: .18 }, // corrida comprida e pesada, depois roda largo
  tambacu: { vida: [2.3, 1.35, .76, 1, 1.8, .10], pf: [1.5, .8, 1.06, 0], erra: { folga: .6, teima: 1.2, pena: .2 }, cabCorre: .6, arr: [4, 6.6], longa: .55, zig: .07, planta: .05, cab: [2.8, .62], finge: .20, medo: [6.5, 2], pier: .45, surto: .24 }, // o que mais leva linha
  pacu: { vida: [1.7, .6, .68, 1, 2.9, .13], pf: [1.4, .35, .95, 0], cabCorre: .5, arr: [1.8, 3], longa: .08, zig: .55, planta: .10, cab: [4.8, .42], finge: .34, medo: [5.5, 3], pier: .75, surto: .30 }, // curto, teimoso, roda apertado perto do píer
  carpa: { vida: [3, 1.6, .55, 1, 1.5, .06], pf: [1, 1, 1.12, .7], arr: [4, 6.5], longa: .62, zig: .02, planta: .10, cab: [2.1, .32], finge: .16, medo: [6, 2], pier: .30, surto: .10 }, // reta e constante, focinho no fundo
  capim: { vida: [2.7, .9, .5, 1, 2.2, .08], pf: [1.5, .4, 1, 0], arr: [1.4, 2.4], longa: .22, zig: .40, planta: .04, cab: [3.6, .28], finge: .55, medo: [7, 3], pier: .30, surto: .34 }, // vem mansa e explode na beirada
  cabecuda: { vida: [3.2, 1.7, .5, 1, 1.3, .05], pf: [1, 1, 1.16, 1.1], arr: [4, 6.5], longa: .58, zig: .02, planta: .16, cab: [1.9, .24], finge: .15, medo: [6, 1], pier: .30, surto: .10 },
  matrinxa: { vida: [1.25, .4, .8, 2, 4.6, .16], pf: [1.45, .2, .92, 0], boca: 1, arr: [1.1, 2], longa: .10, zig: .95, planta: 0, cab: [6.4, .46], finge: .20, medo: [6, 2], pier: .15, surto: .40 }, // elétrica: muda de rumo a toda hora
  dourado: { vida: [1.6, .62, .95, 3, 3.5, .15], pf: [1.45, .5, 1.12, 0], erra: { folga: .6, teima: 1.3, pena: .1 }, arr: [2, 3.4], longa: .36, zig: .45, planta: 0, cab: [5, .56], cabCorre: 1, finge: .16, medo: [7, 2], pier: .10, surto: .34 }, // salta e sacode a cabeça até correndo
  tucunare: { vida: [1.45, .42, 1.05, 2, 3.9, .15], pf: [2.1, .32, .82, 0], boca: 1, abrigo: 1, arr: [1, 1.9], longa: .06, zig: .75, planta: .05, cab: [5.6, .5], cabCorre: .5, finge: .18, medo: [6, 2], pier: .35, surto: .36 }, // tranco curto e bruto, procura o píer
  trairao: { vida: [1.7, .55, 1.0, 3, 2.7, .15], pf: [2.0, .38, .92, 0], boca: 1, abrigo: 1, arr: [1.3, 2.4], longa: .05, zig: .55, planta: .26, cab: [4.2, .68], cabCorre: .8, finge: .24, medo: [6, 3], pier: .6, surto: .30 }, // tranco bruto, cabeçada de boca aberta e volta para o pau
  pirarucu: { vida: [3.5, 1.9, .66, 1, .85, .11], pf: [1, 1, 1.08, .8], boca: 0.95 /* pesca75: devolve a chance de antes das puxadas novas */, erra: { folga: .3, teima: [1, .93, .77, 1.16], pena: [0.18, 0.158, 0.124, 0.150] }, alivio: 0.85, /* briga70: não abaixar a vara ou não puxar para o lado deixou de rasgar a boca; quem faz ganha */ ar: 24, arr: [3, 5], longa: .30, zig: .03, planta: .20, cab: [1.5, .55], finge: .36, medo: [7, 2], pier: .15, surto: .08 }, // lento e bruto; sobe para respirar
  pirarara: { vida: [3.4, 1.7, .7, 1, 1, .06], pf: [1, 1, 1.1, .9], erra: { folga: .6, teima: 1, pena: .3 }, cola: 1.35, arr: [4, 6.8], longa: .42, zig: 0, planta: .62, cab: [1.1, .30], finge: .10, medo: [6, 3], pier: .55, surto: .05 }, // gruda no fundo
  salmao: { vida: [2.6, .95, .9, 3, 2.3, .12], pf: [1.3, .7, 1.1, .2], erra: { folga: .7, teima: 1.2, pena: .2 }, arr: [3.2, 5.6], longa: .50, zig: .18, planta: .06, cab: [3.4, .52], cabCorre: .8, finge: .20, medo: [7, 3], pier: .2, surto: .24 }, // corrida atrás de corrida
  truta: { vida: [1.35, .45, .9, 2, 4.2, .16], pf: [1.5, .3, .95, 0], boca: 1, arr: [1.3, 2.4], longa: .18, zig: .75, planta: 0, cab: [5.8, .5], cabCorre: .6, finge: .18, medo: [6, 2], pier: .12, surto: .38 }, // pula e muda de rumo
  esturjao: { vida: [3.3, 1.5, .75, 1, 1.3, .08], pf: [1.1, .85, 1.1, .6], erra: { folga: .6, teima: 1, pena: .25 }, cola: 1.1, arr: [4, 7.5], longa: .52, zig: .06, planta: .30, cab: [1.6, .40], finge: .16, medo: [6, 3], pier: .3, surto: .10 }, // corrida longa, gruda menos que o siluro
  bass: { vida: [1.35, .42, 1.0, 2, 4.0, .15], pf: [1.9, .34, .85, 0], boca: 1, abrigo: 1, arr: [1.1, 2.0], longa: .06, zig: .70, planta: .08, cab: [6.2, .6], cabCorre: .6, finge: .2, medo: [6, 2], pier: .5, surto: .36 }, // corre para o junco e pula sacudindo a cabeça
  crappie: { vida: [.8, .40, .9, 2, 3.2, .12], pf: [1.3, .32, .8, 0], boca: 1, arr: [.8, 1.5], longa: .06, zig: .7, planta: 0, cab: [5.2, .35], cabCorre: .4, finge: .12, medo: [6, 2], pier: .3, surto: .22 }, // pequeno, boca mole
  amia: { vida: [1.7, .6, 1.0, 3, 2.9, .15], pf: [1.9, .42, .95, 0], boca: 1, abrigo: 1, arr: [1.3, 2.5], longa: .08, zig: .6, planta: .22, cab: [4.0, .62], cabCorre: .7, finge: .26, medo: [6, 3], pier: .5, surto: .34 }, // bruta, gira e volta para o mato
  taimen: { vida: [3.0, 1.0, .95, 3, 2.2, .12], pf: [1.5, .7, 1.1, .2], erra: { folga: .7, teima: 1.2, pena: .2 }, arr: [2.6, 4.8], longa: .34, zig: .28, planta: .10, cab: [3.0, .60], cabCorre: .7, finge: .28, medo: [8, 3], pier: .3, surto: .30 }, // pesado: sacode a cabeça no fundo, corre e volta a afundar
  lenok: { vida: [1.3, .45, .9, 2, 3.6, .15], pf: [1.5, .34, .95, 0], boca: 1, arr: [1.3, 2.3], longa: .14, zig: .55, planta: .03, cab: [5.0, .5], cabCorre: .6, finge: .2, medo: [6, 2], pier: .15, surto: .3 },
  timalo: { vida: [.9, .38, .9, 2, 3.8, .12], pf: [1.3, .3, .85, 0], boca: 1, arr: [.9, 1.7], longa: .1, zig: .7, planta: 0, cab: [6.0, .4], cabCorre: .5, finge: .14, medo: [6, 2], pier: .12, surto: .28 }, // abre a vela e usa a correnteza
  tigre: { vida: [1.5, .58, .95, 3, 4.2, .16], pf: [1.5, .5, 1.12, 0], erra: { folga: .55, teima: 1.4, pena: .1 }, arr: [1.8, 3.2], longa: .40, zig: .50, planta: 0, cab: [5.6, .60], cabCorre: 1, finge: .14, medo: [7, 2], pier: .08, surto: .40 }, // batida mais violenta de água doce: dispara, salta e sacode a boca dura
  vundu: { vida: [3.5, 1.6, .75, 1, 1.2, .07], pf: [1.05, .95, 1.1, .8], erra: { folga: .6, teima: 1, pena: .3 }, cola: 1.3, arr: [4, 7], longa: .46, zig: .04, planta: .52, cab: [1.4, .36], finge: .12, medo: [6, 3], pier: .5, surto: .06 }, // corrida longa e pesada, depois gruda no fundo
  africano: { vida: [2.0, .8, .8, 2, 2, .09], pf: [1.15, .7, 1, .4], erra: { folga: .6, teima: 1, pena: .2 }, arr: [2, 3.6], longa: .22, zig: .22, planta: .30, cab: [2.4, .46], finge: .14, medo: [6, 2], pier: .4, surto: .12 }, // se enrola e sacode
  perca: { vida: [2.9, 1.25, .8, 2, 2.0, .10], pf: [1.2, .8, 1.1, .5], erra: { folga: .55, teima: 1.1, pena: .2 }, cola: 1.1, arr: [3, 5.2], longa: .42, zig: .10, planta: .24, cab: [2.6, .5], cabCorre: .5, finge: .18, medo: [7, 3], pier: .5, surto: .16 }, // arranca com força, sobe e sacode a cabeça fora d'água, depois corre para a pedra
  marlim: { vida: [2.7, 1.1, .8, 2, 1.7, .10], pf: [1.5, .8, 1.14, .3], erra: { folga: .6, teima: 1.2, pena: .2 }, arr: [3.4, 6], longa: .44, zig: .16, planta: .04, cab: [2.6, .6], cabCorre: .8, finge: .24, medo: [9, 3], pier: .05, surto: .26 }, // dispara para o mar aberto, salta e sacode o bico
  listrado: { vida: [2.4, .9, .8, 2, 2.2, .12], pf: [1.5, .7, 1.12, .2], erra: { folga: .6, teima: 1.2, pena: .2 }, arr: [3, 5.2], longa: .42, zig: .24, planta: 0, cab: [3.2, .6], cabCorre: .9, finge: .22, medo: [9, 3], pier: .05, surto: .32 }, // o que mais salta: anda em pé na água
  mahi: { vida: [1.5, .5, .9, 2, 3.6, .15], pf: [1.5, .45, 1.08, 0], arr: [1.8, 3.2], longa: .34, zig: .55, planta: 0, cab: [5.2, .52], cabCorre: .9, finge: .16, medo: [7, 2], pier: .05, surto: .38 }, // rápido, pula e muda de rumo
  galo: { vida: [1.9, .8, .95, 2, 2.9, .13], pf: [1.4, .6, 1.12, .2], erra: { folga: .6, teima: 1.3, pena: .2 }, arr: [2.4, 4.4], longa: .44, zig: .30, planta: .04, cab: [3.6, .48], cabCorre: .6, finge: .3, medo: [8, 3], pier: .05, surto: .32 }, // não pula: corre pela arrebentação sem parar
  siluro: { vida: [3.5, 1.5, .75, 1, 1.2, .07], pf: [1.05, .9, 1.1, .7], erra: { folga: .6, teima: 1, pena: .3 }, cola: 1.3, arr: [4, 7], longa: .48, zig: .05, planta: .48, cab: [1.5, .36], finge: .14, medo: [6, 3], pier: .5, surto: .06 }, // corre longe e gruda
  piraiba: { vida: [3.5, 1.5, .75, 1, 1.2, .07], pf: [1.05, .9, 1.1, .7], erra: { folga: .6, teima: 1, pena: .3 }, cola: 1.25, arr: [4.4, 7.4], longa: .56, zig: .04, planta: .36, cab: [1.4, .32], finge: .14, medo: [6, 3], pier: .4, surto: .07 }, // dispara no canal
  jau: { vida: [3.4, 1.7, .7, 1, 1, .06], pf: [1, 1, 1.1, .9], erra: { folga: .6, teima: 1, pena: .3 }, cola: 1.4, arr: [3.8, 6.4], longa: .36, zig: 0, planta: .66, cab: [1.3, .36], finge: .10, medo: [6, 3], pier: .55, surto: .05 }, // gruda na pedra
  pintado: { vida: [2.3, .75, .85, 2, 1.7, .12], pf: [1.2, .5, 1.04, .15], cola: 1.1, arr: [2, 3.6], longa: .26, zig: .12, planta: .10, cab: [2.9, .54], cabCorre: .6, finge: .18, medo: [6, 2], pier: .40, surto: .10 }, // cabeçada seca
};
// barranco: altura e grossura do corpo, em fração do comprimento (medidas nos modelos). É o que diz com quanta água cada peixe começa a raspar e com quanta ele deita
const CORPO = { tilapia: [.345, .136], piau: [.279, .147], tambaqui: [.365, .171], tambacu: [.4, .156], pacu: [.423, .17], matrinxa: [.305, .139], dourado: [.267, .139], carpa: [.298, .169], capim: [.208, .145], cabecuda: [.241, .16], tucunare: [.265, .142], trairao: [.20, .15], pirarucu: [.186, .136], pirarara: [.222, .24], pintado: [.169, .158], siluro: [.191, .181], marlim: [.226, .127], listrado: [.194, .127], mahi: [.247, .09], galo: [.269, .131], perca: [.214, .168], tigre: [.244, .147], vundu: [.173, .202], africano: [.152, .178], taimen: [.189, .147], lenok: [.205, .138], timalo: [.209, .127], bass: [.285, .164], crappie: [.345, .124], amia: [.172, .129], esturjao: [.155, .135], salmao: [.262, .151], truta: [.244, .148], piraiba: [.158, .150], jau: [.197, .224] };
const GUINCHO = .2; // video: quanto a manivela arrasta sozinha, em fração do que a linha aguenta
const DURA = 1.2; // video: ajuste geral de duração
const CURSO = 1.9; // metros de linha que a ponta da vara ganha do ponto mais baixo ao mais alto (medido no corpo do jogo)

export class Briga {
  /* mundo: { agua(x,z) -> tem água para nadar?, postes: [[x,z,raio]] }, qualidade: fisgada 0..1 */
  constructor({ especie, kg, x, z, px, pz, mundo, qualidade = .8, facil = 0, rnd = Math.random, ficha = null }) {
    const s = this.sp = ficha || ESPECIES[especie]; /* ficha: a mesma espécie com a força da tralha montada (js/equipe.js) */ Object.assign(this, { especie, kg, x, z, px, pz, mundo, facil, R: rnd });
    this.F = s.forca[0] * Math.pow(kg, s.forca[1]); this.massa = kg * 1.6; this.vmax = s.vel * (.92 + .08 * Math.min(2, kg / s.tipico)); this.c = this.F / (this.vmax * this.vmax);
    this.comp = comprimento(especie, kg); this.tau = s.folego * Math.pow(kg, .335); this.e = 1; this.vx = this.vz = 0; this.rumo = Math.atan2(x - px, -(z - pz)); this.quer = this.rumo; this.dir = rnd() < .5 ? -1 : 1;
    const G = this.G = GENIO[especie] || BASE; this.gig = cl((kg - 30) / 75); this.voltas = this.gig > 0 ? Math.floor(1.7 + .9 * this.gig + rnd()) : 0; /* video: gigante (acima de 30 kg): quantas vezes volta a correr quando parece vencido */ this.brio = Math.exp(.2 * (rnd() + rnd() + rnd() - 1.5) * 1.6); this.tau *= DURA * this.brio * (1 - .22 * this.gig) * Math.pow(Math.max(1, kg / 10), -.2); this.calma = cl(55 / this.tau, .3, 1.25) * (1 + .4 * this.gig); /* briga comprida gasta linha e boca mais devagar, senão o grande nunca saía */ this.F *= .93 + .14 * rnd(); this.fa = rnd() * TAU; this.fb = rnd() * TAU; this.nViu = 0; this.zigT = 0; this.peso = 0; this.rege = 0; /* video: nem dois peixes do mesmo peso brigam igual */
    this.L = this.dist; this.longe = this.gig > 0 ? cl((this.dist - 14) / 31) : 0; /* lance: fisgado longe, o gigante dá muito mais minutos de briga; o furo do anzol cresce mais devagar para a chance ser a mesma de perto */ this.h = .8; this.ld = 0; this.fase = 'segura'; this.ft = 0; this.bn = 0; /* video: a fisgada termina com a vara alta */ this.T = 0; this.pico = 0; this.prende = 0; this.solta = 0; this.puxa = 0; this.furo = .42 * (1 - qualidade); this.gasto = 0; this.excesso = 0; this.frouxa = 0; this.poste = 0; this.t = 0; this.resto = 0;
    this.saltos = 0; this.ultSalto = -99; this.contra = 0; this.arrancou = 0; this.mudancas = 0; this.fim = null; this.y = -.4; this.pulso = 0; this.parado = 0; this.cedeu = 0; this.eventos = []; this.dica = {}; this.maxD = 0;
    { const q = CORPO[especie] || [.28, .15]; this.alto = q[0] * this.comp; this.larg = q[1] * this.comp; this.enc = this.rab = this.fuga = this.tEnc = this.tCh = this.perto = this.falta = this.preso = this.saiu = 0; this.tRab = .2; this.df = 0; } // barranco
    this.miudo = cl(1 - kg / s.kg[0]); const mx = (FAIXA[especie] || {}).max || s.kg[1]; this.enorme = kg > s.kg[1] ? cl(Math.log(kg / s.kg[1]) / Math.log(mx / s.kg[1])) : 0; // redondos: fora do porte comum. No porte comum os dois valem 0 e nada muda
    this.estado = ''; this.primeira = 1; const a = G.arr; this.entra('corre', (a[0] + (a[1] - a[0]) * rnd()) * (kg > 18 ? 1.25 : 1) * (.75 + .25 * Math.min(1, kg / s.tipico)) * (1 + .7 * this.gig)); /* video */ this.quer = this.rumo + this.dir * .25; this.primSalto = s.saltos && rnd() < s.saltos.ini ? .7 + rnd() * .9 : 0;
  }
  get dist() { return Math.hypot(this.x - this.px, this.z - this.pz); }
  get dirLinha() { return Math.atan2(this.x - this.px, -(this.z - this.pz)); }
  get limite() { return this.sp.max * (1 - .5 * this.gasto); } // linha gasta aguenta menos
  get tensao() { return this.T / this.sp.max; }
  get forca() { return this.F * (.42 + .58 * Math.pow(this.e, .8)); }
  pesoErra(v) { if (!v.length) return v; const k = this.kg, q = [30, 45, 60, 90]; let j = 0; while (j < 2 && k > q[j + 1]) j++; return v[j] + (v[j + 1] - v[j]) * cl((k - q[j]) / (q[j + 1] - q[j])); } // briga64: castigo conforme o peso do gigante
  avisa(n, d) { this.eventos.push([n, d]); }
  entra(s, t) { if (s !== this.estado) this.mudancas++; this.antes = this.estado; this.estado = s; this.te = t; this.dur = t; this.idade = 0; this.fa = this.R() * TAU; this.avisa('estado', s); }
  /* i: { recolhe:0..1, lado:-1..1, altura:-1..1, freio:0..1, px, pz } */
  passo(dt, i) { if (this.fim) return; this.resto = Math.min(this.resto + dt, .12); while (this.resto >= PASSO && !this.fim) { this.resto -= PASSO; this._p(PASSO, i); } }
  _p(dt, i) {
    const s = this.sp, R = this.R; if (i.px !== undefined) { this.px = i.px; this.pz = i.pz; } this.t += dt; this.idade += dt; this.te -= dt; if (this.te <= 0) this._proximo();
    const S = this.estado, d = this.dist, a = this.dirLinha, F = this.forca, noAr = S === 'salto', T0 = this.T;
    // ---- peixe: para onde quer ir e com que força
    let u = 0, giro = 1.6; this.pux = 0; // pesca75
    const G = this.G;
    if (S === 'corre') { const tt = this.idade; // video: arranca, perde força, dá outro tranco: a linha nunca sai na mesma velocidade
      const pf = G.pf || BASE.pf; u = (this.primeira ? 1.12 : 1) * (1 + G.surto * (.62 * Math.sin(tt * 2.3 + this.fa) + .5 * Math.sin(tt * 5.1 + this.fb))) * (pf[2] + (pf[0] - pf[2]) * Math.exp(-tt / pf[1])) * (pf[3] ? 1 - .7 * Math.exp(-tt / pf[3]) : 1) /* briga64 */ * (this.te < .6 ? .7 + .5 * this.te : 1); if (this.zigT > 0) { this.zigT -= dt; giro = 5; }
      else if (tt > .7 && this.te > .5 && R() < G.zig * dt) { this.zigT = .7; const la = Math.sign(ang(this.quer - a)) || this.dir; this.dir = -la; this.quer = a - la * (.6 + .8 * R()); this.avisa('zig'); } }
    else if (S === 'planta') { u = .5 + .1 * Math.sin(this.t * 2.3); this.quer = a + this.dir * .35; if (T0 < .85 * F) { const q = Math.exp(-9 * dt); this.vx *= q; this.vz *= q; } if (T0 > .42 * F) this.te -= dt * 1.6; } // video: parado e pesado no fundo; só levanta com a vara trabalhando
    else if (S === 'finge') { u = .05; this.quer = a + this.dir * 1.15; giro = .8; } /* video: parece cansado */ else if (S === 'vira') { u = .95; giro = 3.2; } else if (S === 'circula') { const q = this.pux = this._puxo(); u = .5 + .08 * Math.sin(this.t * 1.1) + .45 * q; this.quer = a + this.dir * (1.5 - .1 * Math.sin(this.t * .7) - .5 * cl(q * 2)); }
    else if (S === 'cabeceia') { u = this.T < .05 * s.max ? .8 : .52; } else if (S === 'cansa') { const q = this.pux = this._puxo(), k = cl(q * 2.5); u = .1 + q; this.quer = a + this.dir * (1.15 - .85 * k); giro = .8 + 2.6 * k; } /* pesca75: cansado ele ainda dá puxadas curtas para o fundo; antes ficava parado com a mesma força por segundos */ else if (S === 'vem') { u = .2 + .1 * (this.kg < 5); this.quer = a + Math.PI - this.dir * .35; giro = 3; }
    else if (S === 'sobe') { u = .9; } else if (S === 'planta') { u = .5 + .1 * Math.sin(this.t * 2.3); this.quer = a + this.dir * .12; giro = 1.2; } /* couro: peso parado no fundo */ else if (S === 'respira') { u = .14; } else if (S === 'vencido') { u = i.recolhe ? .03 + .19 * cl((d - 6) / 6) + .12 * cl((d - 20) / 15) : .03; /* briga64: entregue, ele acompanha a linha; se o pescador para, ele para */ this.quer = a + Math.PI; giro = 1; }
    else if (S === 'fuca') { u = .34; this.quer = a + this.dir * .9; giro = 1; } // carpas: colada no fundo, pesa mais do que corre
    if (s.manso && !this.furia && !this.explodiu && !this.primeira && d > s.explode.perto && S !== 'vencido' && !noAr) u *= s.manso; // carpas: capim mansa de longe
    if (this.furia > 0) { this.furia -= dt; if (this.furia > 0 && CORRE[S]) u = s.explode.u; } // carpas: e a explosão perto do pescador
    if (this.frente === undefined) this.frente = a; const gr = this.kg > 30; if (d < (gr ? 6 : 7) && !noAr && S !== 'sobe' && S !== 'vencido') { const fr = ang(a - this.frente), lf = gr ? .8 : d < 3.2 ? .7 : 1; if (Math.abs(fr) > lf) { this.dir = -Math.sign(fr); if (ang(this.quer - a) * this.dir < .6) this.quer = a + this.dir * 1.25; giro = Math.max(giro, gr ? 2.8 : 3); if (!gr) u = Math.max(u, .5); } } // video: perto da mão o peixe volta para a frente; quase nunca dá a volta por trás do pescador
    this.contra = Math.abs(this.ld) > .3 && (CORRE[S] || S === 'circula' || S === 'cabeceia' || S === 'planta') ? -Math.sign(this.ld) * Math.sign(ang(this.quer - a) || this.dir) : 0; const contra = this.contra > 0 && this.T > s.max * .12;
    if (contra) { this.virando = (this.virando || 0) + dt * (.6 + this.T / F); if (this.virando > 1.5 && S !== 'sobe') { this.virando = 0; this.dir *= -1; if (S === 'corre') this.quer = a + this.dir * .5; this.avisa('virou'); } } else this.virando = Math.max(0, (this.virando || 0) - dt);
    const Mf = this.mundo && this.mundo.fundo; if (Mf && !noAr) this._raso(dt, Mf); else this.enc = 0; const enc = this.enc; // barranco: o fundo sobe aos poucos
    this.saiu = Mf && (enc > .06 || this.perto > .4) ? 8 : Math.max(0, this.saiu - dt); if (this.fuga > 0) this.fuga -= dt; if (enc > 0 || this.perto > 0) { if (S !== 'vencido') { let r = ang(this.df - a); if (Math.abs(r) > 1.7) r = Math.sign(r) * 1.7; /* sai em curva para o fundo, sem voltar em cima do pescador */ const ve = this.fuga > 0 ? 14 : this.perto * 1.1 + (this.tEnc > .35 ? 9 * enc : 0); this.desv = cl((this.desv || 0) + ve * dt); const w = S === 'corre' || S === 'cabeceia' || S === 'vira' ? cl(ve * dt) : this.desv; /* vê o raso tarde: chega embalado, encosta e só então vira */ if (Math.abs(ang(this.df - this.rumo)) > .6) { this.quer = ang(this.quer + ang(a + r - this.quer) * w); this.dir = Math.sign(r) || this.dir; giro = Math.max(giro * (1 - .4 * enc), 1.5 + .8 * this.e); } u *= 1 - .5 * enc; if (this.fuga > 0) u = Math.max(u, 1.05); } } else this.desv = 0;
    if (!noAr) { const g = ang(this.quer - this.rumo), m = giro * dt * (this.kg > 30 ? .7 : 1); this.rumo = ang(this.rumo + cl(g, -m, m)); }
    if (d < 2.6 && S !== 'vencido' && !noAr) { u = Math.max(u, .45); this.quer = a + this.dir * .9; }
    const f = noAr ? 0 : u * F, sx = Math.sin(this.rumo), sz = -Math.cos(this.rumo), lx = (this.px - this.x) / d, lz = (this.pz - this.z) / d;
    let v = Math.hypot(this.vx, this.vz), res = noAr ? 0 : this.c * v * (S === 'vencido' ? i.recolhe ? 1.2 : 3 : S === 'cansa' || S === 'respira' || S === 'finge' ? 4.5 - (S === 'cansa' ? 3.3 * cl(this.pux * 2.5) : 0) : this.vx * lx + this.vz * lz > 0 && S !== 'vem' ? 3.5 : 1); // de lado ou puxado de ré, o corpo largo segura muito mais água
    const lat = noAr ? 0 : this.ld * .34 * this.T; // a vara de lado puxa a cabeça para o lado
    const k = 9.81 / this.massa * dt; this.vx += k * (sx * f + lx * this.T - lz * lat - res * this.vx); this.vz += k * (sz * f + lz * this.T + lx * lat - res * this.vz);
    if (S !== 'vencido' && !noAr && d < 3.2) { const vi = this.vx * lx + this.vz * lz; if (vi > 0) { const q = vi * Math.min(1, (3.2 - d) * 9 * dt); this.vx -= lx * q; this.vz -= lz * q; } if (d < 2.3) { this.vx -= lx * 6 * dt; this.vz -= lz * 6 * dt; } } // perto do pescador ele segura firme
    if (S === 'planta') { if (this.T < .85 * F) { const q = Math.exp(-9 * dt); this.vx *= q; this.vz *= q; } if (this.T > .45 * F) this.te -= dt * 1.8; } // couro: grudado, só levanta com força parada e constante
    if (enc > 0) this._raspa(dt, i);
    let nx = this.x + this.vx * dt, nz = this.z + this.vz * dt; const M = this.mundo;
    if (Mf && this.perto > 0) { const s1 = Math.sin(this.df), c1 = -Math.cos(this.df), vs = -(this.vx * s1 + this.vz * c1), mx = Math.max(0, this.fd - this.larg * .45) * 6.5; if (vs > mx) { const q = vs - mx; this.vx += s1 * q; this.vz += c1 * q; nx = this.x + this.vx * dt; nz = this.z + this.vz * dt; } } // chegando na terra ele perde a velocidade aos poucos: quanto menos água, mais devagar
    if (this.falta > 0) { const q = Math.min(.45 * dt, this.falta); nx += Math.sin(this.df) * q; nz -= Math.cos(this.df) * q; } // a cabeça ou o rabo encostou na terra: o corpo escorrega para o fundo
    if (Mf && this.perto > 0) { const pm = this.larg * .45 + .02; if (Mf(nx, nz) < pm && Mf(nx, nz) < Mf(this.x, this.z)) { nx = this.x; nz = this.z; const s1 = Math.sin(this.df), c1 = -Math.cos(this.df), q = Math.min(0, this.vx * s1 + this.vz * c1); this.vx -= s1 * q; this.vz -= c1 * q; } }
    if (M && !M.agua(nx, nz) && !(Mf && (Mf(nx, nz) < .75 || Mf(nx - Math.sin(this.df) * 1.3, nz + Math.cos(this.df) * 1.3) < .05))) { // beirada: raspa a margem e vira para o fundo
      if (M.agua(nx, this.z)) { nz = this.z; this.vz *= .4; } else if (M.agua(this.x, nz)) { nx = this.x; this.vx *= .4; } else { nx = this.x; nz = this.z; this.vx *= -.2; this.vz *= -.2; } if (!this.batia) { this.dir *= -1; this.batia = 1; this.quer = a + this.dir * 1.2; } } else this.batia = 0;
    this.x = nx; this.z = nz;
    // ---- vara: sobe e desce devagar; abaixar dá linha na hora
    this._vara(dt, i); // video: erguer traz o peixe, baixar dá a folga que a carretilha recolhe
    // ---- linha elástica, freio e carretilha
    this.fr = i.freio; const D0 = i.freio * s.max * (this.parado > .35 ? 1.2 : 1), Tl = this.dist + (Math.max(0, this.h) - .45 + .3 * Math.min(0, this.h)) * CURSO /* abaixo da água a ponta quase não muda a linha */ - this.L; let T = Math.max(0, Tl) * s.max / s.curso;
    const cab = S === 'cabeceia' ? 1 : S === 'corre' && G.cabCorre ? G.cabCorre * cl(Math.sin(this.idade * 1.9 + this.fb) * 2 - .8) : S === 'planta' ? .3 : 0;
    if (cab) { const w = this.idade * G.cab[0] * (this.kg > 1.8 * s.tipico ? .8 : 1), n = Math.floor(w), q = Math.sin(w * TAU) * (Math.sin(n * 2.4 + this.fa) > -.45 ? 1 : .25); this.pulso = q * cab; T *= 1 + G.cab[1] * q * cab * (.6 + .4 * this.e); } else this.pulso *= 1 - 8 * dt; // video: cada espécie bate no seu ritmo, com pausas, e a ponta da vara acusa
    const bruto = cl((i.freio - .55) * 3.4), vz = i.recolhe ? i.veloz || 0 : 0 /* pesca75: 0 = manivela normal, 1 = girando a toda */, D = D0 * (1 + .35 * this.prende + 1.15 * vz * (this.trava || 0)) * (this.solta > .1 ? 1 + bruto * .24 * Math.sin(this.t * 58) : 1); /* video: freio apertado sai aos trancos e a vara sente */ let sol = 0; const r0 = T / s.max; if (T > D) { sol = (T - D) / (s.max / s.curso) * Math.min(1, 40 * dt); this.L += sol; } sol /= dt; this.solta += (sol - this.solta) * Math.min(1, 14 * dt); this.parado = this.solta > .08 ? 0 : this.parado + dt;
    this.prende = cl(this.prende + (i.recolhe && this.solta > .12 ? dt / .75 : -5 * dt)); this.trava = cl((this.trava || 0) + (vz > .5 && (this.solta > .06 || T > .45 * s.max) ? dt / .9 : -3 * dt)); /* pesca75: manivela a toda contra peixe que corre segura o carretel: o freio não cede mais, a força sobe e a linha estoura em uns 2 s */ if (this.trava > .3) this.gasto = cl(this.gasto + dt * .10 * vz * this.trava); let rec = 0; if (i.recolhe) { const W = Math.min(Math.max(1.9, (S === 'vencido' ? .35 : GUINCHO) * s.max), Math.max(.5, .9 * s.boca * this.F)) * (1 + .7 * vz); /* briga64: peixe leve não recebe o puxão de peixe grande */ rec = s.rec * (S === 'vencido' ? 1 + .65 * cl((d - 6) / 6) + .5 * cl((d - 20) / 15) : 1) /* briga64: sem briga a manivela gira solta */ * (1 + .75 * cl(1 - r0 / .07)) * (1 + .9 * vz) * i.recolhe * Math.pow(cl(1 - T / Math.min(W, .96 * D)), 1.1); /* video: carretilha não é guincho: com peso na vara a manivela trava, sem peso ela voa */ const m = S === 'vencido' ? 1.2 : 2.1; if (this.L > m) this.L = Math.max(m, this.L - rec * dt); } this.puxa += (rec - this.puxa) * Math.min(1, 12 * dt);
    this.T += (T - this.T) * Math.min(1, 45 * dt); T = this.T; const r = T / s.max; this.pico = Math.max(r, this.pico - .35 * dt); this.maxD = Math.max(this.maxD, d);
    { const v = G.vida || BASE.vida, es = Math.min(1.3, u); this.fr2 = (this.fr2 || 0) + dt * TAU * v[4] * (.55 + .6 * es) * (this.kg > 1.8 * s.tipico ? .8 : 1); this.sente = T * (1 + v[5] * (.45 + .7 * es) * (.4 + .6 * this.e) * Math.sin(this.fr2) * (noAr ? 0 : S === 'vencido' ? .3 : 1) + .07 * cl(this.solta - .8, -.6, 2.6) * (this.solta > .1) + (S === 'vencido' ? (.15 + .13 * Math.min(1, this.kg / 14)) * Math.sin(this.t * 6.5 / (1 + .16 * this.kg)) * (.5 + .5 * Math.sin(this.t * .9 + this.fa)) : 0)); } // pesca75: a batida do rabo chega na ponta da vara no ritmo da espécie. Linha que sai mais depressa pesa um pouco mais; vencido e grande, ele rola pesado de lado. Só mostra: as regras continuam em T
    // ---- fôlego: gasta com o que nada e com o que a linha segura
    const g = (.2 + .5 * u + .85 * Math.min(1.2, T / this.F) * (contra ? 1.4 : 1)) / this.tau; this.e = cl(this.e - g * dt + (T < .07 * F && !i.recolhe && !CORRE[S] && S !== 'vencido' ? .011 * dt : 0) /* briga64: só descansa se o pescador parar de recolher. Antes o balanço da bombeada devolvia o fôlego e o cansado não se entregava */ + (S === 'respira' && r < .3 ? (.03 + .01 * Math.min(1, this.gig * 3)) * dt : 0)); /* briga64 */
    // ---- riscos
    if (i.recolhe && this.solta > .12 && (CORRE[S] || S === 'cabeceia')) this.gasto = cl(this.gasto + dt * .055 * this.calma * (1 - .4 * this.enorme) /* redondos */ * cl(this.F / s.max, .55, 1.5)); // recolher contra a corrida torce e gasta a linha
    if (s.frag && T > .3 * s.max) this.gasto = cl(this.gasto + dt * s.frag * (CORRE[S] || S === 'cabeceia' ? 1.6 : .7)); // tralha fraca para o peixe: a linha vai se gastando só de segurar
    const bk = Math.max(s.boca * this.F, s.bocaMin || 0) /* couro: boca dura */ * .95 + this.miudo * .45 * s.max /* redondos: o miúdo vem de arrasto, não rasga à toa */; if (this.gig > 0) { this.gasto = cl(this.gasto + dt * .26 * Math.min(.3, this.gig) / (1 + 2 * this.gig) * Math.max(0, T / this.limite - .69)); if (T < .3 * F && !i.recolhe && S !== 'vencido') this.e = Math.min(1, this.e + .0012 * dt); } /* video: gigante com freio duro vai comendo a linha; com freio frouxo ele descansa correndo */ let df = .07 / this.tau + Math.min(.4, this.gig) * (.0021 + .013 * cl(T / F - .5)) * (1 - .62 * this.gig) /* video: briga comprida alarga o furo do anzol */ + .3 * Math.max(0, T / bk - .88); // freio demais para o tamanho do peixe rasga a boca
    const freioDuro = df; this.cF = (this.cF || 0) + Math.max(0, df - .002) * dt; /* video: guarda a culpa de cada coisa para dizer por que perdeu */ this.teima = i.recolhe && (CORRE[S] && !(G.pf && this.idade < G.pf[3] * 1) /* briga64: só conta depois que o peixe pesado embala */ || S === 'cabeceia') && T > .3 * F + this.miudo * .14 * s.max && T > .8 * (s.bocaMin || 0) * (s.bocaLeve ? s.bocaLeve + (1 - s.bocaLeve) * cl(this.kg / s.tipico - 1.1) : 1) /* couro */ /* video: até o tamanho comum a boca perdoa menos */ && (rec < .6 * s.rec || T > .9 * F) ? (this.teima || 0) + dt : Math.max(0, (this.teima || 0) - 3 * dt); if (this.teima > 1) df += (G.erra ? this.pesoErra(G.erra.teima) : 1) * .13 * this.calma * (1 - (s.dura || 0)) /* carpas: beiço de borracha aguenta mais */ * cl((this.teima - 1) * 1.4) * (1 - .30 * this.enorme) /* redondos: anzol grande em boca grande demora mais a rasgar */; // insistir na manivela contra a corrida ou a cabeçada
    if (G.erra) { this.erra = i.recolhe && (S === 'cabeceia' || S === 'corre' && this.solta > .12) ? (this.erra || 0) + dt : 0; if (this.erra > G.erra.folga) df += this.pesoErra(G.erra.pena); } // briga64: recolher com a linha saindo ou na cabeçada abre o furo na hora. Quem solta o botão não paga nada
    const semVara = df; if (G.alivio) { // altaT e semLado: há quanto tempo a vara está alta na cabeçada ou do lado errado. Só servem para o aviso na tela
      this.altaT = S === 'cabeceia' && this.h > .4 ? (this.altaT || 0) + dt : 0; if (S === 'cabeceia' && this.h < .4) df *= G.alivio;
      this.semLado = (S === 'corre' || S === 'circula') && this.contra <= 0 && Math.abs(Math.sin(this.rumo - a)) > .4 && T > .1 * s.max ? (this.semLado || 0) + dt : 0; }
    this.cT = (this.cT || 0) + (semVara - freioDuro) * dt;
    if (noAr) { const alta = this.h > .3 || i.recolhe && this.h > .08; /* video */ this.alta = alta; const w = porte(s, this.kg), so = s.saltos.solta; df = alta ? (so[0] + (so[1] - so[0]) * w) * (1 - .12 * this.enorme) /* redondos */ / Math.max(.6, this.durSalto) * (this.h > .6 ? .92 : .66) : .012; }
    this.depois = Math.max(0, (this.depois || 0) - dt); this.furo = cl(this.furo + df * dt * (1 - .65 * this.facil) * (G.boca ?? 0.93) /* briga70: tudo 15% menos difícil */ * (1 - (.28 - .2 * this.gig) * this.longe), 0, noAr || this.depois > .22 ? .99 : 1); if (this.furo >= (this.depois > 0 && this.depois < .22 ? .98 : 1)) return this.perde(noAr || this.depois > 0 ? 'cuspiu' : 'rasgou');
    const lim = this.limite; if (T > lim) { this.excesso += dt; if (this.excesso > .95 + .35 * this.facil) return this.perde(this.gasto > .45 ? 'gastou' : 'arrebentou'); } else this.excesso = Math.max(0, this.excesso - dt * 1.4);
    if (s.dente && !noAr) { this.serra = (this.serra || 0) + dt * s.dente * (.006 + (S === 'cabeceia' ? .27 : .02) * Math.min(1.2, r)); if (this.serra > (this.fio ??= .55 + Math.random() * 1.3)) return this.perde('dente'); } // trairão: cada cabeçada com a linha esticada raspa no dente
    const mole = !noAr && r < .022; if (mole) { this.frouxa += dt * (G.alivio && S === 'cabeceia' && this.h < .4 ? .35 : this.saiu > 0 ? .3 : .85) /* briga70: deitado no raso, ou voltando dele na sua direção, a folga perdoa mais */; /* briga68: baixou a vara na cabeçada, a folga curta não solta o anzol */ const leve = Math.max(0, 1 - porte(s, this.kg) / .55); /* peixe pequeno perdoa mais a linha frouxa; o grande continua igual */ if (this.frouxa > ((s.mole || 2) * (1 + .9 * leve) + .7 * this.facil) * (1 - .42 * this.furo)) return this.perde('escapou'); } else this.frouxa = Math.max(0, this.frouxa - dt * 3);
    let toca = 0; if (M && M.postes && T > .02 * s.max && d > 2) for (const p of M.postes) { const ex = this.x - this.px, ez = this.z - this.pz, q = cl(((p[0] - this.px) * ex + (p[1] - this.pz) * ez) / (d * d)), D2 = Math.hypot(this.px + ex * q - p[0], this.pz + ez * q - p[1]), alt = Math.max(.1, 2.3 + (this.h - .45) * 1.7) /* video: vara alta passa a linha por cima do poste */ * (1 - (q * d - 1.5) / (d - 1.5)); if (q < .985 && D2 < p[2] + .05 && alt < (p[3] ?? .95)) { toca = 1; this.qual = p; break; } } // só onde a linha já desceu abaixo do topo do poste
    this.poste = cl(this.poste + (toca ? dt / 1.7 * (.5 + r) * (contra ? .55 : 1) * (s.raspa || 1) /* trançada corta mais na madeira */ : -dt * .7)); this.toca = toca; if (this.poste >= 1) return this.perde('poste');
    // ---- fundura
    const raso = .1 + .16 * this.comp, fu = s.fundo * cl((this.e - .12) / .55) * cl((d - 2) / 6), al = { planta: .45 + fu, finge: .2 + fu * .6, corre: .3 + fu * .35, vira: .25 + fu * .2, circula: .28 + fu, cabeceia: .2 + fu * .5, cansa: .2 + fu * .8, vem: .3 + fu * .3, planta: .45 + fu, /* couro */ sobe: .1, respira: .02, vencido: .02, fuca: .4 + fu * 1.3 /* carpas */ }[S], cola = G.cola && S !== 'vencido' && S !== 'sobe' ? G.cola * cl((d - 1.5) / 5) * cl((this.e - .08) / .2) : 0; /* briga64: couro não sobe enquanto tem força */
    const erg = cl((this.h - .45) / .55, -1, 1) * cl(T / (.45 * F)) * cl(1.3 - d / 18); // video: vara alta levanta a cabeça do peixe; vara baixa segura ele embaixo
    if (!noAr) this.y += (-((Math.max(al, cola) + Math.max(0, -erg) * .5) * (1 - (cola ? .25 : .6) * Math.max(0, erg)) + raso * (S === 'vencido' ? .2 : S === 'respira' ? .35 : 1)) - this.y) * Math.min(1, dt * (S === 'sobe' ? 4.5 : 1.5));
    if (s.explode && !this.explodiu && !this.arrancou2 && d < s.explode.perto && !noAr && S !== 'sobe') { // carpas: viu o pescador, dispara com tudo; às vezes sai da água
      const X = s.explode; this.explodiu = 1; this.pronto = 0; this.furia = X.tempo[0] + (X.tempo[1] - X.tempo[0]) * R(); this.e = Math.max(this.e, X.folego); this.avisa('viu'); this.dir = R() < .5 ? -1 : 1; if (R() < X.salta) this._sobe(); else { this.entra('corre', this.furia); this.quer = a + this.dir * .45; } return; }
    // ---- perto do pescador: arranca uma última vez; vencido e ao alcance, entrega
    const vezes = s.margem ?? G.medo[1], ve = this.arrancou ? 4.4 : this.nViu ? 4.6 : G.medo[0]; // video: vê o pescador e dispara de novo; cada espécie de mais longe ou mais perto, uma vez ou várias
    if (d < ve && !noAr && S !== 'sobe' && S !== 'vencido' && S !== 'corre' && this.nViu < vezes && this.e > (this.nViu ? .11 : 0) && this.t > (this.tViu || 0)) { this.nViu++; this.tViu = this.t + 3.2; if (d < 4.6 || vezes < 2) this.arrancou = 1; this.avisa('viu'); const q = s.saltos;
      if (q && R() < q.perto * (this.nViu > 1 ? .35 : 1) && this.saltos < q.max + 1) this._sobe(); else { this.dir = R() < .5 ? -1 : 1; this.entra('corre', (1.3 + R() * 1.5) * (this.nViu > 1 ? .8 : 1) * (.7 + .3 * Math.min(1.6, this.kg / s.tipico))); this.quer = a + this.dir * (.15 + .7 * R()); this.e = Math.max(this.e, .19); } }
    if (S === 'vencido' && d < 2.9) { if (!this.pronto) { this.pronto = 1; this.avisa('pronto'); } this.esp = (this.esp || 0) + dt; if (!this.arrancou3 && this.gig > .1 && this.esp > .3) { this.arrancou3 = 1; if (R() < .55 + .4 * this.gig) { this.pronto = 0; this.esp = 0; this.e = .17 + .05 * R(); this.avisa('viu'); this.entra('corre', 2.6 + 2.2 * R()); this.quer = a + this.dir * .3; return; } } // video: vê o passaguá e dá a última arrancada
      if (this.esp > 5 && !this.arrancou2) { this.arrancou2 = 1; if (R() < s.arranque) { this.pronto = 0; this.esp = 0; this.e = .13; this.entra('corre', 1.3 + R()); this.quer = a + this.dir * .8; } } } else if (d > 3.4) this.pronto = 0;
  }
  // ---- barranco: quanto do corpo encosta no chão (enc: 0 nada solto, 1 está deitado no raso) e para que lado fica o fundo (df)
  _raso(dt, Mf) {
    this.rab *= Math.exp(-5 * dt); if ((this.tCh -= dt) <= 0) { this.tCh = .033; const p = Mf(this.x, this.z), H = this.alto; if (p > 3 * H + .7 + this.comp * .4) { this.perto = this.encA = this.falta = 0; } else {
      const g = .35, gx = Mf(this.x + g, this.z) - Mf(this.x - g, this.z), gz = Mf(this.x, this.z + g) - Mf(this.x, this.z - g); if (Math.hypot(gx, gz) > .01) this.df = Math.atan2(gx, -gz);
      const sx = Math.sin(this.rumo) * this.comp * .44, sz = -Math.cos(this.rumo) * this.comp * .44, c = Mf(this.x + sx, this.z + sz), r = Mf(this.x - sx, this.z - sz), k = q => cl((1.5 * H - q) / (1.5 * H - .5 * this.larg)); this.encA = .5 * k(c) + .4 * k(p) + .1 * k(r); this.perto = cl((1.7 * H + .22 - Math.min(p, c)) / (.9 * H + .2)); this.fd = Math.min(p, c + this.comp * .2, r + this.comp * .12); /* a cabeça pode subir um pouco na terra, levada pelo embalo */ this.falta = Math.max(0, this.larg * .3 - Math.min(p, c + this.comp * .2, r + this.comp * .12)); } }
    this.enc += ((this.encA || 0) - this.enc) * Math.min(1, 9 * dt); if (this.enc < .004) this.enc = 0;
    const S = this.estado, R = this.R; if (this.enc > .25) { const v = Math.hypot(this.vx, this.vz); if (!this.noRaso) { this.noRaso = 1; this.lim = .5 + .7 * R(); this.tRab = .12; this.avisa('encalhou', v); }
      const forte = S !== 'vencido' && this.e > .16; this.tEnc += dt; if ((this.tRab -= dt) <= 0) { this.tRab = forte ? .3 + .4 * R() : 1 + 1.6 * R(); const f = forte ? .5 + .5 * this.e : .3; this.rab = f; this.avisa('rabo', f); if (S !== 'vencido') { const q = (.15 + .75 * this.e) * this.enc; this.vx += Math.sin(this.df) * q; this.vz -= Math.cos(this.df) * q; } }
      if ((forte && this.tEnc > this.lim || S !== 'vencido' && this.tEnc > 7) && !(this.fuga > 0)) { this.tEnc = 0; this.lim = 1 + R(); this.fuga = 1.1 + .7 * Math.min(4, this.nD = (this.nD || 0) + 1); /* se não saiu da primeira vez, insiste mais; nunca fica preso no raso comprido */ if (S !== 'corre') this.entra('corre', 1.3 + 1.1 * R()); else this.te = Math.max(this.te, 1.2); this.avisa('dispara', this.e); } } // com força, junta o corpo e dispara para o fundo. Cansado, fica deitado e a linha arrasta
    else if (this.enc < .08) { this.noRaso = this.nD = 0; this.tEnc = 0; } }
  _raspa(dt, i) { // atrito do corpo no barro: tira a velocidade aos poucos. Vencido, nunca segura mais do que a linha puxa
    const n = this.enc, V = S => S === 'vencido', ve = V(this.estado), pu = this.T * 9.81 / this.massa, s1 = Math.sin(this.df), c1 = -Math.cos(this.df); let at = (this.fuga > 0 ? 1.3 : 3.4) * n; if (ve) at = Math.min(at, .15 * pu); const v = Math.hypot(this.vx, this.vz), q = Math.max(0, v - at * dt) / (v || 1) * Math.exp(-(this.fuga > 0 ? .5 : 1.8) * n * dt); this.vx *= q; this.vz *= q;
    const sobe = -(this.vx * s1 + this.vz * c1); if (sobe > 0) { const k = sobe * (1 - Math.exp(-dt * 5 * n * n)); this.vx += s1 * k; this.vz += c1 * k; } /* barranco acima pesa mais */ const de = ve ? Math.min(.8, .35 * pu) * n : .35 * n; this.vx += s1 * de * dt; this.vz += c1 * de * dt;
    if (ve && i.recolhe && n > .3) { const d = this.dist; if (this.dA === undefined || d < this.dA - .15) { this.dA = d; this.preso = 0; } else if ((this.preso += dt) > 2.5) { this.vx += s1 * 1.6 * dt; this.vz += c1 * 1.6 * dt; if (this.preso > 4) { this.preso = 0; this.dA = d + 1; } } } else { this.preso = 0; this.dA = undefined; } } // enroscou numa ponta de terra: escorrega para o fundo e contorna
  // video: a vara na mão. Com o dedo na alavanca quem manda é o jogador: altura e lado seguem o dedo, sem pose pronta e sem volta sozinha; o peso do peixe freia o gesto.
  // h: 1 = lá em cima, .45 = segurando, 0 = baixa, -.5 = ponta enfiada na água. ld: -1 esquerda, 1 direita. i.alvoH e i.alvoL vêm de pescaria.js; sem eles vale altura/lado de -1 a 1.
  // Sem o dedo na alavanca e com o botão apertado ele bombeia sozinho, sem pressa. fase: mando | segura | desce | baixo | ergue | alto | leve. O corpo desenha exatamente esta altura e esta fase.
  _vara(dt, i) {
    const m = i.altura, corre = this.solta > .12, ar = this.estado === 'sobe' || this.estado === 'salto', p = this.peso += (cl((this.T - 1.5) / 9) - this.peso) * (1 - Math.exp(-1.6 * dt)), D = i.freio * this.sp.max; this.tm = (this.tm || 0) + (this.T - (this.tm || 0)) * (1 - Math.exp(-1.6 * dt));
    const manda = i.alvoH !== undefined ? 1 : Math.abs(m) > .05 ? 1 : 0, al = i.alvoL !== undefined ? i.alvoL : i.lado;
    this.leveza = this.estado === 'vencido' && this.dist > (this.leveza ? 5.5 : 7.5) ? 1 : !(this.G.cola && this.kg > 12) && this.tm < (this.leveza ? 1.35 : 1) * (this.kg < 2.6 ? 2.2 : 1.1) ? 1 : 0; this.ft += dt; this.rege = manda ? 1.6 : Math.max(0, this.rege - dt);
    const vai = f => { if (f !== this.fase) { this.fase = f; this.ft = 0; } }, lim = Math.min(.97 * D, .9 * this.sp.boca * this.F), freia = cl((lim - this.T) / (.35 * lim), .06, 1), sobe = (ate, v) => { this.h = Math.min(Math.max(ate, this.h), this.h + v * freia * dt); return this.h >= ate - .004; }, desce = (ate, v) => { this.h = Math.max(Math.min(ate, this.h), this.h - v * dt); return this.h <= ate + .004; }; // com o peixe pesando, a vara sobe devagar
    const vl = manda || Math.abs(al) > .05 ? 5.6 / (1 + .9 * p) : 1.1; this.ld += cl((al - this.ld) * 18, -vl, vl) * dt;
    if (manda) { vai('mando'); const q = i.alvoH !== undefined ? cl(i.alvoH, -.5, 1) : m < 0 ? .5 + m : .5 + .5 * m; this.h += cl((q - this.h) * 18, -4, 3 / (1 + 1.2 * p) * Math.max(corre ? .3 : .1, freia)) * dt; return; }
    const couro = this.G.cola && this.kg > 12 /* briga64 */, dele = this.rege > 0; // acabou de mexer na vara: a volta sozinha sai ligeira e inteira
    if (!i.recolhe || corre || ar) { vai('segura'); const q = corre ? .68 : .55; if (q > this.h) this.h = Math.min(q, this.h + .75 * Math.max(corre ? .5 : 0, freia) * dt); else if (this.T > .08 * this.sp.max) desce(q, .5); return; } // correndo ele levanta a vara e deixa ir; parado não afrouxa a linha
    if (this.leveza) { vai('leve'); const q = .64; q > this.h ? sobe(q, .8) : desce(q, .8); return; }
    if (this.fase === 'segura' || this.fase === 'leve' || this.fase === 'mando') vai(this.h > .3 ? 'desce' : 'baixo'); // apertou: a manivela gira na hora
    if (this.fase === 'desce') { if (this.T > .62 * lim && this.ft > .2) vai('ergue'); else if (desce(.15, couro ? 1.06 : 1.5)) vai('baixo'); }
    else if (this.fase === 'baixo') { if (this.ft > (dele ? .04 : couro ? .75 : .16)) vai('ergue'); }
    else if (this.fase === 'ergue') { if (sobe(dele ? 1 : .88, dele ? 1.1 / (1 + .8 * p) : couro ? .24 : (this.gig > 0 ? .55 : .95) / (1 + .9 * p)) || this.ft > 4.5) { this.bn++; vai('alto'); } }
    else if (this.ft > (dele ? .5 : .3 + .7 * p + (p > .5 && this.bn % 3 === 0 ? .9 : 0))) vai('desce');
  }
  // pesca75: a puxada de quem descansa. Sai do relógio do próprio peixe, sem sorteio novo; vai sumindo com o fôlego
  _puxo() { const v = this.G.vida || BASE.vida, t = this.idade + this.fa / TAU * v[0], n = Math.floor(t / v[0]), s = (t - n * v[0]) / v[1]; if (s >= 1) return 0; const w = .45 + .55 * Math.abs(Math.sin(n * 2.4 + this.fb)), f = v[3] > 1 ? Math.pow(Math.abs(Math.sin(s * v[3] * Math.PI)), .6) : Math.pow(Math.sin(s * Math.PI), .7); return v[2] * w * f * (.2 + .8 * cl((this.e - .1) / .5)); }
  _sobe() { if (this.h < .1 && this.T > .06 * this.sp.max && this.R() < .72) { this.saltos += .5; this.avisa('barrou'); this.entra('corre', 1 + this.R()); this.quer = this.dirLinha + this.dir * .7; return; } // video: com a vara baixa e a linha esticada ele não consegue subir
    const s = this.sp.saltos, M = this.mundo; if (M && M.sob && M.sob(this.x, this.z)) { this.entra('corre', 1.2); this.quer = this.dirLinha + this.dir * .4; return; } // debaixo do píer não pula
    this.hSalto = (s.h[0] + (s.h[1] - s.h[0]) * this.R()) * (.72 + .28 * this.e) * (this.kg > 60 ? .85 : 1);
    // só pula para onde há água até o fim do voo: nem para a margem, nem para cima do píer
    const g = .85 + .55 * this.R(), a = this.dirLinha, livre = q => { for (let k = 0; k <= 7; k += 1) { const x = this.x + Math.sin(q) * k, z = this.z - Math.cos(q) * k; if (M && (M.agua && !M.agua(x, z) || M.sob && M.sob(x, z))) return false; } return true; };
    const q = [a + this.dir * g, a - this.dir * g, a + this.dir * .4].find(livre); if (q === undefined) { this.entra('corre', 1.2); this.quer = a; return; } this.entra('sobe', s.aviso); this.quer = q; }
  _proximo() {
    const s = this.sp, R = this.R, S = this.estado, a = this.dirLinha, e = this.e, q = s.saltos, G = this.G; const er = (lo, hi) => lo + (hi - lo) * R();
    if (S === 'sobe') { this.durSalto = 2 * Math.sqrt(2 * this.hSalto / 9.81) + .12; this.saltos++; this.ultSalto = this.t; this.alta = 0; this.furoIni = this.furo; this.entra('salto', this.durSalto); this.avisa('salto', this.hSalto); return; }
    if (S === 'salto') { this.depois = .5; this.y = -.25; this.avisa('caiu', this.hSalto); this.L = Math.min(this.L, this.dist + .3); const de = q.max > 4 && this.saltos < 3 && R() < .5 && this.t < 12; if (de) return this._sobe(); this.entra('corre', er(.9, 1.7)); this.quer = this.rumo; return; }
    if (e < .085 && S !== 'vencido' && this.voltas > 0) { this.voltas--; this.e = .24 + .12 * R(); this.avisa('renasce'); this.dir = R() < .5 ? -1 : 1; this.entra('corre', er(3.2, 6) * (1 + .4 * this.gig)); this.quer = a + this.dir * er(.05, .5); return; } // video: parecia vencido, disparou de novo
    if (S === 'respira' && this.gig > 0 && R() < .75) { this.quer = a + this.dir * .4; return this.entra('cabeceia', er(1.6, 2.8)); } // video: subiu para respirar e sacode a cabeça na flor d'água
    if (e < .085 || S === 'vencido') { if (S !== 'vencido') this.avisa('vencido'); return this.entra('vencido', 9); }
    if (S === 'finge') { this.avisa('finge'); this.e = Math.min(1, this.e + .05); this.dir = R() < .5 ? -1 : 1; this.entra('corre', er(...s.corrida) * (.7 + .5 * R())); this.quer = a + this.dir * er(.1, .9); return; } // video: era fingimento
    if (S === 'corre' && this.primeira) { this.primeira = 0; if (R() < s.vira) { this.dir *= -1; this.entra('vira', er(.8, 1.4)); this.quer = a + this.dir * er(1.1, 1.7); return; } }
    if (q && this.saltos < q.max && this.t - this.ultSalto > q.pausa && this.dist > 4 && e > .16 && R() < q.chance * (1 - .3 * this.enorme) /* redondos: gigante pula menos */) return this._sobe();
    this.dir = R() < .5 ? -1 : 1; const al = this.mundo && this.mundo.alvoPoste && e > .15 && (S !== 'corre' || G.abrigo && this.antes !== 'corre') && R() < s.poste ? this.mundo.alvoPoste(this) : null; if (al) { this.quer = Math.atan2(al[0] - this.x, -(al[1] - this.z)); this.dir = Math.sign(ang(this.quer - a)) || 1; this.avisa('poste'); return this.entra('corre', er(1.8, 3)); } // vai para debaixo do píer
    if (s.fuca && S !== 'fuca' && S !== 'cansa' && this.dist > 5 && e > .2 && R() < s.fuca) { this.avisa('fuca'); return this.entra('fuca', er(1.6, 3)); } // carpas
    const w = R(), can = .3 + .32 * (1 - e), calmo = S === 'cansa' || S === 'respira' || S === 'planta', T = this.kg > 50 ? 2 : this.kg > 35 ? 1.45 : this.kg > 18 ? 1.2 : 1;
    if (s.respira && e < .85 && S !== 'respira' && (R() < s.respira * (1 + this.gig) && this.t - (this.ultAr || 0) > 14 - 4 * this.gig || G.ar && this.t - (this.ultAr || 0) > G.ar) /* briga64: ele precisa do ar */) { this.ultAr = this.t; this.entra('respira', this.kg > 30 ? 2.4 : 1.8); this.avisa('respira'); return; }
    if (s.planta && S !== 'planta' && e > .2 && R() < s.planta) return this.entra('planta', er(3, 6) * Math.sqrt(T)); // couro
    if (S !== 'planta' && this.dist > 5 && e > .16 && R() < (s.planta ?? G.planta)) { this.avisa('planta'); return this.entra('planta', er(2.4, 5) * Math.sqrt(T)); } // video: para pesado no fundo
    if (this.dist < 7.5 && e > .1 && S !== 'circula' && this.mundo && this.mundo.sob && this.mundo.sob(this.px, this.pz) && R() < G.pier) { this.avisa('roda'); return this.entra('circula', er(2.4, 4.6) * T); } // video: rodando embaixo do píer
    if (!calmo && e < .72 && e > .13 && R() < G.finge * .5) return this.entra('finge', er(1.8, 3.4)); // video
    if (!calmo && w < can + .3) return this.entra('cansa', er(2.4, 4.2) * Math.min(T, 1.45 - .2 * this.gig) /* video: descanso curto no gigante, para a briga comprida não virar repetição */ * (1 + .7 * (1 - e))); if (w > 1 - s.vem && this.dist > 8 && e > .3) { this.avisa('vem'); return this.entra('vem', er(1.4, 2.4)); }
    const x = R() * (1.05 + s.circula + s.cabeca); if (x < s.circula + .25) return this.entra('circula', er(2.6, 5) * T); if (x < s.circula + .25 + s.cabeca) { this.quer = a + this.dir * .3; return this.entra('cabeceia', er(1.2, 2.2) * Math.sqrt(T)); }
    const lon = e > .25 && R() < G.longa + .3 * this.gig ? 1.7 + 1.1 * R() : .5 + .8 * R(); /* video: corrida curta, média e de vez em quando uma que esvazia a carretilha */ this.entra('corre', er(...s.corrida) * (.45 + .45 * e) * Math.sqrt(T) * lon * (1 + .5 * this.gig)); this.quer = a + this.dir * er(.05, lon > 1.6 ? .5 : 1);
  }
  perde(c) { this.porque = (c === 'gastou' || c === 'arrebentou' || c === 'rasgou') && this.trava > .3 ? 'Recolheu rápido demais' /* pesca75 */ : c === 'escapou' ? 'Deu folga na linha' : c === 'rasgou' ? (this.cT || 0) >= (this.cF || 0) * .8 ? 'Recolheu com ele correndo' : 'Freio alto demais' : c === 'gastou' || c === 'arrebentou' ? this.fr > .6 ? 'Freio alto demais' : 'Recolheu com ele correndo' : ''; // video
    this.fim = c; this.avisa('perdeu', c); }
  // perigos que o jogador consegue ver e ouvir, de 0 a 1
  get perigo() { return { linha: cl(this.excesso / .95 + Math.max(0, this.T / this.limite - .86) * 3), frouxa: cl(this.frouxa / 1.4), anzol: this.estado === 'salto' && this.alta ? 1 : cl((this.furo - .62) / .3), poste: this.poste }; }
}
export const AVISO_MAO = { partiu: ['A vara quebrou!', 'Era peixe grande'], /* // iscas */ grande: ['Arrebentou', 'Peixe grande demais para a vara de mão'], ponteira: ['Quebrou a ponta', 'Não levante o peixe com a vara em pé'] }; // vara de mao
export const AVISO_PERDA = { dente: ['Cortou no dente', 'Peixe de dente pede cabo de aço no líder'], arrebentou: ['Arrebentou', 'A linha passou do limite'], gastou: ['A linha partiu', 'Recolher contra a corrida gasta a linha'], escapou: ['Escapou', 'A linha ficou frouxa'], rasgou: ['Soltou o anzol', 'Freio apertado demais abre o furo'], cuspiu: ['Cuspiu o anzol', 'No salto, abaixe a vara'], poste: ['Cortou no poste', 'Leve o peixe para longe do píer'] };
