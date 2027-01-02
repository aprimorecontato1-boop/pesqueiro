// Abertura do jogo: a câmera sai rente à água, sobe e mostra o lugar; aí entram o nome e um menu curto (onde pescar, Jogar e quatro atalhos). O resto mora em duas folhas: Missões e Ajustes.
// Não manda em nada: só desenha, toca o som do lugar e avisa o fluxo por aoEntrar(nome). Pular: um toque em qualquer lugar. Quem pediu menos movimento no aparelho não vê a câmera andar.
import { NOMES, modoNit, proxNit } from './nitidez.js';
import { quadroHoje } from './metas.js';
import { hoje as recadoHoje } from './recado.js';
const le = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, poe = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem guardar */ } }, esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
const SOM = 'pesqueiro.abresom', LT = 'pesqueiro.letra', DIA = 'pesqueiro.abriu', FOTO = { rio: 'acampa', pesqueiro: 'cabana' };
/** foto inteira de um lugar, em pé e deitada */
const CAPA = 'capa'; // a capa é uma só: o rio visto de cima. img/capa_v.mp4 (em pé) e capa_h.mp4 (deitado); o .webp é o primeiro quadro
export const fotoDe = (id, cls = '') => { const f = FOTO[id] || id; return `<picture class="${cls}"><source media="(orientation:landscape)" srcset="img/${f}_h.webp"><img src="img/${f}_v.webp" alt="" draggable="false"></picture>`; };
const D = { // desenhos de traço, no mesmo peso dos outros do jogo
  varas: '<path d="M4 20.500 19.500 4M19.500 4c1.600 3.500.6 8-.3 10.500"/><circle cx="8.300" cy="17.600" r="2.300"/><path d="M19.200 14.500v2.200a1.700 1.700 0 1 1-3.400 0"/>',
  pescador: '<path d="M8.500 4 4 6.500l1.500 4.500L8 10v10h8V10l2.500 1L20 6.500 15.500 4c-.6 1.700-1.900 2.600-3.500 2.600S9.100 5.700 8.500 4Z"/>',
  fotos: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13.200" r="3.400"/>',
  tor: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H4c0 3 1.200 4.500 3.400 4.800M17 5.500h3c0 3-1.200 4.500-3.400 4.800M12 14v4M8 20h8M9.500 18h5"/>',
  miss: '<path d="M6 4h12v16H6zM9 9h6M9 12.500h6M9 16h3.500"/>',
  ajuste: '<path d="M4 7.500h9M17.500 7.500H20M4 16.500h2.500M11 16.500h9"/><circle cx="15.200" cy="7.500" r="2.300"/><circle cx="8.800" cy="16.500" r="2.300"/>',
  seta: '<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>', fecha: '<path d="m6 6 12 12M18 6 6 18"/>' }, ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${D[n]}</svg>`;
const DICAS = ['Peixe de couro come no fundo. Vá de vara pesada.', 'Quando o peixe correr, deixe a linha sair. Recolha quando ele cansar.', 'O botão Pausa muda a câmera e aumenta a letra.', 'Moeda só se ganha pescando. Nada aqui se compra com dinheiro.', 'Toda manhã o caseiro deixa um recado novo no menu Missões.'];

export function criarAbertura({ op, diario, LAGOS, lago, direto, versao, iphone, aoEntrar, aoFotos, aoTV, aoNit }) {
  const el = document.createElement('section'); el.id = 'abre2'; el.setAttribute('aria-label', 'Abertura'); /* a abertura roda sempre com o lago da cabana pronto por baixo */ const CENA = direto ? lago : CAPA;
  const O = { el, C: null }, $ = s => el.querySelector(s), L = LAGOS[lago], coarse = matchMedia('(pointer:coarse)').matches;
  const feitas = () => { try { return diario.desafios().filter(d => d.pronto).length; } catch (e) { return 0; } };
  // a linha de baixo do cartão: o recado de hoje, se for deste lugar; senão o recorde daqui; senão os peixes do lugar
  const linha = () => { try { const r = recadoHoje(); if (r && (r.lago || r.id) === lago) return 'Hoje: ' + r.texto.replace(/^[OA]s? /, x => x.toLowerCase()); } catch (e) { /* sem recado */ } const r = diario.recordes(lago)[0]; return r ? `Seu recorde aqui: ${r.nome} de ${diario.kg(r.kg)} kg` : L.frase.replace(/^[^:]*: /, '').replace(/^./, c => c.toUpperCase()); };
  const viagem = id => `<div class="via" role="status"><small>Indo para</small><h2>${LAGOS[id].nome}</h2><p>${esc(LAGOS[id].frase)}</p><i class="barra"><u></u></i></div>`;
  el.innerHTML = `${fotoDe(CENA, 'f0')}<div class="tit"><h1>Pesqueiro</h1></div>${direto ? '' : `<button class="a-aj" aria-label="Ajustes">${ico('ajuste')}<span>Ajustes</span></button>`}<div class="pe">${direto ? viagem(lago) : `<div class="menu">
    <button class="a-op a-onde" data-ir="lago" aria-label="Escolher o lago. Agora: ${L.nome}"><img src="img/lugar_${lago}.webp" alt=""><span><b>${L.nome}</b><small>${esc(linha())}</small></span><em>Trocar${ico('seta')}</em></button>
    <button class="a-ir">Jogar<i class="barra"><u></u></i></button>
    <div class="a-quatro cinco"><button class="a-op" data-ir="varas" aria-label="Montar a tralha">${ico('varas')}<span>Tralha</span></button><button class="a-op" data-ir="pescador" aria-label="Trocar de roupa">${ico('pescador')}<span>Roupa</span></button><button class="a-op a-tor" aria-label="Torneio de 15 minutos">${ico('tor')}<span>Torneio</span></button><button class="a-op a-fotos" aria-label="Minhas fotos">${ico('fotos')}<span>Fotos</span></button><button class="a-op a-miss" aria-label="Missões de hoje, ${feitas()} de 3 prontas">${ico('miss')}<span>Missões</span><b class="n">${feitas()}/3</b></button></div></div>
    <p class="a-av" role="status" hidden></p>`}</div><p class="ver">Atualizado em ${versao}</p><div class="a-veu" hidden></div>${direto ? '' : `
  <section class="a-folha f-miss" role="dialog" aria-label="Missões" hidden><header><h2>Missões</h2><button class="a-x" aria-label="Fechar">${ico('fecha')}</button></header><div class="cx"></div></section>
  <section class="a-folha f-tor" role="dialog" aria-label="Torneio de 15 minutos" hidden><header><h2>Torneio</h2><button class="a-x" aria-label="Fechar">${ico('fecha')}</button></header><div class="cx"></div></section>
  <section class="a-folha f-cop" role="dialog" aria-label="Guardar meu progresso" hidden><header><h2>Guardar meu progresso</h2><button class="a-x" aria-label="Fechar">${ico('fecha')}</button></header><div class="cx"></div></section>
  <section class="a-folha f-aj" role="dialog" aria-label="Ajustes" hidden><header><h2>Ajustes</h2><button class="a-x" aria-label="Fechar">${ico('fecha')}</button></header><div class="cx"><button class="ln" data-a="som"><span>Som da abertura</span><b></b></button><button class="ln" data-a="letra"><span>Tamanho da letra</span><b></b></button>${coarse ? '<button class="ln a-nit"><span>Nitidez</span><b></b></button>' : ''}<button class="ln a-tv"><span>Jogar na TV</span><b>Ver como</b></button>${window.INSTALA ? `<button class="ln a-inst"${INSTALA.falta ? '' : ' hidden'}><span>Instalar no celular</span><b>Instalar</b></button><p class="a-pi" role="status" hidden></p>` : ''}<button class="ln a-copia"><span>Guardar meu progresso</span><b>Trocar de celular</b></button><div class="a-off"></div>${iphone ? '<p>Para abrir em tela cheia no iPhone: toque em Compartilhar e depois em Adicionar à Tela de Início.</p>' : ''}<p class="cr">Peixes, rios e tralha feitos para este jogo. Materiais livres de Poly Haven, Kenney, OpenGameArt, Freesound e three.js. <a href="creditos.txt" target="_blank" rel="noopener">Licenças</a></p></div></section>`}`;
  document.body.append(el);

  // ---------- câmera ----------
  // pontos da foto da cabana (de 0 a 1, y para cima) e quanto dela cabe na tela. Em pé e deitado são fotos diferentes
  const PONTO = { pe: { agua: [.44, .36, .72], casa: [.44, .58, .76], tudo: [0, 0, 1], varas: [.80, .53, .74], pescador: [.40, .55, .74], lago: [.34, .40, .86], jogar: [.42, .42, .78] }, deitado: { agua: [.20, .20, .62], casa: [.24, .52, .66], tudo: [0, 0, 1], varas: [.40, .50, .62], pescador: [.16, .52, .60], lago: [.62, .50, .84], jogar: [.50, .34, .74] } };
  const fx = () => +op.get('passo') || 0, parado = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const olha = (n, s) => { const C = O.C; if (C && C.olhar && !parado) C.olhar(PONTO[innerWidth > innerHeight ? 'deitado' : 'pe'][n], s); };
  /* o filme do rio por cima da foto (que é o primeiro quadro dele). Sem filme, sem internet ou com o celular economizando bateria, fica a foto */
  let vd = null; const filme = async () => { if (direto || parado || fx() && !op.has('abertura')) return; const o = innerWidth > innerHeight ? 'h' : 'v'; if (vd && vd.dataset.o === o) { vd.play().catch(() => {}); return; } try { const r = await fetch(`img/${CAPA}_${o}.mp4`); if (!r.ok) return; const b = await r.blob(), v = document.createElement('video'); v.className = 'fv'; v.dataset.o = o; v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); v.addEventListener('playing', () => v.classList.add('on'), { once: true }); const a = vd; vd = v; el.querySelector('.f0').after(v); if (a) { URL.revokeObjectURL(a.src); a.remove(); } if (el.hidden) return; await v.play(); } catch (e) { /* fica a foto */ } };
  const calaFilme = () => { if (vd) vd.pause(); }; addEventListener('resize', () => { if (vd && !el.hidden) filme(); }); document.addEventListener('visibilitychange', () => { if (vd && !el.hidden) document.hidden ? vd.pause() : vd.play().catch(() => {}); });
  let fase = direto ? 'via' : 'menu', rel = 0; const marca = f => { fase = f; for (const q of ['cena', 'nome', 'menu', 'via']) el.classList.toggle('e-' + q, q === f || q === 'nome' && f === 'menu'); O.fase = f; };
  const menu = () => { clearTimeout(rel); if (fase === 'cena' || fase === 'nome') { marca('menu'); olha('tudo', 1.1); } };
  const comeca = () => { const h = new Date().toDateString(), nova = le(DIA) !== h; poe(DIA, h); marca('cena'); O.longa = nova; rel = setTimeout(() => { if (fase !== 'cena') return; marca('nome'); rel = setTimeout(menu, nova ? 1500 : 500); }, nova ? 3600 : 1100); };
  if (direto) marca('via'); else if (parado || fx() && !op.has('abertura')) marca('menu'); else comeca();
  /** a vista viva da cabana ficou pronta: começa rente à água e sobe */
  O.viva = C => { O.C = C; el.classList.add('viva'); if (fase !== 'cena' && fase !== 'nome') return; const P = PONTO[innerWidth > innerHeight ? 'deitado' : 'pe']; if (C.olhar) C.olhar(P.agua, 0), C.olhar(P.casa, O.longa ? 3.4 : 1.4); };
  filme(); el.addEventListener('pointerdown', () => { som(); if (vd && vd.paused) vd.play().catch(() => {}); if (fase === 'cena' || fase === 'nome') menu(); }, true);

  // ---------- som do lugar: passarinho, água e vento, baixinho, assim que ele encosta na tela (antes disso o celular não deixa) ----------
  let A = null; async function som() { if (A || direto || le(SOM) === '0') return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { const c = new AC(), g = c.createGain(); A = { c, g }; g.gain.value = 0; g.connect(c.destination); c.resume(); g.gain.linearRampToValueAtTime(.55, c.currentTime + 2.5);
    for (const [n, v, f] of [['dia', .55, 13.8], ['lago', .5, 7.7337], ['vento', .16, 13.8]]) { const b = await c.decodeAudioData(await (await fetch(`som/${n}.mp3`)).arrayBuffer()); if (!A || A.c !== c) return; const s = c.createBufferSource(), q = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + f; q.gain.value = v; s.connect(q); q.connect(g); s.start(0, .1); } } catch (e) { /* sem som, o jogo segue */ } }
  O.cala = (s = .9) => { const a = A; A = null; if (!a) return; try { a.g.gain.cancelScheduledValues(a.c.currentTime); a.g.gain.setTargetAtTime(0, a.c.currentTime, s / 3); } catch (e) { /* já parou */ } setTimeout(() => a.c.close().catch(() => {}), s * 1000 + 300); };
  document.addEventListener('visibilitychange', () => { if (A) document.hidden ? A.c.suspend() : A.c.resume(); });

  // ---------- folhas ----------
  let aberta = null, foco = null; const veu = $('.a-veu'), fecha = () => { if (!aberta) return; const f = aberta; aberta = null; f.classList.remove('v'); veu.classList.remove('v'); setTimeout(() => { if (aberta !== f) f.hidden = true; if (!aberta) veu.hidden = true; }, 240); if (foco) foco.focus({ preventScroll: true }); };
  const abre = (f, de) => { foco = de; if (aberta && aberta !== f) { aberta.hidden = true; aberta.classList.remove('v'); } aberta = f; f.hidden = veu.hidden = false; f.offsetWidth; f.classList.add('v'); veu.classList.add('v'); f.querySelector('.a-x').focus({ preventScroll: true }); };
  const ajustes = () => { const diz = (s, t) => { const b = $(s + ' b'); if (b) b.textContent = t; }; diz('[data-a=som]', le(SOM) === '0' ? 'Desligado' : 'Ligado'); diz('[data-a=letra]', le(LT) === '1' ? 'Grande' : 'Normal'); diz('.a-nit', NOMES[modoNit()]); };
  const sai = q => { fecha(); el.classList.add('indo'); olha(q || 'casa', .55); }, entra = q => { sai(q); setTimeout(() => { el.classList.remove('indo'); aoEntrar(q); }, parado || fx() ? 0 : 300); };
  /** tocou em Jogar com o lugar ainda chegando: a tela vira a viagem, com uma dica, e entra sozinha */
  O.viaja = (id = lago) => { O.semMenu = true; O.indo = id; el.hidden = false; el.classList.remove('sai', 'indo'); if (id !== CENA) { calaFilme(); el.querySelectorAll('.f1').forEach(q => q.remove()); if (vd) vd.classList.remove('on'); el.insertAdjacentHTML('afterbegin', fotoDe(id, 'f1')); el.classList.remove('viva'); } $('.pe').innerHTML = viagem(id); marca('via'); if (id === lago) $('.via p').textContent = DICAS[new Date().getDate() % DICAS.length]; olha('jogar', 6); };
  O.progresso = v => { for (const b of el.querySelectorAll('.barra')) b.style.setProperty('--q', v); }; O.some = () => { O.cala(); fecha(); el.classList.add('sai'); setTimeout(() => { if (el.classList.contains('sai')) { el.hidden = true; calaFilme(); } }, 750); };
  /** de volta ao menu, vindo da tralha */ O.semMenu = direto; O.volta = () => { el.hidden = false; el.classList.remove('sai', 'indo'); fecha(); marca('menu'); filme(); };
  O.fala = h => { el.hidden = false; el.classList.remove('sai', 'indo'); $('.pe').innerHTML = h; marca('via'); return $('.pe'); };
  if (!direto) {
    $('.a-ir').onclick = () => entra('jogar'); for (const b of el.querySelectorAll('.a-op[data-ir]')) b.onclick = () => entra(b.dataset.ir); $('.a-fotos').onclick = () => aoFotos(); $('.a-tv').onclick = () => { fecha(); aoTV(); };
    { let faz = null; $('.a-copia').onclick = async e => { const q = e.currentTarget; faz ||= (await import('./copia.js')).criarCopia($('.f-cop .cx')); faz(); abre($('.f-cop'), q); }; }
    $('.a-tor').onclick = e => { O.torneio && O.torneio($('.f-tor .cx')); abre($('.f-tor'), e.currentTarget); };
    $('.a-miss').onclick = e => { $('.f-miss .cx').innerHTML = quadroHoje(diario); abre($('.f-miss'), e.currentTarget); }; $('.a-aj').onclick = e => { ajustes(); abre($('.f-aj'), e.currentTarget); }; for (const b of el.querySelectorAll('.a-x')) b.onclick = fecha; veu.onclick = fecha; addEventListener('keydown', e => { if (e.key === 'Escape') fecha(); });
    $('[data-a=som]').onclick = () => { const d = le(SOM) === '0'; poe(SOM, d ? '1' : '0'); d ? som() : O.cala(.3); ajustes(); }; $('[data-a=letra]').onclick = () => { poe(LT, le(LT) === '1' ? '0' : '1'); document.documentElement.classList.toggle('letrao', le(LT) === '1'); ajustes(); }; document.documentElement.classList.toggle('letrao', le(LT) === '1');
    { const z = $('.a-nit'); if (z) z.onclick = () => { proxNit(); aoNit(); ajustes(); }; } { const i = $('.a-inst'), d = $('.a-pi'); if (i) { i.onclick = async () => { const t = await INSTALA.pede(); d.textContent = t; d.hidden = !t; }; INSTALA.mudou = () => { i.hidden = !INSTALA.falta; }; } } ajustes();
  }
  return O;
}
