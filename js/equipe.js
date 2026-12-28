// Tralha montada na cabana: quanto o conjunto aguenta, quem quebra primeiro, e o que isso muda na pesca. Só conta; não desenha nada.
// Com o conjunto recomendado para cada peixe os números são os mesmos de briga.js: a briga aprovada não muda. Forças em quilos.
import { ESPECIES } from './briga.js';
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;

export const VARAS = [
  { id: 'leve', nome: 'Vara leve', forca: '14 libras', max: 6.4, rec: 1.45, curso: 1.05, lance: 1, frase: 'Arremessa isca leve longe. Matrinxã é com ela.' },
  { id: 'media', nome: 'Vara média', forca: '25 libras', max: 11.3, rec: 1.45, curso: 1.15, lance: 1, frase: 'Recolhe rápido. Boa para dourado na artificial.' },
  { id: 'pesada', nome: 'Vara pesada', forca: '30 libras', max: 13.6, rec: 1.25, curso: 1.2, lance: .92, frase: 'Força para segurar tambaqui e tambacu.' },
  { id: 'extra', nome: 'Vara extrapesada', forca: '80 libras', max: 36.2, rec: 1.05, curso: 1.3, lance: .8, frase: 'Para pirarucu. Pesada demais para o resto.' },
  { id: 'fundo', nome: 'Vara de espera', forca: '60 libras', max: 27.2, rec: 1.15, curso: 1.2, lance: .85, frase: 'Fica armada no suporte enquanto você anda, senta e ceva.' },
  { id: 'mao', nome: 'Vara de mão', forca: '4,5 metros', max: 5.2, rec: 1.3, curso: 1, lance: 1, frase: 'Sem carretilha. Tilápia e piau na beirada.' },
];
// resistência aproximada de náilon comum por grossura, do lado seguro
export const LINHAS = [
  { id: 'l30', nome: '0,30 mm', max: 7, frase: 'Some na água. O peixe desconfia menos.' },
  { id: 'l40', nome: '0,40 mm', max: 12, frase: 'O meio-termo do pesqueiro.' },
  { id: 'l50', nome: '0,50 mm', max: 17, frase: 'Aguenta corrida comprida de tambaqui.' },
  { id: 'l80', nome: '0,80 mm', max: 38, frase: 'Para gigante. Peixe pequeno enxerga e refuga.' },
];
/** Iscas da vara armada: o texto só promete peixe que já existe no jogo. */
export function iscasDaCasa(D) { const nm = q => Object.entries(q || {}).filter(([e]) => ESPECIES[e]).sort((a, b) => b[1] - a[1]).map(([e]) => ESPECIES[e].nome); for (const e of D.estilos) if (e.id === 'espera') for (const i of e.iscas) { let l = nm(i.quem); if (!l.length) l = nm(e.provisorio); if (l.length) i.peixe = l[0] + (l.length > 1 ? ' e ' + l[1].toLowerCase() : ''); } return D; }
export const vara = id => VARAS.find(v => v.id === id) || VARAS[1], linha = id => LINHAS.find(l => l.id === id) || LINHAS[1];
/** conjunto recomendado para cada peixe: o que o jogo usava antes de existir a cabana */
export const IDEAL = { matrinxa: ['leve', 'l30'], dourado: ['media', 'l40'], tambaqui: ['pesada', 'l50'], tambacu: ['pesada', 'l50'], pirarucu: ['extra', 'l80'], tilapia: ['mao', 'l30'], piau: ['mao', 'l30'], pacu: ['media', 'l40'], tucunare: ['media', 'l40'], carpa: ['pesada', 'l40'], capim: ['pesada', 'l50'], cabecuda: ['pesada', 'l50'], pintado: ['fundo', 'l80'], pirarara: ['fundo', 'l80'] };

