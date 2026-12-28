// Tamanho dos peixes: do filhote que se pega em pesqueiro ao maior registrado. Tudo em quilos; as fontes de cada número estão no caderno da frente (OBSERVADO.md).
// min = menor que morde o anzol; meio = o que mais sai; tipico = adulto que o modelo 3D representa; max = maior registrado; jeito = como o corpo muda ao crescer.
const cl = (x, a, b) => x < a ? a : x > b ? b : x;
export const FAIXA = {
  tambaqui: { min: .6, meio: 9, tipico: 14, max: 46, jeito: 'redondo' },
  tambacu: { min: .6, meio: 8, tipico: 12, max: 40, jeito: 'redondo' },
  pacu: { min: .3, meio: 2.8, tipico: 4, max: 20, jeito: 'redondo' },
  pirarara: { min: 1.5, meio: 14, tipico: 18, max: 70, jeito: 'couro' },
  pintado: { min: 1, meio: 8, tipico: 10, max: 100, jeito: 'couro' },
  carpa: { min: .4, meio: 4, tipico: 5, max: 34.3, jeito: 'carpa' },
  capim: { min: .5, meio: 5.5, tipico: 7, max: 39.7, jeito: 'longo' },
  cabecuda: { min: .8, meio: 8, tipico: 10, max: 44, jeito: 'carpa' },
  tilapia: { min: .15, meio: .8, tipico: 1, max: 6, jeito: 'carpa' },
  piau: { min: .2, meio: 1, tipico: 1.3, max: 5.3, jeito: 'longo' },
  matrinxa: { min: .25, meio: 1.6, tipico: 2, max: 6, jeito: 'longo' },
  dourado: { min: .4, meio: 4.5, tipico: 6, max: 25.3, jeito: 'longo' },
  pirarucu: { min: 3, meio: 38, tipico: 45, max: 200, jeito: 'longo' },
};
// Isca grande espanta o miúdo; massinha e minhoca atraem o miúdo. Multiplica o peso do meio.
const PUXA = { artificial: 1.05, racao: 1, chicotinho: 1, fruta: 1.05, viva: 1.15, massa: .8, minhoca: .65, milho: .85, queijo: .9 };
/** Sorteia o peso (kg). Cauda longa para cima: peixe grande é raro e recorde é muito raro. isca = id de dados/iscas.json (ou um número que multiplica o meio); rnd = sorteio de 0 a 1. */
// Por enquanto o pirarucu sorteado para em 90 kg (o maior que o jogo já tinha): acima disso ele não pode ser erguido no colo, e a foto do gigante na água ainda não existe.
const TETO = { pirarucu: 90 };
export function sorteia(id, isca, rnd = Math.random) {
  const F = { ...FAIXA[id], max: Math.min(FAIXA[id].max, TETO[id] || 1e9) }, m = cl(F.meio * (typeof isca === 'number' ? isca : PUXA[isca] || 1), F.min * 1.3, F.max * .6);
  for (let i = 0; i < 6; i++) { const g = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()), kg = m * Math.exp(g * (g < 0 ? Math.log(m / F.min) / 2.6 : Math.log(F.max / m) / 3.5)); if (kg >= F.min && kg <= F.max) return kg; }
  return m;
}
// Expoentes: quanto cada medida muda quando o peso muda (0 = acompanha o corpo). Olho cresce menos que o corpo; o velho engorda para os lados.
// Redondos: pela condição k = kg/m³ de 1 kg com 36 cm (21) a 44 kg com 1,10 m (33). Outros: b do comprimento-peso perto de 3,05 a 3,1.
const JEITO = {
  redondo: { olho: -.115, alto: .02, largo: .11, cabeca: -.022, nad: -.035 }, couro: { olho: -.13, alto: .025, largo: .07, cabeca: -.012, nad: -.03 },
  carpa: { olho: -.115, alto: .035, largo: .065, cabeca: -.022, nad: -.03 }, longo: { olho: -.115, alto: .03, largo: .055, cabeca: -.018, nad: -.03 } };
/** Multiplicadores sobre o modelo, que é o adulto típico. cor: -1 = pintura de jovem, 0 = adulto, 1 = velho. */
export function proporcao(id, kg) {
  const F = FAIXA[id]; if (!F || !(kg > 0)) return { olho: 1, alto: 1, largo: 1, cabeca: 1, nad: 1, cor: 0 };
  const J = JEITO[F.jeito], r = cl(kg, F.min * .8, F.max * 1.1) / F.tipico, p = e => Math.pow(r, e), c = r < 1 ? -Math.log(r) / Math.log(F.min / F.tipico) : Math.log(r) / Math.log(F.max / F.tipico);
  return { olho: p(J.olho), alto: p(J.alto), largo: p(J.largo), cabeca: p(J.cabeca), nad: p(J.nad), cor: cl(r < 1 ? -Math.abs(c) : c, -1, 1) };
}
/** Comprimento total em metros: kg = k · alto · largo · m³, com k do adulto típico (o mesmo de VIVO e ESPECIES). Peixe velho é mais grosso, então mais pesado no mesmo comprimento. */
export function metros(id, kg, k) { const p = proporcao(id, kg); return Math.cbrt(kg / (k * p.alto * p.largo)); }
