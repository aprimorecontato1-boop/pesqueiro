// Evolução pelo uso: cada classe de equipamento cresce pescando com ela. Em cada etapa o jogador escolhe uma de duas vantagens pequenas (e troca quando quiser, na cabana).
// Nada aqui mexe na força da briga: só distância, espera, fisgada, recolhida sem peixe e pontos. Nada se compra. Fica guardado só neste aparelho.
import { IDEAL, pontos } from './equipe.js'; import { ESPECIES } from './briga.js';
const CH = 'pesqueiro.evolucao.1', CAD = 'pesqueiro.caderno.1', num = v => Number.isFinite(+v) ? Math.max(0, +v) : 0;
import { G } from './glob.js';
export const ETAPAS = [60, 200]; // pontos da classe para abrir cada escolha
export const classeId = v => v === 'mao' ? 'mao' : v === 'leve' ? 'leve' : v === 'extra' || v === 'fundo' ? 'pesado' : 'medio';
const V = {
  lance: { nome: 'Braço solto', faz: 'Arremessa 6% mais longe', lance: 1.06 }, viva: { nome: 'Isca no ponto', faz: 'O peixe vem 8% antes', espera: .92 },
  firme: { nome: 'Fisgada firme', faz: 'A fisgada entra mais funda', firme: .15 }, veloz: { nome: 'Mão rápida', faz: 'Recolhe 10% mais rápido sem peixe', veloz: 1.10 },
  olho: { nome: 'Olho de pescador', faz: 'Cada peixe vale 10% mais pontos', pontos: 1.10 }, calmo: { nome: 'Paciência', faz: 'O peixe vem 5% antes', espera: .95 },
};
export const ARVORE = { leve: [['lance', 'viva'], ['firme', 'olho']], medio: [['veloz', 'viva'], ['lance', 'firme']], pesado: [['lance', 'viva'], ['firme', 'olho']], mao: [['firme', 'viva'], ['olho', 'calmo']] };
export const vantagem = id => V[id];
let D = null;
function le() {
  if (D) return D; D = { v: 1, c: {} }; let q = null; try { q = JSON.parse(localStorage.getItem(CH) || 'null'); } catch (e) { /* segue em branco */ }
  for (const k in ARVORE) { const o = q && q.v === 1 && q.c && q.c[k] || {}; D.c[k] = { xp: num(o.xp), esc: ARVORE[k].map((p, i) => Array.isArray(o.esc) && p.includes(o.esc[i]) ? o.esc[i] : '') }; }
  if (!q || q.v !== 1) { // primeira vez: o que já está no caderno conta para a classe certa de cada peixe
    try { const c = JSON.parse(localStorage.getItem(CAD) || 'null'); for (const r of Object.values(c && c.rec || {})) if (r && IDEAL[r.especie] && ESPECIES[r.especie]) D.c[classeId(IDEAL[r.especie][0])].xp += Math.min(500, num(r.vezes) || 1) * pontos(r.especie, ESPECIES[r.especie].tipico); } catch (e) { /* caderno estragado não trava o jogo */ }
    grava(); }
  return D;
}
function grava() { try { localStorage.setItem(CH, JSON.stringify(D)); } catch (e) { /* vale até fechar */ } }
export function estado(id) { const c = le().c[id], n = ETAPAS.filter(e => c.xp >= e).length, a = n ? ETAPAS[n - 1] : 0, b = ETAPAS[n]; return { xp: Math.floor(c.xp), etapa: n, falta: b ? Math.ceil(b - c.xp) : 0, parte: b ? (c.xp - a) / (b - a) : 1, esc: c.esc.slice(), livre: c.esc.some((e, i) => i < n && !e) }; }
export function escolhe(id, i, v) { const c = le().c[id]; if (!c || c.xp < ETAPAS[i] || !(ARVORE[id][i] || []).includes(v)) return false; c.esc[i] = v; grava(); return true; }
/** soma das vantagens escolhidas da classe desta vara */
export function vale(idVara) { const id = classeId(idVara), c = le().c[id], r = { lance: 1, espera: 1, firme: 0, veloz: 1, pontos: 1 }; if (G.justo) return r; /* disputa */ c.esc.forEach((e, i) => { const v = V[e]; if (!v || c.xp < ETAPAS[i]) return; for (const k in r) if (v[k]) r[k] = k === 'firme' ? r[k] + v[k] : r[k] * v[k]; }); return r; }
/** peixe que passa do limite do conjunto vale mais: é o difícil que o próprio jogador escolheu */
export const coragem = folga => folga < .55 ? 2 : folga < .97 ? 1.5 : 1;
/** conta o peixe para a classe; devolve a etapa nova, se abriu */
export function ganha(idVara, xp) { const id = classeId(idVara), c = le().c[id], n = estado(id).etapa; c.xp += num(xp); grava(); const m = estado(id).etapa; return m > n ? m : 0; }
