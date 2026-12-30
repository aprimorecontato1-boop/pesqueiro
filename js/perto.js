// Tudo que se vê até uns 21 m: chão, capim, píer, objetos e árvores. A luz já vem calculada (sombra do sol + luz do céu); aqui só se junta com a cor e o relevo.
import * as THREE from './three.module.js';
import { bin } from './pacote.js';
import { G, fx, clamp, PARS } from './glob.js';
import { margem as dAgua } from './terreno.js'; // natureza: metros até a água
import { REPRESA, arq, DEQUES, DECK_R, AREA, OBST, MIUDOS, CAPIM_FORA, luzUV, REG } from './lago.js'; import { mato, altura as altC, poeGrade } from './terreno_casa.js'; import { criarChao } from './chao_casa.js'; import { texturasRelva, pintaChao, criarRelva } from './relva_casa.js'; import { criarVerde } from './verde_casa.js'; import { criarTrapiche } from './trapiche_casa.js'; // lago2: medidas de cada lago
const TIPO = { Int8: Int8Array, Uint8: Uint8Array, Int16: Int16Array, Uint16: Uint16Array, Uint32: Uint32Array, Float32: Float32Array };
// abre um arquivo com vários vetores (bytes em planos, valores em diferença; ver v4/py/p_pacote.py)
function abre(buf) {
  const B = new Uint8Array(buf), h = new DataView(buf).getUint32(0, true), c = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + h))), r = { cab: c.x }; let o = 4 + h;
  for (const { n, t, c: k, l, d } of c.v) {
    const A = new TIPO[t](l), s = A.BYTES_PER_ELEMENT, b = new Uint8Array(A.buffer), m = l / k; for (let p = 0; p < s; p++) for (let j = 0, q = o + p * l; j < k; j++) for (let i = 0; i < m; i++) b[(i * k + j) * s + p] = B[q++];
    if (d) for (let j = 0; j < k; j++) for (let i = 1, a = A[j]; i < m; i++) A[i * k + j] = a = A[i * k + j] + a, a = A[i * k + j];
    o += l * s; r[n] = A;
  } return r;
}
const expande = a => Int16Array.from(a, v => Math.sign(v) * v * v / 16129 * 32767);
const luzes = a => { const r = new Uint8Array(a.length); for (let i = 0; i < a.length; i += 3) { r[i] = Math.min(255, a[i] * 8.5); const l = a[i + 1] * 5; r[i + 1] = Math.min(255, l); r[i + 2] = clamp(l + (a[i + 2] - 32) * 5, 0, 255); } return r; };
// ordem sorteada, sempre a mesma; quem está marcado vem antes
const ordem = (n, m) => { const h = new Float64Array(n), o = new Int32Array(n); for (let i = 0; i < n; i++) { o[i] = i; h[i] = (Math.imul(i + 1, 2654435761 | 0) >>> 0) + (m[i] ? 0 : 4294967296); } return o.sort((a, b) => h[a] - h[b]); };
const X0 = -24, X1 = 24, Z0 = -9, Z1 = 16, PI = Math.PI, v3 = (a, b, c) => new THREE.Vector3(a, b, c);
/** altura do que dá para pisar numa malha (só o que está deitado e passa em "vale"), em grade de 2,5 cm tirada do próprio desenho: h(x, z), -9 = nada */
export const tampo = (me, [X, Z, X2, Z2], vale, vao = 0) => {
  const E = .025, A = Math.ceil((X2 - X) / E), B = Math.ceil((Z2 - Z) / E), H = new Float32Array(A * B).fill(-9), P = me.geometry.attributes.position, I = me.geometry.index.array, v = new THREE.Vector3(), W = new Float32Array(P.count * 3); me.updateMatrixWorld(true); for (let i = 0; i < P.count; i++) v.fromBufferAttribute(P, i).applyMatrix4(me.matrixWorld).toArray(W, i * 3);
  for (let q = 0; q < I.length; q += 3) { const a = I[q] * 3, b = I[q + 1] * 3, c = I[q + 2] * 3, ax = W[a], ay = W[a + 1], az = W[a + 2], bx = W[b], by = W[b + 1], bz = W[b + 2], cx = W[c], cy = W[c + 1], cz = W[c + 2], D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz), nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(D) < 1e-9 || Math.abs(D) < .55 * Math.hypot(nx, D, nz)) continue;
    const j1 = Math.min(B - 1, Math.floor((Math.max(az, bz, cz) - Z) / E - .5)), i1 = Math.min(A - 1, Math.floor((Math.max(ax, bx, cx) - X) / E - .5)); for (let j = Math.max(0, Math.ceil((Math.min(az, bz, cz) - Z) / E - .5)); j <= j1; j++) for (let i = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - X) / E - .5)); i <= i1; i++) { const x = X + (i + .5) * E, z = Z + (j + .5) * E, f = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / D, g = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / D; if (f < 0 || g < 0 || f + g > 1) continue; const y = f * ay + g * by + (1 - f - g) * cy; if (y > H[j * A + i] && vale(x, y, z)) H[j * A + i] = y; } }
  if (vao) for (let i = 0; i < A; i++) for (let j = 1; j < B; j++) if (H[j * A + i] < -8 && H[(j - 1) * A + i] > -8) for (let k = 1; k <= vao && j + k < B; k++) if (H[(j + k) * A + i] > -8) { for (let n = 0; n < k; n++) H[(j + n) * A + i] = Math.min(H[(j - 1) * A + i], H[(j + k) * A + i]); break; } // vão entre tábuas: a sola passa por cima
  return (x, z) => { const i = Math.floor((x - X) / E), j = Math.floor((z - Z) / E); return i < 0 || j < 0 || i >= A || j >= B ? -9 : H[j * A + i]; };
};
export async function criarPerto({ renderer, scene, Q = {} }) {
  const cel = Q.celular !== false, aniso = Math.min(cel ? 4 : 8, renderer.capabilities.getMaxAnisotropy()), grupo = new THREE.Group(); grupo.name = 'perto'; grupo.matrixAutoUpdate = false; scene.add(grupo);
  let mem = 0; const tl = new THREE.TextureLoader(), img = (n, { cor = true, rep = false, mip = true, a = 1, um = false, dois = false } = {}) => tl.loadAsync(arq(`img/${/^(sol|amb|masc)$/.test(n) ? 'estr' : 'perto'}_${n}.webp`))/* estrutura: luz do chão refeita com os quiosques */.then(t => { t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = a; if (um) t.format = THREE.RedFormat; if (dois) t.format = THREE.RGFormat; mem += t.image.width * t.image.height * (um ? 1 : dois ? 2 : 4) * (mip ? 4 / 3 : 1); if (n === 'ramos' || n === 'grama') t.premultiplyAlpha = false; renderer.initTexture && renderer.initTexture(t); return t; });
  const R = { rep: true, a: aniso }, N = { cor: false, rep: true, a: 2, dois: true }, L = { cor: false, mip: false };
  const [dC, dG, dP, dA, gra1, gra2, ter1, ter2, lama, nGra, nTer, masc, solT, ambT, planks, planksN, poles, polesN, obj, objN, psol, pamb, folhas, capim, casca] = await Promise.all([...['chao', 'grama', 'pier', 'arv2'].map(n => n !== 'chao' && !REPRESA ? null : bin(arq(n === 'chao' && !REPRESA ? 'dados/chao.json' : `dados/perto_${n}.json`)).then(abre)), REPRESA ? img('gra1', R) : null, REPRESA ? img('gra2', R) : null, img('ter1', R), ...REPRESA ? [img('ter2', R), img('lama', R), img('n_gra', N), img('n_ter', N)] : [null, null, null, null] /* verde: a cabana tem chão próprio */, img('masc', L), img('sol', { cor: false, um: true }), img('amb', L), ...REPRESA ? [img('planks', { a: aniso, rep: true }), img('planks_n', { cor: false, dois: true, a: 2, rep: true }), img('poles', { a: aniso, rep: true }), img('poles_n', { cor: false, dois: true, rep: true }), img('obj', { a: 2 }), img('obj_n', { cor: false, dois: true }), img('psol', { ...L, um: true }), img('pamb', L)] : Array(8).fill(null) /* cabana: trapiche e bancos em js/trapiche_casa.js */, ...REPRESA ? [img('ramos'), img('grama'), img('casca2', { rep: true, a: 2 })] : [null, null, null]]), LEVE = (navigator.deviceMemory || 8) <= 3 || /[#&?]leve=1/.test(location.href), TXR = REPRESA ? null : await texturasRelva(renderer, aniso);
  const U = { tSolP: { value: psol } }; for (const [k, t] of Object.entries({ tGra1: gra1, tGra2: gra2, tTer1: ter1, tTer2: ter2, tLama: lama, nGra, nTer, tMasc: masc, tSol: solT, tAmb: ambT })) U[k] = { value: t };
  const LUZCHAO = 'uniform sampler2D tSol,tAmb;' + luzUV('luzUV') + '\n';
  // ---------- chuva: tudo o que é molhado fica dentro de "if(uMolhado>.002)", então no seco nada muda ----------
  // normalizar um vetor nulo ou elevar número negativo dá cor inválida em alguns aparelhos
  const SEG = 'vec3 nz(vec3 v){float l=dot(v,v);return l>1e-12?v*inversesqrt(l):vec3(0.,1.,0.);}\n';
  const COPA = REPRESA ? 'vec3(-10.4,10.5,7.2)' : 'vec3(-9.5,6.2,17.2)', PEDRA = 'false', PUCA = ''; // lago2: copa que tapa o céu na poça, pedra do atlas, sombra do puçá
  const MOLHA = ['uMolhado', 'uChuva'].map(k => { G[k] = G[k] || { value: 0 }; return new RegExp('uniform[^;]*' + k).test(PARS) ? '' : `uniform float ${k};`; }).join('') + SEG + `
// o que a água parada reflete: mata escura rente ao horizonte, depois a cor do ar e o céu
// a copa da árvore grande (uma bola) também tapa o céu, com furos entre as folhas
vec3 ceuM(vec3 r,vec3 w){float b=r.y+.05*sin(r.x*13.+w.x*1.7)*sin(r.z*11.+w.z*1.3);vec3 t=${COPA}-w;float k=dot(t,r),q=dot(t,t)-k*k+9.*sin(r.x*19.+w.x*2.1)*sin(r.y*23.+r.z*17.);return mix(vec3(.030,.040,.022),mix(uFogC,uCeu*.34,smoothstep(.2,.7,r.y)),smoothstep(.10,.26,b)*(k>0.?mix(.12,1.,smoothstep(14.,30.,q)):1.));}
// anéis das gotas: uma por quadrado, cada uma na sua hora
vec2 anel(vec2 p){vec2 i=floor(p),f=p-i-.5;float h=fract(sin(dot(i,vec2(127.1,311.7)))*4375.85),t=fract(uT*1.6+h*7.);f-=(vec2(h,fract(h*57.))-.5)*.4;float r=max(length(f),.001),w=(r-t*.42)*34.;return f/r*sin(w)*exp(-w*w*.10)*(1.-t);}
`;
  // ---------- chão ----------
  // a luz calculada escurece nos últimos 60 cm: dali em diante ela é espelhada (luzUV). A malha segue 1,6 m além de z=16, por baixo do chão da mata, e some aos poucos
  const CC = REPRESA ? null : criarChao({ d: dC, grupo }); if (CC) poeGrade(CC);
  const gx = CC ? [0] : dC.x, nx = gx.length, FORA = [-17.6, -16.8], gy = Float32Array.from([...FORA, ...CC ? [] : dC.y]), ny = gy.length, H = CC ? null : new dC.h.constructor(nx * ny); if (H) H.set(dC.h, nx * FORA.length);
  if (!CC) for (let i = 0; i < nx; i++) { const a = dC.h[i], q = clamp((a - dC.h[3 * nx + i]) / (dC.y[3] - dC.y[0]), -400, 400); FORA.forEach((y, j) => { H[j * nx + i] = a + q * (dC.y[0] - y) - 60; }); }
  {
    const P = new Float32Array(CC ? 0 : nx * ny * 3), NO = new Float32Array(P.length), h = (i, j) => H[clamp(j, 0, ny - 1) * nx + clamp(i, 0, nx - 1)] / 4000;
    if (!CC) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3; P[k] = gx[i]; P[k + 1] = h(i, j); P[k + 2] = -gy[j]; const i0 = Math.max(0, i - 1), i1 = Math.min(nx - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(ny - 1, j + 1), a = -(h(i1, j) - h(i0, j)) / (gx[i1] - gx[i0]), b = (h(i, j1) - h(i, j0)) / (gy[j1] - gy[j0]), q = 1 / Math.hypot(a, 1, b); NO[k] = a * q; NO[k + 1] = q; NO[k + 2] = b * q; }
    const aP = new THREE.BufferAttribute(P, 3), aN = new THREE.BufferAttribute(NO, 3), mt = tr => fx(new THREE.MeshBasicMaterial({ transparent: tr }), s => {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN;varying vec4 vLg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN=normal;vLg=vec4(tomLugar(position.xz),.035+.13*textureLod(tNev,position.xz*.19,0.).g);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN;varying vec4 vLg;uniform sampler2D tGra1,tGra2,tTer1,tTer2,tLama,nGra,nTer,tMasc;' + LUZCHAO + MOLHA).replace('#include <map_fragment>', `
vec2 p=vec2(vGW.x,-vGW.z),lu=luzUV(vGW.xz);vec3 m=texture2D(tMasc,lu).rgb;
vec2 u2=mat2(.7648,.6442,-.6442,.7648)*p/3.1,u4=mat2(.8776,.4794,-.4794,.8776)*p/2.6,u5=mat2(.9553,.2955,-.2955,.9553)*p/2.4;
float lar=texture2D(tMasc,p*vec2(.031,.043)+.37).g${REPRESA ? '' : ',ral=0.,tr0=0.'};vec3 LU=vec3(.3,.6,.1),g1=texture2D(tGra1,p/2.3).rgb,g2=texture2D(tGra2,u2).rgb,t1=vec3(.1),t2=t1,la=t1;vec2 nt=vec2(.5);float dt=1.;
// as segundas camadas têm imagem menor: o detalhe fino vem da diferença entre a primeira nítida e ela mesma borrada
float dg=dot(g1,LU)/max(dot(texture2D(tGra1,p/2.3,2.5).rgb,LU),.01); // terra e barro só são lidos onde existem: grama é quase todo o chão
{float fa=texture2D(tNev,p*.23+.11).r*.6+texture2D(tNev,p*.81+.3).g*.4;${REPRESA ? 'm.r=max(m.r,smoothstep(.50,.72,fa)*.72);' : 'ral=smoothstep(.50,.70,fa);tr0=smoothstep(.92,.66,m.r);m.r=max(m.r,ral*.58*smoothstep(.20,.46,m.r));'}} // natureza: falhas de terra na grama; no lago da cabana só onde já se pisa
if(m.r>.02){t1=texture2D(tTer1,p/2.2).rgb;dt=dot(t1,LU)/max(dot(texture2D(tTer1,p/2.2,2.5).rgb,LU),.01);t2=texture2D(tTer2,u4).rgb;nt=texture2D(nTer,p/2.2).xy;}
if(m.b>.02)la=texture2D(tLama,u5).rgb;
g2*=clamp(dg,.35,2.2);vec3 te=mix(t1,t2*clamp(dt,.4,2.),.3+.4*lar);
// manchas largas quebram a repetição
float mac=dot(texture2D(tGra2,u2.yx*.163).rgb,vec3(5.2,4.4,2.));
// a beira entre grama e terra é comida pelo grão das duas, não é um degradê
{float q=(clamp(dt,.35,1.9)-clamp(dg,.35,1.9))*.34${REPRESA ? '' : '+(texture2D(tNev,p*2.9).r-.5)*.55'};m.r=mix(m.r,smoothstep(.30,.70,m.r+q*step(.02,m.r)),.85);m.b=mix(m.b,smoothstep(.28,.72,m.b-q*step(.02,m.b)*.6),.7);}
vec3 c=mix(g1,g2,m.g);
// a dois passos do olho, mais uma camada de grão miúdo
{float pt=smoothstep(5.,1.2,distance(cameraPosition,vGW));if(pt>.01){vec2 q=mat2(.6,.8,-.8,.6)*p*1.9;float k=clamp(m.r>.5?dot(texture2D(tTer1,q).rgb,LU)*7.33:dot(texture2D(tGra1,q).rgb,LU)*15.7,.3,2.1);g1*=mix(1.,k,.55*pt);t1*=mix(1.,k,.6*pt);te*=mix(1.,k,.6*pt);c=mix(g1,g2,m.g);}}
c*=mix(1.,mac,.35);${REPRESA ? '' : '{vec2 q=vGW.xz;float se=.5+.30*sin(q.x*.47+1.7*sin(q.y*.31+.4))*sin(q.y*.53+1.2*sin(q.x*.29+2.))+.20*sin(q.x*1.9+q.y*1.1)*sin(q.y*2.3-q.x*.9);se=smoothstep(.34,.62,se+(texture2D(tNev,q*.9).r-.5)*.5);c=mix(c,vec3(.62,.46,.235)*dot(c,LU)*2.35,.25+.55*se);te*=mix(vec3(.23,.205,.18),vec3(.37,.335,.29),lar);c*=mix(vec3(1.),vec3(.97,.87,.76),ral*.55);float zc=1.-smoothstep(.70,1.15,length((q-vec2(-6.,5.6))/vec2(12.,5.6)));c*=mix(vec3(1.),vec3(.47,.52,.44),zc);{float ta=texture2D(tNev,q*.31+.7).r*.6+texture2D(tNev,q*1.3+.2).g*.4,bx=smoothstep(.40,.56,ta+.10*zc);te=mix(te,c*vec3(.80,.72,.62),bx*(.30+.45*zc));te*=mix(1.,.86,zc);te*=mix(1.,.72+.5*texture2D(tNev,q*.12+.4).g,.8);}float um=smoothstep(.40,.66,texture2D(tNev,q*.23+.3).r+.35*(texture2D(tNev,q*1.7).r-.5));te*=1.-.34*um;float li=smoothstep(.60,.72,texture2D(tNev,q*7.3).r+.5*(texture2D(tNev,q*.6+.5).g-.5));te=mix(te,vec3(.115,.070,.034)*(.6+.8*texture2D(tNev,q*11.).g),li*(.55+.30*zc));te=mix(te,dot(te,LU)*vec3(1.34,.98,.62),.30);te=mix(te,c*vec3(.90,.80,.66),tr0*(.62+.25*texture2D(tNev,q*1.9+.4).r));/* falha solta no gramado: palha pisada, não barro vivo */}'}c=mix(c,te*mix(1.,mac,.18),m.r);${REPRESA ? '' : 'c=mix(c,dot(c,LU)*vec3(1.08,1.,.88),.24*m.r*smoothstep(.28,.48,1.-uSolC.b/max(uSolC.r,.001)));/* sol baixo: a terra não vira laranja */'}c=mix(c,la,m.b);
// o verde-esmeralda da foto puxa para oliva; manchas largas de seco e verde, menos na terra
{float ex=max(c.g-c.r*1.12,0.);c.g-=ex*.50;c.r+=ex*.10;c*=mix(vLg.rgb,vec3(1.),max(m.r,m.b)*.8);}
{vec2 q=p*${REPRESA ? '8.5' : '14.5'};float w=max(fwidth(q.x)+fwidth(q.y),.01);if(w<.55&&m.b<1.){vec2 id=floor(q);vec3 h=fract(sin(vec3(dot(id,vec2(12.71,31.17)),dot(id,vec2(26.95,18.33)),dot(id,vec2(41.92,37.19))))*4375.85);vec2 l=fract(q)-.5-(h.xy-.5)*.42;float an=h.z*6.283,ca=cos(an),sa=sin(an);l=vec2(ca*l.x+sa*l.y,ca*l.y-sa*l.x);float d=.15*(1.-l.x*l.x/.12)-abs(l.y);
float fo=smoothstep(0.,w,d)*step(${REPRESA ? '.60' : '.86'}-.45*textureLod(tNev,p*.17+.6,0.).g,fract(h.x*7.3+h.y*3.1))*smoothstep(.55,.12,w)*(1.-m.b);c=mix(c,mix(vec3(.105,.052,.020),vec3(.26,.165,.062),h.y)*(.75+.5*smoothstep(0.,.05,abs(l.y))),fo*.92);}} // natureza: folha seca caída (só perto: longe ela some e a conta era jogada fora)
vec2 nd=mix(texture2D(nGra,p/2.3).xy,nt,m.r)*2.-1.;vec3 n0=nz(vN),n=nz(n0+vec3(nd.x,0.,-nd.y)*.95),nb=nz(mix(n0,n,.35));
vec2 vv=texture2D(tSol,lu).rg;float v=uSolV>.5?vv.g:vv.r;v*=v;if(uSolV>.5)v*=mix(.74,1.,max(m.r,m.b)); /* g = com a sombra de cada tufo de capim (sol.js) */vec3 am=texture2D(tAmb,lu).rgb;am=ambi(am*am*4.);v*=sombraP(vGW);
// sombra do puçá (aro com rede e cabo)
${PUCA}
am*=pe(vGW);float nl=max(dot(n,uSol),0.);vec3 E=uSolC*v*nl+am*(.72+.28*n.y/n0.y);
// barro molhado na beira: escurece e brilha
float mo=(1.-smoothstep(vLg.a*.55,vLg.a,vGW.y))*step(-.02,vGW.y);${REPRESA ? 'c*=1.-.52*mo;' : 'float ma=1.-smoothstep(.04,.20+.10*vLg.a,vGW.y+(dt-1.)*.02+(texture2D(tNev,p*.8).r-.5)*.10);c=mix(c,vec3(.115,.082,.052)*(.55+.45*clamp(dt,.4,1.8)),ma*.86);mo=max(mo,ma*.55);c*=1.-.45*mo;'}vec3 V=nz(cameraPosition-vGW),hv=nz(V+uSol);float ru=mix(.92,.50,max(m.b,mo)),po=0.;
if(uMolhado>.002){float tr=max(m.r,m.b),q=uMolhado*(1.-mo)${REPRESA ? '' : '*mix(1.,.30,smoothstep(5.,20.,distance(cameraPosition.xz,vGW.xz)))'},on=sin(p.x*1.31+1.7*sin(p.y*.83+.6))*sin(p.y*1.57+1.4*sin(p.x*.71+2.1))+.30*sin(p.x*3.7+p.y*2.9);
// poças rasas só no caminho plano, com a beira comida pelos grãos da terra
po=q*smoothstep(.55,.85,m.r)*smoothstep(.970,.990,n0.y)*smoothstep(0.,.16,on-mix(1.1,.26,uMolhado)-(dt-1.)*.20);
c*=mix(vec3(1.),mix(vec3(.72,.76,.70),vec3(.40,.37,.35),tr),q)*(1.-.45*po);ru=mix(ru,mix(.80,.46,tr),q);}
float pw=2./(ru*ru*ru*ru)-2.,fr=.04+.96*pow(max(1.-max(dot(n0,V),0.),0.),5.);
vec3 es=uSolC*v*nl*${REPRESA ? '' : '(1.-.88*max(mo,max(m.b,m.r*.6)))*'}(pw+2.)/25.13*pow(max(dot(nb,hv),0.),pw)*(.04+.5*pow(max(1.-max(dot(V,hv),0.),0.),5.))+am*.318*fr*(1.-ru)*(1.-.75*uMolhado*${REPRESA ? '0.' : '1.'})*.8${REPRESA ? '' : '*(1.-.80*max(mo,m.b))*vec3(1.,.90,.74)'};
if(po>.004){vec2 g=uChuva>.01?(anel(p*4.3)+anel(p*5.7+.37))*uChuva*.17:vec2(0.);vec3 w=nz(vec3(g.x+.012*sin(p.x*9.+uT*1.3),1.,-g.y+.012*sin(p.y*8.-uT))),r=reflect(-V,w);float F=.02+.98*pow(max(1.-max(dot(w,V),.02),0.),5.);
E*=1.-po*(.40+.55*F);es=mix(es,ceuM(r,vGW)*F*1.25*smoothstep(.03,.7,am.g)+uSolC*v*F*min(pow(max(dot(r,uSol),0.),700.)*40.,6.),po);}
diffuseColor.rgb=(c+.010)*E*.3183+es;
#ifndef OPAQUE
diffuseColor.a=(1.-smoothstep(18.,21.5,distance(vGW.xz,vec2(.9,-.3))))*(1.-smoothstep(16.4,17.4,vGW.z));
#endif`);
    }, 'pertochao');
    if (CC) CC.monta(fx(new THREE.MeshBasicMaterial(), s => pintaChao(s, { U, TX: TXR, LUZCHAO, MOLHA }), 'verde chao')); else { const op = mt(false), tr = mt(true), CX = 5, CY = 5; /* natureza: eram 8 x 5 pedaços */
    for (let b = 0; b < CY; b++) for (let a = 0; a < CX; a++) {
      const i0 = Math.round(a / CX * (nx - 1)), i1 = Math.round((a + 1) / CX * (nx - 1)), j0 = Math.round(b / CY * (ny - 1)), j1 = Math.round((b + 1) / CY * (ny - 1)), I = new Uint16Array((i1 - i0) * (j1 - j0) * 6); let k = 0, lo = 9, hi = -9, far = 0, near = 99;
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const q = j * nx + i; I[k++] = q; I[k++] = q + 1; I[k++] = q + nx + 1; I[k++] = q; I[k++] = q + nx + 1; I[k++] = q + nx; }
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const y = H[j * nx + i] / 4000, d = Math.hypot(gx[i] - .9, -gy[j] + .3); lo = Math.min(lo, y); hi = Math.max(hi, y); far = Math.max(far, d); near = Math.min(near, d); }
      if (near > 21.5) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', aP); g.setAttribute('normal', aN); g.setIndex(new THREE.BufferAttribute(I, 1)); const mn = v3(gx[i0], lo, -gy[j1]), mx = v3(gx[i1], hi, -gy[j0]); g.boundingBox = new THREE.Box3(mn, mx); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
      const me = new THREE.Mesh(g, far > 18 || -gy[j0] > 16.1 ? tr : op); me.name = 'chao'; { let mp = 99; for (let j = j0; j <= j1; j += 4) for (let i = i0; i <= i1; i += 4) mp = Math.min(mp, dAgua(gx[i], -gy[j])); if (-gy[j1] > 2 || mp > 1.2) me.layers.set(1); } /* natureza: chão longe da água não entra no reflexo */ me.renderOrder = me.material === tr ? -5 : 0; grupo.add(me);
    }
    }
  }
  const cel1 = (e, x) => { let a = 0, b = e.length - 2; while (a < b) { const m = a + b + 1 >> 1; if (e[m] <= x) a = m; else b = m - 1; } return a; };
  const terreno = CC ? CC.altura0 : (x, z) => { x = clamp(x, X0, X1); const y = clamp(-z, gy[0], gy[ny - 1]), i = cel1(gx, x), j = cel1(gy, y), f = (x - gx[i]) / (gx[i + 1] - gx[i]), g = (y - gy[j]) / (gy[j + 1] - gy[j]), h = (a, b) => H[b * nx + a] / 4000; return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
  // ---------- recorte de folha que não some de longe ----------
  // de perto a borda é nítida; de longe a opacidade vira cobertura (4 amostras), assim o capim fino não some nem vira bolota
  const RECORTE = 'float recorte(float a,vec2 uv,vec2 tam){vec2 x=dFdx(uv)*tam,y=dFdy(uv)*tam;float l=.5*log2(max(max(dot(x,x),dot(y,y)),1.));float n=clamp((a-.42)/max(fwidth(a),.001)+.5,0.,1.);a=mix(n,min(1.,a*(1.22+.12*l)),smoothstep(.2,1.5,l));if(a<(uPasse>.5?.5:.06))discard;return a;}\n';
  const verde = (un, vs, vsPars, fsPars, fs, key) => fx(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, alphaToCoverage: true }), s => {
    Object.assign(s.uniforms, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vsPars).replace('#include <begin_vertex>', vs);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + RECORTE + fsPars).replace('#include <map_fragment>', fs);
  }, key);
  // ---------- capim ----------
  const CA = dG ? dG.cab.cartoes : [], uC = []; for (const [az, inc, hw, y0, y1, x, y, c] of CA) uC.push(new THREE.Vector4(az, inc, hw, y0), new THREE.Vector4(y1, x / 2048, y / 1024, c / 2048)); const pedacos = []; {
    const P = [], I = [], J = []; for (let c = 0; c < 3; c++) { const b = P.length / 3; for (let r = 0; r < 3; r++) P.push(-1, r / 2, c, 1, r / 2, c); I.push(b, b + 1, b + 5, b, b + 5, b + 4); for (let r = 0; r < 2; r++) J.push(b + r * 2, b + r * 2 + 1, b + r * 2 + 3, b + r * 2, b + r * 2 + 3, b + r * 2 + 2); } I.push(...J); // 18 índices retos (longe) + 36 curvos (perto)
    const bp = new THREE.BufferAttribute(new Float32Array(P), 3), bi = new THREE.BufferAttribute(new Uint16Array(I), 1);
    const mt = verde({ uC: { value: uC }, tCap: { value: capim }, tSol: U.tSol, tAmb: U.tAmb }, `
int iv=int(iV+.5);float seco=iv>31?1.:0.;iv=iv&31;int c=iv*3+int(position.z+.5);vec4 A=uC[c*2],B=uC[c*2+1];float t=position.y,e=iG.x/80.*(.60+.75*fract(iR*37.7+iG.y*.031)),g=A.x+iG.y/255.*6.28318,d=uPasse>.5?1.:distance(cameraPosition.xz,iP.xz);
float f=clamp(${REPRESA ? '4.2/(d+.8),.1' : '11.5/(d+1.2),.13'},1.1),r0=min(1.45,inversesqrt(min(f,1.))),s=(1.-smoothstep(f*.82,f,iR))*(1.-${REPRESA ? 'smoothstep(19.5,22.,distance(iP.xz,vec2(.9,-.3)))' : 'smoothstep(21.,26.,d)'});
vec3 di=vec3(cos(g),0.,-sin(g)),la=vec3(-sin(g),0.,-cos(g));float ic=min(A.y,.30+.34*A.y)*(.72+.62*t),h=mix(A.w,B.x,t);
vec3 q=(la*(position.x*A.z*r0)+(di*sin(ic)*h+vec3(0.,cos(ic)*h,0.))*sqrt(r0))*e*s;q.xz+=(iG.zw-128.)/200.*q.y;
float rj=rajada(iP.xz),w=(sin(uT*1.55+iP.x*.42+iP.z*.31)*.5+.3*sin(uT*3.1+iP.x*1.3-iP.z*.9))*(.45+.8*rj)+1.5*rj;q.xz+=vec2(.8,.35)*w*q.y*q.y*.55*uVento+vec2(sin(uT*5.3+iP.x*9.),cos(uT*4.7+iP.z*8.))*q.y*(.008+.040*rj)*uVento;
vec3 transformed=iP+q;vec3 no=normalize(cross(la,di*sin(ic)+vec3(0.,cos(ic),0.)));
vec2 lx=transformed.xz-uSol.xz*(q.y/uSol.y),lu=luzUV(lx);float v=textureLod(tSol,lu,1.5).r;vSo=v*v;vec3 am=textureLod(tAmb,luzUV(iP.xz),0.).rgb;vAm=ambi(am*am*4.);
vNL=mix(.62,abs(dot(no,uSol)),.55);vT=t;vCu=vec2(B.y+(.5+position.x*.484)*B.w,1.-B.z-(1.-.016-t*.976)*B.w*2.);vTom=fract(iR*17.3+iG.y*.0137);${REPRESA ? '' : 'vTom=seco>.5?.90+.10*vTom:vTom*.88;'}vLg=tomLugar(iP.xz);`,
      'uniform float uPasse;attribute vec3 iP;attribute vec4 iG;attribute float iV,iR;uniform vec4 uC[' + uC.length + '];uniform vec3 uSol;varying float vSo,vNL,vT,vTom;varying vec3 vAm,vLg;varying vec2 vCu;' + LUZCHAO,
      MOLHA + 'uniform sampler2D tCap;varying float vSo,vNL,vT,vTom;varying vec3 vAm,vLg;varying vec2 vCu;', `
vec4 x=texture2D(tCap,vCu);diffuseColor.a=recorte(uPasse>.5?x.a*2.:x.a,vCu,vec2(1536.,768.));vec3 c=x.rgb*mix(vec3(.86,.92,.9),vec3(1.16,1.06,.95),vTom)*vLg;{float ex=max(c.g-c.r*1.18,0.);${REPRESA ? 'c.g-=ex*.35;c.r+=ex*.08;' : 'c.g-=ex*.62;c.r+=ex*.03;c*=.98;'}c=mix(c,dot(c,vec3(.35,.6,.1))*vec3(1.85,1.45,.80),smoothstep(.85,.96,vTom)*(.45+.55*vT));}float so=vSo*sombraP(vGW);
vec3 V=nz(cameraPosition-vGW);float tb=max(0.,-dot(V,uSol)),tras=tb*.35+tb*tb*tb*.9;
c*=mix(uSolV>.5?.26:.50,1.14,smoothstep(0.,uSolV>.5?.9:.75,vT));vec3 cs=uSolV>.5?c*(.50*vec3(.98,1.,.88)+(tb*.55+tras)*vec3(.92,1.24,.50))+vec3(.17,.145,.075)*tb*tb*smoothstep(.45,1.,vT):c*(.64*vec3(1.05,1.,.86)+tras*vec3(1.02,1.20,.58))+.008+vec3(.075,.060,.026)*tb*tb*vT*vT*vT; // contra o sol: raiz escura, folha acesa por dentro, ponta clara
diffuseColor.rgb=.3183*(uSolC*so*vNL*cs+vAm*(c*1.12+.008)*(.55+.45*vT));
if(uMolhado>.002){float go=smoothstep(.10,.34,x.g)*(1.-.85*abs(V.y));diffuseColor.rgb=diffuseColor.rgb*(1.-.24*uMolhado)+uMolhado*vT*(vAm*.010+go*(vAm*.03+uSolC*so*.10*pow(max(nz(V+uSol).y,0.),10.)));}`, 'pertocapim');
    if (CC) CC.capim = criarRelva({ chao: CC, grupo, verde, U, TX: TXR, LUZCHAO, masc: masc.image, fora: CAPIM_FORA, leve: LEVE }); else {
    { // estrutura: sem capim debaixo da laje e dos pés; ralo e baixo onde se pisa em volta dos assentos
      const E = REPRESA ? CAPIM_FORA : [], gg = dG.g, gp = dG.p; for (let i = 0, N = gp.length / 3; i < N; i++) { const x = gp[i * 3] / 1000, z = gp[i * 3 + 2] / 1000; for (const [t, a, b, c, d] of E) { if (t === 'r') { if (x > a && x < c && z > b && z < d) { const l = [x - a, c - x, z - b, d - z], m = Math.min(...l), k = l.indexOf(m); if (m > .62) { gg[i * 4] = 0; break; } const f = .03 + .16 * (m / .62) ** 2; /* os da beirada vão para o pé da laje */ if (k < 2) gp[i * 3] = (k ? c + f : a - f) * 1000; else gp[i * 3 + 2] = (k > 2 ? d + f : b - f) * 1000; gp[i * 3 + 1] = terreno(gp[i * 3] / 1000, gp[i * 3 + 2] / 1000) * 1000; gg[i * 4] *= .95; break; } continue; } const q = Math.hypot(x - a, z - b) / c; if (q >= 1) continue; if (t === 'c') { gg[i * 4] = 0; break; } const k = clamp((q - .35) / .65, 0, 1); if ((i * 7919 % 97) / 97 > k * .9 + .06) gg[i * 4] = 0; else gg[i * 4] *= .45 + .55 * k; } }
    }
    for (const [a, b, i0, n] of dG.cab.ped) {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', bp); g.setIndex(bi); const p = dG.p.subarray(i0 * 3, (i0 + n) * 3), q = new Float32Array(n * 3), r = new Uint8Array(n); let lo = 9, hi = -9; for (let i = 0; i < n * 3; i++) q[i] = p[i] / 1000; for (let i = 0; i < n; i++) { r[i] = i / n * 255; lo = Math.min(lo, q[i * 3 + 1]); hi = Math.max(hi, q[i * 3 + 1]); }
      g.setAttribute('iP', new THREE.InstancedBufferAttribute(q, 3)); g.setAttribute('iG', new THREE.InstancedBufferAttribute(dG.g.slice(i0 * 4, (i0 + n) * 4), 4)); g.setAttribute('iV', new THREE.InstancedBufferAttribute(dG.v.slice(i0, i0 + n), 1)); g.setAttribute('iR', new THREE.InstancedBufferAttribute(r, 1, true)); g.instanceCount = n;
      const cx = -24 + a * 4 + 2, cz = -8 + b * 4 + 2; g.boundingSphere = new THREE.Sphere(v3(cx, (lo + hi) / 2 + .2, cz), 3.4); const m = new THREE.Mesh(g, mt); m.name = 'capim'; if (cz > 2.5) m.layers.set(1); m.renderOrder = 2; m.matrixAutoUpdate = false; grupo.add(m); pedacos.push({ m, g, n, cx, cz });
    }
    }
  }
  // ---------- píer e objetos ----------
  const TR = REPRESA ? null : criarTrapiche({ renderer, grupo, terreno: (x, z) => altC(x, z), perto: { luzChao: { tAmb: U.tAmb } } });
  if (REPRESA) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(dP.p, v => v / dP.cab.e), 3)); g.setAttribute('normal', new THREE.BufferAttribute(dP.n, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(dP.u, v => v / 65535 * dP.cab.us), 2)); g.setAttribute('uv1', new THREE.BufferAttribute(dP.b, 2, true)); g.setIndex(new THREE.BufferAttribute(dP.i, 1));
    const mt = (mapa, rel, tipo) => fx(new THREE.MeshBasicMaterial(tipo === 2 ? { side: THREE.DoubleSide, alphaTest: .4, alphaToCoverage: true } : {}), s => {
      Object.assign(s.uniforms, { tCor: { value: mapa }, tRel: { value: rel }, tSolP: U.tSolP, tAmbP: { value: pamb }, tTer1: U.tTer1, uTipo: { value: tipo } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uv1;varying vec2 vA,vB;varying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=uv;vB=uv1;vN=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vA,vB;varying vec3 vN;uniform sampler2D tCor,tRel,tSolP,tAmbP,tTer1;uniform float uTipo;' + MOLHA).replace('#include <map_fragment>', `
vec4 x=texture2D(tCor,vA);vec3 c=x.rgb;diffuseColor.a=uTipo>1.5?x.a:1.;vec3 n0=nz(vN);if(uTipo>1.5&&!gl_FrontFacing)n0=-n0;
vec3 q0=dFdx(vGW),q1=dFdy(vGW);vec2 s0=dFdx(vA),s1=dFdy(vA);vec3 q1p=cross(q1,n0),q0p=cross(n0,q0),T=q1p*s0.x+q0p*s1.x,B=q1p*s0.y+q0p*s1.y;float de=max(dot(T,T),dot(B,B)),sc=de==0.?0.:inversesqrt(de);vec3 nm;nm.xy=texture2D(tRel,vA).xy*2.-1.;nm.z=sqrt(max(.05,1.-dot(nm.xy,nm.xy)));vec3 n=nz(T*sc*nm.x+B*sc*nm.y+n0*nm.z);
float v=texture2D(tSolP,vB).r;v*=v;vec3 am=texture2D(tAmbP,vB).rgb;am=ambi(am*am*4.)*pe(vGW);v*=sombraP(vGW);float ru=uTipo>1.5?.62:.66;
// pedra: relevo miúdo, trinca escura, liquen claro em cima e o pé molhado (a foto dela é pequena demais para se ver de perto)
float pe0=0.,rocha=0.;if(uTipo>1.5&&${PEDRA}){vec2 w=abs(n0.y)>.58?vGW.xz:abs(n0.x)>.58?vGW.zy:vGW.xy;vec4 a=texture2D(tNev,w*.83),b=texture2D(tNev,w*3.7+.31);const vec3 lu=vec3(.30,.59,.11);float gr=dot(texture2D(tTer1,w*.62+.17).rgb,lu)*7.33,gf=dot(texture2D(tTer1,w.yx*1.9).rgb,lu)*7.33;/* relevo: a mesma foto lida um pouco ao lado, em duas escalas (sem o quadriculado da derivada da tela) */float lg=smoothstep(12.,8.,distance(cameraPosition,vGW));vec2 dg=vec2(0.);if(lg>0.){vec2 e=vec2(.005,0.),f=vec2(.045,0.),d1=vec2(dot(texture2D(tTer1,(w+e.xy)*.62+.17).rgb,lu),dot(texture2D(tTer1,(w+e.yx)*.62+.17).rgb,lu))*7.33-gr,d2=vec2(texture2D(tNev,(w+f.xy)*.83).g,texture2D(tNev,(w+f.yx)*.83).g)-a.g;dg=(clamp(d1*.30,-.40,.40)+clamp(d2*1.2,-.3,.3))*lg;}
n=nz(n-(abs(n0.y)>.58?vec3(dg.x,0.,dg.y):abs(n0.x)>.58?vec3(0.,dg.y,dg.x):vec3(dg.x,dg.y,0.)));float tri=smoothstep(.30,.12,a.g);c*=(.86+.30*a.b)*(1.-.45*tri)*mix(1.,clamp(gr,.3,1.9),.62)*mix(1.,clamp(gf,.3,1.9),.45);c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.09,1.03,.93),.78);
float li0=smoothstep(.60,.78,a.r*.6+b.r*.5)*smoothstep(.25,.75,n0.y);c=mix(c,vec3(.27,.29,.21)*(.6+.7*b.b),li0*.55);c*=vec3(1.02,.84,.62)*.80;rocha=1.;am=mix(am,dot(am,vec3(.3,.6,.1))*vec3(1.24,1.0,.72),.85);/* pedra cor de terra: na sombra não pega o azul do céu */pe0=molhaBeira(vGW);c*=1.-.5*pe0;ru=mix(.80,.42,pe0);}
// madeira molhada na linha d'água
float li=.10+.045*sin(vGW.x*23.+vGW.z*31.)+.03*sin(vGW.y*60.+vGW.z*47.),mo=uTipo<1.5?(1.-smoothstep(li-.04,li+.10,vGW.y)):0.;c*=mix(vec3(1.),vec3(.40,.38,.34),mo);ru=mix(ru,.26,mo);
if(uMolhado>.002){float L=dot(c,vec3(.33)),mx=max(c.r,max(c.g,c.b)),sa=1.-min(c.r,min(c.g,c.b))/max(mx,.01),pl=uTipo>1.5?max(smoothstep(.30,.50,L)*(1.-smoothstep(.10,.20,sa)),.75*smoothstep(.80,.92,sa)):0.,q=uMolhado*(1.-mo)*mix(.30,1.,smoothstep(-.4,.5,n0.y));
// madeira e pedra escurecem, plástico só brilha
c*=mix(vec3(1.),mix(vec3(.52,.48,.45),vec3(.94),pl),q);ru=mix(ru,mix(uTipo>1.5?.50:.40,.24,pl),q);
if(uTipo<.5&&n0.y>.9){float on=sin(vGW.x*2.3+1.3*sin(vGW.z*5.1))*sin(vGW.z*7.9+.9*sin(vGW.x*1.7))+.25*sin(vGW.x*6.1+vGW.z*3.3),po=q*smoothstep(.92,.98,n0.y)*smoothstep(0.,.22,on-mix(1.1,.34,uMolhado)+(.16-L)*1.6);
vec2 g=uChuva>.01&&po>.01?(anel(vGW.xz*6.3)+anel(vGW.xz*7.9+.4))*uChuva*.15:vec2(0.);n=nz(mix(n,vec3(g.x,1.,g.y),po*.94));ru=mix(ru,.13,po);c*=1.-.32*po;}}
float nl=max(dot(n,uSol),0.);vec3 V=nz(cameraPosition-vGW),h=nz(V+uSol);float nv=max(dot(n,V),.02),nh=max(dot(n,h),0.),a2=ru*ru*ru*ru,dd=nh*nh*(a2-1.)+1.,D=a2/(3.1416*dd*dd),k=ru*ru*.5,vi=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k)),Fr=.04+.96*pow(max(1.-max(dot(V,h),0.),0.),5.),Fa=.04+max(1.-ru,.04)*pow(max(1.-nv,0.),5.);
vec3 re=reflect(-V,n);vec3 ceu=mix(uCeu*vec3(.13,.13,.10),uCeu*vec3(.32,.31,.27),smoothstep(-.25,.6,re.y))*clamp(dot(am,vec3(.33))/1.5,0.,1.);ceu=mix(ceu,vec3(dot(ceu,vec3(.3,.6,.1)))*vec3(1.1,1.,.85),rocha*.8);
diffuseColor.rgb=c*.3183*(uSolC*v*nl+am*(.86+.14*dot(n,n0)))+min(uSolC*v*nl*D*vi*Fr,vec3(uSolV>.5?.40:1.1))+ceu*Fa;
if(uMolhado>.002)diffuseColor.rgb+=(ceuM(re,vGW)*clamp(am.g/1.3,0.,1.)-ceu)*Fa*uMolhado;`);
    }, 'pertopier2' + (tipo === 2 ? 'o' : ''));
    let o = 0; [[planks, planksN, 0], [poles, polesN, 1], [obj, objN, 2]].forEach(([a, b, t], i) => { const q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'uv1']) q.setAttribute(k, g.attributes[k]); const I = dP.i.subarray(o, o + dP.cab.g[i]); o += dP.cab.g[i]; q.setIndex(new THREE.BufferAttribute(I.slice(), 1)); const b3 = new THREE.Box3(), t3 = v3(); for (let j = 0; j < I.length; j += 7) b3.expandByPoint(t3.fromBufferAttribute(g.attributes.position, I[j])); q.boundingBox = b3; q.boundingSphere = b3.getBoundingSphere(new THREE.Sphere()); q.boundingSphere.radius += .3; const m = new THREE.Mesh(q, mt(a, b, t)); m.name = 'pier' + i; if (i === 2) m.layers.set(1); m.matrixAutoUpdate = false; grupo.add(m); });
  }
  // ---------- árvores e arbustos ----------
  const plantas = [], geoM = {}; {
    const TOM = { jac: [1, 1, 1], peq: [1, 1, 1], ilha: [1, 1, 1], lu: [1, 1, 1], bu: [1, 1, 1], pal: [1, 1, 1], na: [1.02, 1, .96], nb: [1, 1, 1] };
    // raminhos (ver v4/py/p_ramos.py): onde está cada um na imagem [x, y, largura, altura, tamanho do cartão] e, por planta, [tamanho de perto, quantidade]
    const EUC = [[.004, .504, .492, .492, 1, 1], [.504, .504, .492, .492, 1, 1]]; // eucalipto (só na represa: a imagem de lá tem outros raminhos)
    const RAMO = {jac: [[0.01367, 0.61328, 0.42578, 0.31348, 0.85156, 0.62695], [0.5, 0.57129, 0.44238, 0.37988, 0.88477, 0.75977]], peq: [[0.00488, 0.31055, 0.23047, 0.11816, 0.92188, 0.47266], [0.25391, 0.30957, 0.22461, 0.11816, 0.89844, 0.47266]], ilha: [[0.50488, 0.29688, 0.23145, 0.12891, 0.92578, 0.51562], [0.75488, 0.28613, 0.23047, 0.13867, 0.92188, 0.55469]], lu: [[0.00488, 0.05762, 0.2334, 0.11035, 0.93359, 0.44141], [0.25488, 0.08789, 0.22559, 0.09375, 0.90234, 0.375]], bu: [[0.50488, 0.07324, 0.22559, 0.12012, 0.90234, 0.48047], [0.75488, 0.07812, 0.22363, 0.1123, 0.89453, 0.44922]], na: EUC, nb: EUC}, PALMA = [.02, 1 - 496 / 1024, .96], FOLHA = REPRESA ? { jac: [1.4, .85], peq: [1.75, .95], ilha: [2.1, 1.1], lu: [2.2, 1.5], bu: [2.1, 1.3], na: [1.25, 1], nb: [1.25, 1] } : { jac: [1.4, .85], peq: [1.2, .95], ilha: [1.9, 1.1], lu: [1.45, 1.2], bu: [1.35, 1.1] /* natureza: folha das árvores pequenas em tamanho de folha */ };
    const XA = dA ? dA.cab : {}, BL = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), BI = BL.clone().invert(), rn = i => { const a = Math.sin(i * 127.1 + 11.7) * 43758.5453; return a - Math.floor(a); };
    const madeira = fx(new THREE.MeshBasicMaterial(), s => {
      Object.assign(s.uniforms, { tCas: { value: casca } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aL,aK;varying vec3 vN,vL,vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN=mat3(modelMatrix)*normal;vL=aL;vK=aK;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tCas;varying vec3 vN,vL,vK;' + MOLHA).replace('#include <map_fragment>', `
