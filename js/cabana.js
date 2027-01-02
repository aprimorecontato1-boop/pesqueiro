// A cabana vista de fora: abertura do jogo e fundo da escolha da tralha. A cena foi calculada uma vez, com luz de verdade; aqui ela ganha vida por cima:
// água que anda com o reflexo, folha no vento, céu que passa, luz da janela, fumaça, névoa, pássaro, poeira e chuva. A câmera quase não se move.
//   const C = await criarCabana({ renderer, N, Q, base });  C.hora('tarde'); C.tamanho(w, h); C.atualizar(dt, t); N.quadro(C.cena, C.cam); C.livra();
// aoCansar(quadros): chamado uma vez se o aparelho ficar abaixo de 25 quadros por segundo por 2 s; aí quem chamou solta a cabana e mostra a foto parada
import * as THREE from './three.module.js';
const rad = v => v * Math.PI / 180, LUZ = v => ({ value: v }), V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// cada tempo: de que foto parte e o que muda por cima. cor = tinta; cinza = quanto perde de cor; nev = névoa geral; ar = cor da névoa; baixa = névoa correndo na água; chuva, vento, onda; lamp = força da luz acesa
const TEMPOS = {
  sol: { foto: 'sol', cor: [1, 1, 1], cinza: 0, nev: 0, ar: [.62, .66, .66], baixa: .30, chuva: 0, vento: 1, onda: 1, lamp: 1, ave: 1, po: 1 },
  tarde: { foto: 'tarde', cor: [1, 1, 1], cinza: 0, nev: 0, ar: [.62, .50, .38], baixa: .30, chuva: 0, vento: .8, onda: .8, lamp: 1.15, ave: 1, po: 1, se: { cor: [1.12, .86, .62], cinza: 0, lamp: 1.5 } },
  chuva: { foto: 'chuva', cor: [1, 1, 1], cinza: 0, nev: .05, ar: [.36, .39, .40], baixa: .25, chuva: .75, vento: 1.5, onda: 1.5, lamp: 1.2, ave: 0, po: 0, se: { cor: [.50, .55, .58], cinza: .55, nev: .35, lamp: 2 } },
  garoa: { foto: 'chuva', cor: [1.1, 1.1, 1.1], cinza: .05, nev: .22, ar: [.42, .45, .46], baixa: .4, chuva: .28, vento: .8, onda: .7, lamp: 1.1, ave: 0, po: 0, se: { cor: [.62, .66, .68], cinza: .5, nev: .45, lamp: 1.7 } },
  nevoa: { foto: 'chuva', cor: [1.15, 1.13, 1.08], cinza: .1, nev: .85, ar: [.55, .56, .54], baixa: .45, chuva: 0, vento: .35, onda: .4, lamp: 1.1, ave: 0, po: 0, se: { cor: [.72, .74, .74], cinza: .45, nev: 1, lamp: 1.6 } },
  temporal: { foto: 'chuva', cor: [.62, .66, .72], cinza: .1, nev: .25, ar: [.22, .25, .27], baixa: .15, chuva: 1.3, vento: 2.6, onda: 2.4, lamp: 1.7, ave: 0, po: 0, raio: 1, se: { cor: [.30, .34, .38], cinza: .6, nev: .45, lamp: 2.6 } },
};
const CHAMINE = [.95, 5.78, -4.75], AGUA = -.90, FOLGA = .965; // FOLGA: parte da foto que aparece; a sobra dá espaço para a câmera respirar
const CAB = 'precision highp float;precision highp int;', JAN = 'uniform vec4 jan;vec4 naTela(vec2 p){return vec4((p-jan.xy)/jan.zw*2.-1.,0.,1.);}'; // jan: pedaço da foto que cabe na tela (x, y, largura, altura), y para cima
const VS_TELA = CAB + 'in vec3 position;uniform vec4 jan;out vec2 u;void main(){u=jan.xy+(position.xy*.5+.5)*jan.zw;gl_Position=vec4(position.xy,0.,1.);}';
// Primeiro passo, em meia resolução: tudo o que se mexe. Sai em duas imagens: q0 = desvio da foto (x, y), névoa, brilho da água; q1 = céu que passou (rgb), luz acesa
const FS_MEXE = CAB + `in vec2 u;layout(location=0) out vec4 q0;layout(location=1) out vec4 q1;uniform sampler2D c0,c1,marca,ru;uniform vec4 k;uniform float t,troca,nev,baixa,chuva,vento,onda;uniform vec2 olho,abre;uniform vec3 cam,di,ci,fr;
vec3 ceu(vec2 p){vec3 a=texture(c0,p).rgb;a*=a*k.x;if(troca>0.){vec3 b=texture(c1,p).rgb;a=mix(a,b*b*k.y,troca);}return a;}
vec3 mk(vec2 p){return texture(marca,vec2(p.x,.5+clamp(p.y,.002,.998)*.5)).rgb;}
vec2 lon(vec2 p){vec2 q=texture(marca,vec2(p.x,clamp(p.y,.002,.998)*.5)).rg;return vec2(q.x*q.x,q.y);}
float rd(vec2 p){return texture(ru,p).r;}
vec2 anel(vec2 w,float e){vec2 s=vec2(0.);for(int i=0;i<2;i++){vec2 g=w*(3.1+float(i)*1.7)+float(i)*17.3,c=floor(g),f=fract(g)-.5;vec4 h=texture(ru,(c+.5)/64.);float a=fract(t*(.9+h.b*.5)+h.a);vec2 d=f-(h.rg-.5)*.45;float r=length(d),q=(r-a*.42)*26.;s+=d/(r+.01)*sin(q)*exp(-q*q*.12)*(1.-a)*step(h.b,e);}return s;}
void main(){
  float d=lon(u).x;d=lon(u+olho*d).x;vec2 p=u+olho*d; // a foto anda pouco no fundo e mais na frente
  vec3 m=mk(p);
  if(m.r>.02){float fd=.35+d*1.5,a=rd(p*vec2(1.3,.8)+vec2(t*.021*vento,t*.007)),b=rd(p*vec2(7.,5.)-vec2(t*.11,t*.05)*vento);p+=vec2((a-.5)*.0085+(b-.5)*.0028,(b-.5)*.0016)*m.r*vento*fd;}
  vec2 q=(u-.5)*2.*abre;vec3 r=fr+q.x*di+q.y*ci;float br=0.;
  if(m.g>.03&&r.y<-.004){float l=(${AGUA.toFixed(2)}-cam.y)/r.y;vec2 w=cam.xz+r.xz*l;float lo=1./(1.+l*.09);
    vec2 n=(texture(ru,w*vec2(.055,.13)+t*vec2(.006,.011)).rg+texture(ru,w*vec2(.17,.41)+t*vec2(-.013,.021)).gb*.7+texture(ru,w*vec2(.45,1.1)+t*vec2(.03,-.045)).br*.35-1.025)*onda;
    if(chuva>0.)n+=anel(w,min(chuva,1.)*.9)*.55*lo*min(chuva*1.3,1.);
    vec2 s=p+n*vec2(.0055,.016)*lo*m.g;p=mix(p,s,smoothstep(.35,.9,mk(s).g));br=max(0.,n.y*1.4+n.x*.5-.52)*lo*.20;}
  vec2 z=lon(p);vec3 cv=vec3(0.);if(z.y>.02)cv=(ceu(clamp(p+vec2(sin(t*.011)*.045,0.),.002,.998))-ceu(p))*z.y;
  float D=4./max(z.x,.012),fg=mix(1.-exp(-max(D-11.,0.)*.026*nev),.55*nev,z.y),bx=0.;
  if(D>19.&&z.y<.98){float nb=rd(vec2(p.x*1.5+t*.0055,p.y*3.2-t*.0011))*.65+rd(vec2(p.x*3.7-t*.008,p.y*7.+t*.002))*.35;bx=baixa*smoothstep(19.,46.,D)*exp(-max(cam.y+r.y*D+.9,0.)*.55)*(1.-z.y)*smoothstep(.36,.72,nb)*.75;}
  q0=vec4(p-u,clamp(fg+bx-fg*bx,0.,.94),br);q1=vec4(cv,m.b);}`;
