// Tralha montada na cabana: quanto o conjunto aguenta, quem quebra primeiro, e o que isso muda na pesca. Só conta; não desenha nada.
// Com o conjunto recomendado para cada peixe os números são os mesmos de briga.js: a briga aprovada não muda. Forças em quilos.
import { ESPECIES } from './briga.js';
import { ajuda } from './colecao.js'; // coleção: o modelo da vara e do carretel
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;

// as listas moram em dados/pecas.json (para crescer sem mexer no código); carregaPecas enche estas aqui antes de a tela abrir
export const VARAS = [], CARRETEIS = [], LINHAS = [], LIDERES = [], PONTAS = [], MONTAGENS = {}, ISCAS = {}, CONJUNTOS = [];
export function carregaPecas(d) { for (const [L, n] of [[VARAS, 'varas'], [CARRETEIS, 'carreteis'], [LINHAS, 'linhas'], [LIDERES, 'lideres'], [PONTAS, 'pontas'], [CONJUNTOS, 'conjuntos']]) L.splice(0, L.length, ...(d[n] || [])); Object.assign(MONTAGENS, d.montagens); Object.assign(ISCAS, d.iscas); if (d.semMolinete) { CARRETEIS.splice(0, 9, ...CARRETEIS.filter(c => c.id !== 'molinete')); for (const c of CONJUNTOS) c.carretel = 'carretilha'; } /* "semMolinete": true em pecas.json tira o molinete da prateleira e da mão */ return d; }
/** Iscas da vara armada: o texto só promete peixe que já existe no jogo. */
import { texto as textoIsca } from './quempega.js'; import { LAGOS } from './lagos.js'; // iscas: até três peixes, do que mais pega para o que menos pega
export function iscasDaCasa(D, onde = globalThis.LAGO) { const LG = LAGOS[onde] || {}, vive = e => !LG.regra || LG.peixes[e], nm = q => Object.entries(q || {}).filter(([e]) => ESPECIES[e] && vive(e)).sort((a, b) => b[1] - a[1]).map(([e]) => ESPECIES[e].nome); const nome = k => ESPECIES[k] && ESPECIES[k].nome, lago = LG.peixes; for (const e of D.estilos) for (const i of e.iscas) { const a = (LG.apelido || {})[i.id]; /* a mesma isca com o nome de lá */ if (a || i.n0) { i.n0 ||= i.nome; i.nome = a || i.n0; } } for (const e of D.estilos) for (const i of e.iscas) if (e.id === 'carretilha') { const Q = (LG.quem || {})[i.id]; if (Q || i.q0) { i.q0 ||= i.quem || {}; i.quem = { ...i.q0, ...(Q || {}) }; } i.peixe = textoIsca(i, nome, lago); } else if (e.id === 'espera') { i.q0 ||= i.quem; i.quem = { ...i.q0, ...((LG.quem || {})[i.id] || {}) }; /* o mesmo bicho de isca chama outro peixe em outro rio */ const q = nm(i.quem).length ? i.quem : e.provisorio; if (nm(q).length) i.peixe = textoIsca({ quem: Object.fromEntries(Object.entries(q).filter(([e]) => vive(e))) }, nome); } return D; } // iscas
export const vara = id => VARAS.find(v => v.id === id) || VARAS[1], linha = id => LINHAS.find(l => l.id === id) || LINHAS[1], carretel = id => CARRETEIS.find(c => c.id === id) || CARRETEIS[0], lider = id => LIDERES.find(l => l.id === id) || LIDERES[0]; // escolha antiga, sem carretel nem líder: carretilha e sem líder, os números de antes
/** conjunto recomendado para cada peixe: o que o jogo usava antes de existir a cabana */
export const IDEAL = { matrinxa: ['leve', 'l30'], dourado: ['media', 'l40'], tambaqui: ['pesada', 'l50'], tambacu: ['pesada', 'l50'], pirarucu: ['extra', 'l80'], tilapia: ['mao', 'l30'], piau: ['mao', 'l30'], pacu: ['media', 'l40'], tucunare: ['media', 'l40'], trairao: ['pesada', 'l50'], carpa: ['pesada', 'l40'], capim: ['pesada', 'l50'], cabecuda: ['pesada', 'l50'], pintado: ['fundo', 'l80'], siluro: ['fundo', 'l80'], marlim: ['fundo', 'l80'], listrado: ['fundo', 'l80'], mahi: ['media', 'l40'], galo: ['pesada', 'l50'], perca: ['pesada', 'l50'], tigre: ['media', 'l40'], vundu: ['fundo', 'l80'], africano: ['pesada', 'l50'], taimen: ['pesada', 'l50'], lenok: ['media', 'l40'], timalo: ['leve', 'l30'], bass: ['media', 'l40'], crappie: ['leve', 'l30'], amia: ['pesada', 'l50'], esturjao: ['fundo', 'l80'], salmao: ['pesada', 'l50'], truta: ['media', 'l40'], piraiba: ['fundo', 'l80'], jau: ['fundo', 'l80'], pirarara: ['fundo', 'l80'] };