vec3 n=nz(vN),w=pow(abs(n),vec3(6.));w/=w.x+w.y+w.z;vec3 p=vGW*.95;vec3 c=texture2D(tCas,p.zy).rgb*w.x+texture2D(tCas,p.xy).rgb*w.z+texture2D(tCas,p.xz).rgb*w.y;float lu=dot(c,vec3(.33));
c*=max(vK*vK*4.,vec3(.62,.58,.52));float v=uSolV>.5?solar1(vGW+n*.05):vL.x*vL.x,nl=max(dot(n,uSol),0.);vec2 a=vL.yz*vL.yz*4.;vec3 am=ambi(vec3(a.x,.97*a.x+.11*a.y,a.y));nl=clamp(nl+(lu-.05)*2.2*step(.01,nl),0.,1.);
diffuseColor.rgb=c*.3183*(uSolC*v*nl*sombraP(vGW)+(am+uCeu*vec3(.11,.095,.06))*(1.15+4.2*lu)); // natureza: galho no alto recebe um pouco de céu, a casca aparece
if(uMolhado>.002){vec3 V=nz(cameraPosition-vGW);diffuseColor.rgb=diffuseColor.rgb*mix(vec3(1.),vec3(.60,.57,.55),uMolhado)+uMolhado*(.35+lu*9.)*(am*.318*(.03+.45*pow(max(1.-max(dot(n,V),0.),0.),5.))+uSolC*v*nl*.05*pow(max(dot(n,nz(V+uSol)),0.),22.));}`);
    }, 'pertocasca');
    const folha = un => verde({ tFol: { value: folhas }, ...un }, `
