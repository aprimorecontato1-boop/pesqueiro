// Quiosque, sombreiros, bancos, cadeiras, suportes de vara e miudezas da margem. Malha e luz calculadas em ag_quiosque/py; aqui só se junta com cor, relevo, chuva e lâmpada.
import * as THREE from './three.module.js';
import { bin } from './pacote.js';
import { G, fx, clamp } from './glob.js';
import { abre, tampo } from './perto.js';
import { canais, criarGoteira } from './goteira.js';
const CAM = 9, v3 = (a, b, c) => new THREE.Vector3(a, b, c);
// camadas da imagem: 0 eucalipto, 1 tábua, 2 tinta azul gasta, 3 cimento, 4 telha de barro, 5 lona, 6 liso (plástico, metal), 7 cadeira, 8 placas e toalha
// molhado, por camada: [quanto da cor sobra, aspereza]
const MO = [[.52, .42], [.50, .40], [.78, .24], [.50, .30], [.56, .36], [.60, .50], [.94, .20], [.94, .20], [.62, .45]];
export async function criarEstrutura({ renderer, scene, perto, Q = {} }) {
  const cel = Q.celular !== false, aniso = Math.min(cel ? 4 : 8, renderer.capabilities.getMaxAnisotropy()), grupo = new THREE.Group(); grupo.name = 'estrutura'; grupo.matrixAutoUpdate = false; scene.add(grupo); let mem = 0;
  // imagem comprida (camadas empilhadas) -> textura em camadas
  const pilha = async (n, cor) => { const im = await new THREE.ImageLoader().loadAsync(`img/estr_${n}.webp`), l = im.width, h = im.height, cv = document.createElement('canvas'); cv.width = l; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const t = new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, l, h).data.buffer), l, l, CAM); cv.width = cv.height = 1; t.format = THREE.RGBAFormat; t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = cor ? aniso : 2; t.needsUpdate = true; mem += l * h * 4 * 4 / 3; renderer.initTexture && renderer.initTexture(t); t.image.data = null; return t; };
  const [D, tCor, tRel, assentos] = await Promise.all([bin('dados/estr_malha.json').then(abre), pilha('cor', true), pilha('rel', false), fetch('dados/estr_assentos.json').then(r => r.json()).then(j => j.assentos || j)]), X = D.cab;
  const [qx, qz, qhx, qhz, LAJE, qXm, qSm, qY, qCai] = X.q1, uLam = { value: 0 }, uLuzP = { value: v3(...X.luz) }, U = { tCor: { value: tCor }, tRel: { value: tRel }, ...perto.luzChao, uLam, uLuzP, uPinga: G.uPinga = G.uPinga || { value: 0 }, uMo: { value: MO.map(a => new THREE.Vector2(...a)) }, uQ: { value: new THREE.Vector4(qx, qz, qhx, qhz) } };
  const mt = fx(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT,aA;attribute vec2 aK;uniform vec2 uMo[9];varying vec2 vU;varying vec3 vN;varying vec4 vT,vA;flat varying vec4 vK;').replace('#include <begin_vertex>', `#include <begin_vertex>
vU=uv;vN=normal;vT=aT;vA=aA;vK=vec4(aK,uMo[int(aK.x+.5)]);
if(aK.y>4.5){float f=position.x*2.1+position.z*2.7+modelMatrix[3].x*3.;transformed+=normal*((sin(uT*1.7+f)+.5*sin(uT*3.9+f*2.3))*(.4+1.6*rajada(transformed.xz+modelMatrix[3].xz)))*.011*uVento;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
vec3 nz(vec3 v){float l=dot(v,v);return l>1e-12?v*inversesqrt(l):vec3(0.,1.,0.);} // normal nula dá cor inválida em alguns aparelhos
varying vec2 vU;varying vec3 vN;varying vec4 vT,vA;flat varying vec4 vK;uniform mediump sampler2DArray tCor,tRel;uniform sampler2D tSol,tAmb;uniform float uLam,uFech,uPinga;uniform vec3 uLuzP;uniform vec4 uQ;
vec2 luzUV(vec2 xz){return vec2((xz.x+24.)/48.,(xz.y+9.)/25.);}`).replace('#include <map_fragment>', `
vec3 uvl=vec3(vU,vK.x);if(!gl_FrontFacing&&vK.x>7.5&&vU.y<.495){if(vU.y<.195)uvl.x=.75-vU.x;else uvl.y=.207+(vU.y-.2)*.22;} // placa vista por trás: madeira lisa, nunca a escrita ao contrário
vec3 c=texture(tCor,uvl).rgb*vT.rgb*2.,rl=texture(tRel,uvl).rgb;bool vs=!gl_FrontFacing,telha=abs(vK.x-4.)<.5,pano=vK.y>3.5;vec3 n0=nz(vN);if(vs)n0=-n0;
if(abs(vK.x-5.)<.5){c=mix(c,textureLod(tCor,uvl,6.).rgb*vT.rgb*2.,.82);rl.xy=mix(rl.xy,vec2(.5),.65);} // lona lisa: a trama só de leve

vec3 q0=dFdx(vGW),q1=dFdy(vGW);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 q1p=cross(q1,n0),q0p=cross(n0,q0),T=q1p*s0.x+q0p*s1.x,B=q1p*s0.y+q0p*s1.y;float de=max(dot(T,T),dot(B,B)),sc=de==0.?0.:inversesqrt(de);vec3 nm;nm.xy=rl.xy*2.-1.;nm.z=sqrt(max(.05,1.-dot(nm.xy,nm.xy)));vec3 n=nz(T*sc*nm.x+B*sc*nm.y+n0*nm.z);
float v=vT.a*vT.a,ru=clamp(rl.z,.16,1.),mo=vA.a;vec3 am=ambi(vA.rgb*vA.rgb*4.);if(uSolV>.5)v=solar(vGW+n0*.035);
if(vK.y>.5&&vK.y<1.5){if(uSolV<.5){float a=texture2D(tSol,luzUV(vGW.xz)).r;v=a*a;}vec3 b=texture2D(tAmb,luzUV(vGW.xz)).rgb;am=ambi(b*b*4.)*pe(vGW);vec2 e=abs(vGW.xz-uQ.xy)-uQ.zw;mo=smoothstep(-.62,-.05,max(e.x,e.y)+.10*sin(vGW.x*5.3+2.*sin(vGW.z*3.1))+.06*sin(vGW.z*13.+vGW.x*7.));
// terra e folha pisada na beirada da laje
float q=sin(vGW.x*6.1+1.7*sin(vGW.z*4.3))*sin(vGW.z*7.3+1.3*sin(vGW.x*3.7)),t=smoothstep(-.34,.03,max(e.x,e.y)+.13*q+.05*sin(vGW.x*31.+5.*q)*sin(vGW.z*27.));c=mix(c,vec3(.150,.098,.058)*(.7+1.6*c.g),t*.72);}
// telha vista por baixo: só a luz que rebate do piso, já calculada
if(telha){if(vs){v=0.;am=vec3(1.10,.98,.80)*mo*mo*1.8*(1.-.55*uMolhado);c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),.35*uMolhado);}mo=vs?0.:1.;}
{float k=1.-uFech;if(k<.97)am=mix(dot(am,vec3(.3,.6,.1))*vec3(.86,1.,1.13)*mix(.46,.80,telha&&vs?0.:mo),am,k);} // sem sol não há claridade quente subindo do chão
v*=sombraP(vGW);
if(uMolhado>.002){float q=uMolhado*mo*mix(.35,1.,smoothstep(-.3,.6,n0.y));c*=mix(1.,vK.z,q);ru=mix(ru,vK.w,q);n=nz(mix(n,n0,q*.35));}
// telha na chuva: barro encharcado, escuro e sem brilho de tinta, com a água correndo para a beira e os pingos estourando em cima
float agT=0.,poT=0.;if(telha&&!vs&&uMolhado>.002){float q=uMolhado*smoothstep(-.1,.45,n0.y),dz=abs(vGW.z-uQ.y);vec2 w1=texture(tRel,vec3(vGW.x*1.9,dz*.55-uT*.42,3.)).xy,w2=texture(tRel,vec3(vGW.x*4.3+.37,dz*1.1-uT*.9,3.)).xy,w=(w1+w2-1.);c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(1.12,.96,.86),.42*q)*mix(1.,.80,q);
n=nz(mix(n,n0,.35*q)+vec3(w.x,0.,w.y)*q*(.22+.5*uPinga));ru=mix(ru,.17,q*.9);agT=q;
if(uPinga>.02){vec2 g=vec2(vGW.x,dz)/.085,i=floor(g);float h1=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),t=uT*(2.6+2.*h1)+h1*19.,k=floor(t),f=t-k;vec2 ce=vec2(fract(h1*7.3+k*.37),fract(h1*3.1+k*.61))*.6+.2;float l=length(g-i-ce)*.085,R=.004+.016*f;poT=q*step(fract(h1*5.7+k*.29),uPinga)*((1.-f)*(1.-f)*smoothstep(.005,0.,abs(l-R))+smoothstep(.10,0.,f)*smoothstep(.009,.002,l))*smoothstep(11.,5.,length(cameraPosition-vGW));}}
float sl=dot(n,uSol),nl=max(sl,0.);vec3 V=nz(cameraPosition-vGW),h=nz(V+uSol);float nv=max(dot(n,V),.02),nh=max(dot(n,h),0.),a2=ru*ru*ru*ru,dd=nh*nh*(a2-1.)+1.,D=a2/(3.1416*dd*dd),k=ru*ru*.5,vi=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k)),Fr=.04+.96*pow(max(1.-max(dot(V,h),0.),0.),5.),Fa=.04+max(1.-ru,.04)*pow(max(1.-nv,0.),5.);
vec3 re=reflect(-V,n);vec3 ceu=mix(uCeu*vec3(.13,.13,.10),uCeu*vec3(.32,.31,.27),smoothstep(-.25,.6,re.y))*clamp(dot(am,vec3(.33))/1.5,0.,1.);
vec3 lu=uSolC*v*nl+am*(.86+.14*dot(n,n0));
if(pano&&sl<0.)lu+=uSolC*v*(-sl)*(uSolV>.5?.15:.40)*(.55+1.6*c); // sol que atravessa a lona
if(uLam>.01){vec3 L=uLuzP-vGW;float d2=dot(L,L);if(d2<30.)lu+=vec3(1.,.60,.26)*uLam*(.25+.75*max(dot(n,L*inversesqrt(d2)),0.))/(d2+.35)*smoothstep(30.,12.,d2);}
diffuseColor.rgb=c*.3183*lu+uSolC*v*nl*D*vi*Fr+ceu*Fa*(1.+1.4*agT)+uCeu*poT*.22;
if(vK.y>1.5&&vK.y<2.5)diffuseColor.rgb=c*(.35+vec3(5.2,3.3,1.5)*uLam);`);
  }, 'estrutura');
  // ---------- peças: cada uma guarda a versão completa e a simples; quem está desenhando (câmera ou reflexo) escolhe ----------
  const pecas = [], cp = v3(), atr = (a, n, norm) => new THREE.BufferAttribute(a, n, norm), LONGE = { q1: 13.5, meio: 9 };
  for (const p of X.pecas) {
    const n = p.n, P = D[n + '_p'], g = new THREE.BufferGeometry(), q = new Float32Array(P.length), uv = Float32Array.from(D[n + '_u'], v => v / 3000); for (let i = 0; i < P.length; i++) q[i] = P[i] / p.e; g.setAttribute('position', atr(q, 3)); g.setAttribute('normal', atr(D[n + '_n'], 3, true)); g.setAttribute('uv', atr(uv, 2)); g.setAttribute('aT', atr(D[n + '_t'], 4, true)); g.setAttribute('aA', atr(D[n + '_a'], 4, true)); g.setAttribute('aK', atr(D[n + '_k'], 2)); g.setIndex(atr(D[n + '_i'], 1));
    const cx = new THREE.Box3(v3(...p.cx[0]), v3(...p.cx[1])), rede = n === 'rede'; g.boundingBox = cx.clone().translate(v3(...p.c).negate()); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, rede ? matRede() : mt); m.name = 'estr_' + n; m.position.set(...p.c); m.updateMatrix(); m.matrixAutoUpdate = false; if (rede) m.layers.set(1);
    if (p.a && p.b) { const lim = LONGE[n] || 9.5; m.onBeforeRender = (r, s, c) => { cp.setFromMatrixPosition(c.matrixWorld); if (cp.y < 0 || cx.distanceToPoint(cp) > lim * api.qualidade) g.setDrawRange(p.a, p.b); else g.setDrawRange(0, p.a); }; }
    grupo.add(m); pecas.push(m);
  }
  function matRede() {
    const T = 64, px = new Uint8Array(T * T * 4); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const a = Math.abs(((x + y) / T * 2) % 1 - .5) * T / 2.83, b = Math.abs(((x - y + T) / T * 2) % 1 - .5) * T / 2.83, k = (y * T + x) * 4; px[k] = px[k + 1] = px[k + 2] = 255; px[k + 3] = clamp(2.3 - Math.min(a, b), 0, 1) * 255; } const tr = new THREE.DataTexture(px, T, T); tr.wrapS = tr.wrapT = THREE.RepeatWrapping; tr.generateMipmaps = true; tr.minFilter = THREE.LinearMipmapLinearFilter; tr.magFilter = THREE.LinearFilter; tr.anisotropy = 4; tr.needsUpdate = true;
    return fx(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, alphaToCoverage: true }), s => { s.uniforms.tRede = { value: tr }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT,aA;varying vec2 vU;varying vec3 vN;varying vec4 vT,vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv;vN=normal;vT=aT;vA=aA;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vU;varying vec3 vN;varying vec4 vT,vA;uniform sampler2D tRede;').replace('#include <map_fragment>', 'diffuseColor.a=texture2D(tRede,vU*.5).a;if(diffuseColor.a<.12)discard;vec3 am=vA.rgb*vA.rgb*4.;diffuseColor.rgb=vec3(.17,.22,.18)*.3183*(uSolC*vT.a*vT.a*sombraP(vGW)*(.35+.5*abs(dot(vN,uSol)))+am);'); }, 'estrrede');
  }
  // ---------- água que cai da ponta das telhas e da barra da lona quando chove (js/goteira.js) ----------
  const goteira = (() => {
    const chao = (x, z) => Math.abs(x - qx) < qhx && Math.abs(z - qz) < qhz ? LAJE : perto.terreno(x, z), L = canais(pecas.find(m => m.name === 'estr_q1')).map(([x, y, z]) => [x, y, z, chao(x, z), 1]);
    // sombreiro: a lona junta a água nos quatro cantos e pinga pouco no resto da barra
    for (const [x, z, r, y] of X.somb) { const c = Math.cos(r), s = Math.sin(r); for (let i = 0; i < 44; i++) { const t = (i % 11) / 10 * 2.3 - 1.15, q = i / 11 | 0, a = q < 2 ? t : (q - 2.5) * 2.34, b = q < 2 ? (q - .5) * 2.34 : t, X1 = x + a * c + b * s, Z1 = z + a * s - b * c, canto = Math.abs(t) > 1.1; L.push([X1, y - .10, Z1, chao(X1, Z1), canto ? 1 : .22 + .3 * ((i * 7) % 5) / 5]); } }
    const m = criarGoteira(L); grupo.add(m); return m;
  })();
  grupo.updateMatrixWorld(true);
  // ---------- pisar, luz, colisão e teto: entram por cima dos do cenário ----------
  const naLaje = (x, z, f = 0) => Math.abs(x - qx) < qhx + f && Math.abs(z - qz) < qhz + f, piso0 = perto.piso, luz0 = perto.luzEm, [gx0, gz0, gp, gnx, gnz] = X.gente;
  // degrau de verdade na beirada da laje (quem sobe é o pé, em corpo.js); nas toras da beira da água o pé apoia em cima
  const toras = tampo(pecas.find(m => m.name === 'estr_q1'), [4.8, -2.5, 10.8, -1.1], (x, y, z) => { const d = y - perto.terreno(x, z); return d > .01 && d < .34; });
  const laje = tampo(pecas.find(m => m.name === 'estr_q1'), [qx - qhx - .2, qz - qhz - .2, qx + qhx + .2, qz + qhz + .2], (x, y) => Math.abs(y - LAJE) < .05); // a beirada desenhada é um pouco irregular
  perto.piso = (x, z) => Math.abs(x - qx) <= qhx - .06 && Math.abs(z - qz) <= qhz - .06 || laje(x, z) > 0 ? LAJE : Math.max(piso0(x, z), toras(x, z));
  perto.luzEm = (x, z) => { const a = (x - gx0) / gp, b = (z - gz0) / gp, m = Math.min(a, b, gnx - 1 - a, gnz - 1 - b); if (m <= 0) return luz0(x, z); const i = Math.min(a | 0, gnx - 2), j = Math.min(b | 0, gnz - 2), f = a - i, g = b - j, h = (p, q, c) => D.gente[(q * gnx + p) * 2 + c] / 255, v = c => (h(i, j, c) * (1 - f) + h(i + 1, j, c) * f) * (1 - g) + (h(i, j + 1, c) * (1 - f) + h(i + 1, j + 1, c) * f) * g; if (m >= 4) return { sol: v(0), ceu: v(1) }; const o = luz0(x, z), k = m / 4; return { sol: o.sol + (v(0) - o.sol) * k, ceu: o.ceu + (v(1) - o.ceu) * k }; };
  for (const c of X.col) if (c[2] === .7 && Math.abs(c[1] - 1.72) < .05) for (const z of [1.33, 2.12]) perto.obstaculos.push([c[0] + (c[0] < 7.75 ? .09 : -.09), z, .42, c[3]]); /* mesa e bancos: rente ao desenho, sem parede invisível nas pontas */ else perto.obstaculos.push(c);
  perto.obstaculos.push([7.75, 1.72, .55, 1.37]);
  for (let x = 4.95; x < 10.6; x += .3) { let a = 9, b = -9, y = 0; for (let z = -2.5; z < -1.1; z += .02) { const h = toras(x, z); if (h - perto.terreno(x, z) > .08) { a = Math.min(a, z); b = Math.max(b, z); y = Math.max(y, h); } } if (b > -9) perto.obstaculos.push([x, (a + b) / 2, .12, y]); } // toras da beira da água, onde estão desenhadas
  if (G.uTeto) [[qx, qz, qXm, qSm, qY + .1], ...X.somb.map(([x, z, r, y]) => [x, z, 1.17, 1.17, y])].forEach(([x, z, a, b, y], i) => { G.uTeto.value[i].set(x, z, a, b); G.uTetoY.value[i] = y; });
  /** altura do forro em cima do ponto (Infinity a céu aberto): a câmera não passa dela e a chuva não entra */
  const teto = perto.teto = (x, z) => { const a = Math.abs(x - qx), b = Math.abs(z - qz); if (a < qXm && b < qSm) return qY + qCai * (qSm - b); for (const [sx, sz, r, y] of X.somb) { const c = Math.cos(r), s = Math.sin(r), u = (x - sx) * c + (z - sz) * s, w = (x - sx) * s - (z - sz) * c; if (Math.abs(u) < 1.17 && Math.abs(w) < 1.17) return y; } return Infinity; };
  /** 0 a 1: quanto o ponto está protegido da chuva */
  perto.coberto = (x, z) => teto(x, z) < 99 ? 1 : 0;
  const api = { grupo, lampada: uLuzP.value, assentos, teto, naLaje, pecas, qualidade: 1, memoriaMB: mem / 1048576, atualizar() { uLam.value = clamp(1.05 - G.uBr.value) * 1.2; goteira.visible = (G.uGoteja || G.uChuva).value > .01; /* chuva.js: pinga mais um pouco depois que a chuva para */ } };
  const at = perto.atualizar; perto.atualizar = (dt, t) => { at(dt, t); api.atualizar(); }; return api;
}
