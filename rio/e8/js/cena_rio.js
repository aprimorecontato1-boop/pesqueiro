// Cena de teste do rio: os 6 km, com o caiaque andando. Junta o terreno da etapa 2 com o céu, a água e as plantas do lago (cópias pequenas nesta pasta).
import * as THREE from '/pesqueiro/js/three.module.js';
import { G, fx, TEMPO, mudaClima, passaClima } from '/pesqueiro/js/glob.js';
import { criarNucleo } from '/pesqueiro/js/nucleo.js';
import { malhasBarco, materialBarco } from '/pesqueiro/js/barcomalha.js';
import * as T from '/pesqueiro/rio/e8/js/terreno_rio.js';
import { criarLonge } from './ceu_rio.js';
import { criarVerde } from './verde_rio.js';
import { criarAgua } from './agua_rio.js';
import { criarMundo, TIPOS } from './mundo_rio.js';
import { criarTrechos } from './trecho_rio.js';
import { criarAcampamento } from './acampamento_rio.js';
import { criarVida } from './vida_rio.js';
import { criarCaiaque, criarEixo } from './caiaque_rio.js';
const val = v => ({ value: v }), op = new URLSearchParams(location.search), txt = document.getElementById('e');
// as três vistas: [x, y, z, olha para x, y, z, abertura]
export const VISTAS = window.VISTAS = {};
export async function abre() {
  const cv = document.getElementById('c'), N = await criarNucleo(cv, { celular: true, dpr: +op.get('dpr') || Math.min(2, devicePixelRatio || 1) }), r = N.r, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .08, 2600); cam.layers.enable(1);
  const [cab, bin] = await Promise.all([fetch('/pesqueiro/rio/e2/dados/rio_grade.json').then(q => q.json()), fetch('/pesqueiro/rio/e2/dados/rio_grade.bin').then(q => q.arrayBuffer())]); T.carregar(cab, bin); const bocas = criarTrechos();
  poeVistas(); const nome = op.get('v') || 'remar', eixo = criarEixo(); if (nome === 'remar') { const e = op.has('s') ? eixo(+op.get('s')) : eixo(460), g = e.g + (op.has('s') ? 0 : .55) + (+op.get('vira') || 0); { const l = +op.get('lado') || 0; e.x += Math.cos(e.g) * l; e.z -= Math.sin(e.g) * l; } VISTAS.remar = [e.x, .98, e.z, e.x + Math.sin(g) * 70, -1.5, e.z + Math.cos(g) * 70, 64, VISTAS.meio[7], 0, [e.x, e.z, g]]; } const V = VISTAS[nome];
  // hora: meio da tarde, sol alto e meio de lado, água cor de chá
  Object.assign(TEMPO.sol, { tv: [.0230, .0078, .0018], tu: 2.3, d: V[7], gi: V[8] || 0, ar: .00075, fd: .00035, nu: .30, v: .75, ms: 5 });
  const ceu = await criarLonge({ renderer: r, scene, cam }); mudaClima('sol', true); passaClima(1); G.uSol.value.set(...V[7]).normalize(); G.uSolV.value = 1;
  const grupo = new THREE.Group(); grupo.name = 'rio'; scene.add(grupo);
  // ---------- chão ----------
  const tl = new THREE.TextureLoader(), an = Math.min(4, r.capabilities.getMaxAnisotropy()), tex = {}; await Promise.all(['terra', 'folhico', 'lama', 'terra_n'].map(async n => { const t = tex[n] = await tl.loadAsync(`lagocasa/img/verde_${n}.webp`); t.colorSpace = n.endsWith('_n') ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; }));
  // ---------- plantas: o mesmo material de folha de perto.js ----------
  const RECORTE = 'float recorte(float a,vec2 uv,vec2 tam){vec2 x=dFdx(uv)*tam,y=dFdy(uv)*tam;float l=.5*log2(max(max(dot(x,x),dot(y,y)),1.));float n=clamp((a-.42)/max(fwidth(a),.001)+.5,0.,1.);a=mix(n,min(1.,a*(1.22+.12*l)),smoothstep(.2,1.5,l));if(a<(uPasse>.5?.5:.06))discard;return a;}\n';
  const mv = (un, vs, vsP, fsP, fs, key) => fx(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, alphaToCoverage: true }), s => { Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vsP).replace('#include <begin_vertex>', vs); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + RECORTE + fsP).replace('#include <map_fragment>', fs); }, key);
  const camp = criarAcampamento({ grupo, eixo }); window.CAMP = camp;
  const SOMB = 46, verde = await criarVerde({ renderer: r, grupo, chao: { altura0: T.altura }, verde: mv, leve: false, tipos: TIPOS });
  // ---------- água ----------
  const beira = new THREE.DataTexture(new Uint8Array(1024 * 1024), 1024, 1024, THREE.RedFormat); beira.wrapS = beira.wrapT = THREE.RepeatWrapping; beira.minFilter = beira.magFilter = THREE.LinearFilter; beira.needsUpdate = true; r.initTexture(beira);
  const agua = criarAgua({ renderer: r, scene, Q: { N }, beira, lado: 512 }); agua.escala = .55;
  const t0 = performance.now(), mundo = criarMundo({ grupo, tex, verde, renderer: r, beira }); mundo.tudo(V[0], V[2]); const tMonta = performance.now() - t0;
  // ---------- caiaque (vazio) ----------
  scene.environment = ceu.env; const sol = new THREE.DirectionalLight(0xffffff, 1); sol.color.setRGB(G.uSolC.value.x / 3.14, G.uSolC.value.y / 3.14, G.uSolC.value.z / 3.14); sol.position.copy(G.uSol.value).multiplyScalar(50); scene.add(sol);
  if (V[9]) { const [M, B] = await Promise.all([malhasBarco(), materialBarco()]), o = new THREE.Group(); o.add(new THREE.Mesh(M.barco, B.duro)); o.position.set(V[9][0], 0, V[9][1]); o.rotation.y = V[9][2]; scene.add(o); window.BARCO = o; }
  // ---------- sombra do sol: acompanha o caiaque. A nova é desenhada escondida, uma espécie por quadro, e trocada quando fica pronta ----------
  const LS = 2048, DS = 1024, cs = new THREE.OrthographicCamera(-SOMB, SOMB, SOMB, -SOMB, -70, 70); cs.layers.set(5);
  const novo = () => { const al = new THREE.WebGLRenderTarget(LS, LS, { format: THREE.RedFormat, depthBuffer: true, generateMipmaps: false }), d = al.depthTexture = new THREE.DepthTexture(LS, LS, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return al; }, par = [novo(), novo()]; let vez = 0, sm = null, si = -1, so = [0, 0]; const smM = new THREE.Matrix4(), dir = new THREE.Vector3();
  const quer = () => { cam.getWorldDirection(dir); const l = 20 / (Math.hypot(dir.x, dir.z) || 1); return [cam.position.x + dir.x * l, cam.position.z + dir.z * l]; };
  const comeca = c => { so = c; cs.position.set(c[0], 4, c[1]); cs.lookAt(cs.position.clone().sub(G.uSol.value)); cs.updateMatrixWorld(true); // anda de ponto em ponto inteiro da imagem: a borda da sombra não treme
    const p = 2 * SOMB / LS, e = cs.matrixWorld.elements, X = new THREE.Vector3(e[0], e[1], e[2]), Y = new THREE.Vector3(e[4], e[5], e[6]), a = cs.position.dot(X), b = cs.position.dot(Y); cs.position.addScaledVector(X, Math.round(a / p) * p - a).addScaledVector(Y, Math.round(b / p) * p - b); cs.updateMatrixWorld(true); smM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cs.projectionMatrix).multiply(cs.matrixWorldInverse); si = 0; };
  const fatiaS = () => { const al = par[1 - vez], ob = scene.onBeforeRender, env = scene.environment, ac = r.autoClear, tq = G.tSs.value, n = verde.sombra(si, so[0], so[1], SOMB); if (n || !si) { scene.onBeforeRender = () => {}; G.tSs.value = null; G.uPasse.value = 1; r.autoClear = false; r.setRenderTarget(al); if (!si) r.clear(); r.render(scene, cs); r.setRenderTarget(null); G.uPasse.value = 0; G.tSs.value = tq; r.autoClear = ac; scene.onBeforeRender = ob; scene.environment = env; } if (++si >= verde.nSombra) { si = -1; verde.sombra(-1); vez = 1 - vez; G.mSs.value.copy(smM); G.uSsP.value.set(1.3 / LS, 1.3 / LS); G.tSs.value = al.depthTexture; sm = so; } };
  const sombra = ja => { if (si < 0) { const c = quer(); if (sm && !ja && Math.hypot(c[0] - sm[0], c[1] - sm[1]) < 7) return; comeca(c); } do fatiaS(); while (ja && si >= 0); };
  ceu.antes = c => verde.antes(c, c.matrixWorld.elements[13] < 0);
  const por = v => { cam.position.set(v[0], v[1], v[2]); cam.fov = v[6]; cam.lookAt(v[3], v[4], v[5]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }; por(V); sombra(true); sombra(true);
  const tam = () => { N.tamanho(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; tam(); addEventListener('resize', tam);
  let t = 3; const quadro = dt => { t += dt; G.uT.value = t; ceu.atualizar(dt, t); G.uSolV.value = 1; G.uSol.value.set(...V[7]).normalize(); agua.atualizar(dt, t); mundo.camadas(cam.position.x, cam.position.z); N.quadro(scene, cam, c => { verde.antes(c, false); agua.refletir(c); }); };
  await new Promise(f => setTimeout(f, 900)); // a onda da água vem depois
  // memória de imagem: soma do que o three.js tem guardado
  const mem = () => { const v = new Set(), alvos = []; let m = 0; const conta = (x, k = 1) => { if (!x || v.has(x)) return; v.add(x); const i = x.image || {}, w = i.width || 0, h = i.height || 0, dd = i.depth || 1, bp = (x.type === THREE.HalfFloatType ? 2 : x.type === THREE.UnsignedByteType ? 1 : x.type === THREE.UnsignedShortType ? 2 : 4) * (x.isDepthTexture ? 1 : x.format === THREE.RedFormat ? 1 : x.format === THREE.RGFormat ? 2 : 4); const b = w * h * dd * bp * (x.generateMipmaps ? 1.333 : 1) * k; m += b; alvos.push([x.name || (i.src || '').split('/').pop() || 'interna', w, h, +(b / 1e6).toFixed(1)]); };
    const un = u => { for (const k in u) { const q = u[k] && u[k].value; if (q && q.isTexture) conta(q); } }; scene.traverse(o => { const M = o.material; if (!M) return; if (M.uniforms) un(M.uniforms); const p = r.properties.get(M); if (p && p.uniforms) un(p.uniforms); for (const k of ['map', 'normalMap']) conta(M[k]); }); for (const q of par) { conta(q.texture); conta(q.depthTexture); } conta(agua.refl.texture); conta(agua.refl.depthTexture); conta(agua.marca.texture); const nu = N.w * N.h * (8 * 5 + 4 * 4) + N.w * N.h * 8 * .2; alvos.push(['quadro (4 amostras)', N.w, N.h, +(nu / 1e6).toFixed(1)]); m += nu; return { mb: +(m / 1e6).toFixed(0), maiores: alvos.sort((a, b) => b[3] - a[3]).slice(0, 12) }; };
  const geo = () => { let b = 0; const v = new Set(); scene.traverse(o => { const g = o.geometry; if (!g) return; for (const a of [...Object.values(g.attributes), g.index]) if (a && a.array && !v.has(a.array.buffer)) { v.add(a.array.buffer); b += a.array.buffer.byteLength; } }); return +(b / 1e6).toFixed(1); };
  // ---------- andar ----------
  const nav = criarCaiaque({ cv, cam, V, verde, barco: window.BARCO, ligado: nome === 'remar' });
  /** um passo do mundo sem desenhar: remada, montagem, sombra e plantas */
  const vida = criarVida({ grupo, agua, eixo, verde });
  const passo = (dt, ms = 3) => { nav.anda(dt); vida.passo(dt, cam.position.x, cam.position.z, nav.g); mundo.passo(cam.position.x, cam.position.z, ms); };
  const vaiPara = s => { const e = eixo(s); nav.poe(e.x, e.z, e.g); mundo.tudo(e.x, e.z); sombra(true); };
  window.RIO = { vida, bocas, N, cam, scene, G, T, quadro, por, mem, geo, V, verde, agua, mundo, nav, passo, vaiPara, eixo, sombra, r }; vida.passo(.016, V[0], V[2], nav.g); quadro(.016); quadro(.016); quadro(.016); mundo.zera();
  window.MEDE = () => ({ vista: nome, desenhos: N.conta.des, triangulos: N.conta.tri, plantas: verde.arvores.length, longe: verde.todos, fundo: verde.fundo, parede: mundo.S.parede, imagens: mem(), malhasMB: geo(), montaMs: +tMonta.toFixed(0), tela: [N.w, N.h] });
  txt.textContent = ''; window.PRONTO = 1;
  if (!op.has('parado')) { let u = performance.now(), q = 0; const an = x => { const dt = Math.min(.05, (x - u) / 1000); u = x; passo(dt); sombra(); quadro(dt); if (!(++q % 30)) txt.textContent = nav.texto(); requestAnimationFrame(an); }; requestAnimationFrame(an); }
}
function poeVistas() {
  const s = [.55, .60, .58]; // manhã: sol nas costas de quem olha para o noroeste
  VISTAS.meio = [-76, .98, 112, -92, -1.6, 42, 64, s, 0, [-75.98, 112.1, 3.366]];
  VISTAS.dentro = [-149, 1.1, 148, -152, 1.6, 128, 64, s, 0, null]; // só para medir: caiaque dentro do igapó
  VISTAS.igapo = [-133, 1.15, 151, -150, 2.4, 128, 62, s, 0, null];
  VISTAS.praia = [13.2, 1.62, 105, 17.6, -.75, 91, 66, s, 0, null];
  { const k = T.ESC; for (const n in VISTAS) { const v = VISTAS[n], x = v[0], z = v[2]; v[0] *= k; v[2] *= k; v[3] += v[0] - x; v[5] += v[2] - z; if (v[9]) v[9] = [v[9][0] * k, v[9][1] * k, v[9][2]]; } }
}