vec3 ce=(modelMatrix*vec4(position.xyz,1.)).xyz,of=mat3(modelMatrix)*aO*uE;float f=uF,s=(1.-smoothstep(f*.86,f,aR))*uS;of*=s;
float rj=rajada(ce.xz),fa=ce.x*.31+ce.z*.27,al=clamp((ce.y-1.2)*.16,0.,1.4);vec3 ba=vec3(sin(uT*.9+fa)+.4*sin(uT*2.1+fa*2.3),.35*sin(uT*1.3+fa*1.7),.7*cos(uT*.75+fa*1.2))*.045*al*uVento*(.35+1.5*rj);
float tr=sin(uT*(5.2+aL.w*3.)+aL.w*40.)*(.05+.17*rj)*uVento;vec3 no=mat3(modelMatrix)*normal;no/=max(length(no),1e-6);of+=no*tr*length(of)*uv.y;
vec3 transformed=ce+ba+of;vNo=no;vL=aL;if(uSolV>.5)vL.x=sqrt(.15+.85*solar1(ce+uSol*.45)); /* folha não é parede: um pouco de sol sempre atravessa a copa */ vFu=uv;vRa=(ce-uCo)/uRo;vOf=normalize(of+1e-5);
// tom por ramo: do verde fundo ao oliva, em manchas
vTo=clamp(.5+.32*sin(ce.x*1.9+ce.y*1.3+aR*3.)*sin(ce.z*2.1-ce.y*1.7)+.55*(aL.w-.5),0.,1.);`,
      'attribute vec4 aL;attribute vec3 aO;attribute float aR;uniform float uF,uS,uE;uniform vec3 uCo,uRo,uSol;varying vec4 vL;varying vec3 vNo,vRa,vOf;varying vec2 vFu;varying float vTo;', MOLHA + 'uniform sampler2D tFol;uniform vec3 uTo;varying vec4 vL;varying vec3 vNo,vRa,vOf;varying vec2 vFu;varying float vTo;', `
