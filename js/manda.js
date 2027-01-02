// Foto do troféu: desenha um quadro mais nítido, põe peixe, peso e nome do jogo, mostra a imagem e entrega ao Compartilhar do celular. Nada sai do aparelho sem o toque da pessoa.
import { guarda, noApp } from './album.js'; // minhas fotos
const LINK = 'https://aprimorecontato1-boop.github.io/pesqueiro/';
export async function manda({ N, painel, legenda = '', som, aoFechar, alta }) {
  if (painel.querySelector('.m-foto') || N.revela) return;
  const tela = N.r.domElement, g0 = N.grau, p0 = N.passos[g0], w = innerWidth, h = innerHeight, alvo = Math.min(1290 / (Math.min(w, h) * N.dpr), p0 * 1.6); let cv = null, x, pronta = 0;
  if (alta) try { cv = await revela(N, alta); } catch (e) { cv = null; console.warn('foto em alta não deu, vai a simples', e); } finally { alta.fim && alta.fim(); }
  if (cv) { pronta = 1; x = cv.getContext('2d'); } else { cv = document.createElement('canvas'); x = cv.getContext('2d'); }
  if (!pronta) try { N.passos[g0] = Math.max(p0, alvo); N.tamanho(w, h); N.repete(); cv.width = N.w; cv.height = N.h; x.drawImage(tela, 0, 0, cv.width, cv.height); } finally { N.passos[g0] = p0; N.tamanho(w, h); N.repete(); }
  const W = cv.width, H = cv.height, u = Math.min(W, H) / 100, m = 5 * u, [nome, ...resto] = legenda.split(' · '), so = nome ? 16 * u : 9 * u; try { await document.fonts.load(`600 ${Math.round(9 * u)}px "Barlow Condensed"`); } catch (e) { /* usa a do sistema */ }
  const gr = x.createLinearGradient(0, H - so - 16 * u, 0, H); gr.addColorStop(0, 'rgba(8,12,8,0)'); gr.addColorStop(1, 'rgba(8,12,8,.72)'); x.fillStyle = gr; x.fillRect(0, H - so - 16 * u, W, so + 16 * u); x.fillStyle = '#f3f1e8'; x.textBaseline = 'alphabetic'; const F = '"Barlow Condensed", Barlow, sans-serif';
  if (nome) { x.font = `600 ${9 * u}px ${F}`; x.fillText(nome, m, H - m - 6.4 * u); x.font = `600 ${5 * u}px ${F}`; x.fillText(resto.join(' · '), m, H - m); } x.textAlign = 'right'; x.font = `600 ${5 * u}px ${F}`; x.fillText('Pesqueiro', W - m, H - m);
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92)); if (!blob) return; const arq = new File([blob], `pesqueiro-${(nome || 'foto').toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}.jpg`, { type: 'image/jpeg' }), url = URL.createObjectURL(blob), texto = nome ? `${nome} de ${resto[0]} no Fish Simulator. Jogue também: ${LINK}` : `Pescando no Fish Simulator. Jogue também: ${LINK}`;
  const f = document.createElement('div'); f.className = 'm-foto'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-label', 'Sua foto'); f.innerHTML = '<img alt=""><p role="status"></p><div><button class="m-vai">Compartilhar</button><button class="m-volta">Voltar</button></div>'; const im = f.querySelector('img'), av = f.querySelector('p'), [bv, bo] = f.querySelectorAll('button'); im.alt = legenda || 'Foto da pescaria'; im.src = url;
  const pode = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [arq] })); } catch (e) { return false; } }, baixa = () => { const a = document.createElement('a'); a.href = url; a.download = arq.name; document.body.append(a); a.click(); a.remove(); }; if (!pode()) bv.textContent = 'Salvar foto';
  for (const n of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove']) f.addEventListener(n, e => e.stopPropagation()); // o toque aqui não gira a câmera
  bv.addEventListener('click', async () => { som && som.clique(); if (!pode()) { baixa(); if (!noApp) av.textContent = 'Se não salvar, segure o dedo na foto'; return; } try { await navigator.share({ files: [arq], text: texto }); } catch (e) { if (e && e.name !== 'AbortError') { av.textContent = 'Não abriu. Segure o dedo na foto para salvar'; } } });
  bo.addEventListener('click', () => { som && som.clique(); f.remove(); document.body.classList.remove('foto-limpa'); setTimeout(() => URL.revokeObjectURL(url), 10000); /* o celular ainda pode estar lendo para salvar */ aoFechar && aoFechar(); }); document.body.classList.add('foto-limpa'); const guardando = av.textContent = 'Guardando em Minhas fotos'; painel.append(f);
  setTimeout(() => guarda({ cv, blob, legenda, arq: arq.name, texto, botao: bv.textContent }).then(t => { if (av.textContent === guardando) av.textContent = t; }), 60); // a foto já está na tela: guardar não atrasa nada
  return { blob, texto };
}

