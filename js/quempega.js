// Quem pega em cada isca: sorteio da espécie pela tabela de dados/iscas.json. Só conta, não desenha nada; roda também fora do navegador (prova em ferramentas).
/* isca: { especie, quem: { peixe: chance }, ritmo: { peixe: vezes a espera }, tam: número ou { peixe: vezes o tamanho }, prof: metros abaixo da boia onde ela fica }
   Pesquisa e força de cada fonte: PESQUISA.md da frente iscas. As chances são estimativa do jogo, na ordem que as fontes indicam. */
const cl = (x, a, b) => x < a ? a : x > b ? b : x;
// onde cada peixe costuma comer, em metros da superfície (em) ou do chão do lago (fundo). Limites estimados
const FAIXA = { tambaqui: { em: [.2, 1.6] }, tambacu: { em: [0, 1.2] }, pacu: { em: [.2, 1] }, matrinxa: { em: [0, .7] }, capim: { em: [0, .7] }, pirarucu: { em: [.3, 1.7] }, cabecuda: { em: [.5, 2] }, carpa: { fundo: .6 }, tilapia: { em: [.2, 1.2], fundo: .5 }, piau: { fundo: .7 }, dourado: { em: [0, 1.5] }, tucunare: { em: [0, 1.5] }, trairao: { em: [0, 1.6], fundo: .8 }, siluro: { em: [.3, 2.2], fundo: 1.2 }, tigre: { em: [0, 1.6] }, vundu: { em: [.4, 2.4], fundo: 1.4 }, africano: { em: [.3, 2.2], fundo: 1.3 }, taimen: { em: [0, 1.8], fundo: .9 }, lenok: { em: [.2, 1.9], fundo: .9 }, timalo: { em: [0, 1.6], fundo: .6 }, bass: { em: [0, 1.7], fundo: .8 }, crappie: { em: [.2, 1.8], fundo: .6 }, amia: { em: [0, 1.5], fundo: 1 }, esturjao: { em: [.5, 3], fundo: 1.4 }, salmao: { em: [.5, 2.6], fundo: 1.3 }, truta: { em: [0, 1.8], fundo: .9 }, piraiba: { fundo: 1.2 }, jau: { fundo: .7 } };
/** de .15 a 1: quanto a fundura da isca serve para este peixe */
export function agua(e, prof, chao) { const f = FAIXA[e]; if (!f) return 1; let m = 9; const ve = (a, b) => { m = Math.min(m, prof < a ? a - prof : prof > b ? prof - b : 0); }; if (f.em) ve(Math.min(f.em[0], Math.max(.1, chao - .3)), f.em[1]); if (f.fundo) ve(Math.max(0, chao - f.fundo), 99); const u = cl(m / .8, 0, 1); return 1 - .85 * u * u * (3 - 2 * u); }
// peixe que sobe na ração: com a ceva comendo, pesa mais
const SOBE = { tambacu: 1.4, tambaqui: 1.2, pacu: .7, matrinxa: .7, tilapia: .4 };
// trabalho da isca artificial: puxada reta, paradas ou toques seguidos
const JEITO = { dourado: [1, 0, .3], tucunare: [0, 1.2, .2], trairao: [0, 1.6, .1], siluro: [.9, .3, 0], tigre: [1, .1, .3], vundu: [.9, .4, 0], africano: [.7, .6, .2], taimen: [.9, .7, .2], lenok: [.6, .8, .3], timalo: [.9, .3, .3], bass: [0, 1.5, .1], crappie: [.2, .9, .3], amia: [0, 1.6, 0], esturjao: [1.2, .1, .05], salmao: [1.1, .1, .1], truta: [.6, .4, .4], matrinxa: [.1, .3, .8], pirarucu: [.2, .6, 0] };
/** muda a chance de um peixe na hora: 1 = igual à tabela. c: { prof, chao, ceva: 0 a 1, jeito: [reta, parada, toques] } */
export function fator(d, e, c) { let f = 1; if (c.prof !== undefined && d.prof !== undefined && c.chao) f *= cl(agua(e, Math.min(c.prof, c.chao), c.chao) / agua(e, Math.min(d.prof, c.chao), c.chao), .15, 6); if (c.ceva) f *= 1 + (SOBE[e] || 0) * c.ceva; if (c.recanto) f *= c.recanto(e); /* margem */ if (c.jeito && JEITO[e]) f *= 1 + JEITO[e][0] * c.jeito[0] + JEITO[e][1] * c.jeito[1] + JEITO[e][2] * c.jeito[2]; return f; }
/** [[peixe, chance]] dos que existem no jogo (tem) e no lago (lago: { peixe: peso }, sem lista valem todos) */
export function lista(d, { tem, lago } = {}) { const L = Object.entries(d.quem || { [d.especie]: 1 }).filter(([e, p]) => p > 0 && (!tem || tem(e))).map(([e, p]) => [e, p * (lago ? lago[e] ?? 0 : 1)]).filter(x => x[1] > 0); return L.length ? L : [[d.especie, 1]]; }
export const tira = (L, R = Math.random) => { let r = R() * L.reduce((a, x) => a + x[1], 0); for (const [e, p] of L) if ((r -= p) <= 0) return e; return L[L.length - 1][0]; };
export const sorteia = (d, o, R) => tira(lista(d, o), R);
/** a isca caiu: mantém o peixe da vez ou troca, de um jeito que o resultado final fica igual a tabela x fator. Quase sempre mantém, e o modelo já está pronto */
export function confere(d, e, c, o, R = Math.random) { const L = lista(d, o), f = L.map(x => fator(d, x[0], c)), m = Math.max(...f), i = L.findIndex(x => x[0] === e); if (i >= 0 && R() < f[i] / m) return e; return tira(L.map((x, k) => [x[0], x[1] * f[k]]), R); }
export const serve = (d, e) => !!d && (d.especie === e || !!(d.quem && d.quem[e]));
export const tamanho = (d, e) => d && d.tam ? typeof d.tam === 'number' ? d.tam : d.tam[e] ?? 1 : 1;
/** "Tambaqui, tambacu e pacu" */
export function texto(d, nomes, lago, max = 3) { const L = lista(d, { tem: e => !!nomes(e), lago }).sort((a, b) => b[1] - a[1]), t = L.reduce((a, x) => a + x[1], 0), N = L.filter((x, i) => !i || x[1] / t >= .09).slice(0, d.jeito ? 2 : max).map(x => nomes(x[0])); return N.map((n, i) => (i ? i === N.length - 1 ? ' e ' : ', ' : '') + (i ? n.toLowerCase() : n)).join('') + (d.jeito ? ', ' + d.jeito : ''); }