// Segundo passo, na tela inteira: só lê a foto no lugar certo e junta o resto
const FS_TELA = CAB + `in vec2 u;out vec4 o;uniform sampler2D f0,f1,m0,m1;uniform vec4 k,jan;uniform float troca,cinza,claro,chama;uniform vec3 cor,ar;
void main(){vec2 v=(u-jan.xy)/jan.zw;vec4 a=texture(m0,v),b=texture(m1,v);vec2 p=u+a.xy;vec3 c=texture(f0,p).rgb;c*=c*k.x;if(troca>0.){vec3 d=texture(f1,p).rgb;c=mix(c,d*d*k.y,troca);}
  c+=b.rgb+a.w*(c*2.+ar*.25);c*=mix(1.,chama,b.a);float y=dot(c,vec3(.25,.65,.10));c=mix(c,vec3(y),cinza*(1.-b.a))*mix(cor,vec3(1.),b.a*.85);o=vec4(mix(c,ar*(1.+b.a*.4),a.z)*claro,1.);}`;
// chuva, fumaça, pássaros e poeira: um desenho para cada, tudo calculado na placa de vídeo a partir de um número sorteado
const VS_CHUVA = CAB + JAN + 'in vec3 position;in vec4 s;uniform float t,chuva,vento,pr;out vec2 v;out float a;void main(){float z=mix(.35,1.,s.z),ve=mix(1.5,2.5,s.w)*z,cp=mix(.012,.034,z)*(.7+.3*chuva),x=fract(s.x+t*.013*vento),y=1.12-fract(s.y+t*ve)*1.24;x+=(y-.5)*.035*vento;vec2 l=vec2(mix(.0005,.0011,z)/pr*.5,cp);v=position.xy;a=step(s.w,chuva*.8)*mix(.35,1.,z);gl_Position=vec4((vec2(x+position.y*l.y*.055*vento+position.x*l.x*2.,y+position.y*l.y)*2.-1.)*1.02,0.,1.);}';
const FS_CHUVA = CAB + 'in vec2 v;in float a;out vec4 o;uniform vec3 ar;void main(){float k=(1.-v.x*v.x)*smoothstep(-1.,.3,v.y)*smoothstep(1.,.8,v.y)*a*.22;if(k<.003)discard;o=vec4(ar*1.5,k);}';
const VS_FUMO = CAB + JAN + 'in vec3 position;in vec4 s;uniform float t,vento,pr;uniform vec3 boca;out vec2 v;out float a,g;void main(){float i=fract(s.x+t*(.055+.012*s.y)),r=boca.z*(.22+i*1.55);vec2 c=boca.xy+vec2((i*i*2.6*vento+sin(i*7.+s.z*6.+t*.3)*.22*i)*boca.z/pr*.9,i*(4.2-1.0*min(vento,2.))*boca.z);v=position.xy;g=s.w*6.28+t*.1;a=smoothstep(0.,.10,i)*(1.-i)*(1.-i);gl_Position=naTela(c+position.xy*vec2(r/pr,r));}';
const FS_FUMO = CAB + 'in vec2 v;in float a,g;out vec4 o;uniform vec3 ar;uniform sampler2D ru;void main(){float r=length(v);vec2 q=mat2(cos(g),sin(g),-sin(g),cos(g))*v;float n=texture(ru,q*.045+g).r*.6+texture(ru,q*.11+g*.3).g*.4,k=smoothstep(1.,.1,r+(n-.5)*1.1)*a*.34;if(k<.003)discard;o=vec4(ar*1.15,k);}';
const VS_AVE = CAB + JAN + 'in vec3 position;in vec4 s;uniform float t,ave,pr,topo;out float a;void main(){float c=mod(t*.016+s.w*.05,1.6),b=sin(t*(6.5+s.z*2.)+s.x*20.)*smoothstep(-.3,.5,sin(t*.8+s.y*9.));vec2 p=vec2(1.25-c+s.x*.12,topo+s.y*.045+sin(t*.25+s.z*6.)*.006);float e=mix(.0040,.0062,s.z);vec2 q=vec2(position.x,position.y+abs(position.x)*b*.75);a=ave;gl_Position=naTela(p+q*vec2(e/pr,e));if(ave<.01)gl_Position=vec4(2.,2.,0.,1.);}';
const FS_AVE = CAB + 'in float a;out vec4 o;void main(){o=vec4(.045,.05,.05,a*.85);}';
const VS_PO = CAB + JAN + 'in vec3 position;in vec4 s;uniform float t,po,vento,pr;out vec2 v;out float a;void main(){float z=s.z;vec2 p=vec2(fract(s.x+t*.006*(.4+z)*vento+sin(t*.21+s.w*40.)*.012),.10+.50*fract(s.y+t*.0035*(s.w-.35)+sin(t*.17+s.x*30.)*.01));v=position.xy;float e=mix(.0007,.0019,z*z);a=po*(.35+.65*sin(t*(.6+s.w)+s.x*50.)*.5+.3)*smoothstep(.0,.15,p.x)*smoothstep(1.,.85,p.x);gl_Position=naTela(p+position.xy*vec2(e/pr,e));if(po<.01)gl_Position=vec4(2.,2.,0.,1.);}';
const FS_PO = CAB + 'in vec2 v;in float a;out vec4 o;uniform vec3 ar;void main(){float k=smoothstep(1.,.0,length(v))*max(a,0.)*.42;if(k<.003)discard;o=vec4(ar*1.9,k);}';

