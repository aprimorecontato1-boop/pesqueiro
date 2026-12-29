/* Pescador novo: junta as peças das outras frentes no esqueleto do jogo. É o padrão; #pescador=anterior abre o de antes, que também entra sozinho se este não carregar.
   const N = await criarPescadorNovo({ parado })   devolve { ps, material, roupa, vivo }
     ps       a mesma Pessoa de gente.js: mesmos ossos e juntas. ps.malha = antebraços e mãos (é onde a pegada, a foto e o colete procuram a pele)
     roupa    { malha, material }: o que o colete precisa
     vivo(c)  liga a camada de movimento (corpovivo.js); c = { O, vara, mao, w2m, d2m } de corpo.js. Devolve { passo(dt, q), objeto }
   ps.novo    existe só neste pescador; é por ele que o resto do jogo sabe qual dos dois está em cena:
     .noBarco(dt, { L, R })   caiaque: o que cada mão segura, em medidas do corpo: { a, b, r, chave } ou null
     .veste(malha)            peça que chega depois (colete) dobra junto com a roupa
     .pecas, .troca(nome, malha)   roupas trocáveis pelo nome (ver "peças trocáveis")
   Peças: carne2.js (carne e juntas), corpovivo.js, cabecanova.js, pele_mat.js, fios.js, olhos.js; o boné (bone.js) só com #bone.
   Malhas e imagens: gente/novo/ (feitas por monta.py; 60 MB de imagem aberta). */
import * as THREE from './three.module.js';
import { fx, clamp, damp, lerp, G } from './glob.js';
import { bin } from './pacote.js';
import { carregarPessoa } from './gente.js';
import { carne } from './carne2.js';
import { corpoVivo } from './corpovivo.js';
import { criaCabeca } from './cabecanova.js';
import { materialPele, sombraPerto } from './pele_mat.js';
import { criaFios } from './fios.js';
import { criaOlhos } from './olhos.js';
const V3 = THREE.Vector3, B = 'gente/novo/', FUNDO = 29; // FUNDO (a 5 é da mata e dos guarda-sóis): camada das malhas que entram na sombra com o material de profundidade delas
const tl = new THREE.TextureLoader(), img = (u, cor, an = 8) => tl.loadAsync(B + u + '.webp').then(t => { if (cor) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; return t; });
const suave = u => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); };

