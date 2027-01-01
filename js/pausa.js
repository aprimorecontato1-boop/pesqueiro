// Botão de pausa no lago: para o jogo inteiro (peixe, linha, som) e abre os ajustes. Fica fora do painel da pesca, então vale também no meio da briga.
import { NOMES, modoNit, proxNit } from './nitidez.js';
import { climaAgora, auto } from './glob.js';
const TEMPOS = { auto: 'Automático', solchuva: 'Chuva com sol', noite: 'Noite', garoa: 'Garoa', temporal: 'Temporal', sol: 'Sol', tarde: 'Fim de tarde', nevoa: 'Névoa', chuva: 'Chuva' }, VB = 'pesqueiro.vibra', LT = 'pesqueiro.letra', le = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, poe = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem guardar */ } };
export function criarPausa({ FLUXO }) {
  const PV = window.PV, T = window.T, painel = document.querySelector('#painel'), H = document.documentElement, O = { on: false };
  const bt = document.createElement('button'); bt.id = 'bt-pausa'; bt.setAttribute('aria-label', 'Pausar e abrir configurações'); bt.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 5v14M15.500 5v14"/></svg>';
  const cx = document.createElement('section'); cx.id = 'pausa'; cx.hidden = true; cx.setAttribute('role', 'dialog'); cx.setAttribute('aria-label', 'Jogo pausado');
  cx.innerHTML = `<div class="cx"><h2>Jogo pausado</h2><button class="ir">Continuar</button><div class="aj"><button data-a="olhos"><span>Câmera</span><b></b></button><button data-a="som"><span>Som</span><b></b></button><button data-a="tempo"><span>Tempo</span><b></b></button><button data-a="nit"><span>Nitidez</span><b></b></button><button data-a="eco"><span>Economia de bateria</span><b></b></button><button data-a="vib"><span>Vibração</span><b></b></button><button data-a="letra"><span>Tamanho da letra</span><b></b></button><button data-a="fluidez"><span>Teste do celular</span><b>Ver</b></button></div><p class="nota"></p><button class="sai roupa">Trocar de roupa</button><button class="sai casa">${window.RIO ? 'Voltar para o acampamento' : 'Voltar para a cabana'}</button><p class="q"></p></div>`;
  document.body.append(bt, cx); const $ = s => cx.querySelector(s), linha = a => $(`[data-a=${a}]`), diz = (a, v) => { linha(a).querySelector('b').textContent = v; };
  const mudo = () => painel.querySelector('.p-som').classList.contains('mudo'), livre = () => !!(FLUXO && PV.P.pesca.livre()), eco = () => typeof PV.economia === 'function';
  function mostra() {
    diz('olhos', T.K.olhos ? 'Nos olhos dele' : 'Atrás dele'); diz('som', mudo() ? 'Desligado' : 'Ligado'); diz('tempo', TEMPOS[auto.on ? auto.modo : climaAgora()] || 'Sol'); diz('nit', NOMES[modoNit()]); diz('letra', le(LT) === '1' ? 'Grande' : 'Normal'); diz('vib', le(VB) === '0' ? 'Desligada' : 'Ligada'); linha('eco').hidden = !eco(); if (eco()) diz('eco', PV.economia() ? 'Ligada' : 'Desligada');
    $('.nota').textContent = modoNit() === 'max' ? 'A nitidez máxima esquenta e gasta mais bateria.' : ''; for (const b of cx.querySelectorAll('.sai')) { b.hidden = !FLUXO; b.disabled = !livre(); } $('.q').textContent = !FLUXO || livre() ? '' : 'Para trocar de roupa ou ' + (window.RIO ? 'voltar ao acampamento' : 'voltar à cabana') + ', termine a pesca ou recolha a linha.';
  }
  O.liga = v => { if (v === O.on || v && (!PV.pronto || FLUXO && FLUXO.naCabana())) return; O.on = v; cx.hidden = !v; PV.para(v); T.som.pausar(v); if (v) { mostra(); $('.ir').focus({ preventScroll: true }); } ve(); };
  const letra = () => H.classList.toggle('letrao', le(LT) === '1'); letra();
  const FAZ = { olhos: () => { T.K.olhos = !T.K.olhos; poe('pesqueiro.olhos', T.K.olhos ? '1' : '0'); }, som: () => { const m = painel.querySelector('.p-som').classList.toggle('mudo'); T.P.aoSom(m); }, tempo: () => T.P.aoClima(), nit: () => { proxNit(); PV.N.nitidez(); PV.desenha(); }, eco: () => PV.economia(!PV.economia()), letra: () => { poe(LT, le(LT) === '1' ? '0' : '1'); letra(); }, vib: () => poe(VB, le(VB) === '0' ? '1' : '0'), fluidez: () => document.querySelector('#bt-teste').click() /* quadros por segundo e aparelho, para copiar e mandar */ };
  bt.onclick = () => O.liga(true); $('.ir').onclick = () => O.liga(false); for (const b of cx.querySelectorAll('.sai')) b.onclick = () => { if (!livre()) return; O.liga(false); FLUXO.volta(); if (b.classList.contains('roupa')) FLUXO.tela.aba('pescador'); ve(); };
  $('.aj').onclick = e => { const b = e.target.closest('button'); if (!b) return; FAZ[b.dataset.a](); mostra(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !bt.hidden) O.liga(!O.on); });
  // saiu do jogo (ligação, tela apagada): volta pausado, para não perder o peixe
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!bt.hidden) O.liga(true); } else if (O.on) T.som.pausar(true); });
  addEventListener('resize', () => { if (O.on) requestAnimationFrame(() => PV.desenha()); });
  // na TV, na cabana e na foto o botão some; no lago ele guarda o som, o tempo e a casinha da barra de cima
  function ve() { const tv = !!(PV.P.tv && PV.P.tv.on), lago = !!PV.pronto && !(FLUXO && FLUXO.naCabana()) && !tv; bt.hidden = !lago || O.on || painel.classList.contains('f-on') || painel.classList.contains('f-sem'); H.classList.toggle('com-pausa', lago); }
  setInterval(ve, 300); ve(); return O;
}
