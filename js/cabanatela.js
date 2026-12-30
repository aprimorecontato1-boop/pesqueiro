// Tela da cabana: monta a tralha, escolhe o lago e o tempo, mostra o caderno. O desenho 3D fica em cabana.js; se ele faltar, a tela funciona sobre a foto da abertura.
import { VARAS, LINHAS, CARRETEIS, LIDERES, CONJUNTOS, ISCAS, IDEAL, iscasDaCasa, monta, conselho, atividade, CLASSES } from './equipe.js';
import { nomeAgora } from './tempoluz.js'; // tempo
import { criarBancada } from './bancada.js'; // bancada: a tralha em fotos
import { criarClasses } from './classes.js'; // classes de equipamento
import { NOMES } from './diario.js';
import { criaVestir } from './vestir.js';
import { ESPECIES } from './briga.js';
const SVG = {
  pescador: '<path d="M4.500 11.500h15M7 11.500V9.500a5 5 0 0 1 10 0v2M8 12c0 5 1.800 7.500 4 7.500s4-2.500 4-7.500"/>',
  varas: '<path d="M5 20 18 4M18 4c1.800 3 1.500 6-.5 8.500"/><circle cx="8.200" cy="16.500" r="2.200"/>', isca: '<path d="M14 3v10a4.500 4.500 0 1 1-9 0l2.500 2.200M14 3a1.500 1.500 0 1 1 0 .1"/>',
  lago: '<path d="M3 9c2 0 2 1.500 4.500 1.500S10 9 12 9s2 1.500 4.500 1.500S19 9 21 9M3 14c2 0 2 1.500 4.500 1.500S10 14 12 14s2 1.500 4.500 1.500S19 14 21 14"/>', caderno: '<path d="M6 4h12v16H6zM9.500 4v16M12.500 9h3M12.500 12.500h3"/>',
  tv: '<path d="M3 5h18v11H3zM8 20h8M12 16v4"/>', cheia: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>' }, ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${SVG[n]}</svg>`;
import { tem as temChicote } from './chicotedados.js'; import { criarRegua } from './regua.js'; // chicote
export const TEMPOS = [['auto', 'Automático'], ['tarde', 'Fim de tarde'], ['sol', 'Sol'], ['nevoa', 'Névoa'], ['solchuva', 'Chuva com sol'], ['garoa', 'Garoa'], ['chuva', 'Chuva'], ['temporal', 'Temporal'], ['noite', 'Noite']];
const ABAS = [['varas', 'Tralha', 'varas'], ['pescador', 'Pescador', 'roupa'], ['lago', 'Lago', 'mapa'], ['caderno', 'Caderno', 'recordes']];
const n1 = v => v.toFixed(1).replace('.', ','), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** iscas: conteúdo de dados/iscas.json. LAGOS: { id: { nome, frase, peixes } }. aoIr(escolha), aoTempo(nome) */
export function criarTela({ raiz, diario, iscas, LAGOS, lagoAtual, lugar = {}, aoIr, aoTempo = () => {}, som = () => {}, aoTV = () => false }) {
  iscasDaCasa(iscas); const ha = q => { const l = Object.entries(q || {}).filter(([e]) => ESPECIES[e]); return l.length ? Object.fromEntries(l) : null; }, estilo = id => iscas.estilos.find(e => e.id === id), doVara = v => v === 'mao' ? 'mao' : v === 'fundo' && estilo('espera') ? 'espera' : 'carretilha', alvo = i => i.especie || Object.entries(ha(i.quem) || (estilo('espera') || {}).provisorio || {}).sort((a, b) => b[1] - a[1])[0]?.[0]; /* o peixe que a isca mais chama, só entre os que já existem no jogo */
  const g = diario.escolha(), varas = VARAS.filter(v => v.id !== 'fundo' || estilo('espera')), lagos = Object.keys(LAGOS).filter(l => !LAGOS[l].emBreve || l === lagoAtual);
  const S = { vara: varas.some(v => v.id === g.vara) ? g.vara : 'media', linha: LINHAS.some(l => l.id === g.linha) ? g.linha : 'l40', carretel: CARRETEIS.some(c => c.id === g.carretel) ? g.carretel : 'carretilha', lider: LIDERES.some(l => l.id === g.lider) ? g.lider : 'sem', conj: [0, 1, 2].includes(g.conj) ? g.conj : 0, isca: '', ajuste: +g.ajuste || 0, lago: lagos.includes(g.lago) ? g.lago : lagoAtual, clima: g.tempo2 && TEMPOS.some(t => t[0] === g.clima) ? g.clima : 'auto' /* escolha guardada antes do automático existir: passa para ele uma vez */, aba: 'varas' };
  const lista = () => (estilo(doVara(S.vara)) || iscas.estilos[0]).iscas, dado = () => lista().find(i => i.id === S.isca) || lista()[0], arruma = () => { S.isca = dado().id; }; S.isca = g.isca || ''; arruma();
  const chave = () => doVara(S.vara) + '_' + dado().id, jeito = () => ISCAS[chave()] || {}, m = () => monta(S.vara, S.linha, alvo(dado()), { carretel: S.carretel, lider: S.lider, isca: jeito().peso }),
    CJ = [0, 1, 2].map(i => { const q = Array.isArray(g.conjuntos) && g.conjuntos[i], p = CONJUNTOS[i] || CONJUNTOS[0]; return q && VARAS.some(v => v.id === q.vara) ? { ...p, ...q, carretel: CARRETEIS.some(c => c.id === q.carretel) ? q.carretel : 'carretilha', lider: LIDERES.some(l => l.id === q.lider) ? q.lider : 'sem', linha: LINHAS.some(l => l.id === q.linha) ? q.linha : 'l40' } : { ...p }; }), copia = () => ({ vara: S.vara, carretel: S.carretel, linha: S.linha, lider: S.lider, isca: S.isca, ajuste: S.ajuste });
  const peixesDo = l => Object.keys(LAGOS[l].peixes || {}).filter(p => NOMES[p]);
  const el = document.createElement('section'); el.id = 'cabana'; el.hidden = true; el.setAttribute('aria-label', 'Cabana de pesca');
  el.innerHTML = `<header><div class="c-nv"><b></b><span></span><i><u></u></i></div><div class="c-bts"><button class="c-tv" aria-label="Jogar na TV" aria-pressed="false">${ico('tv')}</button><button class="c-cheia" aria-label="Tela cheia" hidden>${ico('cheia')}</button></div></header>
<div class="c-pal"></div>
<div class="c-qd"><nav role="tablist">${ABAS.map(a => `<button role="tab" data-aba="${a[0]}">${ico(a[0])}<span>${a[1]}</span></button>`).join('')}</nav><div class="c-corpo" role="tabpanel"></div>
<footer><div class="c-for" aria-label="Força de cada peça"></div><p class="c-diz" role="status"><i></i><span></span></p><button class="c-ir"><span>Ir pescar</span><i></i></button></footer></div>`; raiz.append(el);
  const $ = s => el.querySelector(s), corpo = $('.c-corpo'), ir = $('.c-ir'); let pronto = 0, carga = 0, viva = 0;
  const cartao = (tipo, id, on, tit, sub, txt) => `<button class="c-op${on ? ' on' : ''}" data-${tipo}="${id}" aria-pressed="${!!on}"><b>${esc(tit)}</b>${sub ? `<em>${esc(sub)}</em>` : ''}${txt ? `<small>${esc(txt)}</small>` : ''}</button>`;
  let regua = null; // chicote
  const VE = criaVestir({ el, corpo });
  const TELA = {
    pescador: () => VE.tela(),
    varas: () => BA.prateleira(),
    lago: () => `<div class="c-duas c-lagos">${lagos.map(l => cartao('lago', l, l === S.lago, LAGOS[l].nome, '', LAGOS[l].frase)).join('')}</div><h3>Tempo</h3><div class="c-seg c-tempos">${TEMPOS.filter(t => S.lago !== 'represa' || t[0] !== 'noite' && t[0] !== 'solchuva').map(t => `<button data-tempo="${t[0]}" aria-pressed="${t[0] === S.clima}">${t[1]}</button>`).join('')}</div><h3>Quem está comendo agora</h3><ul class="c-ativ">${peixesDo(S.lago).map(p => [p, atividade(p, nomeAgora(S.clima, S.lago))]).sort((a, b) => b[1] - a[1]).map(([p, v]) => `<li><span>${NOMES[p]}</span><i><u style="width:${Math.round(v * 100)}%"></u></i></li>`).join('')}</ul>`,
    caderno: () => { const n = diario.nivel(), s = diario.sambura(), r = diario.recordes(), ds = diario.desafios(); return `<h3>Desafios de hoje</h3><ul class="c-des">${ds.map(d => `<li class="${d.pronto ? 'ok' : ''}"><span>${esc(d.texto)}</span><b>${d.pronto ? 'Feito' : `${Math.floor(d.feito)} de ${d.alvo}`}</b></li>`).join('')}</ul>
<h3>Hoje</h3><p class="c-nota">${s.n ? `${s.n} ${s.n === 1 ? 'peixe' : 'peixes'}, ${n1(s.soma)} kg no total. O maior: ${NOMES[s.maior.especie]} de ${n1(s.maior.kg)} kg.` : 'Nenhum peixe ainda.'}</p>
<h3>Recordes</h3>${r.length ? `<ul class="c-rec">${r.map(q => `<li><span>${q.nome}<small>${CLASSES[q.classe].nome}${LAGOS[q.lago] ? ', ' + esc(LAGOS[q.lago].nome) : ''}</small></span><b>${n1(q.kg)} kg</b></li>`).join('')}</ul>` : '<p class="c-nota">O primeiro peixe que você tirar entra aqui.</p>'}`; } };
  const diz = () => { const q = m(), c = { bom: 'v', forte: 'a', risco: 'a', fraco: 'r' }[q.nota]; $('.c-diz i').className = c; $('.c-diz span').textContent = S.vara === 'fundo' ? dado().frase || conselho(q) : conselho(q); BA.forcas(q); };
  const topo = () => { const n = diario.nivel(); $('.c-nv b').textContent = n.titulo; $('.c-nv span').textContent = 'Nível ' + n.n; $('.c-nv u').style.width = Math.round(n.parte * 100) + '%'; };
  const pinta = (rola = 0) => { BA.mostra(S.aba === 'varas'); VE.mostra(S.aba === 'pescador'); const y = corpo.scrollTop, f = corpo.querySelector('.c-fila'), x = f ? f.scrollLeft : 0; corpo.innerHTML = TELA[S.aba](); { const c = corpo.querySelector('.c-chi'); if (c) { const k = doVara(S.vara) + '_' + dado().id; if (!regua) regua = criarRegua(c, k); else { c.append(regua.el); regua.chave(k); } } } /* chicote */ corpo.scrollTop = rola ? 0 : y; for (const b of el.querySelectorAll('[data-aba]')) { const on = b.dataset.aba === S.aba; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }
    const f2 = corpo.querySelector('.c-fila'); if (f2) { const on = f2.querySelector('.on'); f2.scrollLeft = x; const m = on && x + on.getBoundingClientRect().left - f2.getBoundingClientRect().left - (f2.clientWidth - on.offsetWidth) / 2; if (rola && on) f2.scrollLeft = m; if (!rola && on) f2.scrollTo({ left: m, behavior: 'smooth' }); } diz(); topo(); };
  const guarda = () => { CJ[S.conj] = { ...CJ[S.conj], ...copia() }; return diario.escolha({ carretel: S.carretel, lider: S.lider, conj: S.conj, conjuntos: CJ.map(({ nome, ...q }) => q), vara: S.vara, linha: S.linha, isca: S.isca, ajuste: S.ajuste, lago: S.lago, clima: S.clima, tempo2: 1 }); };
  const BA = criarBancada({ el, S, lugar, varas, lista, dado, chave, jeito, m, CJ, espera: !!estilo('espera'), nomeIsca: (v, i) => ((estilo(doVara(v)) || iscas.estilos[0]).iscas.find(q => q.id === i) || {}).nome || '', chaveDe: q => doVara(q.vara) + '_' + q.isca, muda: () => { pinta(); guarda(); }, som });
  const isDe = q => { const L = (estilo(doVara(q.vara)) || iscas.estilos[0]).iscas; return L.find(i => i.id === q.isca) || L[0]; }, KL = criarClasses({ el, S, especieDe: q => alvo(isDe(q)), pesoDe: q => (ISCAS[doVara(q.vara) + '_' + isDe(q).id] || {}).peso, usa: q => { Object.assign(S, q, { ajuste: 0, antesL: '' }); arruma(); BA.abre('vara'); pinta(1); guarda(); } });
  const O = { el, S, BA, aba: a => { if (a === 'isca') { BA.abre('isca'); a = 'varas'; } if (!TELA[a]) return; S.aba = a; pinta(1); },
    carretel: c => { if (!CARRETEIS.some(q => q.id === c)) return; S.carretel = c; pinta(); guarda(); }, lider: l => { if (!LIDERES.some(q => q.id === l)) return; S.lider = l; pinta(); guarda(); },
    conjunto: i => { const q = CJ[i]; if (!q || i === S.conj) return; guarda(); S.conj = i; Object.assign(S, { vara: varas.some(v => v.id === q.vara) ? q.vara : 'media', carretel: q.carretel, linha: q.linha, lider: q.lider, isca: q.isca, ajuste: +q.ajuste || 0, antesL: '' }); arruma(); pinta(1); guarda(); },
    vara: v => { if (!varas.some(q => q.id === v)) return; const antes = doVara(S.vara), fundo = S.vara === 'fundo'; S.vara = v; if (v === 'fundo' && !fundo) { S.antesL = S.linha; S.linha = 'l80'; } else if (fundo && v !== 'fundo' && S.antesL) { S.linha = S.antesL; S.antesL = ''; } /* a vara de espera já vem com linha grossa */ if (doVara(v) !== antes) arruma(); pinta(); guarda(); },
    // escolher a isca não troca a vara sozinho: a luz e a frase mostram se o conjunto combina, e o botão Combinar arruma
    isca: i => { if (!lista().some(q => q.id === i)) return; S.isca = i; pinta(); guarda(); }, linha: l => { S.linha = l; pinta(); guarda(); }, lago: l => { if (!lagos.includes(l)) return; S.lago = l; pinta(); guarda(); }, tempo: t => { S.clima = t; pinta(); aoTempo(t); guarda(); },
    combina: () => { const q = IDEAL[alvo(dado())]; if (!q || S.vara === 'mao' || S.vara === 'fundo') return; [S.vara, S.linha] = q[0] === 'mao' ? ['leve', 'l30'] : q; { const w = m().elo; if (w === 'freio') S.carretel = 'carretilha'; if (S.lider !== 'sem' && m().elo === 'lider') S.lider = 'sem'; } pinta(1); guarda(); },
    escolha: () => ({ estilo: doVara(S.vara), isca: S.isca, ajuste: S.ajuste, vara: S.vara, carretel: S.carretel, lider: S.lider, linha: S.linha, lago: S.lago, clima: S.clima, peso: jeito().peso }),
    progresso: v => { carga = v; ir.style.setProperty('--q', v); botao(); }, pronto: () => { pronto = 1; carga = 1; ir.style.setProperty('--q', 1); botao(); if (viva === 2) vai(); },
    mostra: v => { viva = v ? 1 : 0; el.hidden = !v; if (v) BA.carrega(); if (v) { pinta(1); botao(); } }, atualiza: () => { if (viva) pinta(); }, tv: v => { $('.c-tv').setAttribute('aria-pressed', !!v); } };
  // com o lago ainda chegando, o toque já vale: entra assim que ficar pronto
  const outro = () => S.lago !== lagoAtual, botao = () => { ir.querySelector('span').textContent = viva === 2 && !pronto ? `Chegando no lago ${Math.round(carga * 100)}%` : 'Ir pescar'; ir.classList.toggle('espera', viva === 2 && !pronto); };
  const vai = () => { guarda(); if (!outro() && !pronto) { viva = 2; botao(); return; } aoIr(O.escolha(), outro()); };
  O.jogar = () => vai(); // botão Jogar da abertura: entra com a última tralha usada
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; som(); if (b.classList.contains('c-tv')) { O.tv(aoTV()); return; } if (KL.toque(d)) return; if (VE.toque(d)) { pinta(); return; } if (BA.toque(b, d, O)) return; if (d.aba) O.aba(d.aba); else if (d.vara) O.vara(d.vara); else if (d.isca) O.isca(d.isca); else if (d.linha) O.linha(d.linha); else if (d.lago) O.lago(d.lago); else if (d.tempo) O.tempo(d.tempo); else if (d.aj) { S.ajuste = +d.aj; pinta(); guarda(); } else if (b === ir) vai(); });
  for (const n of ['touchstart', 'touchmove']) corpo.addEventListener(n, e => e.stopPropagation(), { passive: true });
  const ch = $('.c-cheia'); if (document.fullscreenEnabled) { ch.hidden = false; ch.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); }); }
  return O;
}