/* ---------- roupa: malha e tecido ---------- */
async function malhaRoupa() {
  const ab = await bin(B + 'roupa.json'), t = new DataView(ab).getUint32(0, true), p = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, t))).partes[0], o = 4 + t, n = p.n, g = new THREE.BufferGeometry(), A = THREE.BufferAttribute;
  const q = new Uint16Array(ab, o + p.pos, n * 4), f = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = q[i * 4 + k] / 65535 * p.esc + p.min[k];
  const i8 = k => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(ab, o + p[k], n * 4), 4), 3, 0, true), i16 = k => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int16Array(ab, o + p[k], n * 4), 4), 4, 0, true);
  g.setAttribute('position', new A(f, 3)); g.setAttribute('normal', i8('nor')); g.setAttribute('uv', new A(new Uint16Array(ab, o + p.uv, n * 2), 2, true)); g.setAttribute('skinIndex', new A(new Uint8Array(ab, o + p.oi, n * 4), 4)); g.setAttribute('skinWeight', new A(new Uint8Array(ab, o + p.op, n * 4), 4, true));
  const nP = (p.peito || 0) * 3, nR = p.t * 3 - nP; // duas listas de triângulos seguidas no mesmo índice: cheia e da sombra; cada peça ocupa um trecho de cada lista
  const listas = [new Uint16Array(ab, o + p.ind, nR), new Uint16Array(ab, o + p.ind1, p.t1 * 3)], fora = new Set(), todo = new A(new Uint16Array(nR + p.t1 * 3), 1); g.setIndex(todo);
  const monta = () => { let w = 0; g.userData.nivel = listas.map((L, k) => { const de = w; let r = 0; for (const q of p.pecas) { const n = q[1 + k] * 3; if (!fora.has(q[0])) { todo.array.set(L.subarray(r, r + n), w); w += n; } r += n; } return [de, w - de]; }); todo.needsUpdate = true; g.setDrawRange(...g.userData.nivel[0]); }; monta();
  g.boundingSphere = new THREE.Sphere(new V3(0, 1, 0), 2.2);
  const dob = p.f0 === undefined ? null : new Uint8Array(ab, o + p.dob, n * 2); if (dob) for (let k = 0; k < 4; k++) g.setAttribute('aF' + k, i16('f' + k)); // as quatro formas de cada dobra (axila, cotovelo, quadril, joelho); na camisa saíram de pano simulado em cima do corpo, e o quarto número inclina a normal
  // a pele do peito usa os mesmos pontos, com outra lista de triângulos e o material de pele
  const peito = () => { if (!nP) return null; const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new A(new Uint16Array(ab, o + p.ind + nR * 2, nP), 1)); q.boundingSphere = g.boundingSphere; return q; };
  return { g, dob, peito, nomes: p.pecas.map(q => q[0]), mostra: (nome, sim) => { fora[sim ? 'delete' : 'add'](nome); monta(); } };
}
const tecido = (cor, rel, uRm, trama) => fx(new THREE.MeshStandardMaterial({ map: cor, roughness: 1, metalness: 0, side: THREE.DoubleSide }), s => { Object.assign(s.uniforms, { tRel: { value: rel }, tTra: { value: trama }, uRm });
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRel,tTra;uniform float uRm;uniform vec2 uAlagado;vec3 gR,gTr;float gMo;')
    // molhado: primeiro os ombros, depois o resto; no peixe gigante, até onde ele entrou na água (mesma regra da roupa de antes)
    .replace('#include <map_fragment>', `#include <map_fragment>
gR=texture2D(tRel,vMapUv).xyz;{float w=smoothstep(.95,.985,gR.z);gTr=vec3((texture2D(tTra,vMapUv*29.).xyz-.5)*w);diffuseColor.rgb*=1.+.8*gTr.z;gR.z=mix(gR.z,.96,w);}gMo=clamp(uRm*1.75-.375*(1.-inverseTransformDirection(normalize(vNormal),viewMatrix).y),0.,1.);if(uAlagado.y>0.)gMo=max(gMo,uAlagado.y*(1.-smoothstep(uAlagado.x+.02,uAlagado.x+.16,vGW.y-.12*(gR.x-.5))));
{float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(diffuseColor.rgb,max(mix(vec3(l),diffuseColor.rgb,1.22)*.56,0.),gMo);}`)
    .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing', 'frente'))
    .replace('#include <alphamap_fragment>','bool frente=gl_FrontFacing||dot(vNormal,vViewPosition)>0.;if(!frente)diffuseColor.rgb*=.42;\n#include <alphamap_fragment>') // avesso: dentro da manga e da gola é sombra
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(gR.z,min(gR.z,.40),gMo*.75);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gR.z<.4?.7:0.;')
    .replace('#include <normal_fragment_maps>', `{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a=dFdx(vMapUv),b=dFdy(vMapUv);vec3 N=normal*faceDirection,q1p=cross(q1,N),q0p=cross(N,q0);vec3 Tg=q1p*a.x+q0p*b.x,Bt=q1p*a.y+q0p*b.y;float dt=max(dot(Tg,Tg),dot(Bt,Bt)),sc=dt==0.?0.:inversesqrt(dt);vec2 nx=(gR.xy*2.-1.+gTr.xy*.85)*vec2(1.,-1.);normal=normalize(Tg*nx.x*sc+Bt*nx.y*sc+N*sqrt(max(.1,1.-dot(nx,nx))))*faceDirection;}`); }, 'roupaFoto');

