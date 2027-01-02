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
import { malhasDe, materialDe } from './barcomalha.js';
import { criaAcessorios, ler, CAMISA, CALCA, BOTA, GALOCHA, TOM, MANGA, ESTAMPA } from './acessorios.js';
import { manguito } from './manguito.js';
import { sombraLeve, pequeno } from './sombraleve.js';
import * as THREE from './three.module.js';
import { fx, clamp, damp, lerp, G } from './glob.js';
import { bin } from './pacote.js';
import { carregarPessoa } from './gente.js';
import * as PROP from './proporcao.js'; // perna e tronco na medida de gente
import { carne } from './carne2.js';
import { maos5 } from './maos5.js'; // mãos e braços novos (gente/maos5/): só com o corpo novo
import { corpoVivo } from './corpovivo.js';
import { criaCabeca } from './cabecanova.js';
import { materialPele, sombraPerto } from './pele_mat.js';
import { criaFios } from './fios.js';
import { criaOlhos } from './olhos.js';
/* CORPO5: corpo por baixo, roupa simulada e braços novos (gente/corpo5/). UM SÓ BOTÃO DE VOLTA: trocar o true por false aqui, ou abrir com #corpo=anterior */
const CORPO5 = true && !/[#&]corpo=anterior/.test(location.hash), B5 = CORPO5 ? 'gente/corpo5/' : 'gente/novo/', DO5 = /^(roupa|roupa_rel|dobra_a|dobra_b|peito|peito_rel|braco|braco_rel|perna|perna_rel|manga|manga_rel|camuflado|calca_foto|camisa_foto)$/;
const V3 = THREE.Vector3, B = 'gente/novo/', FUNDO = 29; // FUNDO (a 5 é da mata e dos guarda-sóis): camada das malhas que entram na sombra com o material de profundidade delas
const tl = new THREE.TextureLoader(), img = (u, cor, an = 8) => tl.loadAsync((CORPO5 && /^braco/.test(u) ? 'gente/maos5/' : DO5.test(u) ? B5 : B) + u + '.webp').then(t => { if (CORPO5 && u === 'roupa_rel') t.format = THREE.RGFormat; /* relevo em dois canais; o brilho vai no alfa da cor */ if (cor) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; return t; });
const suave = u => { u = clamp(u); return u * u * u * (u * (6 * u - 15) + 10); };

/* ---------- roupa: malha e tecido ---------- */
async function malhaRoupa() {
  const ab = await bin(B5 + 'roupa.json'), t = new DataView(ab).getUint32(0, true), p = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, t))).partes[0], o = 4 + t, n = p.n, g = new THREE.BufferGeometry(), A = THREE.BufferAttribute;
  const q = new Uint16Array(ab, o + p.pos, n * 4), f = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = q[i * 4 + k] / 65535 * p.esc + p.min[k];
  const i8 = k => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(ab, o + p[k], n * 4), 4), 3, 0, true), i16 = k => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int16Array(ab, o + p[k], n * 4), 4), 4, 0, true);
  g.setAttribute('position', new A(f, 3)); g.setAttribute('normal', i8('nor')); g.setAttribute('uv', new A(new Uint16Array(ab, o + p.uv, n * 2), 2, true)); g.setAttribute('skinIndex', new A(new Uint8Array(ab, o + p.oi, n * 4), 4)); g.setAttribute('skinWeight', new A(new Uint8Array(ab, o + p.op, n * 4), 4, true));
  const nP = (p.peito || 0) * 3, nR = p.t * 3 - nP; // duas listas de triângulos seguidas no mesmo índice: cheia e da sombra; cada peça ocupa um trecho de cada lista
  const listas = [new Uint16Array(ab, o + p.ind, nR), new Uint16Array(ab, o + p.ind1, p.t1 * 3)]; { /* fecha os furinhos da malha embaixo do braço (bordas soltas de 3 a 9 pontos) */ const F=[914,2148,920,914,920,915,164,163,905,164,905,914,176,2606,2763,176,2763,2319,176,2319,2318,177,176,178,185,205,202,11036,2044,10897,2265,1294,11036,2265,11036,11035,2265,11035,11034,628,2035,2034,628,2034,2449,627,626,628,923,2597,2599,923,2599,2598,921,2602,2604,923,922,2601,923,2601,921,924,925,2498,984,983,985,1273,1272,1731,1287,10894,10895,1287,10895,10923,1287,10923,1288,1294,2632,2631,1293,10896,10897,1293,10897,1294,1515,1514,1516,1731,1732,2026,1731,2026,2747,168,1866,154,2044,1297,2575,1866,919,2760,1866,2760,1518,1866,1518,925,2148,2147,1513,2492,2134,1851,2494,2493,2495,2606,2605,2607]; let r=0; for (const q of p.pecas) { r+=q[1]*3; if (q[0]==='camisa_l') { const L=listas[0], N=new Uint16Array(L.length+F.length); N.set(L.subarray(0,r)); N.set(F,r); N.set(L.subarray(r),r+F.length); listas[0]=N; q[1]+=F.length/3; break; } } }
  const fora = new Set(['bermuda', 'camisa_l', 'gola_vl', 'gola_z', 'gola_c', 'tampa', 'ziper_f', 'ziper_d', 'calca_g', 'galocha']), todo = new A(new Uint16Array(listas[0].length + p.t1 * 3), 1); g.setIndex(todo);
  const monta = () => { let w = 0; g.userData.nivel = listas.map((L, k) => { const de = w; let r = 0; for (const q of p.pecas) { const n = q[1 + k] * 3; if (!fora.has(q[0])) { todo.array.set(L.subarray(r, r + n), w); w += n; } r += n; } return [de, w - de]; }); todo.needsUpdate = true; g.setDrawRange(...g.userData.nivel[0]); }; monta();
  { const c = new Uint8Array(n * 2), L = listas[0]; let r = 0; for (const q of p.pecas) { const m = q[1] * 3, k = /^(calca(_.)?|bermuda)$/.test(q[0]) ? 1 : 0, v = q[0] === 'cinto' ? 0 : q[0] === 'ziper_f' ? 205 : q[0] === 'ziper_d' ? 217 : q[0] === 'botas' ? 128 : q[0] === 'galocha' ? 153 : /^gola_[zc]$/.test(q[0]) ? 230 : /^gola_v/.test(q[0]) ? 244 : 255; if (v) for (let i = r; i < r + m; i++) c[L[i] * 2 + k] = v; r += m; } g.setAttribute('aPec', new A(c, 2, true)); } // de que peça é cada ponto: é por aqui que a cor sabe o que tingir
  g.boundingSphere = new THREE.Sphere(new V3(0, 1, 0), 2.2);
  const dob = p.f0 === undefined ? null : new Uint8Array(ab, o + p.dob, n * 2); if (dob) for (let k = 0; k < 4; k++) g.setAttribute('aF' + k, i16('f' + k)); // as quatro formas de cada dobra (axila, cotovelo, quadril, joelho); na camisa saíram de pano simulado em cima do corpo, e o quarto número inclina a normal
  // a pele do peito usa os mesmos pontos, com outra lista de triângulos e o material de pele
  const peito = () => { if (!nP) return null; const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); { const I = new Uint16Array(ab, o + p.ind + nR * 2, nP), fica = [], coberto = i => !CORPO5 && Math.abs(f[i * 3]) > (f[i * 3 + 1] < 1.46 ? .112 : .118); for (let i = 0; i < nP; i += 3) if (!(coberto(I[i]) && coberto(I[i + 1]) && coberto(I[i + 2]))) fica.push(I[i], I[i + 1], I[i + 2]); q.setIndex(new A(new Uint16Array(fica), 1)); } q.boundingSphere = g.boundingSphere; return q; };
  return { g, dob, peito, nomes: p.pecas.map(q => q[0]), mostra: (nome, sim) => { fora[sim ? 'delete' : 'add'](nome); monta(); } };
}
/* dobra que nasce com a junta: dois relevos tirados de pano simulado (dobra_a = cotovelo, joelho, quadril e tronco curvado; dobra_b = braço erguido) entram pela flexão de cada junta. uDob: cotovelo L, R, joelho L, R; uDoq: quadril L, R, curva, -; uDor: braço erguido L, R; uBal: atraso da sobra de pano em cima do cinto */
const DOBRA = { uDob: { value: new THREE.Vector4() }, uDoq: { value: new THREE.Vector4() }, uDor: { value: new THREE.Vector2() }, uBal: { value: new V3() } };
/* tecido camuflado: só baixa quando alguém veste */
const tCam = { value: null }; { const c = new Uint8Array([88, 90, 68, 255]), t0 = new THREE.DataTexture(c, 1, 1); t0.colorSpace = THREE.SRGBColorSpace; t0.needsUpdate = true; tCam.value = t0; } let pedeC = 0;
/* calça: dobra, costura e bolso vindos de foto de pano, desenrolados em volta de cada perna (oficina: cam/assa.py). Cinza: a cor é a do menu */
const tCal = { value: null }, uCal = { value: 0 }, tCms = { value: null }, uCms = { value: 0 }; { const t0 = new THREE.DataTexture(new Uint8Array([158, 158, 158, 255]), 1, 1); t0.needsUpdate = true; tCal.value = tCms.value = t0; } let pedeCal = null;
const querCalca = () => pedeCal ||= img('calca_foto').then(t => { t.needsUpdate = true; tCal.value = t; uCal.value = 1; }).catch(() => { pedeCal = null; });
let pedeCms = null; const querCamisa = () => pedeCms ||= img('camisa_foto').then(t => { t.needsUpdate = true; tCms.value = t; uCms.value = 1; }).catch(() => { pedeCms = null; });
const querCamuflado = () => { if (pedeC) return; pedeC = 1; img('camuflado', 1).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; tCam.value = t; }).catch(() => { pedeC = 0; }); };
const novaTinge = () => ({ tCam, tCal, uCal, tCms, uCms, uEst: { value: 0 }, uLiso: { value: 0 } /* sem botão e sem bolso */, uBar: { value: 0 } /* bermuda: costura da barra */, uCorCam: { value: new THREE.Vector4() }, uCorCal: { value: new THREE.Vector4() }, uCorBot: { value: new THREE.Vector4() } }), /* cada pescador tem as suas cores */ tinge = (q, TI) => { querCalca(); querCamisa(); if (q.estampa === 'camuflada') querCamuflado(); TI.uLiso.value = ['uv', 'escama', 'dourado', 'tucunare', 'camiseta'].includes(q.estampa) ? 1 : 0; TI.uEst.value = Math.max(0, ['lisa', 'xadrez', 'recorte', 'camuflada', 'escama', 'dourado', 'tucunare'].indexOf(q.estampa)); for (const [u, L, v] of [['uCorCam', CAMISA, q.camisa], ['uCorCal', CALCA, q.calca], ['uCorBot', BOTA, q.bota]]) { const i = L.findIndex(c => c[0] === v), c = new THREE.Color(L[Math.max(0, i)][2]); TI[u].value.set(c.r, c.g, c.b, i > 0 ? 1 : 0); } if (q.botaMod === 'borracha') { const c = new THREE.Color((GALOCHA.find(c => c[0] === q.galocha) || GALOCHA[0])[2]); TI.uCorBot.value.set(c.r, c.g, c.b, 1); } };
const tecido = (cor, rel, uRm, trama, da, db, ps) => fx(new THREE.MeshStandardMaterial({ map: cor, roughness: 1, metalness: 0, side: THREE.DoubleSide }), s => { s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{float b=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);reflectedLight.indirectDiffuse*=(1.45+1.05*b*b*b)*(1.-.62*gAv);reflectedLight.indirectSpecular*=1.-.95*gAv;reflectedLight.directSpecular*=1.-.95*gAv;}'); Object.assign(s.uniforms, { tRel: { value: rel }, tTra: { value: trama }, tAma: { value: trama.amasso }, uAma: { value: 1 }, uRm });
  if (da && db) { const v = q => `vec3(${q.toArray().map(x => x.toFixed(5))})`, J = k => ps.J[ps.i[k]], E = ps.medida ? ps.medida.s : 1, e = x => (x * E).toFixed(4), h = y => e(CORPO5 ? y + PROP.sobe(y) : y); /* h = altura no corpo com a perna nova */ Object.assign(s.uniforms, DOBRA, { tDoA: { value: da }, tDoB: { value: db } });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
#define BRA_L ${v(J('bracoL'))}
#define BRA_R ${v(J('bracoR'))}
#define DIR_L ${v(ps.dir.bracoL)}
#define DIR_R ${v(ps.dir.bracoR)}
#define CORTE ${h(.985)}
#define RAIO ${e(.125)}
#define CORTE_BAR ${h(.553)}`);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uDob,uDoq;uniform vec2 uDor;uniform vec3 uBal;varying vec2 vDob;varying vec3 vP0,vN0;').replace('#include <begin_vertex>', `#include <begin_vertex>
vP0=position;vN0=normal;{bool l=position.x>0.;if(position.y<${h(.985)})vDob=vec2(mix(l?uDob.z:uDob.w,l?uDoq.x:uDoq.y,smoothstep(${h(.62)},${h(.78)},position.y)),0.);
else{vec3 d=l?${v(ps.dir.bracoL)}:${v(ps.dir.bracoR)},r=position-(l?${v(J('bracoL'))}:${v(J('bracoR'))});float u=dot(r,d);vDob=vec2(mix(uDoq.z,l?uDob.x:uDob.y,smoothstep(${(ps.lbL * .25).toFixed(4)},${(ps.lbL * .55).toFixed(4)},u)*smoothstep(${e(.14)},${e(.105)},length(r-d*u))),mix(max(uDor.x,uDor.y),l?uDor.x:uDor.y,smoothstep(0.,${e(.08)},abs(position.x))));
transformed+=uBal*(smoothstep(${h(1.0)},${h(1.05)},position.y)*smoothstep(${h(1.22)},${h(1.09)},position.y)*smoothstep(${e(.27)},${e(.22)},abs(position.x)));}}`); }
  Object.assign(s.uniforms, ps.TI); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPec;varying vec2 vPec;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPec=aPec;').replace('#include <project_vertex>', '#include <project_vertex>\n{/* cintura: calça e passante ficam 4 cm atrás na fila de profundidade; a camisa é solta e nada fura a barra */float ci=(1.-aPec.x)*smoothstep(.86,.91,position.y)*step(position.y,1.3);if(ci>0.){vec4 qz=projectionMatrix*vec4(mvPosition.xyz+normalize(mvPosition.xyz)*.04*ci,1.);gl_Position.z=qz.z/qz.w*gl_Position.w;}}');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', (da && db ? '#define COM_DOBRA\n' : '') + '#include <common>\n#ifdef COM_DOBRA\nuniform sampler2D tDoA,tDoB;varying vec2 vDob;varying vec3 vP0,vN0;\n#endif\nuniform sampler2D tRel,tTra,tAma;\n#ifdef COM_DOBRA\nuniform sampler2D tCam,tCal,tCms;uniform float uCal,uCms,uLiso;\n#endif\nuniform float uAma;varying vec2 vPec;uniform float uEst,uBar;uniform vec4 uCorCam,uCorCal,uCorBot;uniform float uRm;uniform vec2 uAlagado;vec3 gR,gTr,gCal;vec2 gUv;float gMo,gAv=0.;')
    // molhado: primeiro os ombros, depois o resto; no peixe gigante, até onde ele entrou na água (mesma regra da roupa de antes)
    .replace('#include <map_fragment>', `#include <map_fragment>
{float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(diffuseColor.rgb,uCorCam.rgb*l/.151,uCorCam.w*step(.75,vPec.x));diffuseColor.rgb=mix(diffuseColor.rgb,uCorBot.rgb*l/.075,uCorBot.w*step(.25,vPec.x)*step(vPec.x,.75));diffuseColor.rgb=mix(diffuseColor.rgb,uCorCal.rgb*l/.213,uCorCal.w*step(.5,vPec.y));}
gUv=vMapUv;gCal=vec3(0.);
#ifdef COM_DOBRA
float gDc=1.;
if(vPec.x>.975&&uCms>.5){vec3 r=vP0-(vP0.x>0.?BRA_L:BRA_R),d=vP0.x>0.?DIR_L:DIR_R;float u=dot(r,d),s=vP0.x<0.?-1.:1.;bool m=vP0.y>1.0&&abs(vP0.x)>.197;vec2 v,dx,dy;float ua,ub,al;
if(m){float w=clamp(u,.03,.5467),c1=((-1.285546*w+.942655)*w-.147448)*w-.011996,c2=((-.402828*w+1.001446)*w-.295528)*w+.017284,e=(-d.y*r.x*s+abs(d.x)*r.y)-c1,z=r.z-u*d.z-c2,t=atan(e,z)/6.2831853;ua=fract(t+.25);ub=fract(t+.75);al=(u+.06)/.60677;}
else{float t=atan(vP0.x,vP0.z)/6.2831853;ua=fract(t+.5);ub=fract(t);al=(vP0.y-.84)/.76;}
float g=dFdx(al),h0=dFdy(al),fl=max(abs(g),abs(h0));if(fl>.05){g=0.;h0=0.;}dx=vec2(dFdx(ua),g);dy=vec2(dFdy(ua),h0);float bx=dFdx(ub),by=dFdy(ub);if(abs(bx)<abs(dx.x))dx.x=bx;if(abs(by)<abs(dy.x))dy.x=by;dx.x=clamp(dx.x,-.05,.05);dy.x=clamp(dy.x,-.05,.05);
float la=m?.21875:.5625,or=m?(s>0.?.5625:.78125):0.;v=vec2(or+clamp(ua,.002,.998)*la,al);dx.x*=la;dy.x*=la;
float e=max(1.5,max(length(dx*vec2(2.,1.)),length(dy*vec2(2.,1.)))*900.),ps=uLiso,h,hu,hv;vec2 t0=textureGrad(tCms,v,dx,dy).rg,t1=textureGrad(tCms,v+vec2(e/2048.,0.),dx,dy).rg,t2=textureGrad(tCms,v+vec2(0.,e/1024.),dx,dy).rg;h=mix(t0.r,t0.g,ps);hu=mix(t1.r,t1.g,ps);hv=mix(t2.r,t2.g,ps);
gCal=vec3(h-hu,hv-h,1.)*vec3(1.45,1.45,1.)/sqrt(e);gCal.z=1.;gDc=pow(h*h*2.6,1.15);gUv=v;diffuseColor.rgb=uCorCam.w>.5?uCorCam.rgb:vec3(.205,.235,.174);}
if(vPec.y>.5&&uCal>.5){float y=vP0.y,s=vP0.x<0.?-1.:1.,cx=((-.035868*y-.0075645)*y+.0011254)*y+.121017,cz=(((-.690891*y+1.490444)*y-1.240335)*y+.552578)*y-.109139,t=atan((vP0.x*s-cx),vP0.z-cz)/6.2831853,ua=fract(t+.25),ub=fract(t+.75);
vec2 v=vec2(s>0.?ua:ua+1.,(y-.05)/1.05)*vec2(.5,1.),dx=vec2(dFdx(ua),dFdx(y)/1.05),dy=vec2(dFdy(ua),dFdy(y)/1.05);float bx=dFdx(ub),by=dFdy(ub);if(abs(bx)<abs(dx.x))dx.x=bx;if(abs(by)<abs(dy.x))dy.x=by;dx.x*=.5;dy.x*=.5;v.x=clamp(v.x,s>0.?.001:.501,s>0.?.499:.999);
float e=max(1.5,max(length(dx),length(dy))*900.);float h=textureGrad(tCal,v,dx,dy).r,hu=textureGrad(tCal,v+vec2(e/1536.,0.),dx,dy).r,hv=textureGrad(tCal,v+vec2(0.,e/1024.),dx,dy).r;
gCal=vec3(h-hu,hv-h,1.)*vec3(1.9,1.9,1.)/sqrt(e);gCal.z=1.;h=h*h*2.6;diffuseColor.rgb=mix(vec3(.376,.254,.138),uCorCal.rgb,uCorCal.w)*pow(h,.92);gUv=v;}
else if(vPec.y>.5&&vP0.y<.985){ /* calça de trabalho: recorte da coxa e do joelho com pesponto duplo, joelho reforçado um tom abaixo e braguilha */
float y=vP0.y,fr=smoothstep(-.02,.05,vP0.z),ss=0.,pp=0.;vec3 hs=vec3(.735,.600,.425)+vec3(.020,-.012,.010)*sin(vP0.z*22.+.6);for(int i=0;i<3;i++){float a=y-(i==0?hs.x:i==1?hs.y:hs.z),w=fwidth(a)*.7+.0003;ss=max(ss,1.-smoothstep(.0006,.0006+w,abs(a)));pp=max(pp,max(1.-smoothstep(.0004,.0004+w,abs(a-.005)),1.-smoothstep(.0004,.0004+w,abs(a-.010))));pp=max(pp,.55*smoothstep(-.012,0.,a)*step(a,0.));}
diffuseColor.rgb*=(1.-.46*ss)*(1.-.20*pp)*(1.-.09*smoothstep(hs.z,hs.z+.002,y)*step(y,hs.y)*fr);
float bw=fwidth(vP0.x)*.7+.0003;if(vP0.z>.05&&y>.845)diffuseColor.rgb*=1.-.30*(1.-smoothstep(.0005,.0005+bw,abs(vP0.x-.030+.026*smoothstep(.885,.848,y))));}
if(uBar>.5&&vPec.y>.5){float a=vP0.y-CORTE_BAR,w=fwidth(a)*.7+.0003;diffuseColor.rgb*=(1.-.34*(1.-smoothstep(.0004,.0004+w,abs(a-.022))))*(1.-.30*smoothstep(.003,.0,a));}
if(abs(vPec.x-.804)<.012||abs(vPec.x-.851)<.012){ /* zíper: beirada do pano, fita estreita um tom abaixo e dentes miúdos; puxador de metal */
float x=abs(vP0.x),w=fwidth(x)*.7+.0002,wy=fwidth(vP0.y),d=dot(uCorCam.rgb,vec3(.3333)),pu=step(.84,vPec.x);vec3 pn=mix(vec3(.151),uCorCam.rgb,uCorCam.w),fi=pn*.42,de=mix(vec3(.34,.35,.35),pn*.62,.35);if(uCorCam.w<.5)pn=vec3(.178,.198,.158),fi=pn*.42,de=mix(vec3(.34),pn*.62,.35);
float li=1.-smoothstep(wy*.35,wy*1.1,.0016),t=abs(fract(vP0.y/.0032)-.5)*2.,den=mix(smoothstep(.25,.55,t),.55,smoothstep(.0008,.0026,wy));vec3 z=pn*.96;z*=1.-.42*(1.-smoothstep(.0004,.0004+w,abs(x-.0038)));z=mix(fi,z,smoothstep(.0034-w,.0034+w,x));z=mix(z,mix(fi*.6,de,den),1.-smoothstep(.0016-w,.0016+w,x));diffuseColor.rgb=mix(z,vec3(.30,.31,.32),pu);}
else if(uEst>.5&&vPec.x>.75){vec3 r=vP0-(vP0.x>0.?BRA_L:BRA_R),d=vP0.x>0.?DIR_L:DIR_R;float u=dot(r,d);bool m=vP0.y>CORTE&&u>0.&&length(r-d*u)<RAIO;vec2 q=m?vec2(atan(r.z,dot(r,vec3(d.y,-d.x,0.)))*.056,u):vec2(vP0.x*mix(1.,1.25,smoothstep(.05,.2,abs(vP0.x))),vP0.y);vec3 b=diffuseColor.rgb;
if(uEst<3.5&&!m){ /* gola e carcela: o desenho apagava a costura e a gola parecia rasgada. Folha da gola cortada no viés, beirada, pesponto e sombra no peito */
float x=abs(vP0.x),y=vP0.y,fo=y<1.463?mix(.070,.087,(y-1.420)/.043):mix(.087,.096,clamp((y-1.463)/.067,0.,1.)),d1=dot(vec2(x-.070,y-1.420),vec2(.841,.541)),d2=fo-x,dc=vP0.z>-.02?min(d1,d2):y-1.500,w=fwidth(dc)*.7+.0003;
float ng=smoothstep(-w,w,dc);if(ng>.5&&uEst<1.5)q=vec2(x*.77-y*.64,x*.64+y*.77)+vec2(.011,.004);
b*=1.-.50*(1.-smoothstep(.0005,.0005+w,abs(dc)));b*=1.-.20*(1.-smoothstep(.0004,.0004+w,abs(dc-.006)));b*=mix(1.-.42*smoothstep(-.013,0.,dc)*step(0.,vP0.z),1.05,ng);
if(vP0.z>.03&&y<1.425){float c=abs(vP0.x-.004)-.0145,wc=fwidth(c)*.7+.0003;b*=1.-.38*(1.-smoothstep(.0005,.0005+wc,abs(c)));b*=1.-.16*(1.-smoothstep(.0004,.0004+wc,abs(c+.004)));b*=1.-.16*smoothstep(.006,0.,c)*step(0.,c);}}
if(uEst<1.5){vec2 w=fwidth(q)*1.2+.0004,f=abs(fract(q/.052)-.5)*.052,g=abs(fract(q/.052+.5)-.5)*.052,l=1.-smoothstep(vec2(.0085)-w,vec2(.0085)+w,f),n=1.-smoothstep(vec2(.0011)-w,vec2(.0011)+w,g);b*=1.-.46*l.x;b*=1.-.46*l.y;b=mix(b,vec3(dot(b,vec3(.33)))*1.9+.03,.55*max(n.x,n.y));b*=1.10;}
else if(uEst<2.5){float k=m?1.:smoothstep(1.375,1.378,vP0.y-.10*abs(vP0.x)),e=m?0.:1.-smoothstep(.0008,.0018,abs(vP0.y-.10*abs(vP0.x)-1.3745));b=mix(b,b*vec3(.36,.38,.42),k)*(1.-.35*e);}
else if(uEst>3.5){ /* camisa de pesca: pele de peixe subindo da barra e do punho, a cor escolhida fica no peito e no ombro. Os claros e escuros do pano continuam os da foto */
float lz=clamp(dot(b,vec3(.33))/max(.03,dot(uCorCam.rgb,vec3(.33))),.35,1.6);vec2 o=vec2(sin(q.y*19.+1.3)+.5*sin(q.y*43.),sin(q.x*23.)+.5*sin(q.x*51.+2.));
float ax=abs(vP0.x),gt=1.-smoothstep(1.17,1.40,vP0.y+.020*o.y-.16*ax),g=m?max(smoothstep(.05,.22,u+.018*o.y),gt*(1.-smoothstep(.02,.12,u))):gt;
vec2 t=q/vec2(.0150,.0115),h;float best=9.,bor=0.,id=0.;for(int i=0;i<2;i++){float l=floor(t.y)+float(i);h=vec2(fract(t.x+.5*mod(l,2.))-.5,(t.y-l)*.72);float d=length(h);if(i==0){if(d<.60){best=d;id=l;bor=1.;}}else if(bor<.5){best=d;id=l;}}
float w=max(fwidth(t.x),fwidth(t.y)),per=1.-smoothstep(.35,.9,w),ar=smoothstep(.43-w,.60,best)*per,br=(1.-smoothstep(.0,.42,best))*per;
vec3 c;if(uEst<4.5){c=b*(1.-.55*ar)+b*.45*br;}
else if(uEst<5.5){ /* dourado: ouro velho, um risco escuro no meio de cada escama e a cauda avermelhada na barra */
float q1=.5+.5*o.x/1.5;c=mix(vec3(.40,.235,.045),vec3(.56,.37,.115),q1)*lz;c*=1.-.50*ar;c*=1.+.35*br;c=mix(c,c*vec3(.18,.15,.14),(1.-smoothstep(.05,.11,abs(h.y-.20)))*(1.-smoothstep(.20,.42,abs(h.x)))*per*.8);float r=m?smoothstep(.34,.52,u):1.-smoothstep(.97,1.10,vP0.y+.010*o.y);c=mix(c,c*vec3(1.05,.48,.30),r*.8);}
else{ /* tucunaré: verde-oliva no lombo, amarelo no flanco, e as barras escuras que nascem do lado e somem antes do meio */
float q1=.5+.5*o.x/1.5,lado=m?1.:smoothstep(.035,.17,ax);c=mix(vec3(.30,.285,.060),vec3(.145,.185,.060),clamp(q1*.6+.5*smoothstep(1.16,1.36,vP0.y),0.,1.))*lz;c*=1.-.48*ar;c*=1.+.35*br;float y=(m?u*.85+.02:1.40-vP0.y-.16*ax)+.005*o.y,z=abs(fract(y/.105)-.5)*.105,wb=.019*lado;c=mix(c,c*vec3(.13,.13,.13),(1.-smoothstep(wb-.005,wb+.005,z+.0035*sin(q.x*61.+q.y*30.)))*smoothstep(.10,.55,lado));float r=m?0.:1.-smoothstep(.96,1.07,vP0.y+.010*o.y);c=mix(c,c*vec3(1.9,.80,.42),r*.6);}
b=mix(b,c,g);}
else{ /* camuflado de sarja: a estampa vem do tecido (camuflado.webp, 42 x 73 cm), a luz e a dobra vêm da camisa. Cor do menu: tinge a estampa sem apagar as quatro tintas */
m=vP0.y>1.0&&abs(vP0.x)>.197;if(m)q=vec2(atan(r.z,dot(r,vec3(d.y,-d.x,0.)))*.056,u);
vec2 uvc=(m?vec2(q.x,-q.y)+vec2(.13,.29):vec2(vP0.z>-.16?atan(vP0.x,vP0.z+.02)*.13369:q.x,q.y)+vec2(.05,0.))/vec2(.42,.735);vec3 es=textureGrad(tCam,uvc,vec2(length(dFdx(vP0))/.42,0.),vec2(0.,length(dFdy(vP0))/.735)).rgb;float lz=clamp(dot(b,vec3(.3333))/max(.02,uCorCam.w>.5?dot(uCorCam.rgb,vec3(.3333)):.151),.30,1.6);lz=mix(pow(lz,1.55),lz,smoothstep(1.,1.4,lz));
vec3 ti=es;if(uCorCam.w>.5){float le=dot(es,vec3(.2126,.7152,.0722))/.105,lc=dot(uCorCam.rgb,vec3(.2126,.7152,.0722));ti=mix(es*mix(1.,clamp(lc/.105,.5,2.6),.6),uCorCam.rgb*mix(1.,le,1.12),.74);}b=ti*lz*1.18;}
diffuseColor.rgb=b;}
diffuseColor.rgb*=gDc;
#endif
${CORPO5 ? 'gR=vec3(texture2D(tRel,vMapUv).xy,diffuseColor.a);gAv=smoothstep(.972,.995,diffuseColor.a);diffuseColor.a=1.;' : 'gR=texture2D(tRel,vMapUv).xyz;'}{float w=smoothstep(.95,.985,gR.z);
#ifdef COM_DOBRA
{vec3 r=vP0-(vP0.x>0.?BRA_L:BRA_R),d=vP0.x>0.?DIR_L:DIR_R;float u=dot(r,d);vec3 e=vec3(d.y,-d.x,0.);bool m=vP0.y>CORTE&&u>0.&&length(r-d*u)<RAIO;vec2 a=m?vec2(dot(r,e),u):vP0.xy,b=m?vec2(vP0.z,u):vP0.zy;float f=vN0.z*vN0.z,l=m?dot(vN0,e):vN0.x;gTr=(mix(texture2D(tTra,b*21.),texture2D(tTra,a*21.),smoothstep(.35,.65,f/(f+l*l+1e-4))).xyz-.5)*w;
float kp=max(step(.75,vPec.x),step(.5,vPec.y))*w;vec3 am=mix(texture2D(tAma,b*2.9+.37),texture2D(tAma,a*2.9),smoothstep(.35,.65,f/(f+l*l+1e-4))).xyz-vec3(.5);gR.xy+=am.xy*kp*.50;gR.xy=mix(gR.xy,clamp((gR.xy-.5)*mix(1.30,1.45,step(.5,vPec.y))+.5,.03,.97),kp);diffuseColor.rgb*=1.+am.z*kp*.42*(1.-gCal.z*.8);if(gCal.z>.5){gR.xy=clamp(.5+gCal.xy,.08,.92)+am.xy*.12;gTr*=.6;}}
#else
gTr=vec3((texture2D(tTra,vMapUv*29.).xyz-.5)*w);
#endif
diffuseColor.rgb*=1.+.8*gTr.z;
#ifdef COM_DOBRA
{vec3 a=(texture2D(tDoA,vMapUv).xyz-.5)*vDob.x+(texture2D(tDoB,vMapUv).xyz-.5)*vDob.y;if(abs(vPec.x-.902)<.02)a*=0.; /* a gola alta usa um pedaço emprestado do pano: as rugas daquele pedaço não são dela */gR.xy+=a.xy*w*(1.-gCal.z);diffuseColor.rgb*=1.+w*(min(a.z,0.)*.60+max(a.z,0.)*.20);}
#endif
gR.z=mix(gR.z,.96,w);}
#ifdef COM_DOBRA
if(abs(vPec.x-.6)<.03){ /* borracha: cor cheia, brilho largo, friso da sola, risco do molde e poeira de barro no pé */
float y=vP0.y,w=fwidth(y)*.7+.0003,lu=dot(uCorBot.rgb,vec3(.3333)),so=1.-smoothstep(.0205-w,.0205+w,y);vec3 c=uCorBot.rgb;c=mix(c,c*mix(.62,.34,step(.06,lu))+.004,so);c*=1.-.35*(1.-smoothstep(.0006,.0006+w,abs(y-.0210)));
float fa=step(.3375,y);c*=1.-.28*(1.-smoothstep(.0006,.0006+w,abs(y-.3385)));c*=1.+.05*fa;vec3 am=texture2D(tAma,vP0.zy*3.1+vP0.x*1.7).xyz-.5,g2=texture2D(tAma,vP0.xy*9.+.3).xyz-.5;
float ma=sin(vP0.x*41.+1.7*sin(vP0.z*29.))+sin(vP0.z*47.+1.3*sin(vP0.x*37.+y*30.)),ba=(1.-smoothstep(.006,.070+.022*ma,y))*(.75+.25*g2.y);c=mix(c,vec3(.150,.108,.070),clamp(ba,0.,1.)*mix(.34,.22,step(.06,lu)));
if(!gl_FrontFacing||(y<.3492&&vN0.y<.02&&dot(vN0.xz,vP0.xz-vec2(vP0.x>0.?.1203:-.1203,-.0237))<0.))c*=.30;
diffuseColor.rgb=c;gR=vec3(.5,.5,clamp(.44+.16*am.z+.30*ba+.18*so,.41,.9));gTr=vec3(0.);gAv=0.;}
#endif
gMo=clamp(uRm*1.75-.375*(1.-inverseTransformDirection(normalize(vNormal),viewMatrix).y),0.,1.);if(uAlagado.y>0.)gMo=max(gMo,uAlagado.y*(1.-smoothstep(uAlagado.x+.02,uAlagado.x+.16,vGW.y-.12*(gR.x-.5))));
{float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(diffuseColor.rgb,max(mix(vec3(l),diffuseColor.rgb,1.22)*.56,0.),gMo);}`)
    .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing', 'frente'))
    .replace('#include <alphamap_fragment>','bool frente=gl_FrontFacing||dot(vNormal,vViewPosition)>0.;if(!frente){\n#ifdef COM_DOBRA\nfloat go=max(smoothstep(1.39,1.45,vP0.y),smoothstep(.42,.53,vP0.y)*smoothstep(.995,.945,vP0.y)),sov=smoothstep(.19,.21,abs(vP0.x))*smoothstep(1.235,1.25,vP0.y)*step(.75,vPec.x); /* sov: fresta embaixo do braço, o avesso fica da cor do pano */\n#else\nfloat go=0.,sov=0.;\n#endif\ndiffuseColor.rgb*=mix(mix(.42,.74,go),.92,sov);gAv=mix(mix(max(gAv,.8),.22,go),gAv,sov);}\n#include <alphamap_fragment>') // avesso: dentro da manga e da gola é sombra
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(gR.z,min(gR.z,.40),gMo*.75);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gR.z<.4?.7:0.;')
    .replace('#include <normal_fragment_maps>', `{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a=dFdx(gUv),b=dFdy(gUv);float vk=1.;${CORPO5 ? 'vec3 gf=normalize(cross(q0,q1));vk=smoothstep(.05,.70,dot(normal,gf));{float e=1.-smoothstep(.0,.55,dot(normal,gf));gf=normalize(mix(gf,normalize(vViewPosition),e*.85));gAv=max(gAv,e*.3);diffuseColor.rgb*=1.-.22*e;}normal=normalize(mix(gf,normal,vk));vk=mix(.12,1.,vk);' : ''}vec3 N=normal*faceDirection,q1p=cross(q1,N),q0p=cross(N,q0);vec3 Tg=q1p*a.x+q0p*b.x,Bt=q1p*a.y+q0p*b.y;float dt=max(dot(Tg,Tg),dot(Bt,Bt)),sc=dt==0.?0.:inversesqrt(dt);vec2 nx=(gR.xy*2.-1.+gTr.xy*.85)*vec2(1.,-1.)*vk;normal=normalize(Tg*nx.x*sc+Bt*nx.y*sc+N*sqrt(max(.1,1.-dot(nx,nx))))*faceDirection;}`); }, CORPO5 ? 'roupaFoto5i' : 'roupaFotoc');

/* ---------- pessoa inteira ---------- */
export async function criarPescadorNovo({ parado = 'parada' } = {}) {
  const uMolha = { value: 0 }, comBone = /[#&]bone/.test(location.hash), t = {}; // tudo é pedido ao mesmo tempo: abrir espera só o arquivo mais lento
  const imagens = Promise.all([['roupa', 1], ['roupa_rel'], ['trama'], ['amasso'], ['braco', 1], ['braco_rel'], ['pele_relevo', 0, 4], ['peito', 1, 8, 1], ['peito_rel', 0, 8, 1], ['dobra_a', 0, 8, 1], ['dobra_b', 0, 8, 1]].map(async ([n, c, a, s]) => { t[n] = await (s ? img(n, c, a).catch(() => null) /* sem estas, o peito fica como era */ : img(n, c, a)); if (n === 'trama' || n === 'amasso') t[n].wrapS = t[n].wrapT = THREE.RepeatWrapping; })), pano = malhaRoupa();
  const pele = { material: null }, falso = new THREE.MeshBasicMaterial(), ps = await carregarPessoa(CORPO5 ? 'maos5/corpo' : 'novo/corpo', falso, { parado, juntas: CORPO5 ? PROP.juntas : null }), C = ps.carne = carne(ps), dup = THREE.DoubleSide; ps.TI = novaTinge();
  if (CORPO5) ps.desce = PROP.desce; if (CORPO5) C.op.cruz = 1; // a roupa nova usa também o ângulo da junta vizinha em cada dobra
  const m5 = ps.m5 = CORPO5 ? await maos5(ps, C, bin) : null; await imagens; t.trama.amasso = t.amasso;
  const mb = pele.material = materialPele({ THREE, fx, cor: t.braco, relevo: t.braco_rel, chave: 'peleBraco', macia: .3, pelo: 1, gotas: 300, suor: .5 }); { const f = C.forca, u = mb.userData.U; if (f) C.forca = (l, r) => { f(l, r); const k = Math.max(l || 0, r || 0); u.uForca.value += (1.05 * (1 + .75 * Math.min(1, Math.max(0, k))) - u.uForca.value) * .12; u.uSuor.value.y += (.5 + .45 * Math.min(1, k) - u.uSuor.value.y) * .01; }; } /* na briga saltam veias e tendões e ele sua mais */ mb.userData.U.uMolhaP = uMolha; mb.userData.U.uMolha = uMolha;
  { const f = mb.onBeforeCompile; mb.onBeforeCompile = (s, r) => { f.call(mb, s, r); s.uniforms.uMolhaP = uMolha; s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', ''); }; } // chuva.js molha a pele antiga por este ponto; aqui quem molha é uMolha
  falso.dispose(); if (CORPO5) PROP.malha(ps.malha.geometry, ps.cab.ossos.map(o => o[0])); ps.malha.geometry.userData.pronta = 1; C.prepara(ps.malha.geometry); C.liga(mb); if (m5) { m5.veste(ps.malha.geometry); m5.liga(mb); } ps.malha.material = mb; ps.malha.name = 'bracos'; ps.malha.userData.gC = ps.malha.geometry; ps.malha.userData.leve = sombraLeve(ps.malha); /* menos malha na sombra dos braços */
  const poe = (x, fundo) => { x.frustumCulled = false; x.castShadow = true; x.receiveShadow = false; x.userData.pessoa = ps; x.userData.gC = x.geometry; /* não ganha dados de carne: tem a conta própria */ x.layers.mask = ps.malha.layers.mask; if (fundo) x.userData.fundo = fundo; if (x.parent !== ps.corpo) ps.corpo.add(x); return x; };
  const fundoCarne = def => { const d = new THREE.MeshDepthMaterial({ side: dup }); if (def) d.defines = { ...d.defines, COM_FORMA: 1 }; C.liga(d); return d; }; ps.malha.userData.fundo = m5 ? m5.liga(fundoCarne()) : fundoCarne();
  const mang = manguito({ THREE, ps, material: mb, trama: t.trama }), vesteManga = q => mang.usa((MANGA.find(c => c[0] === q.manga) || MANGA[0])[2]);
  // roupa
  const { g, dob, peito, nomes, mostra } = await pano, mr = tecido(t.roupa, t.roupa_rel, uMolha, t.trama, t.dobra_a, t.dobra_b, ps); sombraPerto(mr, 'geometryNormal', .02, .0026); /* borda macia na sombra da vara */ if (CORPO5) PROP.malha(g, ps.cab.ossos.map(o => o[0])); g.userData.pronta = 1; C.prepara(g); if (dob) { const a = g.attributes.aDob.array; for (let i = 0; i < dob.length / 2; i++) { a[i * 4] = dob[i * 2]; a[i * 4 + 1] = dob[i * 2 + 1]; } mr.defines = { ...mr.defines, COM_FORMA: 1 }; } C.liga(mr);
  const xr = new THREE.SkinnedMesh(g, mr); xr.name = 'roupa'; xr.bind(ps.esq, new THREE.Matrix4()); poe(xr, fundoCarne(!!dob));
  { const usa = k => { const n = g.userData.nivel[k]; g.setDrawRange(n[0], n[1]); }; // menos malha na sombra
    xr.onBeforeRender = (r, sc, cam) => { usa(pequeno(r, cam) ? 1 : 0); }; xr.onBeforeShadow = () => usa(1); }
  { const gp = peito(); if (gp) { const vivo = t.peito && t.peito_rel; if (vivo) for (const x of [t.peito, t.peito_rel]) { x.repeat.set(1 / .2255859375, 1 / .134765625); x.offset.set(-.31396484375 / .2255859375, -.83935546875 / .134765625); x.updateMatrix(); } const mp = vivo ? materialPele({ THREE, fx, cor: t.peito, relevo: t.peito_rel, chave: 'pelePeito', atravessa: false, pelo: 1, gotas: 260, suor: .5 }) : materialPele({ THREE, fx, cor: t.roupa, chave: 'pelePeito' }), f = mp.onBeforeCompile; mp.onBeforeCompile = (s, r) => { f.call(mp, s, r); s.uniforms.uMolhaP = uMolha; }; if (dob) mp.defines = { ...mp.defines, COM_FORMA: 1 }; C.liga(mp); { const h = mp.onBeforeCompile, k = mp.customProgramCacheKey(); mp.onBeforeCompile = (s, r) => { h.call(mp, s, r); if (CORPO5) return; // por baixo dos bolsos a pele fica 2,5 cm atrás na fila de profundidade: o pano dobrado nunca deixa ela aparecer. Na abertura da gola nada muda
      s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{/* do lado de quem olha, a pele do ombro fica atrás do pano; do outro lado ela continua no lugar, vista pela abertura da gola */vec3 la=normalize(normalMatrix*qro(gQ,vec3(sign(position.x),0.,0.)));float ax=abs(position.x),pe=smoothstep(-.62,-.38,dot(la,-normalize(mvPosition.xyz))),w=max(max(smoothstep(.035,.06,ax)*smoothstep(1.45,1.42,position.y)*mix(pe,1.,smoothstep(1.42,1.38,position.y)),smoothstep(1.487,1.497,position.y)*mix(1.,pe,smoothstep(.06,.075,ax))),1.8*smoothstep(.072,.088,ax)*pe); /* e no pescoço quem aparece é a pele da cabeça: some a faixa borrada com degrau */gl_Position=projectionMatrix*vec4(mvPosition.xyz+normalize(mvPosition.xyz)*.025*w,1.);}'); }; mp.customProgramCacheKey = () => k + 'Fundo'; }
    const xp = new THREE.SkinnedMesh(gp, mp); xp.name = 'peito'; xp.bind(ps.esq, new THREE.Matrix4()); xp.userData.semSombra = 1; poe(xp); } }
  /* bermuda: outra peça da mesma malha da roupa; a perna de pele só é baixada quando ela é vestida */
  let xb = null, pedeP = null, comB = false; const pernas = () => pedeP ||= Promise.all([bin(B5 + 'perna.json'), img('perna', 1), img('perna_rel')]).then(([ab, cor, rel]) => {
    const n0 = new DataView(ab).getUint32(0, true), p = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n0))).partes[0], o = 4 + n0, n = p.n, A = THREE.BufferAttribute, gb = new THREE.BufferGeometry(), q = new Uint16Array(ab, o + p.pos, n * 4), f = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = q[i * 4 + k] / 65535 * p.esc + p.min[k];
    gb.setAttribute('position', new A(f, 3)); gb.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(ab, o + p.nor, n * 4), 4), 3, 0, true)); gb.setAttribute('uv', new A(new Uint16Array(ab, o + p.uv, n * 2), 2, true)); gb.setAttribute('skinIndex', new A(new Uint8Array(ab, o + p.oi, n * 4), 4)); gb.setAttribute('skinWeight', new A(new Uint8Array(ab, o + p.op, n * 4), 4, true)); gb.setIndex(new A(new Uint16Array(ab, o + p.ind, p.t * 3), 1)); gb.boundingSphere = g.boundingSphere; { const L = gb.index.array, a = [], b = []; for (let i = 0; i < L.length; i += 3) (Math.max(f[L[i] * 3 + 1], f[L[i + 1] * 3 + 1], f[L[i + 2] * 3 + 1]) > .29 ? a : b).push(L[i], L[i + 1], L[i + 2]); L.set(a); L.set(b, a.length); gb.userData.fora = a.length; } /* dentro do cano da bota de borracha, a canela e a meia não aparecem */
    PROP.malha(gb, ps.cab.ossos.map(o => o[0])); gb.userData.pronta = 1; C.prepara(gb); cor.wrapS = rel.wrapS = THREE.RepeatWrapping; const m = materialPele({ THREE, fx, cor, relevo: rel, chave: 'pelePerna', atravessa: false, macia: .3, pelo: 1, gotas: 300, suor: .3 }), h = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { h.call(m, s, r); s.uniforms.uMolhaP = uMolha; }; C.liga(m);
    xb = new THREE.SkinnedMesh(gb, m); xb.name = 'pernas'; xb.bind(ps.esq, new THREE.Matrix4()); poe(xb, fundoCarne()); xb.visible = comB; });
  const vestePerna = async q => { comB = CORPO5 && q.perna === 'bermuda'; if (comB) try { await pernas(); } catch (e) { comB = false; pedeP = null; } /* sem a perna (falta de internet), fica a calça */ mostra('bermuda', comB); { const gal = CORPO5 && q.botaMod === 'borracha'; mostra('calca', !comB); mostra('calca_m', !comB && !gal); mostra('calca_g', !comB && gal); ps.semCouro = gal; if (ps.botaCouro) ps.botaCouro.visible = !gal; else mostra('botas', !gal); mostra('galocha', gal); } ps.TI.uBar.value = comB ? 1 : 0; if (xb) { xb.visible = comB; xb.geometry.setDrawRange(0, ps.semCouro ? xb.geometry.userData.fora : Infinity); } };
  /* manga comprida: a camisa cortada no meio do braço e o resto da manga, até o punho, com as rugas da própria camisa; só é baixada quando vestida */
  let xm = null, pedeM = null, comM = false; const mangas = () => pedeM ||= Promise.all([bin(B5 + 'manga.json'), img('manga', 1), img('manga_rel')]).then(([ab, cor, rel]) => {
    const n0 = new DataView(ab).getUint32(0, true), p = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n0))).partes[0], o = 4 + n0, n = p.n, A = THREE.BufferAttribute, gm = new THREE.BufferGeometry(), q = new Uint16Array(ab, o + p.pos, n * 4), f = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = q[i * 4 + k] / 65535 * p.esc + p.min[k];
    const it = (T, k, s) => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new T(ab, o + p[k], n * 4), 4), s, 0, true); gm.setAttribute('position', new A(f, 3)); gm.setAttribute('normal', it(Int8Array, 'nor', 3)); gm.setAttribute('uv', new A(new Uint16Array(ab, o + p.uv, n * 2), 2, true)); gm.setAttribute('skinIndex', new A(new Uint8Array(ab, o + p.oi, n * 4), 4)); gm.setAttribute('skinWeight', new A(new Uint8Array(ab, o + p.op, n * 4), 4, true)); for (let k = 0; k < 4; k++) gm.setAttribute('aF' + k, it(Int16Array, 'f' + k, 4));
    { const c = new Uint8Array(n * 2); for (let i = 0; i < n; i++) c[i * 2] = 255; gm.setAttribute('aPec', new A(c, 2, true)); } gm.setIndex(new A(new Uint16Array(ab, o + p.ind, p.t * 3), 1)); gm.boundingSphere = g.boundingSphere; PROP.malha(gm, ps.cab.ossos.map(o => o[0])); gm.userData.pronta = 1; C.prepara(gm);
    { const a = gm.attributes.aDob.array, d = new Uint8Array(ab, o + p.dob, n * 2); for (let i = 0; i < n; i++) { a[i * 4] = d[i * 2]; a[i * 4 + 1] = d[i * 2 + 1]; } } cor.wrapS = rel.wrapS = THREE.RepeatWrapping; const m = tecido(cor, rel, uMolha, t.trama, neutro(), neutro(), ps); sombraPerto(m, 'geometryNormal', .03, .0060); C.liga(m);
    xm = new THREE.SkinnedMesh(gm, m); xm.name = 'manga'; xm.bind(ps.esq, new THREE.Matrix4()); poe(xm, fundoCarne(true)); xm.visible = comM; }), neutro = () => { const x = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); x.needsUpdate = true; return x; };
  const ZIPER = new Set(['uv', 'escama', 'dourado', 'tucunare']); // camisa de pesca: gola alta fechada com zíper
  const vesteManga2 = async q => { comM = CORPO5 && q.corte === 'comprida'; if (comM) try { await mangas(); } catch (e) { comM = false; pedeM = null; } const zip = ZIPER.has(q.estampa), tee = q.estampa === 'camiseta', aberta = !zip && !tee; mostra('camisa_l', comM); mostra('camisa', !comM); mostra('gola_v', aberta && !comM); mostra('gola_vl', aberta && comM); mostra('tampa', !aberta); mostra('gola_c', tee); for (const k of ['gola_z', 'ziper_f', 'ziper_d']) mostra(k, zip); if (xm) xm.visible = comM; };
  // cabeça, cabelo com barba e cílios, olhos. O boné, só se pedirem
  const cab = await criaCabeca({ THREE, fx, bin, base: B, ps, material: ({ cor, vert }) => { const m = materialPele({ THREE, fx, cor, relevo: t.pele_relevo, vert, comAo: true }), f = m.onBeforeCompile; m.vertexColors = m.alphaHash = true; /* barra do pescoço some no peito; ligado já aqui para compilar na abertura, não no primeiro desenho */ m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.uniforms.uMolhaP = uMolha; }; return m; } }); poe(cab.malha, cab.malha.customDepthMaterial);
  const fios = await criaFios({ THREE, fx, bin, base: B, esq: ps.esq, U: cab.U }), olhos = await criaOlhos({ THREE, fx, bin, base: B, esq: ps.esq, U: cab.U, fio: fios.U.tFio.value }); poe(fios.malha, fios.malha.customDepthMaterial); poe(olhos.malha); fios.malha.name = 'cabelo'; if (CORPO5) fios.U.uNuca.value = 1; olhos.malha.name = 'olhos';
  { const q = ler(); tinge(q, ps.TI); vesteManga(q); await vestePerna(q); await vesteManga2(q); { const t = TOM[q.cabelo]; if (t) fios.U.uTom.value.set(...t, 1); } const A = ps.vestir = criaAcessorios({ THREE, fx, bin, base: B, esq: ps.esq, fios, poe, dup }), tom = q => { const t = TOM[q.cabelo]; fios.U.uTom.value.set(...(t || [1, 1, 1]), t ? 1 : 0); }, usa = async q => { tinge(q, ps.TI); vesteManga(q); tom(q); vestePerna(q); vesteManga2(q); await A.usa(q); ps.semBone = !(A.tem && /bone|chapeu/.test(A.tem.cabeca)); }; ps.semBone = true; if (comBone) q.cabeca = 'bone'; if (q.cabeca !== 'nada' || q.oculos !== 'nada' || q.rosto !== 'nada') await usa(q); addEventListener('roupa', e => usa(e.detail)); }
  cab.aoMirar = (x, y) => olhos.mira(x, y); ps.pisca = cab.pisca; ps.mira = cab.mira; ps.sorri = cab.sorri;
  // toda pose que vai para os ossos vai também para a carne, venha de onde vier (corpo, caiaque, ceva)
  /* quanto cada dobra pede, pelo ângulo das juntas; o pano chega um pouco depois do corpo */
  const s2 = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, alvoD = [0, 0, 0, 0, 0, 0, 0, 0, 0], valeD = alvoD.slice(), bal = { p: new V3(), v: new V3(), x: new V3(), w: new V3(), a: new V3(), u: new V3(), novo: 1 }; let vivoD = 0;
  const pede = () => { const F = C.U.uFo.value, an = i => F[i].y > 0 ? 1 + F[i].y : F[i].x, er = f => s2(.15, .95, f.y * .7 + f.z + f.w); alvoD[0] = s2(.55, 1.6, an(0)); alvoD[1] = s2(.55, 1.6, an(1)); alvoD[2] = s2(.3, 1.3, an(2)); alvoD[3] = s2(.3, 1.3, an(3)); alvoD[4] = s2(.3, 1.5, an(4)); alvoD[5] = s2(.3, 1.5, an(5)); alvoD[6] = s2(.12, .65, C.curva); alvoD[7] = er(F[6]); alvoD[8] = er(F[7]); };
  const poeD = k => { for (let i = 0; i < 9; i++) valeD[i] += (alvoD[i] - valeD[i]) * k; DOBRA.uDob.value.set(valeD[0], valeD[1], valeD[2], valeD[3]); DOBRA.uDoq.value.set(valeD[4], valeD[5], valeD[6], 0); DOBRA.uDor.value.set(valeD[7], valeD[8]); };
  const balanca = dt => { if (!(dt > 0)) return; dt = Math.min(dt, .05); vivoD = 1; poeD(1 - Math.exp(-dt / .07)); const m = ps.corpo.matrixWorld, b = bal; b.a.copy(ps.p[ps.i.lombar]).applyMatrix4(m); b.w.copy(b.a).sub(b.p).divideScalar(dt); b.p.copy(b.a); if (b.novo || b.w.lengthSq() > 30) { b.novo = 0; b.u.set(0, 0, 0); if (b.w.lengthSq() < 30) b.u.copy(b.w); b.v.set(0, 0, 0); b.x.set(0, 0, 0); DOBRA.uBal.value.set(0, 0, 0); return; }
    // mola presa ao tronco: responde a arrancada e parada, assenta em meio segundo
    b.v.addScaledVector(b.w, -.28).addScaledVector(b.u, .28); b.u.copy(b.w); const n = 2, h = dt / n; for (let i = 0; i < n; i++) { b.v.addScaledVector(b.x, -190 * h); b.v.multiplyScalar(Math.exp(-11 * h)); b.x.addScaledVector(b.v, h); } b.x.clampLength(0, .03); b.a.copy(b.x); b.a.y *= .6; const e = m.elements, u = DOBRA.uBal.value; u.set(b.a.x * e[0] + b.a.y * e[1] + b.a.z * e[2], b.a.x * e[4] + b.a.y * e[5] + b.a.z * e[6], b.a.x * e[8] + b.a.y * e[9] + b.a.z * e[10]); u.applyQuaternion(sB.copy(ps.o('lombar')).invert()).clampLength(0, .014); }, sB = new THREE.Quaternion();
  { const f = ps.aplica; ps.aplica = () => { f.call(ps); C.atualiza(); if (m5) m5.pesos(); pede(); if (!vivoD) poeD(1); vivoD = 0; }; }
  xr.userData.corpo5 = CORPO5; const N = { ps, material: mb, roupa: { malha: xr, material: mr, uniforms: {}, buff: 0 }, FUNDO }; let V = null;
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
  const pecas = ps.novo.pecas = {}; for (const n of nomes) pecas[n] = { mostra: sim => mostra(n, sim) }; pecas.cabelo = { mostra: sim => { fios.malha.visible = sim; } }; pecas.bone = { mostra: sim => { ps.corpo.traverse(x => { if (/^(bone|chapeu|lenco)$/.test(x.name)) x.visible = sim; }); } };
  /* bota nova (oficina: bota9): couro, cadarço e sola próprios, nos mesmos ossos. A cor do menu entra só no couro. Se não baixar, fica a antiga */
  try { const [M, T] = await Promise.all([malhasDe('bota'), materialDe('bota')]), a = T.duro, f0 = a.onBeforeCompile, k0 = a.customProgramCacheKey; T.pano.dispose();
    a.onBeforeCompile = (s, r) => { f0.call(a, s, r); s.uniforms.uCorBot = ps.TI.uCorBot; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uCorBot;').replace('gLu=tx.a*vC.a;', 'gLu=tx.a*vC.a;{float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)),c=(diffuseColor.r-diffuseColor.b)/max(diffuseColor.r,.001);diffuseColor.rgb=mix(diffuseColor.rgb,uCorBot.rgb*l/.085,uCorBot.w*smoothstep(.42,.60,c));}'); }; a.customProgramCacheKey = () => (k0 ? k0.call(a) : '') + 'bota';
    const m = new THREE.SkinnedMesh(M.bota, a); m.name = 'botas'; m.bind(ps.esq, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.layers.mask = ps.malha.layers.mask; m.userData.pessoa = ps; ps.corpo.add(m); ps.novo.veste(m); mostra('botas', false); ps.botaCouro = m; m.visible = !ps.semCouro; pecas.botas = { mostra: v => { m.visible = v && !ps.semCouro; } }; } catch (e) { console.warn('bota nova', e); }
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
    const passo = (dt, q) => { const { e, mm } = q; ligado = 1; balanca(dt); for (const s of 'LR') { const h = mao[s], x = M[s]; x.presa = h.solta < .5; x.k = h.u < 1 ? suave(clamp(h.u * 2.2 - 1.2)) : 1; x.chave = h.slot; x.obj = objeto(h.slot, s, e, q); }
      const jo = q.joelho ? Math.min(ps.p[ps.i.pernaL].y, ps.p[ps.i.pernaR].y) : 9;
      V.passo(dt, { maos: M, vel: q.vel, ginga: q.ginga, olhar: q.olhar, ar: q.ar, assento: O.sent && O.sentado > .6 ? ps.p[0].y - .122 : null, chao: jo < .14 ? jo - .058 : null }); if (!(O.naFoto > .3)) ps.mira(V.olho.x, V.olho.y);
      // músculo pela força da linha ou pelo peso do peixe; rosto neutro; também na foto
      const kg = mm === 'erguer' || mm === 'soltar' && !q.saiu ? clamp((e.kg || e.peixe && e.peixe.kg || 2) / 9 + .12) : 0, tr = kg ? (e.peixe && e.peixe.tranco?.i || 0) * .5 : 0; fL = damp(fL, Math.max(q.linha, mao.L.slot === 'peixe' ? kg : 0), 7, dt); fR = damp(fR, Math.max(q.linha * .75, mao.R.slot === 'manivela' ? .25 : 0, mao.R.slot === 'peixe' ? kg : 0), 7, dt); C.forca(fL + tr, fR + tr);
      if (cab.esforco) cab.esforco(ef = damp(ef, q.luta ? .15 + .6 * q.linha : 0, 3, dt));
      cab.sorri(ri = damp(ri, (-.3) * (1 - .4 * tr), 2.5, dt)); };
    const mB = { L: {}, R: {} }; // caiaque remando, embarcando ou tirando o peixe: quem monta a pose é o barco
    ps.novo.noBarco = (dt, m) => { if (!ligado) return; balanca(dt); for (const s of 'LR') { const x = mB[s], o = m[s]; x.presa = true; x.k = o ? o.k ?? 1 : 0; x.chave = o ? o.chave : null; x.palma = o ? o.palma : undefined; x.obj = o ? V.cilindro(o.a, o.b, o.r) : null; } V.passo(dt, { maos: mB, ar: 0, assento: ps.p[0].y - .122, chao: null }); };
    N.V = O.vivo = V; return { passo, objeto }; };
  return N;
}
