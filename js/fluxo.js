// Fluxo do jogo: abertura -> escolha da tralha -> lago, e do lago de volta para a tralha. Um só canvas: quem está na tela desenha, o outro espera.
// A cabana é só o lado de fora (js/cabana.js: cabana, garagem com a caminhonete e o lago): a mesma vista fica atrás da abertura e da escolha da tralha. Não se entra nela.
// Trocar de lago recarrega a página já no lago escolhido (a memória do celular não aguenta os dois juntos); a escolha vai pelo caderno e pela sessão.
import { NOMES, modoNit, proxNit } from './nitidez.js';
import { VERSAO } from './versao.js';
import { criarDiario } from './diario.js'; import { criarRegua } from './regua.js'; import * as chicote from './chicotedados.js';
import { carregaPecas } from './equipe.js'; import { G } from './glob.js'; // bancada
const CABANA = true; // a vista com movimento; se o aparelho não der conta, volta sozinha a imagem parada da cabana
const IDA = 'pesqueiro.ida', poe = v => { try { sessionStorage.setItem(IDA, v); return true; } catch (e) { return false; } };
const pinta = (cls = '') => `<picture class="${cls}"><source media="(orientation:landscape)" srcset="img/cabana_h.webp"><img src="img/cabana_v.webp" alt="" draggable="false"></picture>`;

