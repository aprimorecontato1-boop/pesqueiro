// Minhas fotos: cada foto revelada (js/manda.js) fica guardada neste aparelho, com peixe, peso, lago, data e hora. Nada sai daqui sem o toque da pessoa.
// Banco próprio (IndexedDB "pesqueiro-fotos"): não é cópia do jogo (sw.js) nem o caderno (js/diario.js), então nem a atualização nem o "desliga" mexem nele.
// fichas: o que aparece na grade, com a miniatura. fotos: a imagem inteira, lida só quando a pessoa abre. As duas têm o mesmo número.
import { LAGOS } from './lagos.js';
export const LIMITE = 200, BANCO = 'pesqueiro-fotos';
let aberto = null;
const banco = () => aberto || (aberto = new Promise((ok, nao) => {
  const rel = setTimeout(() => nao(new Error('o banco não respondeu')), 6000), q = indexedDB.open(BANCO, 1);
  q.onupgradeneeded = () => { q.result.createObjectStore('fichas', { keyPath: 'id', autoIncrement: true }); q.result.createObjectStore('fotos'); };
  q.onsuccess = () => { clearTimeout(rel); const b = q.result; b.onversionchange = () => { b.close(); aberto = null; }; b.onclose = () => { aberto = null; }; ok(b); };
  q.onerror = () => { clearTimeout(rel); nao(q.error); };
}).catch(e => { aberto = null; throw e; }));
// faz(fichas, fotos, sai) usa as duas gavetas de uma vez: ou grava tudo, ou nada
const usa = async (modo, faz) => { const b = await banco(); return new Promise((ok, nao) => { let v; const t = b.transaction(['fichas', 'fotos'], modo, { durability: 'strict' }); t.oncomplete = () => ok(v); t.onabort = t.onerror = () => nao(t.error || new Error('não gravou')); faz(t.objectStore('fichas'), t.objectStore('fotos'), x => { v = x; }); }); };
const le = pede => usa('readonly', (a, b, sai) => { const q = pede(a, b); q.onsuccess = () => sai(q.result); });
const jpeg = (c, q) => new Promise((ok, nao) => c.toBlob(b => b ? ok(b) : nao(new Error('sem imagem')), 'image/jpeg', q));
// miniatura: o meio da foto, 4 por 5, um pouco para cima para não cortar a cabeça
function mini(cv) { const w = Math.min(cv.width, cv.height * .8), h = w * 1.25, c = document.createElement('canvas'); c.width = 480; c.height = 600; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cv, (cv.width - w) / 2, (cv.height - h) * .42, w, h, 0, 0, 480, 600); return jpeg(c, .82); }

/** guarda a foto e devolve a frase para mostrar. Nunca falha: se não der para guardar, a frase conta */
export async function guarda({ cv, blob, legenda = '', arq, texto, botao = 'Compartilhar' }) {
  try {
    if (navigator.storage && navigator.storage.persist && !/Firefox/.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); // pede ao aparelho para não apagar sozinho
    const [peixe = '', peso = '', medida = ''] = legenda ? legenda.split(' · ') : [], lago = globalThis.LAGO || 'pesqueiro', ficha = { peixe, peso, medida, lago, lagoNome: (LAGOS[lago] || {}).nome || '', quando: Date.now(), arq, texto, mini: await mini(cv) };
    const n = await usa('readwrite', (a, b, sai) => { a.count().onsuccess = e => { const n = e.target.result; if (n >= LIMITE) { sai(-1); return; } sai(n + 1); a.add(ficha).onsuccess = x => b.add(blob, x.target.result); }; });
    if (n < 0) return `Já há ${LIMITE} fotos guardadas, que é o limite. Esta não foi guardada: use ${botao}, ou apague alguma em Minhas fotos, na abertura.`;
    return n >= LIMITE ? `Guardada. Chegou ao limite de ${LIMITE} fotos: apague alguma em Minhas fotos, na abertura, para guardar as próximas.` : 'Guardada em Minhas fotos';
  } catch (e) { console.warn('foto não guardada', e && e.name); return e && e.name === 'QuotaExceededError' ? `Falta espaço no aparelho e a foto não foi guardada. Use ${botao} para não perder.` : `O aparelho não deixou guardar a foto. Use ${botao} para não perder.`; }
}