/** junta as peças. especie: o peixe que a isca chama. mais: { carretel, lider, isca } (isca = peso 'leve' ou 'pesada'). Sem "mais", ou com carretilha e sem líder, a conta é a de antes */
export function monta(idVara, idLinha, especie, mais = {}) {
  const v = vara(idVara), l = linha(idLinha), s = ESPECIES[especie], mao = v.id === 'mao', c = carretel(mao ? '' : mais.carretel), ld = mao ? lider('sem') : lider(mais.lider), freio = mao ? 0 : c.freio[v.id], ideal = s.max;
  // elo mais fraco: quem cede primeiro. O freio só conta quando segura menos que a vara e a linha
  let max = mao ? s.max : Math.min(v.max, l.max), elo = mao || v.max <= l.max * 1.0 ? 'vara' : 'linha'; if (!mao && ld.max && ld.max < max) { max = ld.max; elo = 'lider'; } if (!mao && freio < max) { max = freio; elo = 'freio'; }
  const falta = max / ideal, vista = ld.aco && (especie === 'dourado' || especie === 'tigre') ? l.vista || l.max /* dourado se pesca com cabo de aço: não custa espera */ : ld.vista || (ld.max ? Math.min(l.vista || l.max, ld.max) * .8 : l.vista || l.max) /* multifilamento não é transparente: aparece mais do que a força diz */, grossa = mao ? 1 : vista / linha(IDEAL[especie][1]).max; // o líder transparente é o que o peixe vê
  // linha grossa aparece na água: a espera cresce. Linha fina demais para o peixe não ajuda além do normal
  const espera = grossa > 1.05 ? cl(1 + .45 * Math.log2(grossa), 1, 1.9) : grossa < .95 ? cl(1 + .12 * Math.log2(grossa), .82, 1) : 1;
  // molinete: a linha sai do carretel parado, isca leve vai mais longe; linha grossa e dura sai pior
  const lance = mao ? 1 : v.lance * (mais.isca === 'leve' ? c.leve : 1) * (!l.tipo && l.max >= 17 ? c.grossa : 1) /* a trançada é fina e mole: não sofre no molinete */;
  /* peixe de couro gigante: a vara certa para ele é a de espera, mesmo segurando menos que a maior vara. Aí a nota compara com ela; a briga não muda */
  const I = IDEAL[especie], serve = !mao && I && I[0] === v.id && v.max < ideal ? max / v.max : falta;
  const nota = serve >= .97 ? (serve > 1.7 ? 'forte' : 'bom') : serve >= .55 ? 'risco' : 'fraco';
  const aj = ajuda(v.id, c.id, mais.troca); /* peça de série: tudo 1, os números de sempre */
  return { vara: v.id, linha: l.id, carretel: c.id, lider: ld.id, max, modelo: aj, rec: mao ? s.rec : v.rec * aj.rec, curso: mao ? s.curso : v.curso * (l.estica || 1) * aj.curso, seca: mao ? 0 : l.tipo ? 1 : 0, raspa: mao ? 1 : l.raspa || 1, lance: lance * aj.lance, espera, elo, folga: falta, nota, especie, forcas: mao ? [] : [['vara', 'Vara', v.max], ['freio', 'Freio', freio], ['linha', 'Linha', l.max], ...(ld.max ? [['lider', 'Líder', ld.max]] : [])] };
}
/** vara e linha certas para o peixe que a isca chama: conjunto fechado. Só encurta um pouco a espera, nunca muda a briga */
export const fechado = (q, especie) => { const i = IDEAL[especie]; return !!i && q.vara !== 'mao' && q.vara === i[0] && q.linha === i[1] && (!ESPECIES[especie].dente || q.lider === 'aco'); };
export const COR = { bom: 'verde', forte: 'amarelo', risco: 'amarelo', fraco: 'vermelho' };
/** uma frase curta, do jeito que um amigo falaria */
export function conselho(m) {
  const s = ESPECIES[m.especie], n = s.nome.toLowerCase(), q = { vara: 'a vara', linha: 'a linha', lider: 'o líder', freio: 'o freio do molinete' }[m.elo];
  if (m.vara === 'mao') return 'Pronta. Na vara de mão quem segura é o seu braço.';
  if (m.nota === 'fraco' && m.elo === 'freio') return `Fraco para ${n}. O freio do molinete não segura a corrida. A carretilha segura.`;
  if (m.nota === 'fraco') return `Fraco para ${n}. Se ele correr, ${q} quebra primeiro.`;
  if (m.nota === 'risco') return `Dá, mas no limite. ${q[0].toUpperCase() + q.slice(1)} é o ponto fraco: ${m.elo === 'freio' ? 'deixe correr.' : 'freio solto.'}`;
  if (m.nota === 'forte') return `Sobra força. ${/^(carpa|matrinx|til|pirarara)/.test(n) ? 'A' : 'O'} ${n} pode refugar, e freio apertado rasga a boca.`;
  if (s.dente && m.lider !== 'aco') return `Aguenta, mas o ${n} corta linha no dente. Ponha o cabo de aço.`;
  return m.espera > 1.05 && m.seca ? `Aguenta bem, mas a trançada aparece e o ${n} demora mais. ${m.lider === 'sem' ? 'Ponha um líder.' : 'Líder mais fino ajuda.'}` : m.espera > 1.05 ? `Aguenta bem, mas a linha grossa aparece e o ${n} demora mais.` : `Conjunto certo para ${n}.`;
}
/** ficha do peixe para a briga: a mesma de briga.js com a força do conjunto */
export const ficha = (especie, m) => { const s = ESPECIES[especie]; if (!m || m.vara === 'mao') return s; const f = m.folga;
  // sobrando força, o freio fica mais bruto a cada ponto, mas ainda dá para soltar e pescar; faltando força, a linha se gasta enquanto segura
  return { ...s, dente: s.dente ? m.lider === 'aco' ? 0 : m.lider === 'f90' ? .45 : m.lider === 'f60' ? .75 : 1 : 0 /* dente que corta: só o cabo de aço zera, linha grossa ajuda */, rec: m.rec, curso: m.curso, raspa: m.raspa, max: f > 1.1 ? s.max * (1.1 + .33 * Math.log2(f / 1.1)) : m.max, frag: f < .9 ? .0135 * Math.pow(1 / f - 1, .8) : 0 }; };

