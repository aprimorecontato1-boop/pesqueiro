// COLEÇÃO: cada carretilha, molinete e vara tem modelos. O de série vem de graça e não muda nada na pesca; os outros se compram só com moeda ganha pescando.
// O modelo muda a cara da peça (rod.js) e soma uma ajuda pequena e dita na tela. A força que o conjunto aguenta continua sendo da vara, da linha e do líder.
import { G } from './glob.js';
const CH = 'pesqueiro.colecao.1'; export const PECAS = [], MARCAS = {}; let US = null, seg = 0;
export const familia = (vara, carretel) => carretel === 'molinete' ? 'molinete' : vara === 'extra' || vara === 'fundo' ? 'redonda' : 'baixa';
export const carregaColecao = async () => { if (PECAS.length) return; try { const d = await (await fetch('dados/colecao.json')).json(); PECAS.push(...d.pecas); Object.assign(MARCAS, d.marcas); } catch (e) { /* sem a coleção o jogo segue com as peças de série */ } };
const le = () => { if (US) return US; US = {}; try { const q = JSON.parse(localStorage.getItem(CH) || 'null'); if (q && q.v === 1 && q.usa) for (const k in q.usa) US[k] = String(q.usa[k]); } catch (e) { /* segue com as de série */ } return US; };
export const da = fam => PECAS.filter(p => p.fam === fam), peca = id => PECAS.find(p => p.id === id), deSerie = fam => da(fam)[0];
export const usa = fam => { const p = peca(le()[fam]); return p && p.fam === fam ? p : deSerie(fam); };
export const equipa = id => { const p = peca(id); if (!p) return false; le()[p.fam] = id; try { localStorage.setItem(CH, JSON.stringify({ v: 1, usa: US })); } catch (e) { /* vale até fechar */ } return true; };
export const minha = (p, diario) => !!p && (!p.preco || diario.tem('eq_' + p.id));
/* na parede dá para ver a peça antes de comprar: só a figura muda */
export const PROVA = {}; export const vista = fam => peca(PROVA[fam]) || usa(fam);
/** soma do modelo da vara e do carretel. troca: { fam: id } para comparar antes de trocar */
export function ajuda(vara, carretel, troca = {}) { const r = { lance: 1, rec: 1, curso: 1, firme: 0 }; if (vara === 'mao' || G.justo) return r; /* disputa: tralha igual para todos */ for (const f of [vara, familia(vara, carretel)]) { const p = peca(troca[f]) || vista(f); if (!p) continue; for (const k of ['lance', 'rec', 'curso']) r[k] *= p[k] || 1; r.firme += p.firme || 0; } return r; }
export const DIZ = p => [p.lance && `Joga ${Math.round((p.lance - 1) * 100)}% mais longe`, p.rec && `Recolhe ${Math.round((p.rec - 1) * 100)}% mais rápido`, p.curso && `Freio ${Math.round((p.curso - 1) * 100)}% mais macio`, p.firme && 'Fisgada mais firme'].filter(Boolean);
/** o mesmo, curto e com a palavra da barra, para o cartão */
export const CURTO = p => [p.lance && `Arremesso +${Math.round((p.lance - 1) * 100)}%`, p.rec && `Recolhimento +${Math.round((p.rec - 1) * 100)}%`, p.curso && `Freio macio +${Math.round((p.curso - 1) * 100)}%`, p.firme && 'Fisgada firme'].filter(Boolean);
/** as duas fotos que formam a vara montada: a vara atrás e o carretel na frente, tiradas do mesmo lugar */
export const fotoMontada = q => { if (q.vara === 'mao') return ['tv_mao', '']; const f = familia(q.vara, q.carretel), v = usa(q.vara), c = usa(f); return v && c ? [`mc_${c.id}${f === 'molinete' ? '_' + q.vara : ''}`, `mv_${v.id}_${f === 'molinete' ? 'm' : 'c'}`] : [`tv_${q.vara}_${q.carretel}`, '']; };
export const imgMontada = (q, cls = '') => { const [a, b] = fotoMontada(q); return `<img src="img/tralha/${a}.webp" alt="" draggable="false" class="${cls}${b ? ' m2' : ''}"${b ? ` style="background-image:url(img/tralha/${b}.webp)"` : ''}>`; };
/* ---------- a peça em 3D: chega na primeira vez que aparece; até lá fica o desenho simples ---------- */
const P3 = {}; let LI = null, falhas = 0; export const malha = id => { if (!id) return null; if (P3[id] !== undefined) return P3[id]; P3[id] = null; (async () => { try { const li = await (LI ||= fetch('dados/carretel/lista.json').then(r => r.json())), b = await (await fetch(`dados/carretel/${id}.bin`)).arrayBuffer(); let o = 0; P3[id] = { t: li[id].t, p: li[id].p.map(M => M.map(([cor, asp, met, nv, ni]) => { const pos = new Int16Array(b, o, nv * 3); o += nv * 6 + (nv % 2 ? 2 : 0); const nor = new Int8Array(b, o, nv * 4); o += nv * 4; const ix = new Uint16Array(b, o, ni); o += ni * 2 + (ni % 2 ? 2 : 0); return { cor, asp, met, pos, nor, ix }; })) }; seg++; } catch (e) { LI = null; if (falhas++ < 5) setTimeout(() => { delete P3[id]; }, 4000); /* sem internet na hora: tenta de novo daqui a pouco */ } })(); return null; }; export const chegou = () => seg;