export const noApp = /PesqueiroApp\//.test(navigator.userAgent); // aplicativo do Android: lá quem salva e avisa é ele
const dois = n => String(n).padStart(2, '0'), dia = q => { const d = new Date(q); return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()}`; }, hora = q => { const d = new Date(q); return `${dois(d.getHours())}:${dois(d.getMinutes())}`; };
const cria = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t) e.textContent = t; return e; };

/** a tela: grade com as mais novas primeiro; tocar abre grande. aoFechar: chamada quando a pessoa volta à abertura */
export function abreAlbum({ aoFechar } = {}) {
  if (document.querySelector('#album')) return;
  const el = cria('section'), urls = new Map(), foco = document.activeElement; let lista = [], grande = null;
  el.id = 'album'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Minhas fotos'); el.innerHTML = '<header><h2>Minhas fotos</h2><button class="al-volta">Voltar</button></header><p class="al-diz" role="status">Abrindo as fotos</p><section class="al-mural" hidden><h3>Mural da cabana</h3><div></div></section><h3 class="al-todas" hidden>Todas as fotos</h3><div class="al-grade"></div>';
  const diz = el.querySelector('.al-diz'), grade = el.querySelector('.al-grade');
  // só as miniaturas perto da tela ficam na memória
  const solta = im => { const u = urls.get(im); if (u) { URL.revokeObjectURL(u); urls.delete(im); im.removeAttribute('src'); } };
  const olha = new IntersectionObserver(es => { for (const e of es) { const im = e.target.firstChild; if (!e.isIntersecting) solta(im); else if (!urls.has(im)) { const u = URL.createObjectURL(e.target.ficha.mini); urls.set(im, u); im.src = u; } } }, { root: el, rootMargin: '600px 0px' });
  const conta = () => { diz.textContent = !lista.length ? 'Nenhuma foto ainda. Pegue um peixe, ou toque na câmera no alto do lago, e depois em Foto. Ela aparece aqui sozinha.' : lista.length >= LIMITE ? `${lista.length} de ${LIMITE} fotos, que é o limite. Apague alguma para guardar as próximas.` : `${lista.length} de ${LIMITE} fotos, guardadas só neste aparelho`; };
  // mural: a foto do maior peixe de cada espécie, as 6 mais pesadas, presas na parede de tábua da cabana
  const quilos = f => parseFloat(String(f.peso).replace(',', '.')) || 0;
  const mural = () => { const m = el.querySelector('.al-mural'), c = m.lastChild, por = new Map(); for (const q of c.children) { solta(q.firstChild); olha.unobserve(q); } c.replaceChildren(); for (const f of lista) if (f.peixe && quilos(f) > (por.has(f.peixe) ? quilos(por.get(f.peixe)) : 0)) por.set(f.peixe, f); const l = [...por.values()].sort((a, b) => quilos(b) - quilos(a)).slice(0, 6); m.hidden = !l.length; el.querySelector('.al-todas').hidden = !l.length;
    for (const f of l) { const b = cria('button', 'al-quadro'), im = cria('img'); im.alt = ''; im.draggable = false; b.ficha = f; b.append(im, cria('b', '', f.peixe), cria('span', '', f.peso)); b.onclick = () => { if (!grande) amplia(f, b); }; c.append(b); olha.observe(b); } };
  const monta = () => { conta(); mural(); for (const f of lista) { const b = cria('button', 'al-foto'), im = cria('img'); im.alt = ''; im.draggable = false; b.ficha = f; b.append(im, cria('b', '', f.peixe || 'Pescaria'), cria('span', '', (f.peso ? f.peso + ', ' : '') + dia(f.quando))); b.onclick = () => { if (!grande) amplia(f, b); }; grade.append(b); olha.observe(b); } };

  // ---------- foto grande ----------
  async function amplia(f, celula) {
    const g = grande = cria('div', 'al-grande'), im = cria('img'), leg = cria('p', 'al-leg'), av = cria('p', 'al-av'), bts = cria('div', 'al-bts'); let url = '', arq = null, salvou = 0; g.setAttribute('role', 'dialog'); g.setAttribute('aria-label', 'Foto'); av.setAttribute('role', 'status');
    leg.textContent = `${f.lagoNome}, ${dia(f.quando)} às ${hora(f.quando)}`; /* peixe e peso já estão escritos na foto */ im.alt = f.peixe ? `${f.peixe}, ${f.peso}` : 'Foto da pescaria';
    g.livra = () => { if (url) { const u = url; if (salvou) setTimeout(() => URL.revokeObjectURL(u), 10000); /* o celular ainda pode estar lendo para salvar */ else URL.revokeObjectURL(u); } url = ''; g.remove(); grande = null; if (celula.isConnected) celula.focus({ preventScroll: true }); };
    const pode = () => { try { return !!(arq && navigator.canShare && navigator.canShare({ files: [arq] })); } catch (e) { return false; } }, bot = (t, c, faz) => { const b = cria('button', c, t); b.onclick = faz; return b; };
    const envia = async () => { if (!pode()) { av.textContent = 'Não abriu. Use Salvar.'; return; } try { await navigator.share({ files: [arq], text: f.texto }); } catch (e) { if (e && e.name !== 'AbortError') av.textContent = 'Não abriu. Use Salvar.'; } };
    const salva = () => { const a = cria('a'); a.href = url; a.download = f.arq; document.body.append(a); a.click(); a.remove(); salvou = 1; av.textContent = noApp ? '' : 'Se não salvar, segure o dedo na foto'; };
    const normal = () => { bts.className = 'al-bts'; const p = pode(); bts.replaceChildren(...(p ? [bot('Compartilhar', 'al-vai', envia)] : []), ...(arq ? [bot('Salvar', p ? '' : 'al-vai', salva)] : []), bot('Apagar', '', pergunta), bot('Voltar', '', volta)); };
    const pergunta = () => { av.textContent = 'Apagar esta foto? Depois não dá para recuperar.'; bts.className = 'al-bts al-duas'; const nao = bot('Não apagar', 'al-vai', () => { av.textContent = ''; normal(); }); bts.replaceChildren(nao, bot('Apagar foto', '', apaga)); nao.focus({ preventScroll: true }); };
    const apaga = async () => { for (const b of bts.children) b.disabled = true; try { await usa('readwrite', (a, b) => { a.delete(f.id); b.delete(f.id); }); } catch (e) { av.textContent = 'Não deu para apagar agora. Tente de novo.'; normal(); return; } for (const q of [...grade.children]) if (q.ficha.id === f.id) { solta(q.firstChild); olha.unobserve(q); q.remove(); } lista = lista.filter(x => x.id !== f.id); mural(); conta(); if (grande === g) volta(); };
    g.append(im, leg, av, bts); normal(); el.append(g); el.classList.add('al-preso'); entra();
    try { const b = await le((a, c) => c.get(f.id)); if (!b) throw new Error('sumiu'); if (grande !== g) return; arq = new File([b], f.arq, { type: 'image/jpeg' }); url = URL.createObjectURL(arq); im.src = url; if (!bts.classList.contains('al-duas')) normal(); }
    catch (e) { if (grande === g) av.textContent = 'Não deu para abrir esta foto.'; }
  }

  // ---------- voltar: o botão da tela e o voltar do Android fazem a mesma coisa ----------
  const entra = () => { try { history.pushState({ album: 1 }, ''); } catch (e) { /* sem histórico, o botão da tela resolve */ } };
  const recua = () => { if (grande) { grande.livra(); el.classList.remove('al-preso'); return; } fecha(); }, volta = () => { if (history.state && history.state.album) history.back(); else recua(); };
  const tecla = e => { if (e.key === 'Escape') { e.preventDefault(); volta(); } };
  const fecha = () => { removeEventListener('popstate', recua); removeEventListener('keydown', tecla); olha.disconnect(); for (const im of [...urls.keys()]) solta(im); el.remove(); lista = []; if (foco && foco.isConnected) foco.focus({ preventScroll: true }); aoFechar && aoFechar(); };
  addEventListener('popstate', recua); addEventListener('keydown', tecla); el.querySelector('.al-volta').onclick = volta; document.body.append(el); entra(); el.querySelector('.al-volta').focus({ preventScroll: true });
  le(a => a.getAll()).then(r => { if (!el.isConnected) return; lista = r.reverse(); monta(); }, e => { console.warn('sem álbum', e && e.name); diz.textContent = 'Este aparelho não deixa o jogo guardar fotos. Na hora da foto, use Compartilhar para não perder.'; });
}