// ---------- foto em alta ----------
// A cena fica parada e é desenhada 48 vezes: cada vez a câmera anda menos de um ponto (some o serrilhado) e um tico dentro da "lente" (fundo desfocado de leve,
// foco no pescador e no peixe) e o sol anda dentro do disco dele (sombra macia). Tudo é somado em meia precisão e só no fim passa pela curva de cor.
// Devolve o desenho pronto; null = não deu, e quem chamou usa a foto simples.
const espera = () => new Promise(r => { let f = 0; const v = () => { if (!f) { f = 1; r(performance.now()); } }; requestAnimationFrame(v); setTimeout(v, 400); });
async function revela(N, { foco, sombra } = {}) {
  const u = N.ult, r = N.r, gl = r.getContext(); if (!u || !N.pos || gl.isContextLost()) return null;
  const { scene, cam, antes } = u, T = N.THREE, G = N.G, w = innerWidth, h = innerHeight, pts = Math.min(1290 / Math.min(w, h), Math.sqrt(3.7e6 / (w * h))), W = Math.round(w * pts), H = Math.round(h * pts), total = N.fotoPassos || 48, limite = N.fotoTempo || 9000;
  if (Math.max(W, H) > r.capabilities.maxTextureSize || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const F = 4 /* folga na beirada: o desenho anda de lugar para o chuvisco das sombras não ficar parado */, novo = (tipo, fundo, s) => new T.WebGLRenderTarget(W + (fundo ? F : 0), H + (fundo ? F : 0), { type: tipo, samples: s, depthBuffer: fundo, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const cena = novo(T.HalfFloatType, true, 2), soma = novo(T.HalfFloatType, false, 0), sai = novo(T.UnsignedByteType, false, 0), nit = N.nitida, p0 = cam.position.clone(), s0 = G.uSol.value.clone(), vo = cam.view ? { ...cam.view } : null, medida = r.getDrawingBufferSize, ac = r.autoClear;
  const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), frac = x => x - Math.floor(x); let n = 0, cv = null;
  const falhou = () => { if (gl.isContextLost()) throw new Error('imagem perdida'); for (let k = 0, e; k < 8 && (e = gl.getError()); k++) if (e === gl.OUT_OF_MEMORY) throw new Error('sem memória'); };
  const volta = () => { cam.position.copy(p0); if (vo) cam.view = vo; else cam.view = null; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); G.uSol.value.copy(s0); };
  N.revela = 1; try {
    N.alvo.setSize(4, 4); falhou(); // devolve a memória do desenho normal enquanto revela
    for (const t of [cena, soma, sai]) { r.setRenderTarget(t); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('alvo recusado'); r.clear(); } falhou();
    cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(X, Y, Z); const fp = H / 2 / Math.tan(cam.fov * Math.PI / 360) * (cam.zoom || 1), d = Math.max(.35, foco ? -Z.dot(A.copy(foco).sub(p0)) : 2.4), abre = .0036 * H * d / fp /* fundo bem longe: disco de 0,7% da altura */;
    A.set(Math.abs(s0.y) > .9 ? 1 : 0, Math.abs(s0.y) > .9 ? 0 : 1, 0).cross(s0).normalize(); B.crossVectors(s0, A);
    const t0 = performance.now(); let ant = await espera();
    for (let i = 0; i < total;) {
      const lote = N.fotoLote || 1; for (let k = 0; k < lote && i < total; k++, i++) {
        const l = (i * 29) % total, q = Math.sqrt((l + .5) / total), an = l * 2.39996, lx = q * Math.cos(an) * abre, ly = q * Math.sin(an) * abre, m = (i * 19 + 7) % total, sq = Math.sqrt((m + .5) / total) * .009 /* meio grau: o disco e o clarão em volta */, sa = m * 2.39996 + 1;
        const tri = x => (x = x * 2 - 1, Math.sign(x) * (1 - Math.sqrt(1 - Math.abs(x)))) * .8, jx = tri(frac(.5 + i * .7548777)), jy = tri(frac(.5 + i * .5698403));
        cam.position.copy(p0).addScaledVector(X, lx).addScaledVector(Y, ly); cam.setViewOffset(W, H, jx - lx * fp / d, jy + ly * fp / d, W, H); cam.updateMatrixWorld();
        G.uSol.value.copy(s0).addScaledVector(A, Math.cos(sa) * sq).addScaledVector(B, Math.sin(sa) * sq).normalize(); if (sombra) sombra();
        r.getDrawingBufferSize = v => v.set(W, H); r.info.reset(); r.autoClear = true; antes && antes(cam); const ox = i % (F + 1), oy = (i * 2 + Math.floor(i / (F + 1))) % (F + 1); cena.viewport.set(ox, oy, W, H); r.setRenderTarget(cena); r.clear(); r.render(scene, cam); N.junta(cena.texture, soma, n === 0, ox, oy); n++; }
      r.setRenderTarget(null); volta(); falhou(); ant = await espera(); if (ant - t0 > limite) break; // celular lento: fica com o que já somou
    }
    if (n < Math.min(12, total)) throw new Error('aparelho lento: ' + n + ' passadas'); // com tão poucas a simples é melhor
    N.nitida = .3; N.pos(soma.texture, W, H, sai, 1 / n); const px = new Uint8Array(W * H * 4); r.readRenderTargetPixels(sai, 0, 0, W, H, px); falhou();
    let ve = 0; for (let i = 0; i < px.length; i += 40004) ve += px[i] + px[i + 1] + px[i + 2]; if (!ve) throw new Error('foto preta');
    cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(W, H), L = W * 4; for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * L, (H - y) * L), y * L); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0); N.fotoFeita = { W, H, n, ms: Math.round(performance.now() - t0) };
  } finally { volta(); N.nitida = nit; r.autoClear = ac; r.getDrawingBufferSize = medida; for (const t of [cena, soma, sai]) t.dispose(); r.setRenderTarget(null); N.revela = 0; try { if (sombra) sombra(); } catch (e) { /* o próximo quadro refaz */ } N.tamanho(w, h); N.repete(); }
  return cv;
}
