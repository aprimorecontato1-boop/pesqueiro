// Chicote (a linha entre a boia e o anzol): medidas de cada isca, onde cada peixe come e a escolha do jogador guardada no aparelho.
/* Chave da isca: estilo + '_' + id, como em dados/iscas.json ('carretilha_racao', 'mao_milho'). Isca sem boia não tem chave aqui.
   pad = medida que já vem posta, em cm. Fontes [T] = texto de site lido pelo resumo do buscador, sem abrir a página; [E] = estimativa do jogo. */
export const CHICOTES = {
  carretilha_racao: { pad: 60, boia: 'ceva', de: '[T] guiapescaelazer.com.br: 60 a 80 cm na cevadeira; achadinhosdapesca: 50 cm a 1 m com tambaqui em cima, 1,5 a 2 m quando está desconfiado' },
  carretilha_chicotinho: { pad: 30, boia: 'ceva', isopor: 1, de: '[T] mesma busca: cerca de 30 cm preso na boia; 20 a 40 cm com o peixe na superfície. Miçanga em chicote comprido quando ele come a ração que já desceu' },
  carretilha_bolinha: { pad: 40, de: '[T] guia de pacu: 30 a 50 cm' },
  carretilha_fruta: { pad: 40, de: '[T] blog.pescagerais.com.br (matrinxã): 30 a 50 cm na superfície' },
  carretilha_viva: { pad: 100, de: '[E] não achei medida; as fontes só falam em meia-água com boia' },
  carretilha_massafundo: { pad: 40, boia: 'chumbo', de: '[E] sem boia: a chumbada fica no fundo e o anzol logo depois dela' },
  carretilha_minhocucu: { pad: 50, boia: 'chumbo', de: '[E] igual' },
  carretilha_salsicha: { pad: 50, boia: 'chumbo', de: '[E] igual' },
  carretilha_milhofundo: { pad: 40, boia: 'chumbo', de: '[E] igual' },
  carretilha_vivafundo: { pad: 70, boia: 'chumbo', de: '[E] igual, com folga para a isca nadar' },
  carretilha_milhoverde: { pad: 40, de: '[T] 20 a 40 cm com carpa em cima (guiapescaelazer)' },
  carretilha_folha: { pad: 25, de: '[T] portalpesqueiro.blogspot.com: 25 cm para carpa perto da superfície' },
  carretilha_massaagua: { pad: 100, de: '[T] blogdopescador.com: 20 cm a 1 m; andersonpescaelazer: 1 a 3 m' },
  mao_massa: { pad: 55, max: 180, de: '[T] 20 a 40 cm em pesqueiro raso ou um palmo do fundo; 55 cm é o que o jogo já usava' },
  mao_minhoca: { pad: 55, max: 180, de: 'igual à massa' },
  mao_milho: { pad: 100, max: 180, de: '[T] smartfish (piau): um palmo do fundo. 1 m é [E] para a fundura da beira deste lago' },
  mao_queijo: { pad: 100, max: 180, de: 'igual ao milho' },
};
/* Onde cada peixe come, em metros abaixo da superfície: { em: [de, até] } ou { fundo: até quantos metros do chão do lago }. ceva = com ração boiando em volta. Vale a melhor faixa. */
export const FAIXAS = {
  tambaqui: { em: [.2, 1.6], ceva: [0, 1] },   // [T] 0,5 a 1 m em cima, 1,5 a 2 m desconfiado
  tambacu: { em: [0, 1.2], ceva: [0, .7] },    // [T] superfície quando sobe na ração; o limite de baixo é [E]
  matrinxa: { em: [.1, .6] },                  // [T] superfície, até 50 cm
  pacu: { em: [.2, .9] },                      // [T] 30 a 50 cm; limites [E]
  capim: { em: [.1, .7] },                     // [T] 20 a 40 cm; limites [E]
  pirarucu: { em: [.5, 1.7] },                 // [T] só "meia-água para o fundo"; números [E]
  cabecuda: { em: [.6, 2] },                   // [T] 20 cm a 1 m, ou 1 a 3 m; meia-água deste lago [E]
  carpa: { fundo: .6 },                        // [T] fundo; número [E]
  tilapia: { em: [.3, 1.2], fundo: .5 },       // [T] meia-água ou perto do fundo; números [E]
  piau: { fundo: .7 },                         // [T] um palmo do fundo; folga [E]
};
export const VALORES = [...Array(19).keys()].map(i => 10 + i * 5).concat([...Array(15).keys()].map(i => 110 + i * 10)); // 5 em 5 até 1 m, 10 em 10 até 2,5 m
const CH = 'pesqueiro.chicote.1', ouvem = new Set(), cl = (x, a, b) => x < a ? a : x > b ? b : x; let D = null;
const abre = () => { if (D) return D; D = { v: 1, c: {}, i: 1 }; let novo = 1; try { const q = JSON.parse(localStorage.getItem(CH) || 'null'); if (q && q.v === 1 && q.c && typeof q.c === 'object') { D.i = q.i ? 1 : 0; for (const k in q.c) if (CHICOTES[k] && Number.isFinite(+q.c[k])) D.c[k] = k === 'carretilha_massafundo' && +q.c[k] > 150 ? 40 /* medida de quando ela ia com boia */ : arruma(k, +q.c[k]); novo = 0; } if (novo) { const o = JSON.parse(localStorage.getItem('pesqueiro.caderno.1') || 'null'), e = o && o.escolha; if (e && +e.ajuste === 1) D.i = 0; } /* quem já tinha escolhido "a um palmo" continua sem o isopor */ } catch (e) { /* sem memória: vale até fechar */ } return D; };
const salva = () => { try { localStorage.setItem(CH, JSON.stringify(D)); } catch (e) { /* segue sem guardar */ } for (const f of ouvem) f(); };
export const tem = k => !!CHICOTES[k], maximo = k => CHICOTES[k] && CHICOTES[k].max || 250, padrao = k => CHICOTES[k] ? CHICOTES[k].pad : 0, valores = k => VALORES.filter(v => v <= maximo(k));
export const arruma = (k, cm) => { const L = valores(k); cm = cl(+cm || padrao(k), 10, maximo(k)); return L.reduce((a, b) => Math.abs(b - cm) < Math.abs(a - cm) ? b : a, L[0]); };
/** comprimento escolhido, em cm (0 = isca sem boia) */
export const le = k => tem(k) ? abre().c[k] ?? padrao(k) : 0;
export const poe = (k, cm) => { if (!tem(k)) return 0; const v = arruma(k, cm); if (v !== le(k)) { abre().c[k] = v; salva(); } return v; };
/** bolinha de isopor do chicotinho: ligada, a miçanga fica na flor da água qualquer que seja o comprimento */
export const temIsopor = k => !!(CHICOTES[k] && CHICOTES[k].isopor), isopor = () => abre().i;
export const poeIsopor = v => { v = v ? 1 : 0; if (abre().i !== v) { D.i = v; salva(); } return v; };
export const ouve = f => { ouvem.add(f); return () => ouvem.delete(f); };
export const texto = cm => cm < 100 ? cm + ' cm' : (cm / 100).toFixed(2).replace(/0$/, '').replace('.', ',').replace(/,0$/, '') + ' m';
/** quanto a fundura ajuda: ritmo 1 dentro da faixa e nunca menos de 0,3; lado -1 = peixe mais em cima, 1 = mais embaixo */
export function fator(esp, prof, chao, ceva) { const f = FAIXAS[esp]; if (!f) return { ritmo: 1, falta: 0, lado: 0 }; let m = 1e9, lado = 0; const ve = (a, b) => { const d = prof < a ? a - prof : prof > b ? prof - b : 0; if (d < m) { m = d; lado = d ? prof < a ? 1 : -1 : 0; } }; const e = ceva && f.ceva || f.em; if (e) ve(Math.min(e[0], Math.max(.1, chao - .3)), e[1]); if (f.fundo) ve(Math.max(0, chao - f.fundo), 99); const u = cl(m / .8, 0, 1); return { ritmo: 1 - .7 * u * u * (3 - 2 * u), falta: m, lado }; }
/** chicote comprido atrapalha o arremesso: até 80 cm nada muda; em 2,5 m vai 13% menos longe e cai até uns 80 cm para o lado */
export const arremesso = m => { const k = cl((m - .8) / 1.7, 0, 1); return { longe: 1 - .13 * k, erro: .45 * k }; };