vec4 x=texture2D(tFol,vFu);diffuseColor.a=recorte(x.a,vFu,vec2(1024.));vec3 c=x.rgb*uTo*mix(vec3(.60,.76,.80),vec3(1.30,1.12,.80),vTo);
// a folha não é uma placa: a direção muda dentro do cartão e acompanha a copa
vec3 V=nz(cameraPosition-vGW),n0=nz(vNo);float ra=length(vRa);vec3 rd=vRa/max(ra,.01);n0*=dot(n0,rd)<0.?-1.:1.;vec3 n=nz(n0*.6+rd*.55+vOf*.45);
float d=dot(n,uSol),dv=dot(n,V),v=vL.x*vL.x*vNu;vec2 a=vL.yz*vL.yz*4.;vec3 am=ambi(vec3(a.x,.97*a.x+.11*a.y,a.y))+uSolC*vec3(.008,.010,.004);
// miolo e base escuros
float fu=mix(.62,1.,smoothstep(.25,.95,ra))*mix(.72,1.,smoothstep(-.95,.25,vRa.y));
float fr=max(d,0.),cs=max(-dot(V,uSol),0.),tr=max(-d,0.)*(.16+.50*cs*cs)+.05+.50*cs*cs*cs;c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(1.02,1.10,.52),.42)*.86; /* natureza: a luz só atravessa a folha contra o sol; verde de mata, não de limão */vec3 h=nz(V+uSol);
diffuseColor.rgb=.3183*(uSolC*v*mix(.75,1.,fu)*(c*.90*fr+c*vec3(1.12,1.08,.62)*tr)+am*fu*(c*1.75+.006))+uSolC*v*fr*pow(max(dot(n,h),0.),24.)*.012+am*.02*fu*pow(max(1.-abs(dv),0.),4.);
if(uMolhado>.002)diffuseColor.rgb=diffuseColor.rgb*(1.-.20*uMolhado)+uMolhado*(uSolC*v*.09*pow(max(dot(n,h),0.),42.)+am*fu*.318*(.016+.20*pow(max(1.-abs(dv),0.),5.))*(.4+1.2*x.g));`, 'pertofolha');
    // o vértice da folha já sai em coordenadas do mundo
    const corrige = m => { const o = m.onBeforeCompile; m.onBeforeCompile = s => { o(s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition=viewMatrix*vec4(transformed,1.);gl_Position=projectionMatrix*mvPosition;'); }; return m; };
    const LZ = {}, lista = REPRESA ? XA.plant : []; /* verde: árvores em js/verde_casa.js */ // cabana: árvores e moitas no limite do mato; as iguais dividem a luz e a malha
    for (const p of lista) {
      const md = XA.mod[p.k], M = new THREE.Matrix4().set(...p.M), MJ = BL.clone().multiply(M); let mF = null; const pal = p.k === 'pal';
      if (!geoM[p.k]) { const c = geoM[p.k] = {}, V = Float32Array.from(dA[p.k + '_v'], v => v / 32767 * md.v), F = dA[p.k + '_f']; c.p = new THREE.BufferAttribute(V, 3); c.n = new THREE.BufferAttribute(dA[p.k + '_n'], 3, true); c.i = new THREE.BufferAttribute(pal ? F.slice(0, md.tronco * 3) : F, 1);
        if (pal) { const n = V.length / 3, k = new Uint8Array(n * 3).fill(150), u = new Float32Array(n * 2), o = dA.pal_o; for (let i = 0; i < n; i++) { u[i * 2] = PALMA[0] + o[i] / 255 * PALMA[2]; u[i * 2 + 1] = PALMA[1]; } c.k = new THREE.BufferAttribute(k, 3, true); c.uv = new THREE.BufferAttribute(u, 2); c.fi = new THREE.BufferAttribute(F.slice(md.tronco * 3), 1); c.o = new THREE.BufferAttribute(new Int8Array(n * 3), 3, true); c.r = new THREE.BufferAttribute(new Uint8Array(n), 1, true); }
        else { c.k = new THREE.BufferAttribute(dA[p.k + '_k'], 3, true); const n = md.n, C = dA[p.k + '_c'], X = expande(dA[p.k + '_x']), Y = expande(dA[p.k + '_y']), T = dA[p.k + '_t'], OD = c.od = ordem(n, dA[p.k + '_s']), P = new Int16Array(n * 16), O = new Int16Array(n * 16), NN = new Int8Array(n * 16), UU = new Uint16Array(n * 8), I = new Uint32Array(n * 6); let a = v3(), b = v3(); const ce0 = v3(); for (let i = 0; i < n; i++) ce0.x += C[i * 3] / n, ce0.y += C[i * 3 + 1] / n, ce0.z += C[i * 3 + 2] / n;
          for (let i = 0; i < n; i++) { const i0 = OD[i], i3 = i0 * 3; a.set(X[i3], X[i3 + 1], X[i3 + 2]); b.set(Y[i3], Y[i3 + 1], Y[i3 + 2]); const rt = (RAMO[p.k] || RAMO[p.k.slice(0, 2)])[(i0 * 7 + T[i0]) % 2]; { // o raminho nasce do lado de dentro da copa e é quase quadrado
              const la = a.length(), sn = p.k[0] === 'n' ? 1 : a.x * (C[i3] - ce0.x) + a.y * (C[i3 + 1] - ce0.y) + a.z * (C[i3 + 2] - ce0.z) < 0 ? -1 : 1; b.multiplyScalar(la * rt[5] / Math.max(b.length(), 1)); a.multiplyScalar(sn * rt[4]); for (let j = 0; j < 3; j++) { X[i3 + j] = a.getComponent(j); Y[i3 + j] = b.getComponent(j); } } a.cross(b).normalize(); const uv = [rt[0], rt[1], rt[0] + rt[2], rt[1], rt[0] + rt[2], rt[1] + rt[3], rt[0], rt[1] + rt[3]];
            for (let q = 0; q < 4; q++) { const k = (i * 4 + q) * 4, sx = q === 1 || q === 2 ? 1 : -1, sy = q > 1 ? 1 : -1; for (let j = 0; j < 3; j++) { P[k + j] = C[i3 + j]; O[k + j] = clamp((X[i3 + j] * sx + Y[i3 + j] * sy) * .5, -32767, 32767); } P[k + 3] = 0; O[k + 3] = i / n * 32767; NN[k] = a.x * 127; NN[k + 1] = a.y * 127; NN[k + 2] = a.z * 127; const u = (i * 4 + q) * 2; UU[u] = uv[q * 2] * 65535; UU[u + 1] = uv[q * 2 + 1] * 65535; }
            I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); }
          const ip = new THREE.InterleavedBuffer(P, 4), io = new THREE.InterleavedBuffer(O, 4), inn = new THREE.InterleavedBuffer(NN, 4); c.fp = new THREE.InterleavedBufferAttribute(ip, 3, 0, true); c.o = new THREE.InterleavedBufferAttribute(io, 3, 0, true); c.r = new THREE.InterleavedBufferAttribute(io, 1, 3, true); c.fn = new THREE.InterleavedBufferAttribute(inn, 3, 0, true); c.uv = new THREE.BufferAttribute(UU, 2, true); c.fi = new THREE.BufferAttribute(I, 1); } }
      const c = geoM[p.k], w = new THREE.BufferGeometry();
      if (!c.ok) { // graveto com face dos dois lados: as normais opostas se anularam na média. Refaz com a direção da própria face
        c.ok = 1; const N = c.n.array, F = dA[p.k + '_f'], P = c.p.array, a = v3(), b = v3(), o = v3(), ruim = i => Math.abs(N[i * 3]) + Math.abs(N[i * 3 + 1]) + Math.abs(N[i * 3 + 2]) < 20;
        for (let i = 0; i < F.length; i += 3) if (ruim(F[i]) || ruim(F[i + 1]) || ruim(F[i + 2])) { o.fromArray(P, F[i] * 3); a.fromArray(P, F[i + 1] * 3).sub(o); b.fromArray(P, F[i + 2] * 3).sub(o); a.cross(b); if (a.lengthSq() < 1e-16) continue; a.normalize(); for (let j = 0; j < 3; j++) if (ruim(F[i + j])) a.clone().multiplyScalar(127).round().toArray(N, F[i + j] * 3); }
        for (let i = 0; i < N.length / 3; i++) if (ruim(i)) N[i * 3 + 2] = 127; } w.setAttribute('position', c.p); w.setAttribute('normal', c.n); w.setAttribute('aK', c.k); w.setAttribute('aL', LZ['w' + p.j] || (LZ['w' + p.j] = new THREE.BufferAttribute(luzes(dA[`l${p.j}w`]), 3, true))); w.setIndex(c.i); c.sf = c.sf || new THREE.Sphere().setFromPoints(Array.from({ length: c.p.count / 5 | 0 }, (_, i) => v3().fromBufferAttribute(c.p, i * 5))); w.boundingSphere = c.sf.clone(); w.boundingSphere.radius *= 1.1;
      const mw = new THREE.Mesh(w, madeira); mw.name = 'tronco ' + p.k; mw.matrixAutoUpdate = false; mw.matrix.copy(MJ); grupo.add(mw); if (!REPRESA || /^(lu|bu)/.test(p.k) || MJ.elements[14] > 8) mw.layers.set(1); const g = new THREE.BufferGeometry(); let lz, un = { uF: { value: 1 }, uS: { value: 1 }, uE: { value: 1 }, uTo: { value: v3(...(TOM[p.k] || TOM[p.k.slice(0, 2)])) }, uCo: { value: v3() }, uRo: { value: v3(1, 1, 1) } }, mj = MJ;
      if (pal) { const s = w.attributes.aL.array, n = s.length / 3; lz = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { lz.set(s.subarray(i * 3, i * 3 + 3), i * 4); lz[i * 4 + 3] = 128; } g.setAttribute('position', c.p); g.setAttribute('normal', c.n); un.uF.value = 2; }
      else { if (!LZ[p.j]) { const s = luzes(dA[`l${p.j}f`]), n = p.nf, S = dA[p.k + '_s'], so = new Int32Array(md.n); lz = new Uint8Array(md.n * 16); for (let i = 0, k = 0; i < md.n; i++) so[i] = n === md.n ? i : S[i] ? k++ : -1; for (let i = 0; i < n; i++) { const r = rn(i) * 255, e = so[c.od[i]] * 3; for (let q = 0; q < 4; q++) { const k = (i * 4 + q) * 4; lz[k] = s[e]; lz[k + 1] = s[e + 1]; lz[k + 2] = s[e + 2]; lz[k + 3] = r; } } LZ[p.j] = new THREE.BufferAttribute(lz, 4, true); } g.setAttribute('position', c.fp); g.setAttribute('normal', c.fn); mj = MJ.clone().scale(v3(md.e, md.e, md.e)); un.uE.value = 2 * md.x / md.e; }
      g.setAttribute('aL', pal ? new THREE.BufferAttribute(lz, 4, true) : LZ[p.j]); g.setAttribute('aO', c.o); g.setAttribute('aR', c.r); g.setAttribute('uv', c.uv); g.setIndex(c.fi); g.boundingSphere = pal ? w.boundingSphere : new THREE.Sphere(c.sf.center.clone().divideScalar(md.e), c.sf.radius * 1.12 / md.e);
      const mf = new THREE.Mesh(g, corrige(folha(un))); mf.name = 'folhas ' + p.k; mf.matrixAutoUpdate = false; mf.matrix.copy(mj); mf.renderOrder = 1; mf.layers.mask = mw.layers.mask; grupo.add(mf); const bx = new THREE.Box3(), q3 = v3(); if (pal) bx.setFromBufferAttribute(c.p); else for (let i = 0; i < md.n * 4; i += 16) bx.expandByPoint(q3.fromBufferAttribute(c.fp, i).multiplyScalar(md.e)); bx.getCenter(un.uCo.value).applyMatrix4(MJ); bx.getSize(q3).multiplyScalar(.5 * MJ.getMaxScaleOnAxis()); un.uRo.value.set((q3.x + q3.y) / 2, q3.z, (q3.x + q3.y) / 2); const ct = c.sf.center.clone().applyMatrix4(MJ); plantas.push({ p, mf, mw, un, ct, r: c.sf.radius * MJ.getMaxScaleOnAxis(), n: pal ? 0 : p.nf, tot: md.n, fo: pal ? null : FOLHA[p.k] || FOLHA[p.k.slice(0, 2)], area: pal ? 1 : md.area * md.n });
    }
  }
  const VE = REPRESA ? null : await criarVerde({ renderer, grupo, chao: CC, verde, leve: LEVE }); if (VE) CC.capim.touceiras(VE.touceiras);
  grupo.updateMatrixWorld(true);
  // ---------- pisar, luz e colisão ----------
  const NT = DEQUES.length - 1, ladoT = (i, q, b, e) => { const [a, c, d, f] = DEQUES[i]; return i < NT ? [a + b - e, c - b + e, d - .35, f + e] : [a + b - e, c - b + e, d + b - e, f - b + e]; }, emT = (x, z, b, e) => { for (let i = 0; i <= NT; i++) { const r = ladoT(i, 0, b, e); if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return true; } return false; }; // represa: tábuas em mais de um retângulo; o último é a ponta, os outros emendam nele
  const madeira = (x, z) => emT(x, z, 0, .02);
  const tabua = () => DECK_R, deque = (x, z) => emT(x, z, 0, 0), tabuas = tampo(grupo.children.find(o => o.name === 'pier0'), [-1.4, -8.8, 3.2, 2.3], (x, y, z) => Math.abs(y - tabua(z)) < .06, 5), vao = (x, z) => emT(x, z, 0, 0) && tabuas(x, z) < -8 && terreno(x, z) < .1, piso = (x, z) => { const t = terreno(x, z), h = tabuas(x, z); return h > t ? h : t < .1 && (madeira(x, z) || deque(x, z)) ? tabua(z) : t; }; // chão que se pisa = chão que se vê
  const [mx0, mz0, mp, mnx, mnz] = CC ? [] : dC.cab.m, margem = CC ? dAgua : (x, z) => { const a = clamp((x - mx0) / mp, 0, mnx - 1.001), b = clamp((z - mz0) / mp, 0, mnz - 1.001), i = a | 0, j = b | 0, f = a - i, g = b - j, h = (p, q) => dC.m[q * mnx + p] / 4000; return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
  const [lx0, lz0, lp, lnx, lnz] = dA ? dA.cab.gente : [], luzEm = CC ? CC.luz(ambT.image) : (x, z) => { const a = clamp((x - lx0) / lp, 0, lnx - 1.001), b = clamp((z - lz0) / lp, 0, lnz - 1.001), i = a | 0, j = b | 0, f = a - i, g = b - j, h = (p, q, c) => dA.gente[(q * lnx + p) * 2 + c] / 255, v = c => (h(i, j, c) * (1 - f) + h(i + 1, j, c) * f) * (1 - g) + (h(i, j + 1, c) * (1 - f) + h(i + 1, j + 1, c) * f) * g; return { sol: v(0), ceu: REPRESA ? Math.min(1.25, v(1) * 1.15 + .28) : v(1) }; }; /* lago2: a água clara o pescador por baixo */
  // [x, z, raio, altura do topo]
  const obstaculos = OBST.map(o => o.slice()); if (VE) obstaculos.push(...VE.obstaculos);
  for (const { p, mw } of plantas) if (/^(lu|bu)/.test(p.k)) { const e = mw.matrix.elements; obstaculos.push([e[12], e[14], .55, e[13] + 2.2]); } // moitas
  for (const { p, mw } of plantas) if (!/^(lu|bu)/.test(p.k)) { const e = mw.matrix.elements; obstaculos.push([e[12], e[14], p.k === 'ilha' ? .30 : .34, 8]); } // troncos
  // só para quem anda: galho, estaca e suporte de vara (a câmera não desvia deles). raio negativo = coisa fina, passa rente ao ombro. Tirados do desenho (galho e raiz entre 7 cm e 1,65 m). Os seis últimos: lado do píer na descida da água, alto demais para subir num passo
  const miudos = MIUDOS;
  const nada = [], casa = new Map(), finos = (x, z) => casa.get(Math.floor(x) * 97 + Math.floor(z)) || nada; for (const o of miudos) { const m = Math.max(.1, o[2] + .5); for (let i = Math.floor(o[0] - m); i <= o[0] + m; i++) for (let k = Math.floor(o[1] - m); k <= o[1] + m; k++) { const c = i * 97 + k; if (!casa.has(c)) casa.set(c, []); casa.get(c).push(o); } } // por metro quadrado, para a busca ficar barata
  // Por onde se anda: a margem até "lim" da água ou o tablado do píer (basta um dos dois: sobe-se no píer também pelo lado, onde é degrau) e antes do mato que fecha o fundo.
  // Colisão: empurra para fora de tudo até não sobrar nada; se as folgas não deixam (vão estreito), leva ao ponto livre mais perto. Só mexe em p.
  const limA = r => .22 + r * .5, fim = REPRESA ? (x, z, e) => x < AREA[0] - e || x > AREA[1] + e || z > AREA[2] + e : (x, z, e) => mato(x, z) > e, noTab = (x, z, b, e = 0) => emT(x, z, b, e);
  /** 0 = cabe; 1 = tem coisa no caminho; 2 = água, beirada do píer ou fim do terreno (lim: distância da linha da água; quem tira o peixe chega em 0) */
  const vazio = (x, z, raio = .3, e = .004, lim = limA(raio)) => { for (const L of [obstaculos, finos(x, z)]) for (let i = 0; i < L.length; i++) { const o = L[i], dx = x - o[0], dz = z - o[1], m = o[2] + raio - e; if (m > 0 && dx * dx + dz * dz < m * m) return 1; } if (fim(x, z, e)) return 2; return margem(x, z) >= lim - e || noTab(x, z, Math.min(raio, .22), e) ? 0 : 2; };
  const pertoT = (x, z, b) => { let m = null, d = 1e9; for (let i = 0; i <= NT; i++) { const r = ladoT(i, 0, b, 0), a = clamp(x, r[0], r[1]), c = clamp(z, r[2], r[3]), e = Math.hypot(a - x, c - z); if (e < d) { d = e; m = [a, c]; } } return m; }; // represa: ponto do tablado mais perto
  const colide = (p, raio = .25, lim = limA(raio)) => {
    const rb = Math.min(raio, .22), x0 = p.x, z0 = p.z;
    for (let v = 0; v < 14; v++) { let mx = 0;
      for (const L of [obstaculos, finos(p.x, p.z)]) for (let i = 0; i < L.length; i++) { const o = L[i], dx = p.x - o[0], dz = p.z - o[1], m = o[2] + raio, d2 = dx * dx + dz * dz; if (m > 0 && d2 < m * m) { const d = Math.sqrt(d2); if (d < 1e-4) { p.z += m; mx = m; continue; } const k = (m - d) / d; p.x += dx * k; p.z += dz * k; if (m - d > mx) mx = m - d; } }
      if (REPRESA) { const X = clamp(p.x, AREA[0], AREA[1]), Z = Math.min(p.z, AREA[2]); mx = Math.max(mx, Math.hypot(X - p.x, Z - p.z)); p.x = X; p.z = Z; } else { const m = mato(p.x, p.z); if (m > 0) { const e = .4, gx = mato(p.x + e, p.z) - mato(p.x - e, p.z), gz = mato(p.x, p.z + e) - mato(p.x, p.z - e), q = Math.hypot(gx, gz) || 1, d = Math.min(m, 1.5) + 1e-4; p.x -= gx / q * d; p.z -= gz / q * d; mx = Math.max(mx, d); } } // cabana: o mato fechado segura, sem cerca
      const m = margem(p.x, p.z); if (m < lim && !noTab(p.x, p.z, rb, 1e-6)) { const [qx, qz] = pertoT(p.x, p.z, rb), dt = Math.hypot(qx - p.x, qz - p.z); // volta para o lado que estiver mais perto
        if (dt < lim - m) { p.x = qx; p.z = qz; mx = Math.max(mx, dt); } else { const e = .2, gx = margem(p.x + e, p.z) - margem(p.x - e, p.z), gz = margem(p.x, p.z + e) - margem(p.x, p.z - e), q = Math.hypot(gx, gz) || 1; p.x += gx / q * (lim - m); p.z += gz / q * (lim - m); mx = Math.max(mx, lim - m); } }
      if (mx < 1e-3) return p; }
    if (vazio(p.x, p.z, raio, .004, lim)) for (let r = .05; r < 1.6; r += .05) for (let k = 0, n = 8 + r * 24 | 0; k < n; k++) { const a = k / n * 6.2832, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r; if (!vazio(x, z, raio, .004, lim)) { p.x = x; p.z = z; return p; } }
    return p;
  };
  // folhas e moitas demais longe não aparecem: desenha menos, um pouco maiores. Decidido por câmera, na hora de desenhar (o reflexo usa menos).
  const cp = v3(), api = { grupo, piso, madeira, luzEm, colide, vazio, vao, naTabua: p => { [p.x, p.z] = pertoT(p.x, p.z, .09); return p; }, obstaculos, terreno, margem, qualidade: 1, memoriaMB: mem / 1048576, atualizar() {} }, qual = c => { cp.setFromMatrixPosition(c.matrixWorld); return cp.y < 0 ? api.qualidade * .22 : api.qualidade; };
  for (const { m, g, n, cx, cz } of pedacos) m.onBeforeRender = (r, s, c) => { if (grupo.userData.capimCheio) { g.instanceCount = n; g.setDrawRange(0, 18); return; } /* sombra do sol baixo: todos os tufos */ const q = qual(c); if (cp.y < 0 && dAgua(cx, cz) > 3.2) { g.instanceCount = 0; return; } /* natureza: nem o capim */ const d = Math.max(0, Math.hypot(cp.x - cx, cp.z - cz) - 2.83), f = clamp(3.8 / (d + .8), .1, 1); g.instanceCount = Math.max(1, Math.ceil(n * f * q)); if (d < .5 && q > .5) g.setDrawRange(18, 36); else g.setDrawRange(0, 18); };
  // galhos finos: só no quadro principal e de perto
  for (const a of plantas) if (a.n) a.mw.onBeforeRender = (r, s, c) => { const q = qual(c), m = dA.cab.mod[a.p.k], tudo = a.mw.geometry.index.count; a.mw.geometry.setDrawRange(0, m.tr && (q < .5 * api.qualidade || a.ct.distanceTo(cp) > (REPRESA ? 24 : 9)) ? m.tr * 3 : tudo); };
  for (const a of plantas) if (a.n) a.mf.onBeforeRender = (r, s, c) => { const q = qual(c), d = Math.max(1, a.ct.distanceTo(cp) - a.r * .55), to = a.area * a.fo[1], S = a.fo[0] * Math.sqrt((REPRESA ? clamp(d / 6.5, 1, 2.4) : clamp(d / 5.6, 1.05, 2.75)) / Math.min(1, q * 1.6)), nd = Math.min(a.n, to * Math.min(1, api.qualidade) / (S * S)); a.un.uF.value = nd / a.tot * (nd >= a.n ? 1.17 : 1); a.un.uS.value = Math.min(3.4, Math.max(S, Math.sqrt(to / nd))); a.mf.geometry.setDrawRange(0, Math.ceil(nd) * 6); a.mf.material.uniformsNeedUpdate = true; };
  // natureza: a esfera em volta da árvore grande pega a câmera mesmo quando a copa está toda atrás dela. Aqui a copa vira blocos de 1,5 m; sem bloco nenhum na tela, folha e tronco não são desenhados.
  { const fr = new THREE.Frustum(), m4 = new THREE.Matrix4(), es = new THREE.Sphere(new THREE.Vector3(), 1.95), q3 = v3();
    for (const a of plantas) if (a.n) { const lj = REPRESA ? 1e9 : a.r + (/^(lu|bu)/.test(a.p.k) ? 21 : 44); const c0 = geoM[a.p.k], M0 = a.mw.matrix, esc = M0.getMaxScaleOnAxis(); if (!REPRESA && c0.cel) { a.cs = c0.cel.map(c => { q3.set(...c).applyMatrix4(M0); return [q3.x, q3.y, q3.z]; }); } const cel = new Map(); if (!a.cs) for (const [o, pas] of [[a.mf, 8], [a.mw, 5]]) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i += pas) { q3.fromBufferAttribute(P, i).applyMatrix4(o.matrix); const c = [q3.x, q3.y, q3.z].map(v => Math.floor(v / 1.5)), k = c.join(); if (!cel.has(k)) cel.set(k, c.map(v => (v + .5) * 1.5)); } }
      if (!REPRESA && !c0.cel) { const MI = M0.clone().invert(); c0.cel = [...cel.values()].map(c => { q3.set(...c).applyMatrix4(MI); return [q3.x, q3.y, q3.z]; }); } const cs = a.cs || [...cel.values()], some = c => { if (!c.isPerspectiveCamera) return false; if (a.ct.distanceTo(cp.setFromMatrixPosition(c.matrixWorld)) > lj) return true; fr.setFromProjectionMatrix(m4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); for (const [x, y, z] of cs) { es.center.set(x, y, z); if (fr.intersectsSphere(es)) return false; } return true; };
      for (const o of [a.mf, a.mw]) { const antes = o.onBeforeRender; o.onBeforeRender = (r, sc, c) => { if (some(c)) o.geometry.setDrawRange(0, 0); else antes(r, sc, c); }; } } }
  if (CC) for (const a of plantas) if (!a.n) for (const o of [a.mf, a.mw]) { const tudo = o.geometry.index.count; o.onBeforeRender = (r, s, c) => { o.geometry.setDrawRange(0, c.isPerspectiveCamera && a.ct.distanceTo(cp.setFromMatrixPosition(c.matrixWorld)) > a.r + 48 ? 0 : tudo); }; } // palmeira de longe: não desenha
  if (CC) { CC.api = api; api.antes = c => { CC.antes(c); VE.antes(c, c.matrixWorld.elements[13] < 0, api.qualidade); }; api.verde = VE; api.mato = mato; api.chao = CC; }
  api.texturas = { gra1, gra2, ter1, ter2, lama, nTer, poles, planks }; // lago2: o mesmo chão continua nas margens
  api.luzChao = { tSol: U.tSol, tAmb: U.tAmb, tSolP: U.tSolP }; api.casca = casca; api.trapiche = TR; // estrutura, cerca
  return api;
}
export { abre }; // estrutura
