// Imagem grande que chega de verdade na placa de vídeo. No iPhone com pouca memória o Safari às vezes entrega a imagem toda preta, sem avisar: a mata inteira ficava preta.
// Aqui cada placa é conferida depois de subir; veio vazia, tenta de novo por outro caminho e, no fim, com metade do tamanho. Uma de cada vez, para não somar memória.
import * as THREE from './three.module.js';
const dorme = ms => new Promise(r => setTimeout(r, ms)); let C = null, fila = Promise.resolve();
/** soma das cores de 256 pontos espalhados pela textura; 0 = vazia */
export function vazia(r, t) {
  if (!C) { const m = new THREE.ShaderMaterial({ toneMapped: false, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++)s=max(s,textureLod(t,u+vec2(float(i)-1.5,float(j)-1.5)/64.,0.).rgb);gl_FragColor=vec4(s*4.,1.);}' }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q); C = { m, s, c: new THREE.Camera(), a: new THREE.WebGLRenderTarget(16, 16, { depthBuffer: false }), px: new Uint8Array(1024) }; }
  const a = r.getRenderTarget(); C.m.uniforms.t.value = t; r.setRenderTarget(C.a); r.render(C.s, C.c); r.readRenderTargetPixels(C.a, 0, 0, 16, 16, C.px); r.setRenderTarget(a); C.m.uniforms.t.value = null; let n = 0; for (let i = 0; i < 1024; i++) if (i % 4 < 3) n += C.px[i]; return n < 256;
}
const poeBem = t => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
/** carrega img, sobe e confere. Devolve a textura já na placa (t.image.width e height valem) */
export const placa = (r, url, vira = true) => { const f = async () => {
  for (let k = 0; k < 5; k++) { let t = null, b = null; try {
    if (!k) { const i = await new THREE.ImageLoader().loadAsync(url); if (i.decode) await i.decode().catch(() => 0); t = poeBem(new THREE.Texture(i)); t.flipY = vira; }
    else { await dorme(150 * k); const q = await (await fetch(url)).blob(), op = { imageOrientation: vira ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; b = await createImageBitmap(q, op); if (k > 2) { const w = b.width >> 1, h = b.height >> 1; b.close(); b = await createImageBitmap(q, { ...op, resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }); } t = poeBem(new THREE.Texture(b)); t.flipY = false; }
    r.initTexture(t); if (!vazia(r, t)) { if (k) console.log('[placa] ' + url + ' chegou na tentativa ' + (k + 1)); return t; } } catch (e) { if (k > 3) throw e; } if (t) t.dispose(); if (b) b.close(); console.warn('[placa] vazia: ' + url); }
  throw new Error('imagem vazia ' + url); }; const p = fila.then(f); fila = p.catch(() => 0); return p; };

/** confere, uma por vez e sem pressa, as imagens que já estão na cena; a que subiu vazia sobe de novo */
export function vigia(r, cena) { const ja = new Map(), lista = () => { const L = new Set(); cena.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { const u = (r.properties.get(m) || {}).uniforms || m.uniforms || {}; for (const k in u) { const t = u[k] && u[k].value; if (t && t.isTexture && !t.isRenderTargetTexture && !t.isDataTexture && t.image && t.image.width >= 256 && r.properties.get(t).__webglTexture) L.add(t); } } }); return [...L]; };
  let L = null; const anda = () => { if (document.hidden) return setTimeout(anda, 2000); if (!L) L = lista(); const t = L.pop(); if (!t) return setTimeout(() => { L = null; anda(); }, 45000); const n = ja.get(t) || 0; if (n !== 'ok') { try { if (vazia(r, t)) { if (n < 3) { console.warn('[placa] refaz ' + String(t.image.src || '').split('/').pop()); t.needsUpdate = true; ja.set(t, n + 1); } else ja.set(t, 'ok'); } else ja.set(t, 'ok'); } catch (e) { ja.set(t, 'ok'); } } setTimeout(anda, 350); }; setTimeout(anda, 4000); return ja; }
