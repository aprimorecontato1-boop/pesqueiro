// Peixe modelado escama por escama (v4/peixe): malha, pele, relevo e brilho. A dobra do corpo vem de quem anima (dobra = trecho GLSL + uniforms).
import * as THREE from './three.module.js';
import { bin } from './pacote.js';
import { noMundo } from './glob.js';
import { proporcao, FAIXA, gordura } from './tamanho.js'; // redondos: do filhote ao gigante
const guarda = new Map(), tl = new THREE.TextureLoader();
// na placa de vídeo ficam só as duas últimas espécies: dispose solta a cópia da placa e o three.js reenvia sozinho se ela voltar a aparecer
const ordem = []; function alivia(id) { const k = ordem.indexOf(id); if (k >= 0) ordem.splice(k, 1); ordem.push(id); while (ordem.length > 2) { const v = guarda.get(ordem.shift()); v && v.then(f => { for (const t of [f.cor, f.nor, f.met]) t.dispose(); }, () => {}); } }
/** as três fotos do peixe na placa de vídeo: sobem uma de cada vez enquanto a isca espera (antes subiam juntas, no quadro em que ele aparecia) e saem depois que ele foi embora */
let tPl = 0, tLv = 0, abrindo = 0; /* abrir o arquivo é o que mais pesa (9 partes em 10 do tempo): isso é feito fora do quadro, e só a foto já aberta sobe */
const sobe = async (r, t) => { abrindo = 1; let m = null; const i = t.image; try { m = await createImageBitmap(await (await fetch(i.currentSrc || i.src)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { m = null; } try { if (!naPlaca(r, t)) { if (m && m.width === i.width && m.height === i.height) t.image = m; r.initTexture(t); } } finally { t.image = i; m && m.close && m.close(); abrindo = 0; } };
const naPlaca = (r, t) => t && r.properties && r.properties.get(t).__webglTexture !== undefined; const AZUL = globalThis.LAGO === 'marias'; // em Três Marias o tucunaré é o azul: corpo azulado e cinco listras
export function placaDoPeixe(renderer, dt, quer, id) {
  if (quer) { tLv = 0; if ((tPl -= dt) > 0 || abrindo) return; tPl = .35; const v = guarda.get(id === 'carpa' && ordem[ordem.length - 1] === 'carpa_espelho' ? 'carpa_espelho' : id); if (!v) return; v.then(f => { for (const t of [f.met, f.nor, f.cor]) if (!naPlaca(renderer, t)) { if (!abrindo) sobe(renderer, t); return; } }, () => {}); return; }
  if (tLv < 6 && (tLv += dt) >= 6) for (const v of guarda.values()) v.then(f => { /* todas, não só as duas últimas: o peixe da vez pode já ter saído da lista */ if (tLv >= 6) for (const t of [f.cor, f.nor, f.met]) if (naPlaca(renderer, t)) t.dispose(); }, () => {});
}
export async function carregarForma(id, base = '') {
  if (guarda.has(id)) { alivia(id); return guarda.get(id); }
  const p = (async () => {
    const [b, cor, nor, met] = await Promise.all([bin(base + `dados/peixe_${id.replace('_espelho', '')}.json`) /* carpas: a espelho usa a malha da comum, só a pele muda */, tl.loadAsync(base + `img/peixe_${id}${AZUL && id.startsWith('tucunare') ? '_azul' : ''}.webp`), tl.loadAsync(base + `img/peixe_${id}_n.webp`), tl.loadAsync(base + `img/peixe_${id}_m.webp`)]);
    const nc = new DataView(b).getUint32(0, true), C = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, nc))), o = 4 + nc, n = C.n, q = new Uint16Array(b.slice(o + C.off.p, o + C.off.p + n * 8)), nr = new Int8Array(b.slice(o + C.off.nr, o + C.off.nr + n * 4)), uv = new Uint16Array(b.slice(o + C.off.uv, o + C.off.uv + n * 4)), ni = C.grupos.reduce((a, c) => a + c, 0), ix = new Uint16Array(b.slice(o + C.off.i, o + C.off.i + ni * 2));
    const pos = new Float32Array(n * 3), fl = new Float32Array(n); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = C.min[k] + q[i * 4 + k] / 65535 * C.esc[k]; fl[i] = q[i * 4 + 3] / 65535; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('aFlex', new THREE.BufferAttribute(fl, 1)); g.setAttribute('aRaiz', new THREE.BufferAttribute(new Float32Array(b.slice(o + C.off.rz, o + C.off.rz + n * 16)), 4)); g.setAttribute('aCara', new THREE.BufferAttribute(new Uint8Array(b.slice(o + C.off.ca, o + C.off.ca + n * 2)), 2, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    if (C.off.bb !== undefined) g.setAttribute('aBarb', new THREE.BufferAttribute(new Float32Array(b.slice(o + C.off.bb, o + C.off.bb + n * 16)), 4)); // couro: barbilhões (número, t, cos*raio, sen*raio)
    g.addGroup(0, C.grupos[0], 0); g.addGroup(C.grupos[0], C.grupos[1], 1); g.addGroup(C.grupos[0] + C.grupos[1], C.grupos[2], 0); if (C.grupos[3]) g.addGroup(C.grupos[0] + C.grupos[1] + C.grupos[2], C.grupos[3], 0); /* couro e carpas: barbilhões */ g.boundingSphere = new THREE.Sphere(new THREE.Vector3(.5, 0, 0), 1.2);
    cor.colorSpace = THREE.SRGBColorSpace; for (const t of [cor, nor, met]) { t.flipY = false; t.anisotropy = 8; } return { C, g, cor, nor, met };
  })(); guarda.set(id, p); p.catch(() => guarda.delete(id)); alivia(id); return p;
}
// redondos ---- idade do peixe: o mesmo modelo, esticado e pintado conforme o peso
const lin = (r, g, b) => [r, g, b].map(v => (v /= 255) < .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4));
// [tom, força, claridade, pintas, sobe o escuro] para o corpo e [tom, força, claridade, 0, sobe o escuro] para as nadadeiras. O tom não clareia: troca a cor e guarda a luz do desenho. O modelo é o adulto.
const IDADE = {
  tambaqui: { jovem: [lin(168, 176, 150), .45, 1.03, 0, .016], nadJ: [lin(120, 112, 84), .35, 1, 0, .012], velho: [lin(92, 93, 98), .42, .84, 0, 0], nadV: [lin(26, 25, 27), .3, .85] }, // novo é prateado-esverdeado com o preto fraco; velho puxa para chumbo
  tambacu: { jovem: [lin(178, 180, 166), .42, 1.02, .16, .014], nadJ: [lin(70, 72, 62), .28, 1, 0, .012], velho: [lin(104, 86, 56), .30, .86, 0, 0], nadV: [lin(28, 26, 26), .35, .85] }, // velho escurece no bronze, sem virar cinza
  pacu: { jovem: [lin(196, 200, 194), .45, .94, .42, .004], nadJ: [lin(206, 84, 34), .42, .82, 0, 0], velho: [lin(96, 86, 92), .45, .80, 0, 0], nadV: [lin(96, 70, 40), .40, .82] }, // novo: prata com pintas apagadas e nadadeira laranja (com 5 cm é vermelha)
  tucunare: { jovem: [lin(186, 172, 96), .30, .94, 0, .004], nadJ: [lin(190, 130, 60), .15], velho: [lin(204, 160, 40), .42, .92, 0, 0], nadV: [lin(196, 104, 40), .18, .95] }, // artificial: novo é oliva-amarelado; grande fica amarelo-ouro
  trairao: { jovem: [lin(150, 132, 92), .26, 1.04, 0, .006], nadJ: [lin(140, 118, 80), .15], velho: [lin(70, 64, 58), .34, .84, 0, 0], nadV: [lin(60, 52, 46), .2, .88] }, // novo é pardo; o velho escurece quase preto
  geral: { jovem: [lin(196, 198, 190), .22, 1, 0, .004], nadJ: [lin(180, 176, 160), .15], velho: [lin(96, 90, 80), .20, .90, 0, 0], nadV: [lin(70, 64, 56), .15, .92] },
};
// redondos: cada tambacu tem o seu tom (sorteado pelo peso, então o mesmo peixe fica sempre igual): de um lado dourado, do outro cinza
function matiz(id, cor, nad, v) { if (id !== 'tambacu' || nad) return v; const r = Math.abs(Math.sin(cor * 9301.7 + 1.3) * 43758.5) % 1 * 2 - 1, t = r > 0 ? lin(178, 150, 84) : lin(118, 123, 128), l = t[0] * .3 + t[1] * .59 + t[2] * .11, b = Math.abs(r) * (r > 0 ? .34 : .55), w = Math.min(.8, v.w + b); if (v.w + b < 1e-4) return v; const k = b / (v.w + b); return v.set(v.x + (t[0] / l - v.x) * k, v.y + (t[1] / l - v.y) * k, v.z + (t[2] / l - v.z) * k, w); }
if (AZUL) IDADE.tucunare = { jovem: [lin(150, 168, 150), .22, .96, 0, .003], nadJ: [lin(170, 130, 80), .15], velho: [lin(120, 134, 142), .12, .95, 0, 0], nadV: [lin(150, 104, 70), .18, .95] }; // tucunaré-azul: o grande puxa para o azul
function tintaIdade(id, cor, nad) { const T = IDADE[id] || IDADE.geral, a = Math.abs(cor), q = nad ? (cor < 0 ? T.nadJ : T.nadV) : cor < 0 ? T.jovem : T.velho, l = q[0][0] * .3 + q[0][1] * .59 + q[0][2] * .11; return { uTin: { value: matiz(id, cor, nad, new THREE.Vector4(q[0][0] / l, q[0][1] / l, q[0][2] / l, q[1] * a)) }, uIda: { value: new THREE.Vector3(1 + ((q[2] ?? 1) - 1) * a, (q[3] || 0) * a, (q[4] || 0) * a) } }; }
/** Malha do tamanho certo: corpo mais fino ou mais grosso, cabeça e olho maiores no novo, nadadeira presa na raiz. Divide com a original tudo o que não muda. */
function noTamanho(F, id, kg) {
  const p = proporcao(id, kg), g0 = F.g, C = F.C, op = C.op || .3, A = g0.attributes.position, N0 = g0.attributes.normal, R0 = g0.attributes.aRaiz, n = A.count, P = new Float32Array(n * 3), N = new Int8Array(n * 4), R = new Float32Array(n * 4), ix = g0.index.array, G = g0.groups, tipo = new Uint8Array(n), raiz = new Int32Array(n);
  const kr = (1 - op * p.cabeca) / (1 - op), X = x => x < op ? x * p.cabeca : x < 1 ? op * p.cabeca + (x - op) * kr : x, K = x => 1 + (p.largo - 1) * (.6 + .4 * Math.min(1, Math.max(0, x / op))); // a cabeça afina menos que o corpo
  // peixefis: barriga e flancos enchem com o peso; papada e nuca um pouco; pedúnculo não
  let vol = 0; for (let i = G[0].start; i < G[0].start + G[0].count; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2]; vol += (A.getX(a) * (A.getY(b) * A.getZ(c) - A.getZ(b) * A.getY(c)) - A.getY(a) * (A.getX(b) * A.getZ(c) - A.getZ(b) * A.getX(c)) + A.getZ(a) * (A.getX(b) * A.getY(c) - A.getY(b) * A.getX(c))) / 6; }
  const gd = gordura(id, kg, Math.abs(vol)) || [0, 0, 0, 0], sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, pap = FAIXA[id].jeito === 'redondo' ? 0 : .35 /* rosto aprovado pelo dono: no redondo nada muda até a guelra */, Wx = x => (pap * sm(op * .45, op * .9, x) + (1 - pap) * sm(pap ? op * .85 : op, op + .16, x)) * (1 - sm(.60, .99, x)), Wn = x => sm(op, op + .12, x) * (1 - sm(op + .12, .75, x)), Wp = x => sm(.68, .84, x) * (1 - sm(.93, 1.02, x)), GY = (x, y) => 1 + (y < 0 ? gd[0] * Wx(x) : gd[2] * Wn(x)) + gd[3] * Wp(x), GZ = x => 1 + gd[1] * Wx(x) + gd[3] * Wp(x);
  for (let k = 0; k < G.length; k++) for (let i = G[k].start; i < G[k].start + G[k].count; i++) tipo[ix[i]] = k; for (let i = 0; i < n; i++) raiz[i] = i;
  if (G[1]) for (let i = G[1].start; i < G[1].start + G[1].count; i += 6) { const a = Math.min(ix[i], ix[i + 1], ix[i + 2]), b = Math.max(ix[i], ix[i + 1], ix[i + 2]); if (b - a > 1) { raiz[b] = raiz[a]; raiz[b + 1] = raiz[a + 1]; } } // cada raio da nadadeira sabe onde nasce
  const L = [0, 0, 0], olhos = [[0, 0, 0, 0], [0, 0, 0, 0]]; for (let i = 0; i < n; i++) if (tipo[i] === 2) { const o = olhos[A.getZ(i) > 0 ? 0 : 1]; o[0] += A.getX(i); o[1] += A.getY(i); o[2] += A.getZ(i); o[3]++; } for (const o of olhos) for (let k = 0; k < 3; k++) o[k] /= o[3] || 1;
  let comp = 1;
  for (let i = 0; i < n; i++) {
    const x = A.getX(i), y = A.getY(i), z = A.getZ(i), t = tipo[i]; let ax = N0.getX(i), ay = N0.getY(i), az = N0.getZ(i);
    if (t === 0) { L[0] = X(x); const gy = GY(x, y), gz = GZ(x), e = .004; ax = ax / (x < op ? p.cabeca : kr) - (ay * y * (GY(x + e, y) - GY(x - e, y)) / gy + az * z * (GZ(x + e) - GZ(x - e)) / gz) / (2 * e); L[1] = y * p.alto * gy; L[2] = z * K(x) * gz; ay /= p.alto * gy; az /= K(x) * gz; /* peixefis: a luz acompanha a forma nova */ const m = Math.hypot(ax, ay, az) || 1; ax /= m; ay /= m; az /= m; }
    else { const o = t === 2 ? olhos[z > 0 ? 0 : 1] : null, rx = o ? o[0] : A.getX(raiz[i]), ry = o ? o[1] : A.getY(raiz[i]), rz = o ? o[2] : A.getZ(raiz[i]), e = o ? p.olho : p.nad; L[0] = X(rx) + (x - rx) * e; L[1] = ry * p.alto * GY(rx, ry) + (y - ry) * e; L[2] = rz * K(rx) * GZ(rx) + (z - rz) * e; if (t === 1) comp = Math.max(comp, L[0]); }
    P.set(L, i * 3); N[i * 4] = Math.round(ax * 127); N[i * 4 + 1] = Math.round(ay * 127); N[i * 4 + 2] = Math.round(az * 127); const w = R0.getW(i); if (w) { R[i * 4] = X(R0.getX(i)); R[i * 4 + 1] = R0.getY(i) * p.alto * GY(R0.getX(i), R0.getY(i)); R[i * 4 + 2] = R0.getZ(i) * K(R0.getX(i)) * GZ(R0.getX(i)); R[i * 4 + 3] = w; } else if (t === 1 && A.getX(raiz[i]) < .94) { /* dorsal, anal e adiposa: onde nasce este raio (com w = 0 só a conta da mão usa) */ const j = raiz[i], x = A.getX(j), y = A.getY(j); R[i * 4] = X(x); R[i * 4 + 1] = y * p.alto * GY(x, y); }
  }
  const g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aRaiz', new THREE.BufferAttribute(R, 4)); g.setIndex(g0.index); for (const q of G) g.addGroup(q.start, q.count, q.materialIndex); g.boundingSphere = g0.boundingSphere.clone(); return { g, comp, p };
}
// Pele molhada (couro e quem trouxer filme:1 no cabeçalho do dados/peixe_*.json). Verniz = filme de água; por baixo, a pele fosca.
// Azul da imagem _n = aspereza do FILME (.06 a .30 espelha, acima de .30 é muco). A pele de baixo usa a mesma mais .30.
const FILME_PARS = `
float _hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float _ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(_hs(i),_hs(i+vec2(1,0)),f.x),mix(_hs(i+vec2(0,1)),_hs(i+1.),f.x),f.y);}
// gotas e filetes: inclinação (xy) do relevo da água parada na pele
vec3 _gotas(vec2 uv){vec2 g=uv*vec2(92.,74.),i=floor(g),f=fract(g)-.5;float h=_hs(i);vec2 c=(vec2(_hs(i+7.),_hs(i+13.))-.5)*.5,d=f-c;float r=.10+.20*_hs(i+3.),q=length(d*vec2(1.15,.9))/r,k=step(.62,h)*smoothstep(1.,.80,q);
float px=fwidth(uv.x)*92.;k*=smoothstep(.45,.15,px);vec2 n=d/r*k*1.15;float w=uv.x*46.+_ns(uv*vec2(9.,22.))*1.7,l=abs(fract(w)-.5),fi=step(.70,_hs(vec2(floor(w),3.)))*smoothstep(.20,.60,_ns(vec2(floor(w)*3.1,uv.y*13.)))*smoothstep(.45,.15,px*.5);n.x+=(fract(w)-.5)*8.*smoothstep(.12,.04,l)*fi*.5;return vec3(n,max(k,fi*smoothstep(.12,.05,l)));}`;
// dobra: { pars, normal, vertice, uniforms, chave } — troca <common>, <beginnormal_vertex> e <begin_vertex>. Sem dobra o peixe fica reto.
export function criarForma(F, { dobra = null, escala = 1, luz = 1.3, claro = 1, kg = 0 } = {}) {
  const id = F.C.nome, tam = kg && FAIXA[id] ? noTamanho(F, id, kg) : null; // redondos: sem kg, igual ao que era
  const mk = nad => {
    const m = new THREE.MeshPhysicalMaterial({ map: F.cor, normalMap: F.nor, roughness: 1, metalness: 1, clearcoat: nad ? .35 : .85, clearcoatRoughness: .10, ior: 1.36, envMapIntensity: luz, side: nad ? THREE.DoubleSide : THREE.FrontSide }); if (nad) { m.alphaTest = .5; m.alphaToCoverage = true; }
    m.color.setScalar(nad ? 1.1 : claro); m.normalScale.set(1, 1); m.clearcoatNormalMap = F.nor; m.clearcoatNormalScale.setScalar(nad ? .3 : .45);
    const filme = !!(F.C.couro || F.C.filme) && !nad; if (filme) { m.clearcoat = 1; m.clearcoatNormalScale.setScalar(1); m.specularIntensity = .35; m.userData.filme = 1; } // couro: filme de água por cima da pele fosca
    m.onBeforeCompile = s => {
      s.uniforms.tMet = { value: F.met }; if (dobra) Object.assign(s.uniforms, dobra.uniforms); if (tam) Object.assign(s.uniforms, tintaIdade(id, tam.p.cor, nad)); // redondos
      if (dobra) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + dobra.pars).replace('#include <beginnormal_vertex>', dobra.normal).replace('#include <begin_vertex>', dobra.vertice);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMet;')
        .replace('#include <map_fragment>', nad ? 'vec4 _p=texture2D(map,vMapUv);diffuseColor.rgb*=_p.rgb;float _w=max(fwidth(_p.a),.02);diffuseColor.a=clamp((_p.a-.45)/_w+.5,0.,1.);float _fino=1.-_p.a;' : 'diffuseColor.rgb*=texture2D(map,vMapUv).rgb;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(texture2D(normalMap,vNormalMapUv).b,.06,1.);{vec3 _dx=dFdx(vNormal),_dy=dFdy(vNormal);roughnessFactor=sqrt(min(1.,roughnessFactor*roughnessFactor+min(.12,dot(_dx,_dx)+dot(_dy,_dy))));}')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=' + (nad ? '0.' : 'texture2D(tMet,vMapUv).r') + ';')
        .replace('#include <normal_fragment_maps>', 'vec3 mapN;mapN.xy=(texture2D(normalMap,vNormalMapUv).xy*2.-1.)*normalScale;mapN.y=-mapN.y;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);')
        // o azul da imagem de relevo guarda a aspereza: o verniz refaz a altura (z) sozinho
        .replace('#include <clearcoat_normal_fragment_maps>', '{vec3 cN;cN.xy=(texture2D(clearcoatNormalMap,vClearcoatNormalMapUv).xy*2.-1.)*clearcoatNormalScale;cN.y=-cN.y;cN.z=sqrt(max(.05,1.-dot(cN.xy,cN.xy)));clearcoatNormal=normalize(tbn2*cN);}')
        // pele molhada: película de água que reflete o céu no dorso
        // nadadeira contra a luz: o sol atravessa a pele fina
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (nad ? '#if NUM_DIR_LIGHTS>0\nreflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*max(0.,dot(-normal,directionalLights[0].direction))*.08*(.4+.6*_fino*3.);\n#endif' : `{vec3 _n=clearcoatNormal,_v=geometryViewDir,_r=inverseTransformDirection(reflect(-_v,_n),viewMatrix);float _f=.055+.75*pow(1.-max(dot(_n,_v),0.),4.),_c=smoothstep(.12,.9,_r.y);reflectedLight.indirectSpecular+=(uCeu*.55+dot(uCeu,vec3(.15)))*.3183*_f*_c*1.5;}`));
      if (tam) s.fragmentShader = s.fragmentShader.replace('uniform sampler2D tMet;', 'uniform sampler2D tMet;uniform vec4 uTin;uniform vec3 uIda;').replace('#include <color_fragment>', `#include <color_fragment>
{float _iv=vMapUv.y*2.;if(${nad ? 'true' : '_iv<1.'}){vec3 _ic=diffuseColor.rgb;float _il=dot(_ic,vec3(.3,.59,.11));_ic=(mix(_ic,uTin.rgb*_il,uTin.a)+uIda.z)*uIda.x;${nad ? '' : 'vec2 _iq=vMapUv*vec2(58.,40.),_ii=floor(_iq);float _ih=fract(sin(dot(_ii,vec2(12.98,78.23)))*43758.5);_ic*=1.-uIda.y*step(.5,_ih)*smoothstep(.36,.20,length(fract(_iq)-.5-vec2(_ih-.75,fract(_ih*7.)-.5)*.5))*smoothstep(.10,.22,_iv)*smoothstep(.78,.6,_iv)*smoothstep(.36,.46,vMapUv.x);'}diffuseColor.rgb=_ic;}}`); // redondos: tinta de jovem ou de velho
      if (filme) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + FILME_PARS)
        .replace('vec3 cN;cN.xy=(texture2D(clearcoatNormalMap,vClearcoatNormalMapUv).xy*2.-1.)*clearcoatNormalScale;', 'vec3 cN;cN.xy=(texture2D(clearcoatNormalMap,vClearcoatNormalMapUv).xy*2.-1.)*clearcoatNormalScale;_ag=vClearcoatNormalMapUv.y<.5?_gotas(vClearcoatNormalMapUv):vec3(0.);cN.xy=mix(cN.xy,_ag.xy,_ag.z*.85);')
        .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 _ag=vec3(0.);\n#include <clearcoat_normal_fragment_begin>')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nfloat _az=texture2D(normalMap,vNormalMapUv).b;\n#ifdef USE_CLEARCOAT\nmaterial.clearcoatRoughness=clamp(mix(_az*.62,.05,_ag.z),.05,.34);\n#endif\nmaterial.roughness=clamp(_az+.30,.35,.8);')
        // o céu inteiro espelhado sai do verniz; aqui só o que o ambiente pronto não tem: a borda do céu em faixa fina por cima e a água verde por baixo
        .replace('_c=smoothstep(.12,.9,_r.y);reflectedLight.indirectSpecular+=(uCeu*.55+dot(uCeu,vec3(.15)))*.3183*_f*_c*1.5;', '_c=smoothstep(.62,.80,_r.y+.10*(_ns(_r.xz*7.)-.5))*(1.-.75*smoothstep(.24,.40,_az));_f=.03+.97*pow(1.-max(dot(_n,_v),0.),5.);reflectedLight.indirectSpecular+=(uCeu*.55+dot(uCeu,vec3(.15)))*.3183*_f*_c*1.6+uAgua*_f*smoothstep(-.05,-.5,_r.y)*.5;');
      noMundo(s);
    };
    m.customProgramCacheKey = () => (filme ? 'filme' : '') + 'forma' + (tam ? 'i' : '') + nad + (dobra ? dobra.chave || 'd' : ''); return m;
  };
  const me = new THREE.Mesh(tam ? tam.g : F.g, [mk(false), mk(true)]); me.frustumCulled = false; const g = new THREE.Group(); g.add(me); me.scale.setScalar(escala); g.userData = { C: F.C, malha: me, mats: me.material, comp: tam ? tam.comp : F.C.comp, propria: !!tam }; /* propria: a malha é só deste peixe, quem tira o peixe solta ela */ return g;
}
// comprimento total em metros e escala do modelo (x vai de 0 a C.comp)
export const medida = (C, kg) => Math.cbrt(kg / C.k), escalaDe = (C, kg) => medida(C, kg) / C.comp;