export async function criarCabana({ renderer, N, Q = {}, base = 'cabana/', aoCansar } = {}) {
  const J = await (await fetch(base + 'fachada.json')).json(), cena = new THREE.Scene(), cam = new THREE.Camera(), lixo = [], C = { cena, cam, tempo: '', deitado: false, vigia: false };
  const carrega = async arq => { const x = await new THREE.TextureLoader().loadAsync(base + arq); x.colorSpace = THREE.NoColorSpace; x.generateMipmaps = false; x.minFilter = x.magFilter = THREE.LinearFilter; x.wrapS = x.wrapT = THREE.ClampToEdgeWrapping; x.needsUpdate = true; return x; };
  // ruído liso que emenda nas bordas: move folha, água e névoa
  let sm = 7; const sorte = () => (sm = (sm * 16807) % 2147483647) / 2147483647, nr = 64, ru = new THREE.DataTexture(Uint8Array.from({ length: nr * nr * 4 }, () => sorte() * 256), nr, nr); ru.wrapS = ru.wrapT = THREE.RepeatWrapping; ru.minFilter = ru.magFilter = THREE.LinearFilter; ru.needsUpdate = true; lixo.push(ru);
  const U = { f0: LUZ(null), f1: LUZ(null), c0: LUZ(null), c1: LUZ(null), marca: LUZ(null), ru: LUZ(ru), k: LUZ(new THREE.Vector4(1, 1, 0, 0)), t: LUZ(0), troca: LUZ(0), claro: LUZ(1), chama: LUZ(1), m0: LUZ(null), m1: LUZ(null), olho: LUZ(V2()), abre: LUZ(V2()), jan: LUZ(new THREE.Vector4(0, 0, 1, 1)), pr: LUZ(1), topo: LUZ(.78), boca: LUZ(V3(.5, .5, .02)), cam: LUZ(V3(0, 0, 0)), di: LUZ(V3(1, 0, 0)), ci: LUZ(V3(0, 1, 0)), fr: LUZ(V3(0, 0, -1)), cor: LUZ(V3(1, 1, 1)), ar: LUZ(V3(.6, .6, .6)) };
  const NUM = ['nev', 'baixa', 'chuva', 'vento', 'onda', 'lamp', 'cinza', 'ave', 'po']; for (const n of NUM) U[n] = LUZ(0);
  const camada = (geo, vs, fs, ordem, mist) => { const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: !!mist, uniforms: U, vertexShader: vs, fragmentShader: fs, side: THREE.DoubleSide }), o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = ordem; cena.add(o); lixo.push(geo, m); return o; };
  const tela = new THREE.BufferGeometry(); tela.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); camada(tela, VS_TELA, FS_TELA, 0);
  const meia = new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }), cenaM = new THREE.Scene(); [U.m0.value, U.m1.value] = meia.textures; lixo.push(meia);
  { const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: U, vertexShader: VS_TELA, fragmentShader: FS_MEXE }), o = new THREE.Mesh(tela, m); o.frustumCulled = false; cenaM.add(o); lixo.push(m); }
  const tq = V2(), mexe = () => { renderer.getDrawingBufferSize(tq); const a = Math.max(4, tq.x >> 1), b = Math.max(4, tq.y >> 1); if (meia.width !== a || meia.height !== b) meia.setSize(a, b); const v = renderer.getRenderTarget(); renderer.setRenderTarget(meia); renderer.render(cenaM, cam); renderer.setRenderTarget(v); };
  const muitos = (n, P, I) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.setAttribute('s', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, sorte), 4)); g.instanceCount = n; return g; }, QP = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], QI = [0, 1, 2, 0, 2, 3];
  const ave = camada(muitos(5, [0, .10, 0, 0, -.12, 0, 1, .02, 0, -1, .02, 0, .45, .16, 0, -.45, .16, 0], [0, 1, 4, 4, 1, 2, 0, 5, 1, 5, 3, 1]), VS_AVE, FS_AVE, 1, 1), fumo = camada(muitos(16, QP, QI), VS_FUMO, FS_FUMO, 2, 1), po = camada(muitos(Q.celular ? 46 : 80, QP, QI), VS_PO, FS_PO, 3, 1), gota = camada(muitos(Q.celular ? 560 : 900, QP, QI), VS_CHUVA, FS_CHUVA, 4, 1); fumo.name = 'fumaça';

  let W = innerWidth, H = innerHeight, vez = 0, morto = false, dorme = false, alvo = null, atual = null, chao = 0, raio = 0, prox = 6, fim = null; const guarda = {}; // guarda: fotos na memória, no máximo duas
  const lado = () => W > H ? 'deitado' : 'pe', tem = (f, q) => J.forca[f + '_' + q] !== undefined;
  const receita = (n, q) => { const T = TEMPOS[n] || TEMPOS.sol, f = tem(T.foto, q) ? T.foto : 'sol'; return { ...T, ...(f !== T.foto ? T.se : {}), foto: f }; };
  const pega = (f, q) => guarda[f + '_' + q] ||= Promise.all([carrega(`f_${f}_${q}.webp`), carrega(`c_${f}_${q}.webp`), carrega(`m_${q}.webp`)]).then(([a, b, m]) => ({ a, b, m, q, id: f + '_' + q, k: J.forca[f + '_' + q] })).catch(e => { delete guarda[f + '_' + q]; throw e; });
  const solta = g => { delete guarda[g.id]; g.a.dispose(); g.b.dispose(); g.m.dispose(); };
  const poe = (g, i) => { U['f' + i].value = g.a; U['c' + i].value = g.b; U.k.value[i ? 'y' : 'x'] = g.k; if (!i) U.marca.value = g.m; };
  // olhar: a câmera chega perto de um ponto da foto e volta. inteira = janela inteira; F = [x, y, quanto] de agora. Nunca sai da parte boa da foto
  const inteira = new THREE.Vector4(0, 0, 1, 1), F = [.5, .5, 1], F0 = [0, 0, 1], F1 = [0, 0, 1]; let fT = 0, fD = 0; const aponta = () => { const z = F[2], w = inteira.z * z, h = inteira.w * z, m = (1 - FOLGA) / 2, k = Math.min(1, (1 - z) / .12), p = (c, t, b, T) => { const a = b + T / 2 + (c - b - T / 2) * k; return Math.min(1 - m - t, Math.max(m, a - t / 2)); }; U.jan.value.set(p(F[0], w, inteira.x, inteira.z), p(F[1], h, inteira.y, inteira.w), w, h); };
  C.olhar = ([x, y, z], s) => { for (let i = 0; i < 3; i++) { F0[i] = F[i]; F1[i] = z > .995 && i < 2 ? F[i] : [x, y, z][i]; } fT = 0; fD = s; if (!s) { for (let i = 0; i < 3; i++) F[i] = F1[i]; aponta(); } };
  const anda = dt => { if (!fD) return; fT = Math.min(fD, fT + dt); const a = fT / fD, k = a < .5 ? 4 * a * a * a : 1 - (2 - 2 * a) ** 3 / 2; for (let i = 0; i < 3; i++) F[i] = F0[i] + (F1[i] - F0[i]) * k; if (a >= 1) fD = 0; aponta(); };
  const enquadra = q => { const c = J.cam[q], a = rad(c.giro), b = rad(c.sobe), tx = Math.tan(rad(c.abre / 2)); U.cam.value.set(c.p[0], c.p[2], -c.p[1]); U.fr.value.set(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)); U.di.value.set(Math.cos(a), 0, Math.sin(a)); U.ci.value.crossVectors(U.di.value, U.fr.value); U.abre.value.set(tx, tx / c.prop); U.pr.value = c.prop;
    // a foto cobre a tela inteira; o que sobra é cortado longe da casa
    const r = W / H; let w = FOLGA, h = FOLGA; if (r > c.prop) h = FOLGA * c.prop / r; else w = FOLGA * r / c.prop; const cx = q === 'pe' ? .52 : .36, cy = q === 'pe' ? .60 : .48, lim = (v, t) => Math.min(1 - t - (1 - FOLGA) / 2, Math.max((1 - FOLGA) / 2, v)); inteira.set(lim(cx - w * (q === 'pe' ? .5 : .30), w), lim(cy - h * (q === 'pe' ? .62 : .52), h), w, h); aponta();
    const v = V3(...CHAMINE).sub(U.cam.value), z = v.dot(U.fr.value), alt = 1 / (z * U.abre.value.y * 2); U.boca.value.set(.5 + v.dot(U.di.value) / z / U.abre.value.x / 2, .5 + v.dot(U.ci.value) / z / U.abre.value.y / 2, alt); U.topo.value = q === 'pe' ? .77 : .90; C.deitado = q !== 'pe'; };
  const valores = (T, k) => { for (const n of NUM) U[n].value += ((T[n] || 0) - U[n].value) * k; U.cor.value.lerp(V3(...T.cor), k); U.ar.value.lerp(V3(...T.ar), k); };
  const troca = async (seco) => { const q = lado(), T = receita(C.tempo, q), n = ++vez; alvo = T; const g = await pega(T.foto, q); if (morto) return solta(g); if (n !== vez) { if (g !== atual && g !== fim) solta(g); return; }
    if (fim && fim !== g) { const v = atual; atual = fim; poe(atual, 0); fim = null; U.troca.value = 0; if (v && v !== atual && v !== g) solta(v); } if (g === atual) { fim = null; U.troca.value = 0; if (seco) valores(T, 1); return; }
    if (seco || !atual || atual.q !== q) { const v = atual; atual = g; fim = null; poe(g, 0); poe(g, 1); U.troca.value = 0; enquadra(q); valores(T, 1); if (v) solta(v); } else { fim = g; poe(g, 1); } };
  C.hora = (nome, seco) => { nome = TEMPOS[nome] ? nome : 'sol'; if (nome === C.tempo && !seco && !dorme) return Promise.resolve(); C.tempo = nome; dorme = false; return troca(seco).catch(e => console.warn('cabana, tempo', nome, e && e.message)); };
  C.tamanho = (w, h) => { W = w; H = h; if (dorme) return; if (atual && atual.q === lado()) enquadra(atual.q); else return troca().catch(e => console.warn('cabana, tamanho', e && e.message)); };
  // ao entrar no lago: solta as fotos e os alvos da placa de vídeo; C.hora(...) traz de volta
  C.dorme = () => { if (morto || dorme) return; dorme = true; vez++; for (const g of new Set([atual, fim])) if (g) solta(g); atual = fim = null; U.troca.value = 0; for (const n of ['f0', 'f1', 'c0', 'c1', 'marca']) U[n].value = null; meia.dispose(); ru.dispose(); };
  Object.defineProperty(C, 'pronta', { get: () => !!atual });
  C.atualizar = (dt, t) => { if (morto || dorme || !atual) return; if (N) { N.olho = 1; N.escuro = 0; } /* o lago deixa o olho acostumado à luz dele */ U.t.value = t % 3600; if (alvo && atual && atual.q === lado()) valores(alvo, 1 - Math.exp(-dt * 2.2));
    if (fim) { U.troca.value = Math.min(1, U.troca.value + dt / 1.1); if (U.troca.value >= 1) { const v = atual; atual = fim; fim = null; poe(atual, 0); U.troca.value = 0; if (v !== atual) solta(v); } }
    anda(dt); U.olho.value.set(Math.sin(t * .13) * .011 + Math.sin(t * .31) * .002, Math.sin(t * .17 + 1) * .0035); // respiro da câmera
    ave.visible = U.ave.value > .01; po.visible = U.po.value > .01; gota.visible = U.chuva.value > .01;
    raio = Math.max(0, raio - dt * 5); if (alvo && alvo.raio && (prox -= dt) < 0) { raio = 1; prox = chao++ % 3 === 0 ? .18 : 5 + sorte() * 9; } U.claro.value = 1 + raio * raio * 1.6; U.chama.value = Math.max(0, U.lamp.value + .10 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + .05 * Math.sin(t * 17)); if (atual) mexe(); ritmo(); };
  // celular que não dá conta (só conta com C.vigia = true, que o jogo liga quando o lago acaba de carregar): se metade dos quadros de 2 s seguidos passar de 40 ms (menos de 25 por segundo), avisa uma vez por aoCansar e o jogo volta para a foto parada. Tranco solto de carregamento não conta
  let ult = 0, ini = 0; const T = []; const ritmo = () => { const a = performance.now(), d = a - ult; ult = a; if (!C.vigia || d > 1000) { T.length = 0; ini = a; return; } T.push(d); if (a - ini < 2000) return; T.sort((x, y) => x - y); const m = T[T.length >> 1]; C.quadros = Math.round(1000 / m); T.length = 0; ini = a; if (m > 40 && !C.cansou) { C.cansou = true; aoCansar && aoCansar(C.quadros); } };
  C.livra = () => { if (morto) return; morto = true; vez++; for (const g of new Set([atual, fim])) if (g) solta(g); for (const x of lixo) x.dispose(); cena.clear(); };
  C.tempo = 'sol'; await troca(true); if (N && N.aquece) await N.aquece(cena, cam); return C;
}