// Quanto cada peixe está comendo em cada tempo, de 0 a 1. Ordem geral pela pesquisa (calor e fim de tarde: peixe em cima; frio e chuva forte: peixe no fundo); os números são estimativa do jogo.
export const ATIVIDADE = {
  dourado: { sol: .6, tarde: .95, nevoa: .8, garoa: .75, chuva: .6, temporal: .35 }, matrinxa: { sol: .75, tarde: .9, nevoa: .55, garoa: .8, chuva: .6, temporal: .3 }, tambaqui: { sol: .85, tarde: .9, nevoa: .45, garoa: .6, chuva: .45, temporal: .3 },
  tambacu: { sol: .9, tarde: .9, nevoa: .45, garoa: .6, chuva: .45, temporal: .3 }, pirarucu: { sol: .8, tarde: .75, nevoa: .5, garoa: .65, chuva: .55, temporal: .4 }, tilapia: { sol: .8, tarde: .75, nevoa: .6, garoa: .7, chuva: .5, temporal: .3 }, piau: { sol: .7, tarde: .85, nevoa: .65, garoa: .8, chuva: .65, temporal: .4 },
  // peixe de couro come melhor com pouca luz e água mexida; tucunaré e carpa gostam de dia firme
  pacu: { sol: .85, tarde: .9, nevoa: .45, garoa: .6, chuva: .5, temporal: .3 }, trairao: { sol: .6, tarde: .95, nevoa: .8, garoa: .75, chuva: .5, temporal: .3 }, tucunare: { sol: .85, tarde: .8, nevoa: .6, garoa: .5, chuva: .35, temporal: .2 }, carpa: { sol: .7, tarde: .8, nevoa: .7, garoa: .75, chuva: .6, temporal: .35 }, capim: { sol: .85, tarde: .8, nevoa: .5, garoa: .55, chuva: .4, temporal: .25 }, cabecuda: { sol: .8, tarde: .75, nevoa: .5, garoa: .55, chuva: .45, temporal: .3 },
  piraiba: { sol: .5, tarde: .9, nevoa: .75, garoa: .8, chuva: .85, temporal: .6 }, jau: { sol: .45, tarde: .9, nevoa: .75, garoa: .8, chuva: .85, temporal: .6 },
  salmao: { sol: .65, tarde: .9, nevoa: .85, garoa: .85, chuva: .75, temporal: .45 }, truta: { sol: .7, tarde: .95, nevoa: .8, garoa: .85, chuva: .7, temporal: .35 }, esturjao: { sol: .7, tarde: .9, nevoa: .8, garoa: .85, chuva: .8, temporal: .55 }, bass: { sol: .7, tarde: .95, nevoa: .9, garoa: .85, chuva: .6, temporal: .3 }, crappie: { sol: .7, tarde: .95, nevoa: .85, garoa: .8, chuva: .6, temporal: .35 }, amia: { sol: .65, tarde: .9, nevoa: .8, garoa: .8, chuva: .7, temporal: .45 }, taimen: { sol: .6, tarde: .95, nevoa: .95, garoa: .9, chuva: .75, temporal: .45 }, lenok: { sol: .7, tarde: .9, nevoa: .85, garoa: .85, chuva: .65, temporal: .4 }, timalo: { sol: .85, tarde: .95, nevoa: .8, garoa: .8, chuva: .55, temporal: .3 }, tigre: { sol: .75, tarde: .95, nevoa: .75, garoa: .7, chuva: .5, temporal: .3 }, vundu: { sol: .5, tarde: .9, nevoa: .8, garoa: .8, chuva: .75, temporal: .5 }, africano: { sol: .55, tarde: .9, nevoa: .8, garoa: .9, chuva: .9, temporal: .6 }, perca: { sol: .6, tarde: .95, nevoa: .8, garoa: .8, chuva: .7, temporal: .5 }, marlim: { sol: .9, tarde: .9, nevoa: .6, garoa: .7, chuva: .6, temporal: .3 }, listrado: { sol: .95, tarde: .9, nevoa: .6, garoa: .7, chuva: .6, temporal: .3 }, mahi: { sol: .95, tarde: .85, nevoa: .6, garoa: .7, chuva: .6, temporal: .3 }, galo: { sol: .8, tarde: .95, nevoa: .8, garoa: .8, chuva: .6, temporal: .3 }, siluro: { sol: .55, tarde: .9, nevoa: .75, garoa: .8, chuva: .8, temporal: .55 }, pintado: { sol: .45, tarde: .85, nevoa: .7, garoa: .8, chuva: .85, temporal: .6 }, pirarara: { sol: .5, tarde: .9, nevoa: .65, garoa: .8, chuva: .8, temporal: .6 },
};
export const atividade = (especie, clima) => (ATIVIDADE[especie] || {})[clima] ?? .7;
/** multiplica a espera: no melhor tempo encurta, no pior quase dobra */
export const paciencia = (especie, clima) => cl(1.55 - .75 * atividade(especie, clima), .8, 1.6);

