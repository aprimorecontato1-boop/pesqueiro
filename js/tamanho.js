// Tamanho dos peixes: do filhote que se pega em pesqueiro ao maior registrado. Tudo em quilos; as fontes de cada número estão no caderno da frente (OBSERVADO.md).
// min = menor que morde o anzol; meio = o que mais sai; tipico = adulto que o modelo 3D representa; max = maior registrado; jeito = como o corpo muda ao crescer.
const cl = (x, a, b) => x < a ? a : x > b ? b : x;
import { pesosDoLago } from './lagos.js'; // lago2: a represa tem peixe maior que a casa
export const FAIXA = {
  tambaqui: { min: .6, meio: 9, tipico: 14, max: 46, jeito: 'redondo' },
  tambacu: { min: .6, meio: 8, tipico: 12, max: 40, jeito: 'redondo' },
  pacu: { min: .3, meio: 2.8, tipico: 4, max: 20, jeito: 'redondo' },
  pirarara: { min: 1.5, meio: 14, tipico: 18, max: 70, jeito: 'couro' },
  salmao: { min: 3, meio: 14, tipico: 16, max: 44.1, jeito: 'longo' }, truta: { min: .4, meio: 2.6, tipico: 3, max: 12, jeito: 'longo' },
  esturjao: { min: 4, meio: 34, tipico: 38, max: 300, jeito: 'couro' },
  bass: { min: .4, meio: 1.9, tipico: 2, max: 7.8, jeito: 'longo' }, crappie: { min: .15, meio: .45, tipico: .5, max: 1.7, jeito: 'longo' }, amia: { min: .8, meio: 2.4, tipico: 2.6, max: 8.6, jeito: 'longo' },
  taimen: { min: 3, meio: 15, tipico: 17, max: 45.8, jeito: 'longo' }, lenok: { min: .5, meio: 1.9, tipico: 2, max: 8, jeito: 'longo' }, timalo: { min: .2, meio: .65, tipico: .7, max: 1.8, jeito: 'longo' },
  tigre: { min: .5, meio: 3.2, tipico: 4.5, max: 15, jeito: 'longo' }, vundu: { min: 2, meio: 17, tipico: 20, max: 55, jeito: 'couro' }, africano: { min: .6, meio: 4, tipico: 5, max: 28, jeito: 'couro' },
  perca: { min: 1.5, meio: 19, tipico: 20, max: 120, jeito: 'longo' },
  marlim: { min: 18, meio: 110, tipico: 110, max: 420, jeito: 'longo' }, listrado: { min: 9, meio: 50, tipico: 52, max: 190, jeito: 'longo' }, mahi: { min: .8, meio: 7.5, tipico: 8, max: 36, jeito: 'longo' }, galo: { min: 1, meio: 11, tipico: 12, max: 50, jeito: 'longo' },
  siluro: { min: 2, meio: 22, tipico: 24, max: 130, jeito: 'couro' },
  piraiba: { min: 3, meio: 24, tipico: 30, max: 150, jeito: 'couro' },
  jau: { min: 2, meio: 15, tipico: 18, max: 100, jeito: 'couro' },
  pintado: { min: 1, meio: 8, tipico: 10, max: 100, jeito: 'couro' },
  carpa: { min: .4, meio: 4, tipico: 5, max: 34.3, jeito: 'carpa' },
  capim: { min: .5, meio: 5.5, tipico: 7, max: 39.7, jeito: 'longo' },
  cabecuda: { min: .8, meio: 8, tipico: 10, max: 44, jeito: 'cabecuda' },
  tilapia: { min: .15, meio: .8, tipico: 1, max: 6, jeito: 'carpa' },
  piau: { min: .2, meio: 1, tipico: 1.3, max: 5.3, jeito: 'longo' },
  matrinxa: { min: .25, meio: 1.6, tipico: 2, max: 6, jeito: 'longo' },
  dourado: { min: .4, meio: 4.5, tipico: 6, max: 25.3, jeito: 'longo' },
  tucunare: { min: .3, meio: 1.1, tipico: 1.4, max: 4.9, jeito: 'longo' }, // artificial
  trairao: { min: 1, meio: 5, tipico: 6, max: 25, jeito: 'longo' },
  pirarucu: { min: 3, meio: 38, tipico: 45, max: 200, jeito: 'longo' },
};
// Isca grande espanta o miúdo; massinha e minhoca atraem o miúdo. Multiplica o peso do meio.
const PUXA = { artificial: 1.05, helice: 1.05, meiaagua: 1.05, /* artificial */ racao: 1, chicotinho: 1, fruta: 1.05, viva: 1.15, massa: .8, minhoca: .65, milho: .85, queijo: .9 };
/** Sorteia o peso (kg). Cauda longa para cima: peixe grande é raro e recorde é muito raro. isca = id de dados/iscas.json (ou um número que multiplica o meio); rnd = sorteio de 0 a 1. */
export function sorteia(id, isca, rnd = Math.random) {
  const F = { ...FAIXA[id], ...pesosDoLago(id) }, m = cl(F.meio * (typeof isca === 'number' ? isca : PUXA[isca] || 1), F.min * 1.3, F.max * .6);
  for (let i = 0; i < 6; i++) { const g = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()), kg = m * Math.exp(g * (g < 0 ? Math.log(m / F.min) / 2.6 : Math.log(F.max / m) / 3.5)); if (kg >= F.min && kg <= F.max) return kg; }
  return m;
}
// Expoentes: quanto cada medida muda quando o peso muda (0 = acompanha o corpo). Olho cresce menos que o corpo; o velho engorda para os lados.
// Redondos: pela condição k = kg/m³ de 1 kg com 36 cm (21) a 44 kg com 1,10 m (33). Outros: b do comprimento-peso perto de 3,05 a 3,1.
const JEITO = { cabecuda: { olho: -.115, alto: .035, largo: .065, cabeca: 0, nad: -.03 }, // carpas: na foto a cabeça da grande não encolhe
  redondo: { olho: -.115, alto: .035, largo: .045, cabeca: -.022, nad: -.035 }, couro: { olho: -.13, alto: .025, largo: .07, cabeca: -.012, nad: -.03 },
  carpa: { olho: -.115, alto: .035, largo: .065, cabeca: -.022, nad: -.03 }, longo: { olho: -.115, alto: .03, largo: .055, cabeca: -.018, nad: -.03 } };