export async function criarFluxo({ op, Q }) {
  const { LAGOS } = await import('./lagos.js');
  const diario = criarDiario(), lago = LAGOS[globalThis.LAGO] ? globalThis.LAGO : globalThis.LAGO = 'pesqueiro', direto = !!LAGOS[globalThis.IDA];
  let troca = null, quer = '', querTV = 0, onde = direto ? 'indo' : 'abertura', C = null, tela = null, N = null, P = null, lagoOk = 0, muda = null, t = 0, som = null; const F = { lago, diario, get onde() { return onde; }, get tela() { return tela; }, get C() { return C; } };
  // ---------- abertura ----------
  const iphone = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches, ab = document.createElement('section'); ab.id = 'abre2'; ab.setAttribute('aria-label', 'Abertura');
  ab.innerHTML = `${pinta()}<div class="tit"><h1>Pesqueiro</h1></div><div class="pe">${direto ? `<p role="status">Indo para ${LAGOS[lago].nome}</p>` : `<div class="menu"><button class="a-ir">Jogar</button><button class="a-op" data-ir="varas">Montar a tralha</button><button class="a-op" data-ir="lago">Escolher o lago</button><button class="a-tv">Jogar na TV</button>${matchMedia('(pointer:coarse)').matches ? `<button class="a-nit">Nitidez: ${NOMES[modoNit()]}</button>` : ''}</div>${iphone ? '<p>Para jogar em tela cheia no iPhone: Compartilhar, depois Adicionar à Tela de Início.</p>' : ''}`}</div><p class="ver">Atualizado em ${VERSAO}</p>`; document.body.append(ab);
  const fundo = document.createElement('div'); fundo.id = 'fundo'; fundo.hidden = true; fundo.innerHTML = pinta(); document.body.append(fundo);
  const cheia = () => { const d = document.documentElement; if (!document.fullscreenElement && document.fullscreenEnabled && matchMedia('(pointer:coarse)').matches) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); };
  const some = () => { ab.classList.add('sai'); setTimeout(() => { ab.hidden = true; }, 750); };
  { const b = ab.querySelector('.a-ir'), v = ab.querySelector('.a-tv'), z = ab.querySelector('.a-nit'); if (z) z.onclick = () => { z.textContent = 'Nitidez: ' + NOMES[proxNit()]; N && N.nitidez(); }; const entra = q => { quer = q; cheia(); some(); cabana(); }; if (b) b.onclick = () => entra('jogar'); for (const o of ab.querySelectorAll('.a-op')) o.onclick = () => entra(o.dataset.ir); if (v) v.onclick = () => { querTV = 1; entra(''); }; }
  // ---------- cabana ----------
  const cabana = () => { onde = 'cabana'; document.querySelector('#painel').style.visibility = 'hidden'; if (tela) { tela.mostra(1); tela.tv(querTV); } fundo.hidden = !!C; if (C) { C.hora(tela.S.clima); C.tamanho(innerWidth, innerHeight); } if (tela) { const q = quer; quer = ''; if (q === 'jogar') tela.jogar(); else if (q) tela.aba(q); } /* por último: com o lago já pronto, Jogar entra na hora e esconde a cabana */ };
  const arma = e => { Q.equipe = { vara: e.vara, linha: e.linha, carretel: e.carretel, lider: e.lider, isca: e.peso }; G.carretel = e.carretel; P.pesca.arma({ estilo: e.estilo, isca: e.isca, ajuste: e.ajuste }); }; // bancada: o carretel escolhido vai para a mão
  const lagoDentro = e => { onde = 'lago'; if (C) C.dorme(); /* devolve a memória das fotos da cabana */ fundo.hidden = true; tela.mostra(0); document.querySelector('#painel').style.visibility = ''; const pesca = P.pesca; muda(e.clima, true); arma(e); pesca.comecar(); casa.hidden = false; if (troca) troca.hidden = false; const tv = P.tv; if (tv) { if (querTV && !tv.on) { querTV = 0; tv.convida(); } else if (tv.lembrado()) tv.liga(true); } if (!ab.hidden) some(); };
  const vai = (e, outro) => { if (outro) { if (!poe(e.lago)) location.hash = e.lago; onde = 'indo'; ab.hidden = false; ab.classList.remove('sai'); ab.querySelector('.pe').innerHTML = `<p role="status">Indo para ${LAGOS[e.lago].nome}</p>`; tela.mostra(0); setTimeout(() => location.reload(), 350); return; } lagoDentro(e); };
  const semVida = () => { if (!C) return; const c = C; C = null; ab.classList.remove('viva'); fundo.hidden = onde !== 'cabana'; c.livra(); }; // celular fraco: fica a imagem parada
  F.cabana = async a => { N = a.N; const le = async n => (await fetch(`dados/${n}.json`)).json(), [iscas, pecas, lugar] = await Promise.all([le('iscas'), le('pecas'), le('bancada')]); carregaPecas(pecas); const { criarTela } = await import('./cabanatela.js');
    tela = criarTela({ raiz: document.body, diario, iscas, lugar, LAGOS, lagoAtual: lago, aoIr: vai, aoTempo: n => C && C.hora(n), aoTV: () => (querTV = querTV ? 0 : 1) }); tela.tv(querTV);
    if (CABANA && !direto && !op.has('semcabana')) try { C = await (await import('./cabana.js')).criarCabana({ renderer: N.r, N, Q, aoCansar: () => setTimeout(semVida) }); C.hora(tela.S.clima); C.tamanho(innerWidth, innerHeight); if (onde === 'abertura') ab.classList.add('viva'); } catch (e) { C = null; console.warn('cabana sem o desenho 3D', e && e.message); }
    if (onde === 'cabana') cabana(); };
  F.naCabana = () => onde !== 'lago'; F.quadro = dt => { t += dt; if (C && C.pronta && (onde === 'cabana' || onde === 'abertura')) { C.atualizar(dt, t); N.quadro(C.cena, C.cam); } };
  F.tamanho = (w, h) => { if (C) C.tamanho(w, h); }; F.progresso = v => { if (tela) tela.progresso(v); };
  // ---------- lago ----------
  const casa = document.createElement('button'); casa.className = 'p-casa'; casa.hidden = true; casa.setAttribute('aria-label', 'Voltar para a cabana'); casa.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 11.500 12 5l8 6.500M6.500 10v9h11v-9M10.500 19v-5h3v5"/></svg>';
  F.lagoPronto = a => { if (C) C.vigia = true; /* só agora mede a fluidez: carregando, qualquer celular engasga */ P = a.P; muda = a.mudaClima; lagoOk = 1; const topo = document.querySelector('.p-topo'); topo.append(casa); /* bancada: três conjuntos prontos para trocar na beira */ tela.BA.poeRegua(criarRegua, chicote); troca = tela.BA.botaoTroca({ topo, painel: document.querySelector('#painel'), livre: () => P.pesca.livre(), troca: i => { tela.conjunto(i); arma(tela.escolha()); } }); let idC = null; const sair = () => { if (P.pesca.livre()) F.volta(); }; /* no painel o toque não vira clique: vale o dedo que encostou e soltou */ casa.addEventListener('pointerdown', e => { e.stopPropagation(); idC = e.pointerId; }); casa.addEventListener('pointerup', e => { if (e.pointerId === idC) sair(); idC = null; }); casa.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sair(); } });
    Q.aoPegar = p => { const r = diario.pegou({ ...p, lago }); F.ultimo = r; return r; }; tela.progresso(1); tela.pronto(); if (direto) { const e = tela.escolha(); lagoDentro(e); } };
  F.volta = () => { if (P.tv && P.tv.on) { P.tv.liga(false); querTV = 1; } P.pesca.para(); tela.S.clima = F.clima ? F.clima() : tela.S.clima; tela.atualiza(); cabana(); };
  F.falhou = m => { ab.hidden = false; ab.classList.remove('sai'); ab.querySelector('.pe').innerHTML = `<p role="alert"></p><button>Tentar de novo</button>`; ab.querySelector('p').textContent = m; ab.querySelector('.pe button').onclick = () => location.reload(); };
  return F;
}