/* ---------- pessoa inteira ---------- */
export async function criarPescadorNovo({ parado = 'parada' } = {}) {
  const uMolha = { value: 0 }, comBone = /[#&]bone/.test(location.hash), t = {}; // tudo é pedido ao mesmo tempo: abrir espera só o arquivo mais lento
  const imagens = Promise.all([['roupa', 1], ['roupa_rel'], ['trama'], ['braco', 1], ['braco_rel'], ['pele_relevo', 0, 4], ['peito', 1, 8, 1], ['peito_rel', 0, 8, 1]].map(async ([n, c, a, s]) => { t[n] = await (s ? img(n, c, a).catch(() => null) /* sem estas, o peito fica como era */ : img(n, c, a)); if (n === 'trama') t[n].wrapS = t[n].wrapT = THREE.RepeatWrapping; })), pano = malhaRoupa();
  const pele = { material: null }, falso = new THREE.MeshBasicMaterial(), ps = await carregarPessoa('novo/corpo', falso, { parado }), C = ps.carne = carne(ps), dup = THREE.DoubleSide;
  await imagens;
  const mb = pele.material = materialPele({ THREE, fx, cor: t.braco, relevo: t.braco_rel, chave: 'peleBraco', pelo: 1, gotas: 300, suor: .5 }); { const f = C.forca, u = mb.userData.U; if (f) C.forca = (l, r) => { f(l, r); const k = Math.max(l || 0, r || 0); u.uForca.value += (.38 * (1 + .75 * Math.min(1, Math.max(0, k))) - u.uForca.value) * .12; u.uSuor.value.y += (.5 + .45 * Math.min(1, k) - u.uSuor.value.y) * .01; }; } /* na briga saltam veias e tendões e ele sua mais */ mb.userData.U.uMolhaP = uMolha; mb.userData.U.uMolha = uMolha;
  { const f = mb.onBeforeCompile; mb.onBeforeCompile = (s, r) => { f.call(mb, s, r); s.uniforms.uMolhaP = uMolha; s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', ''); }; } // chuva.js molha a pele antiga por este ponto; aqui quem molha é uMolha
  falso.dispose(); ps.malha.geometry.userData.pronta = 1; C.prepara(ps.malha.geometry); C.liga(mb); ps.malha.material = mb; ps.malha.name = 'bracos'; ps.malha.userData.gC = ps.malha.geometry;
  const poe = (x, fundo) => { x.frustumCulled = false; x.castShadow = true; x.receiveShadow = false; x.userData.pessoa = ps; x.userData.gC = x.geometry; /* não ganha dados de carne: tem a conta própria */ x.layers.mask = ps.malha.layers.mask; if (fundo) x.userData.fundo = fundo; if (x.parent !== ps.corpo) ps.corpo.add(x); return x; };
  const fundoCarne = def => { const d = new THREE.MeshDepthMaterial({ side: dup }); if (def) d.defines = { ...d.defines, COM_FORMA: 1 }; C.liga(d); return d; }; ps.malha.userData.fundo = fundoCarne();
  // roupa
  const { g, dob, peito, nomes, mostra } = await pano, mr = tecido(t.roupa, t.roupa_rel, uMolha, t.trama); sombraPerto(mr, 'geometryNormal', .02, .0026); /* borda macia na sombra da vara */ g.userData.pronta = 1; C.prepara(g); if (dob) { const a = g.attributes.aDob.array; for (let i = 0; i < dob.length / 2; i++) { a[i * 4] = dob[i * 2]; a[i * 4 + 1] = dob[i * 2 + 1]; } mr.defines = { ...mr.defines, COM_FORMA: 1 }; } C.liga(mr);
  const xr = new THREE.SkinnedMesh(g, mr); xr.name = 'roupa'; xr.bind(ps.esq, new THREE.Matrix4()); poe(xr, fundoCarne(!!dob));
  { const usa = k => { const n = g.userData.nivel[k]; g.setDrawRange(n[0], n[1]); }; // menos malha na sombra
    xr.onBeforeRender = (r, sc, cam) => { usa(cam.isPerspectiveCamera ? 0 : 1); }; xr.onBeforeShadow = () => usa(1); }
  { const gp = peito(); if (gp) { const vivo = t.peito && t.peito_rel; if (vivo) for (const x of [t.peito, t.peito_rel]) { x.repeat.set(1 / .2255859375, 1 / .134765625); x.offset.set(-.31396484375 / .2255859375, -.83935546875 / .134765625); x.updateMatrix(); } const mp = vivo ? materialPele({ THREE, fx, cor: t.peito, relevo: t.peito_rel, chave: 'pelePeito', atravessa: false, pelo: 1, gotas: 260, suor: .5 }) : materialPele({ THREE, fx, cor: t.roupa, chave: 'pelePeito' }), f = mp.onBeforeCompile; mp.onBeforeCompile = (s, r) => { f.call(mp, s, r); s.uniforms.uMolhaP = uMolha; }; if (dob) mp.defines = { ...mp.defines, COM_FORMA: 1 }; C.liga(mp); { const h = mp.onBeforeCompile, k = mp.customProgramCacheKey(); mp.onBeforeCompile = (s, r) => { h.call(mp, s, r); // por baixo dos bolsos a pele fica 2,5 cm atrás na fila de profundidade: o pano dobrado nunca deixa ela aparecer. Na abertura da gola nada muda
      s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{float w=max(smoothstep(.035,.06,abs(position.x))*smoothstep(1.45,1.42,position.y),smoothstep(1.487,1.497,position.y)); /* e no pescoço quem aparece é a pele da cabeça: some a faixa borrada com degrau */gl_Position=projectionMatrix*vec4(mvPosition.xyz+normalize(mvPosition.xyz)*.025*w,1.);}'); }; mp.customProgramCacheKey = () => k + 'Fundo'; }
    const xp = new THREE.SkinnedMesh(gp, mp); xp.name = 'peito'; xp.bind(ps.esq, new THREE.Matrix4()); xp.userData.semSombra = 1; poe(xp); } }
  // cabeça, cabelo com barba e cílios, olhos. O boné, só se pedirem
  const cab = await criaCabeca({ THREE, fx, bin, base: B, ps, material: ({ cor, vert }) => { const m = materialPele({ THREE, fx, cor, relevo: t.pele_relevo, vert, comAo: true }), f = m.onBeforeCompile; m.vertexColors = m.alphaHash = true; /* barra do pescoço some no peito; ligado já aqui para compilar na abertura, não no primeiro desenho */ m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.uniforms.uMolhaP = uMolha; }; return m; } }); poe(cab.malha, cab.malha.customDepthMaterial);
  const fios = await criaFios({ THREE, fx, bin, base: B, esq: ps.esq, U: cab.U }), olhos = await criaOlhos({ THREE, fx, bin, base: B, esq: ps.esq, U: cab.U, fio: fios.U.tFio.value }); poe(fios.malha, fios.malha.customDepthMaterial); poe(olhos.malha); fios.malha.name = 'cabelo'; olhos.malha.name = 'olhos';
  if (comBone) { const { criaBone } = await import('./bone.js'), b = await criaBone({ THREE, fx, bin, base: B, esq: ps.esq, fios }); poe(b.malha, new THREE.MeshDepthMaterial({ side: dup })); b.poe(true); b.malha.name = 'bone'; }
  cab.aoMirar = (x, y) => olhos.mira(x, y); ps.pisca = cab.pisca; ps.mira = cab.mira; ps.sorri = cab.sorri; ps.semBone = !comBone;
  // toda pose que vai para os ossos vai também para a carne, venha de onde vier (corpo, caiaque, ceva)
  { const f = ps.aplica; ps.aplica = () => { f.call(ps); C.atualiza(); }; }
  const N = { ps, material: mb, roupa: { malha: xr, material: mr, uniforms: {}, buff: 0 }, FUNDO }; let V = null;
  const tT = { L: { a: new V3(), b: new V3() }, R: { a: new V3(), b: new V3() } };
  ps.novo = { FUNDO, cabeca: cab, noBarco() {}, // tubo: 50 cm de cabo em volta da mão (C = centro, d = direção, off = onde a mão está nele)
    tubo: (s, c, d, off, r, chave, k = 1) => { const o = tT[s]; o.a.copy(c).addScaledVector(d, off - .25); o.b.copy(c).addScaledVector(d, off + .25); o.r = r; o.chave = chave; o.k = k; return o; },
    veste: m => { // a peça já tem uma cor por ponto com o nome aCor, que a carne também usa: aqui ela passa a se chamar aCorPeca
      const a = m.material, c = a.clone(), g0 = m.geometry, g1 = new THREE.BufferGeometry(); for (const k in g0.attributes) g1.setAttribute(k === 'aCor' ? 'aCorPeca' : k, g0.attributes[k]); g1.setIndex(g0.index); g1.boundingSphere = g0.boundingSphere;
      c.onBeforeCompile = (s, r) => { a.onBeforeCompile.call(c, s, r); s.vertexShader = s.vertexShader.replace(/\baCor\b/g, 'aCorPeca'); }; { const k = a.customProgramCacheKey() + 'Peca'; c.customProgramCacheKey = () => k; }
      C.prepara(g1); C.liga(c); m.geometry = g1; m.material = c; poe(m, fundoCarne()); } };

  /* ---------- peças trocáveis ----------
     ps.novo.pecas: { camisa, calca, cinto, botas, cabelo, bone }; cada uma { mostra(sim) }.
     ps.novo.troca('camisa', malha)   tira a de fábrica e veste outra (SkinnedMesh nos ossos de gente.js, com aCor como o colete)
     ps.novo.troca('camisa')          volta a de fábrica */
  const pecas = ps.novo.pecas = {}; for (const n of nomes) pecas[n] = { mostra: sim => mostra(n, sim) }; pecas.cabelo = { mostra: sim => { fios.malha.visible = sim; } }; pecas.bone = { mostra: sim => { ps.corpo.traverse(x => { if (x.name === 'bone') x.visible = sim; }); } };
  ps.novo.troca = (nome, malha) => { const q = pecas[nome]; if (q.nova) { q.nova.removeFromParent(); q.nova = null; } q.mostra(!malha); if (malha) { q.nova = malha; ps.novo.veste(malha); } };

  /* ---------- camada de movimento ---------- */
  N.vivo = ({ O, vara, mao, w2m, d2m }) => {
    V = corpoVivo(ps, { carne: C }); const M = { L: {}, R: {} }, oA = {}, a5 = new V3(), cabo0 = { p: new V3(), dir: new V3(0, 0, 1) }; let fL = 0, fR = 0, ri = .1, ef = 0, ligado = 0;
    const p9 = s => oA[s] ||= { a: new V3(), b: new V3(), x: new V3(), y: new V3(), z: new V3(), c: new V3() };
    const naVara = (o, de, ate, vd, r) => { w2m(a5.copy(vara.base).addScaledVector(vd, de), o.a); w2m(a5.copy(vara.base).addScaledVector(vd, ate), o.b); return V.cilindro(o.a, o.b, r); };
    /* a forma do que cada mão segura, nas medidas do corpo. null = a mão fica como corpo.js deixou */
    const coxa = N.coxa = (s, o) => { o.a.copy(ps.p[ps.i['coxa' + s]]); o.b.copy(ps.p[ps.i['perna' + s]]); return V.cilindro(o.a, o.b, RC); }, RC = .080;
    const objeto = (sl, s, e, q) => { const o = p9(s), { va, vu, vd } = q; M[s].palma = M[s].centro = undefined;
      if (sl === 'mcabo' || sl === 'mfrente') return naVara(o, -.12, .60, vd, .0125); // vara de mão
      if (sl === 's:coxa' || sl === 's:joelho' || sl === 'c:coxa') { M[s].palma = .03; return coxa(s, o); }
      if (sl === 'joelho' && ps.p[ps.i['mao' + s]].distanceTo(a5.lerpVectors(ps.p[ps.i['perna' + s]], ps.p[ps.i['pe' + s]], .24)) < .22) { o.a.copy(ps.p[ps.i['perna' + s]]); o.b.copy(ps.p[ps.i['pe' + s]]); return V.cilindro(o.a, o.b, .064); }
      if (sl[1] === ':') { const f = O.sent && O.sent.objeto || O.leva && O.leva.objeto, x = f && f(sl, s); if (!x) return null; w2m(x.a, o.a); w2m(x.b, o.b); return V.cilindro(o.a, o.b, x.r); }
      if (sl === 'carretel' || sl === 'assento' || sl === 'atras' || sl === 'pomo') { const cil = naVara(o, -.32, .24, vd, vara.raioCabo || .0142); if ((sl === 'carretel' || sl === 'assento') && vara.eixo && !vara.molinete && !vara.pose) { d2m(va, o.x); d2m(vu, o.y); d2m(vd, o.z); w2m(a5.copy(vara.base).addScaledVector(vd, .072).addScaledVector(vu, .034), o.c); return V.junta(cil, V.caixa(o.c, o.x, o.y, o.z, .037, .0225, .040, .012)); } return cil; }
      if (sl === 'manivela' && vara.pega) { const w = vara.eixo.rotation.x, cr = vara.cr || { a: .070, u: .020, d: -.004 }, E = 1.06; d2m(va, o.x); w2m(a5.copy(vara.base).addScaledVector(va, cr.a * E).addScaledVector(vu, .0125 + cr.u * E + Math.cos(w) * vara.pega).addScaledVector(vd, .072 + cr.d * E + Math.sin(w) * vara.pega), o.c); o.a.copy(o.c).addScaledVector(o.x, -.007); o.b.copy(o.c).addScaledVector(o.x, .007); M[s].palma = 0; M[s].centro = o.c; /* pinça: a palma não encosta */ return V.cilindro(o.a, o.b, .0095); }
      if (sl === 'cabo') { const K = e.cabo || cabo0; d2m(a5.copy(K.dir).normalize(), o.z); w2m(K.p, o.c); o.a.copy(o.c).addScaledVector(o.z, -.4); o.b.copy(o.c).addScaledVector(o.z, .4); return V.cilindro(o.a, o.b, .0135); }
      return null; };
    const passo = (dt, q) => { const { e, mm } = q; ligado = 1; for (const s of 'LR') { const h = mao[s], x = M[s]; x.presa = h.solta < .5; x.k = h.u < 1 ? suave(clamp(h.u * 2.2 - 1.2)) : 1; x.chave = h.slot; x.obj = objeto(h.slot, s, e, q); }
      const jo = q.joelho ? Math.min(ps.p[ps.i.pernaL].y, ps.p[ps.i.pernaR].y) : 9;
      V.passo(dt, { maos: M, vel: q.vel, ginga: q.ginga, olhar: q.olhar, ar: q.ar, assento: O.sent && O.sentado > .6 ? ps.p[0].y - .122 : null, chao: jo < .14 ? jo - .058 : null }); if (!(O.naFoto > .3)) ps.mira(V.olho.x, V.olho.y);
      // músculo pela força da linha ou pelo peso do peixe; sorriso quando mostra o peixe
      const kg = mm === 'erguer' || mm === 'soltar' && !q.saiu ? clamp((e.kg || e.peixe && e.peixe.kg || 2) / 9 + .12) : 0, tr = kg ? (e.peixe && e.peixe.tranco?.i || 0) * .5 : 0; fL = damp(fL, Math.max(q.linha, mao.L.slot === 'peixe' ? kg : 0), 7, dt); fR = damp(fR, Math.max(q.linha * .75, mao.R.slot === 'manivela' ? .25 : 0, mao.R.slot === 'peixe' ? kg : 0), 7, dt); C.forca(fL + tr, fR + tr);
      if (cab.esforco) cab.esforco(ef = damp(ef, q.luta ? .15 + .6 * q.linha : 0, 3, dt));
      cab.sorri(ri = damp(ri, (q.mostra || O.naFoto > .3 ? .9 : q.luta ? 0 : .12) * (1 - .4 * tr), 2.5, dt)); };
    const mB = { L: {}, R: {} }; // caiaque remando, embarcando ou tirando o peixe: quem monta a pose é o barco
    ps.novo.noBarco = (dt, m) => { if (!ligado) return; for (const s of 'LR') { const x = mB[s], o = m[s]; x.presa = true; x.k = o ? o.k ?? 1 : 0; x.chave = o ? o.chave : null; x.palma = o ? o.palma : undefined; x.obj = o ? V.cilindro(o.a, o.b, o.r) : null; } V.passo(dt, { maos: mB, ar: 0, assento: ps.p[0].y - .122, chao: null }); };
    N.V = O.vivo = V; return { passo, objeto }; };
  return N;
}