export const CLASSES = { jovem: { nome: 'Jovem', xp: 1 }, comum: { nome: 'Comum', xp: 2 }, trofeu: { nome: 'Troféu', xp: 5 }, unico: { nome: 'Único', xp: 12 } };
export function classe(especie, kg) { const s = ESPECIES[especie], t = s.tipico; return kg >= Math.min(2.2 * t, .93 * s.kg[1]) ? 'unico' : kg >= Math.min(1.6 * t, .75 * s.kg[1]) ? 'trofeu' : kg < .62 * t ? 'jovem' : 'comum'; }
const PONTO = { tilapia: 6, piau: 7, matrinxa: 10, dourado: 14, tambacu: 14, tambaqui: 15, pirarucu: 24, pacu: 12, tucunare: 14, trairao: 17, carpa: 12, capim: 13, cabecuda: 14, pintado: 18, siluro: 24, marlim: 32, listrado: 26, mahi: 16, galo: 20, perca: 22, tigre: 14, vundu: 24, africano: 16, taimen: 26, lenok: 13, timalo: 9, bass: 14, crappie: 9, amia: 17, esturjao: 30, salmao: 20, truta: 14, piraiba: 24, jau: 23, pirarara: 22 };
export const pontos = (especie, kg) => Math.round(PONTO[especie] * CLASSES[classe(especie, kg)].xp * .5 * (1 + .25 * Math.sqrt(kg / ESPECIES[especie].tipico)));
