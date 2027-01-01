// Caderno do pescador: samburá do dia, recordes, álbum, nível e desafios. Fica guardado só neste aparelho (localStorage); se o aparelho não deixar guardar, vale até fechar.
import { CLASSES, pontos } from './equipe.js';
const CH = 'pesqueiro.caderno.1', ORD = ['jovem', 'comum', 'trofeu', 'unico'];
export const NOMES = { tilapia: 'Tilápia', piau: 'Piau', matrinxa: 'Matrinxã', dourado: 'Dourado', tambacu: 'Tambacu', tambaqui: 'Tambaqui', pirarucu: 'Pirarucu', pacu: 'Pacu', tucunare: 'Tucunaré', siluro: 'Siluro', trairao: 'Trairão', carpa: 'Carpa', capim: 'Carpa-capim', cabecuda: 'Carpa cabeçuda', pintado: 'Pintado', pirarara: 'Pirarara' };
const kg = v => v.toFixed(v < .995 ? 2 : 1) /* redondos: miúdo com duas casas */.replace('.', ',');
const TITULO = ['Aprendiz de barranco', 'Pescador de fim de semana', 'Amigo da tilápia', 'Mão boa', 'Leitor de água', 'Caçador de tamba', 'Dono do píer', 'Mestre da artificial', 'Lenda do pesqueiro'];
export const faixa = n => 60 * n * (n + 1); // pontos para passar do nível n
// desafios: curtos, um de cada tipo por dia, sorteados pela data
const TIPO = [
  [['Pegue 3 peixes', 3, () => 1], ['Pegue 5 peixes', 5, () => 1], ['Pegue 2 espécies diferentes', 2, (p, d) => d.dia.filter(q => q.especie === p.especie).length === 1 ? 1 : 0], ['Some 20 kg no samburá', 20, p => p.kg]],
  [['Um dourado', 1, p => p.especie === 'dourado'], ['Um tucunaré', 1, p => p.especie === 'tucunare'], ['Um piau', 1, p => p.especie === 'piau'], ['Duas tilápias', 2, p => p.especie === 'tilapia'], ['Uma matrinxã', 1, p => p.especie === 'matrinxa'], ['Um tambacu', 1, p => p.especie === 'tambacu'], ['Um tambaqui', 1, p => p.especie === 'tambaqui']],
  [['Um peixe acima de 10 kg', 1, p => p.kg >= 10], ['Um troféu de qualquer peixe', 1, p => p.classe === 'trofeu' || p.classe === 'unico'], ['Um peixe na chuva', 1, p => ['garoa', 'chuva', 'temporal'].includes(p.clima)], ['Um peixe no fim de tarde', 1, p => p.clima === 'tarde'], ['Um pirarucu', 1, p => p.especie === 'pirarucu'], ['Um peixe com névoa', 1, p => p.clima === 'nevoa'], ['Um peixe fora do seu lago', 1, p => ['rio', 'pantanal', 'marias', 'patria', 'ebro'].includes(p.lago)], ['Um tucunaré na Amazônia', 1, p => p.lago === 'rio' && p.especie === 'tucunare'], ['Um trairão na Amazônia', 1, p => p.lago === 'rio' && p.especie === 'trairao'], ['Dois peixes na Amazônia', 2, p => p.lago === 'rio'], ['Um dourado no Pantanal', 1, p => p.lago === 'pantanal' && p.especie === 'dourado'], ['Um pintado no Pantanal', 1, p => p.lago === 'pantanal' && p.especie === 'pintado'], ['Dois peixes no Pantanal', 2, p => p.lago === 'pantanal'], ['Um tucunaré em Três Marias', 1, p => p.lago === 'marias' && p.especie === 'tucunare'], ['Dois peixes em Três Marias', 2, p => p.lago === 'marias'], ['Um dourado na Argentina', 1, p => p.lago === 'patria' && p.especie === 'dourado'], ['Um surubim na Argentina', 1, p => p.lago === 'patria' && p.especie === 'pintado'], ['Um siluro na Espanha', 1, p => p.lago === 'ebro' && p.especie === 'siluro'], ['Dois peixes na Espanha', 2, p => p.lago === 'ebro']],
];
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const semente = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;