// peixefis: quanto enche do peixe médio até o recorde: ventre, flanco, dorso, pedúnculo. Medido na malha: antes o corpo era fino demais para o peso (dourado 1,4 kg por litro; peixe de verdade fica perto de 1,0).
const GORDO = { trairao: [.16, .16, .06, 0], dourado: [.30, .27, .09, 0], piau: [.26, .20, .06, 0], matrinxa: [.26, .20, .06, 0], tambaqui: [0, .05, .03, 0], tambacu: [0, .05, .04, 0], pacu: [0, .04, .02, 0], tilapia: [.08, .10, .04, 0], carpa: [.07, .13, .05, -.03], capim: [.10, .10, .03, 0], cabecuda: [.24, .08, .02, -.05], pirarucu: [.30, .08, 0, -.14], pirarara: [.16, .14, 0, -.04], pintado: [.12, .12, 0, 0], siluro: [.16, .12, 0, -.06], marlim: [.14, .12, .03, 0], listrado: [.12, .10, .02, 0], mahi: [.16, .12, .14, 0], galo: [.14, .12, .04, 0], perca: [.14, .16, .04, -.02], tigre: [.18, .18, .05, 0], vundu: [.16, .12, 0, -.05], africano: [.12, .10, 0, -.02], taimen: [.12, .12, .02, 0], lenok: [.12, .12, .02, 0], timalo: [.10, .10, .02, 0], bass: [.10, .20, .05, 0], crappie: [.08, .08, .03, 0], amia: [.12, .12, .04, 0], esturjao: [.14, .10, 0, -.04], salmao: [.20, .16, .05, 0], truta: [.18, .15, .05, 0], piraiba: [.18, .16, .02, 0], jau: [.20, .14, .02, 0] };
// quem já vem cheio da malha nova enche menos: volume da malha (comprimento 1) magra e cheia, e quanto a cheia ainda ganha
const CHEIO = { dourado: [.0189, .0254, [.12, .08, .02, 0]], piau: [.0180, .0250, [0, 0, 0, 0]] };
export const gordura = (id, kg, vol = 0) => { const F = FAIXA[id], H = CHEIO[id], c = H ? cl((vol - H[0]) / (H[1] - H[0]), 0, 1) : 0, G = GORDO[id] && GORDO[id].map((v, i) => H ? v + (H[2][i] - v) * c : v); if (!F || !G) return null; const k0 = F.meio * .35, g = cl(Math.log(kg / k0) / Math.log(F.max / k0), 0, 1); return G.map(v => v * g); };
/** Multiplicadores sobre o modelo, que é o adulto típico. cor: -1 = pintura de jovem, 0 = adulto, 1 = velho. */
export function proporcao(id, kg) {
  const F = FAIXA[id]; if (!F || !(kg > 0)) return { olho: 1, alto: 1, largo: 1, cabeca: 1, nad: 1, cor: 0 };
  const J = JEITO[F.jeito], r = cl(kg, F.min * .8, F.max * 1.1) / F.tipico, p = e => Math.pow(r, e), c = r < 1 ? -Math.log(r) / Math.log(F.min / F.tipico) : Math.log(r) / Math.log(F.max / F.tipico);
  return { olho: p(J.olho), alto: p(J.alto), largo: p(J.largo), cabeca: p(J.cabeca), nad: p(J.nad), cor: cl(r < 1 ? -Math.abs(c) : c, -1, 1) };
}
/** Comprimento total em metros: kg = k · alto · largo · m³, com k do adulto típico (o mesmo de VIVO e ESPECIES). Peixe velho é mais grosso, então mais pesado no mesmo comprimento. */
export function metros(id, kg, k) { const p = proporcao(id, kg); return Math.cbrt(kg / (k * p.alto * p.largo)); }

/** o maior que pode sair desta espécie no lago aberto */
export const maximo = id => ({ ...FAIXA[id], ...pesosDoLago(id) }).max || Infinity;