/** junta as peças. especie: o peixe que a isca chama */
export function monta(idVara, idLinha, especie) {
  const v = vara(idVara), l = linha(idLinha), s = ESPECIES[especie], mao = v.id === 'mao', ideal = s.max, max = mao ? s.max : Math.min(v.max, l.max), elo = mao || v.max <= l.max * 1.0 ? 'vara' : 'linha', falta = max / ideal, grossa = mao ? 1 : l.max / linha(IDEAL[especie][1]).max;
  // linha grossa aparece na água: a espera cresce. Linha fina demais para o peixe não ajuda além do normal
  const espera = grossa > 1.05 ? cl(1 + .45 * Math.log2(grossa), 1, 1.9) : grossa < .95 ? cl(1 + .12 * Math.log2(grossa), .82, 1) : 1;
  const nota = falta >= .97 ? (falta > 1.7 ? 'forte' : 'bom') : falta >= .55 ? 'risco' : 'fraco';
  return { vara: v.id, linha: l.id, max, rec: mao ? s.rec : v.rec, curso: mao ? s.curso : v.curso, lance: mao ? 1 : v.lance, espera, elo, folga: falta, nota, especie };
}
export const COR = { bom: 'verde', forte: 'amarelo', risco: 'amarelo', fraco: 'vermelho' };
/** uma frase curta, do jeito que um amigo falaria */
export function conselho(m) {
  const s = ESPECIES[m.especie], n = s.nome.toLowerCase(), q = m.elo === 'vara' ? 'a vara' : 'a linha';
  if (m.vara === 'mao') return 'Pronta. Na vara de mão quem segura é o seu braço.';
  if (m.nota === 'fraco') return `Fraco para ${n}. Se ele correr, ${q} quebra primeiro.`;
  if (m.nota === 'risco') return `Dá, mas no limite. ${q[0].toUpperCase() + q.slice(1)} é o ponto fraco: freio solto.`;
  if (m.nota === 'forte') return `Sobra força. O ${n} pode refugar, e freio apertado rasga a boca.`;
  return m.espera > 1.05 ? `Aguenta bem, mas a linha grossa aparece e o ${n} demora mais.` : `Conjunto certo para ${n}.`;
}
/** ficha do peixe para a briga: a mesma de briga.js com a força do conjunto */
export const ficha = (especie, m) => { const s = ESPECIES[especie]; if (!m || m.vara === 'mao') return s; const f = m.folga;
  // sobrando força, o freio fica mais bruto a cada ponto, mas ainda dá para soltar e pescar; faltando força, a linha se gasta enquanto segura
  return { ...s, rec: m.rec, curso: m.curso, max: f > 1.1 ? s.max * (1.1 + .33 * Math.log2(f / 1.1)) : m.max, frag: f < .9 ? .0135 * Math.pow(1 / f - 1, .8) : 0 }; };

// Quanto cada peixe está comendo em cada tempo, de 0 a 1. Ordem geral pela pesquisa (calor e fim de tarde: peixe em cima; frio e chuva forte: peixe no fundo); os números são estimativa do jogo.
export const ATIVIDADE = {
  dourado: { sol: .6, tarde: .95, nevoa: .8, garoa: .75, chuva: .6, temporal: .35 }, matrinxa: { sol: .75, tarde: .9, nevoa: .55, garoa: .8, chuva: .6, temporal: .3 }, tambaqui: { sol: .85, tarde: .9, nevoa: .45, garoa: .6, chuva: .45, temporal: .3 },
  tambacu: { sol: .9, tarde: .9, nevoa: .45, garoa: .6, chuva: .45, temporal: .3 }, pirarucu: { sol: .8, tarde: .75, nevoa: .5, garoa: .65, chuva: .55, temporal: .4 }, tilapia: { sol: .8, tarde: .75, nevoa: .6, garoa: .7, chuva: .5, temporal: .3 }, piau: { sol: .7, tarde: .85, nevoa: .65, garoa: .8, chuva: .65, temporal: .4 },
  // peixe de couro come melhor com pouca luz e água mexida; tucunaré e carpa gostam de dia firme
  pacu: { sol: .85, tarde: .9, nevoa: .45, garoa: .6, chuva: .5, temporal: .3 }, tucunare: { sol: .85, tarde: .8, nevoa: .6, garoa: .5, chuva: .35, temporal: .2 }, carpa: { sol: .7, tarde: .8, nevoa: .7, garoa: .75, chuva: .6, temporal: .35 }, capim: { sol: .85, tarde: .8, nevoa: .5, garoa: .55, chuva: .4, temporal: .25 }, cabecuda: { sol: .8, tarde: .75, nevoa: .5, garoa: .55, chuva: .45, temporal: .3 },
  pintado: { sol: .45, tarde: .85, nevoa: .7, garoa: .8, chuva: .85, temporal: .6 }, pirarara: { sol: .5, tarde: .9, nevoa: .65, garoa: .8, chuva: .8, temporal: .6 },
};
export const atividade = (especie, clima) => (ATIVIDADE[especie] || {})[clima] ?? .7;
/** multiplica a espera: no melhor tempo encurta, no pior quase dobra */
export const paciencia = (especie, clima) => cl(1.55 - .75 * atividade(especie, clima), .8, 1.6);

export const CLASSES = { jovem: { nome: 'Jovem', xp: 1 }, comum: { nome: 'Comum', xp: 2 }, trofeu: { nome: 'Troféu', xp: 5 }, unico: { nome: 'Único', xp: 12 } };
export function classe(especie, kg) { const s = ESPECIES[especie], t = s.tipico; return kg >= Math.min(2.2 * t, .93 * s.kg[1]) ? 'unico' : kg >= Math.min(1.6 * t, .75 * s.kg[1]) ? 'trofeu' : kg < .62 * t ? 'jovem' : 'comum'; }
const PONTO = { tilapia: 6, piau: 7, matrinxa: 10, dourado: 14, tambacu: 14, tambaqui: 15, pirarucu: 24, pacu: 12, tucunare: 14, carpa: 12, capim: 13, cabecuda: 14, pintado: 18, pirarara: 22 };
export const pontos = (especie, kg) => Math.round(PONTO[especie] * CLASSES[classe(especie, kg)].xp * .5 * (1 + .25 * Math.sqrt(kg / ESPECIES[especie].tipico)));