const dataDe = h => { const d = new Date(h); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function criarDiario() {
  let D = { v: 1, xp: 0, total: 0, rec: {}, data: '', dia: [], feito: [0, 0, 0], ganhou: [0, 0, 0], escolha: {}, dias: [], des: null }; const O = {};
  // lê com cuidado: caderno velho ou estragado nunca pode travar o jogo
  try { const q = JSON.parse(localStorage.getItem(CH) || 'null'); if (q && q.v === 1) D = { ...D, xp: Math.max(0, num(q.xp)), total: Math.max(0, num(q.total)), rec: q.rec && typeof q.rec === 'object' ? q.rec : {}, data: String(q.data || ''), dia: Array.isArray(q.dia) ? q.dia.filter(p => p && NOMES[p.especie] && num(p.kg) > 0) : [], feito: [0, 1, 2].map(i => num(q.feito && q.feito[i])), ganhou: [0, 1, 2].map(i => num(q.ganhou && q.ganhou[i])), escolha: q.escolha && typeof q.escolha === 'object' ? q.escolha : {}, des: Array.isArray(q.des) ? q.des.map(String) : null,
    /* dias em que pescou; caderno antigo: aproveita as datas dos recordes e do samburá */ dias: Array.isArray(q.dias) ? q.dias.filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).slice(-60) : [...new Set([...Object.values(q.rec || {}), ...(Array.isArray(q.dia) ? q.dia : [])].map(r => num(r && r.h)).filter(Boolean).sort((a, b) => a - b).map(dataDe))].slice(-60) }; } catch (e) { /* segue com o caderno em branco */ }
  const salva = () => { try { localStorage.setItem(CH, JSON.stringify(D)); return true; } catch (e) { return false; } };
  const vira = () => { const h = hoje(); if (D.data !== h) { D.data = h; D.dia = []; D.feito = [0, 0, 0]; D.ganhou = [0, 0, 0]; D.des = null; salva(); }
    // a missão sorteada fica escrita: uma versão nova do jogo não troca a missão no meio do dia
    if (!D.des || D.des.length !== 3 || D.des.some((t, i) => !TIPO[i].some(q => q[0] === t))) { D.des = TIPO.map((l, i) => l[semente(D.data + '#' + i) % l.length][0]); D.feito = D.feito.map((f, i) => D.ganhou[i] ? 99 : 0); salva(); } };
  const deHoje = () => TIPO.map((l, i) => l.find(q => q[0] === D.des[i])); vira();
  O.nivel = () => { let n = 1; while (D.xp >= faixa(n)) n++; const a = n > 1 ? faixa(n - 1) : 0; return { n, titulo: TITULO[Math.min(TITULO.length - 1, n - 1)], xp: D.xp, falta: faixa(n) - D.xp, parte: (D.xp - a) / (faixa(n) - a) }; };
  O.desafios = () => { vira(); return deHoje().map(([t, alvo], i) => ({ texto: t, alvo, feito: Math.min(alvo, D.feito[i]), pronto: D.feito[i] >= alvo })); };
  /** p: { especie, nome, kg, cm, seg, classe, clima, isca, lago }. Devolve o que mudou, para a tela comemorar */
  O.pegou = p => {
    vira(); const n0 = O.nivel().n, q = { especie: p.especie, kg: +p.kg.toFixed(2), cm: p.cm, classe: p.classe, clima: p.clima, lago: p.lago, isca: p.isca, h: Date.now() }; D.dia.push(q); if (D.dia.length > 200) D.dia.shift(); D.total++; if (!D.dias.includes(D.data)) { D.dias.push(D.data); if (D.dias.length > 60) D.dias.shift(); }
    const ch = p.lago + ':' + p.especie, velho = D.rec[ch], velhoKg = velho ? num(velho.kg) : 0, recorde = !velho || q.kg > velho.kg; if (recorde) D.rec[ch] = { ...q, vezes: (velho ? num(velho.vezes) : 0) + 1, classes: velho && velho.classes || {} }; else velho.vezes = num(velho.vezes) + 1; const c = D.rec[ch].classes = D.rec[ch].classes || {}; c[p.classe] = num(c[p.classe]) + 1;
    const base = Math.round(pontos(p.especie, p.kg) * (p.vale || 1)); let xp = base + (recorde && velho ? 10 : 0); const novos = [], anda = []; deHoje().forEach(([t, alvo, f], i) => { const v0 = D.feito[i]; D.feito[i] += num(f(q, D)); if (D.feito[i] > v0 && D.feito[i] < alvo) anda.push(`${t}: ${kg(Math.min(alvo, D.feito[i])).replace(/,0+$/, '')} de ${alvo}`); if (D.feito[i] >= alvo && !D.ganhou[i]) { D.ganhou[i] = 1; xp += 40; novos.push(t); } });
    D.xp += xp; salva(); const n1 = O.nivel(); return { antes: velhoKg, anda, tres: !!novos.length && D.ganhou.every(Boolean), recorde: recorde && !!velho, primeiro: !velho, xp, base, desafios: novos, subiu: n1.n > n0 ? n1 : null };
  };
  O.sambura = () => { vira(); const l = D.dia; return { lista: l.slice().reverse(), n: l.length, soma: l.reduce((a, p) => a + p.kg, 0), maior: l.reduce((a, p) => !a || p.kg > a.kg ? p : a, null) }; };
  O.recordes = lago => Object.entries(D.rec).filter(([k]) => !lago || k.startsWith(lago + ':')).map(([k, r]) => ({ especie: r.especie, nome: NOMES[r.especie] || '', kg: num(r.kg), classe: ORD.includes(r.classe) ? r.classe : 'comum', lago: k.split(':')[0], data: r.h, vezes: num(r.vezes, 1), classes: r.classes || {} })).filter(r => r.nome).sort((a, b) => b.kg - a.kg);
  /** os 7 dias da semana de hoje para trás: em quais pescou */
  O.semana = () => { vira(); const h = new Date(); h.setHours(12, 0, 0, 0); return [6, 5, 4, 3, 2, 1, 0].map(i => { const d = new Date(h); d.setDate(d.getDate() - i); return { dia: 'DSTQQSS'[d.getDay()], fez: D.dias.includes(dataDe(+d)), hoje: !i }; }); };
  O.escolha = v => { if (v) { D.escolha = { ...D.escolha, ...v }; salva(); } return D.escolha; }; O.total = () => D.total; O.kg = kg; O.classe = c => (CLASSES[c] || CLASSES.comum).nome; O.guarda = salva; return O;
}
