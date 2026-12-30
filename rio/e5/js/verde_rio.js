// COPIA de verde_casa.js para o rio (etapa 3). Mudancas: ver LEIAME.md
// Árvores, moitas, palmeiras e samambaias do lago da cabana. Cada espécie é uma malha só (tronco com casca e raiz + ramos de folha), copiada para todos os lugares:
// de perto vai inteira, a meia distância com menos ramos, e de longe vira uma imagem dela mesma, fotografada aqui na abertura do jogo (cor e relevo), que recebe a mesma luz.
// Dados: lagocasa/dados/verde_arv.json (malhas) e verde_lugar.json (lugares). Feito por verde/py/arvore.py, pacote_arv.py e lugares.py. (dono: verde)
import * as THREE from '/pesqueiro/js/three.module.js';
import { bin } from '/pesqueiro/js/pacote.js';
import { fx, clamp } from '/pesqueiro/js/glob.js';
import { abre } from '/pesqueiro/js/perto.js';
const val = v => ({ value: v }), TAU = Math.PI * 2;
const CASCA = { sombra: 2, angico: 2, jovem: 1, palma: 3 }, LIM = { sombra: [9, 22], angico: [9, 22], jovem: [9, 20], palma: [12, 32], moita1: [7, 15], moita2: [7, 16], samam: [99, 14] }, TROCA = [20.5, 22], RAIO = { sombra: .36, angico: .28, jovem: .20, palma: .22 };
// luz na folhagem: a mesma conta para o ramo de perto e para a imagem de longe
const FOLHA = `
#define CH 2.3

vec3 luzFolha(vec3 c,vec3 n,vec3 V,float ceu,float so,float flor){float d=dot(n,uSol),cs=max(-dot(V,uSol),0.),fv=smoothstep(-.35,.35,dot(n,V)),noite=smoothstep(3.,.4,uSolC.r);
c*=mix(1.,.55+.45*smoothstep(.10,.8,ceu),flor);vec3 lu=vec3(dot(c,vec3(.3,.6,.1)));c=mix(lu*vec3(1.02,1.,.80),c,mix(.74,1.,flor));/* no escuro o olho quase não vê cor */c=mix(c,lu*vec3(.40,.44,.48),noite*mix(.62,.80,flor));
// folha fina: o que bate de um lado atravessa e sai do outro, mais claro e mais amarelo. Por baixo da copa é isso que se vê
vec3 q=c*mix(vec3(.96,1.22,.80),vec3(1.12),flor),lz=uSolC*uSol.y;so=mix(.20,1.,so);
float fr=max(d,0.)*fv+max(-d,0.)*(1.-fv),tr=(max(d,0.)*(1.-fv)+max(-d,0.)*fv)*.72+.05+.50*cs*cs*cs;
vec3 am=ambi(vec3(.98,1.12,1.32)*(.58+.60*ceu))*(.74+.26*max(n.y,-.6))+lz*(vec3(.070,.072,.036)+vec3(.050,.056,.022)*(1.-fv));
vec3 r=.3183*(uSolC*so*(c*fr*.92+q*tr)+am*mix(c*1.42,q*2.15,1.-fv)*(1.-.12*flor));r*=1.-mix(.46,.82,flor)*noite;
vec3 h=normalize(V+uSol+1e-4);r+=uSolC*so*fr*pow(max(dot(n,h),0.),26.)*.010*(1.-flor);
if(uMolhado>.002)r=r*(1.-.20*uMolhado)+uMolhado*am*ceu*.318*(.006+.035*pow(max(1.-abs(dot(n,V)),0.),4.));return r;}
float pontilha(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}
`;
// cada ramo é uma placa que nasce no galho (P) e aponta para Y. Ela gira em volta do próprio cabo até ficar de frente para V: nunca é vista de quina nem esticada.
// Tudo aqui sai do ramo, e não do canto: os 4 cantos andam juntos. a, b: balanço do ramo em volta do pé, em radianos
const CARTAO = `
#ifndef CH
#define CH 2.3
#endif

vec3 cartao(vec3 P,vec3 Y,vec3 V,float a,float b,float h){float L=length(Y);vec3 y=Y/max(L,1e-5);y=normalize(y-V*dot(y,V)*.82);vec3 x=cross(y,V);float s=length(x);x/=max(s,1e-4);vec3 n=cross(x,y);float r=(h-.5)*1.15;x=x*cos(r)+n*sin(r);n=cross(x,y);
y=normalize(y+x*a+n*b);x=normalize(x-y*dot(x,y));int q=gl_VertexID&3;return (x*((q==1||q==2)?.5:-.5)+y*(q>1?1.:0.))*L*smoothstep(.22,.60,s);}
float sorte(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*4375.85);}
`;
import { formasRio, CASCAS, LIMS } from '/pesqueiro/rio/e4/js/formas_rio.js';
Object.assign(CASCA, CASCAS); Object.assign(LIM, LIMS);
// CH: metros acima da água de hoje até onde a cheia sobe (marca reta em todas as árvores)
export async function criarVerde({ renderer: r, grupo, chao, verde, leve, tipos }) {
  const tl = new THREE.TextureLoader(), an = Math.min(4, r.capabilities.getMaxAnisotropy()), tex = (n, cor, rep, a = 1) => tl.loadAsync(`lagocasa/img/verde_${n}.webp`).then(t => { t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = a; t.premultiplyAlpha = false; r.initTexture && r.initTexture(t); return t; });
  const [D, LG, tR, tRn, c1, c2, c3, n1, n2] = await Promise.all([bin('lagocasa/dados/verde_arv.json').then(abre), 0, tex('ramos', 1, 0, 2), tex('ramos_n', 0, 0), tex('casca1', 1, 1, an), tex('casca2', 1, 1, an), tex('casca3', 1, 1, 2), tex('casca1_n', 0, 1), tex('casca2_n', 0, 1)]);
  const cab = D.cab, nomes = Object.keys(cab), LIN = 4, CC = [null, [c1, n1], [c2, n2], [c3, n1]];
  // ---------- malhas ----------
  const fatia = (A, k, [a, n], T) => new THREE.BufferAttribute(A.subarray(a * k, (a + n) * k), k, T);
  const E = {}; for (const n of nomes) { const c = cab[n]; E[n] = { n, c, at: { position: fatia(D.p, 3, c.v, false), aO: fatia(D.o, 3, c.v, false), aN: fatia(D.n, 4, c.v, true), aU: fatia(D.u, 2, c.v, false) }, ix: c.i.map(([a, l]) => new THREE.BufferAttribute(D.i.subarray(a, a + l), 1)), L: [], k: LIM[n], h: c.h, r: c.r }; }
  formasRio(E, D); nomes.splice(0, nomes.length, ...Object.keys(E).filter(n => tipos.includes(n))); for (const e of Object.values(E)) { cab[e.n] = e.c; e.k = LIM[e.n]; }
  nomes.forEach((n, i) => { E[n].i = i; });
  const H = (x, z, s) => { let n = Math.imul(Math.round(x * 64), 374761393) + Math.imul(Math.round(z * 64), 668265263) + Math.imul(s, 2246822519 | 0) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 2246822519 | 0); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const faz = ([t, x, z, g, e, cor, ate]) => { const mo = t.startsWith('moita'), ba = mo || t === 'samam', v = .36 + .36 * H(x, z, 41) + (H(x, z, 42) < .10 ? .16 : 0), am = -.10 + (H(x, z, 43) - .5) * .14 + (mo ? (H(x, z, 44) < .5 ? -.16 : .13) : 0), y = chao.altura0(x, z), G = t === 'galho', q = G ? null : E[t];
    return { t, x, z, g, e, y: G ? Math.max(y, -.25) : y - (mo ? .28 * e : .03), i: G ? [1, 1, 1] : [v * (1 + am), v, v * (.92 - Math.abs(am + .16) * .9)], s: H(x, z, 45) * .98 + .01 + (ba ? 2 : t === 'jauari' ? -1 : 0), h: G ? 1 : q.h * e, r: G ? 2 : q.r * e, E: q, ate: ate || 1e9, fino: !G && !ba && H(x, z, 46) < .4, d: 0, k: -1 }; };
  // ---------- material: tronco e folha no mesmo desenho ----------
  const VS = `
float cg=cos(iM.w),sg=sin(iM.w);mat2 ro=mat2(cg,-sg,sg,cg);vec3 pc=position*.001,of=aO*.000125*iS.y;pc.xz=ro*pc.xz;of.xz=ro*of.xz;pc*=iS.x;of*=iS.x;vec3 ce=iM.xyz+pc;
// vento: a árvore inteira verga junto e devagar (tronco, galho e folha pela mesma conta), a rajada passa pela mata como onda; com brisa quase não mexe
float rt=rajada(iM.xz),rl=rajada(ce.xz),fa=iS.w*6.28+iM.x*.13,h=clamp(pc.y,0.,12.),fo=uVento*(.10+.90*rt*rt);ce.xz+=(vec2(.92,.39)*(.45+.55*sin(uT*.85+fa))+vec2(-.39,.92)*.28*sin(uT*.62+fa*1.7))*h*h*.0019*fo;
vTr=abs(aN.w)<.5/127.?1.:0.;vJau=step(iS.w,-.001);vArv=step(iS.w,1.5)*step(iM.y,2.2);float hs=sorte(position*.001+.37);
if(aN.w<-.5/127.){float fb=dot(ce,vec3(.85,.45,.65))+hs*1.3,fr=uVento*(.09+.91*rl*rl);vec3 Vc=uPasse>.5?uSol:normalize(cameraPosition-ce);of=cartao(ce,of,Vc,fr*(.044*sin(uT*1.55+fb)+.016*sin(uT*3.1+fb*2.3)),fr*.030*sin(uT*1.25+fb*1.4),hs);of*=smoothstep(0.,.22,(1.-iS.z)*1.22-hs);if(vArv>.5&&uPasse<.5)of*=mix(1.,smoothstep(-.35,.25,ce.y+min(of.y,0.)-CH),1.);}
if(uPasse<.5)of*=smoothstep(1.6,2.8,distance(ce,cameraPosition)); /* ramo em cima da câmera não tapa a tela */
vec3 no=aN.xyz;no.xz=ro*no.xz;vNo=no;vCu=aU/4096.;vCeu=abs(aN.w);vPe=pc.y;vTin=iC;vTo=fract(sin(dot(floor(pc*2.7+iS.w*9.),vec3(12.7,31.1,74.7)))*4375.85);
vec3 transformed=ce+of;vSo=uPasse>.5?1.:vTr>.5?1.:solar1(ce+of*.6+uSol*.30);vFade=iS.z;vRj=rl*uVento;vTal=pc.y>2.6?1.:0.;`;
  const mat = k => { const m = verde({ tR: val(tR), tRn: val(tRn), tCas: val(CC[k || 1][0]), tCasN: val(CC[k || 1][1]) }, VS,
    'attribute vec3 aO;attribute vec4 aN,iM,iS;attribute vec2 aU;attribute vec3 iC;uniform vec3 uSol;uniform float uPasse;varying vec3 vNo,vTin;varying vec2 vCu;varying float vTr,vCeu,vPe,vTo,vSo,vFade,vRj,vTal,vArv,vJau;' + CARTAO,
    'uniform sampler2D tR,tRn,tCas,tCasN;varying vec3 vNo,vTin;varying vec2 vCu;varying float vTr,vCeu,vPe,vTo,vSo,vFade,vRj,vTal,vArv,vJau;' + FOLHA + 'vec3 vira(vec3 n0,vec2 uv,vec3 nm){vec3 q0=dFdx(vGW),q1=dFdy(vGW);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,n0),b=cross(n0,q0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float m=max(dot(T,T),dot(B,B));float k=m>1e-14?inversesqrt(m):0.;return normalize(T*k*nm.x+B*k*nm.y+n0*nm.z);}', `
if(vTr>.5&&vFade>.93)discard;/* na troca os ramos somem um a um, sem pontilhado */vec3 V=normalize(cameraPosition-vGW),n0=normalize(vNo);float ds=distance(cameraPosition,vGW);
if(vTr>.5){vec3 c=texture2D(tCas,vCu).rgb;diffuseColor.a=1.;if(uPasse<.5){vec3 n=n0;if(ds<16.){vec3 nm=texture2D(tCasN,vCu).xyz*2.-1.;nm.xy*=1.25*smoothstep(16.,9.,ds);nm.z=sqrt(max(.05,1.-dot(nm.xy,nm.xy)));n=vira(n0,vCu,nm);}
float mu=texture2D(tNev,vGW.xz*.7+vGW.y*.45).r,li=dot(c,vec3(.3,.6,.1)),ms=smoothstep(.42,.72,mu+.42*exp(-vPe*1.3)-.08)*smoothstep(3.4,.6,vPe);float ang=atan(n0.x,n0.z),mq=texture2D(tNev,vec2(ang*.16+vGW.x*.05,vGW.y*.10+vGW.z*.07)).g,mr=texture2D(tNev,vec2(ang*.9,vGW.y*.22+vGW.x)).r,mc=vArv*smoothstep(.20,-.24,vGW.y-CH-(mq-.5)*.75-(mr-.5)*.55)*(.80+.35*(mu-.3));ms*=1.-mc;c=mix(c,vec3(.050,.066,.020)*(.35+7.*li),ms*.45);c=mix(c*mix(vec3(1.),vec3(1.95,1.92,1.80),vArv*smoothstep(5.5,2.6,vGW.y)),vec3(dot(c,vec3(.33)))*vec3(.30,.26,.22)+vec3(.003,.002,.0015),clamp(mc,0.,1.)*.86);if(vJau>.5){float an=fract(vPe*5.7+.6*mu+.10*sin(ang*2.+vPe)),es=smoothstep(.50,.62,an)*smoothstep(1.,.88,an);float pr0=dot(c,vec3(.33));c=mix(vec3(.058,.047,.034)*(.55+pr0*3.),vec3(.016,.012,.009),es*.80*(.6+.7*mu))*mix(1.,.45,clamp(mc,0.,1.));}c*=mix(.62,1.,smoothstep(.0,.55,vPe));
float so=solar1(vGW+n0*.06)*sombraP(vGW),nl=max(dot(n,uSol),0.),ce=mix(.95,.70,smoothstep(1.8,5.5,vPe));vec3 am=ambi(vec3(.98,1.14,1.52)*ce)*(.62+.38*n.y)+uSolC*uSol.y*vec3(.040,.036,.018);c*=1.30;diffuseColor.rgb=.3183*c*(uSolC*so*nl+am*1.25)*(1.-.40*smoothstep(3.,.4,uSolC.r));
if(uMolhado>.002)diffuseColor.rgb=diffuseColor.rgb*mix(vec3(1.),vec3(.60,.57,.55),uMolhado)+uMolhado*am*.318*(.015+.07*pow(max(1.-max(dot(n,V),0.),0.),4.));}}
else{vec4 x=texture2D(tR,vCu);if(uPasse<.5){vec3 g0=normalize(cross(dFdx(vGW),dFdy(vGW))+1e-9);x.a*=smoothstep(.06,.24,abs(dot(g0,V)));}diffuseColor.a=recorte(uPasse>.5?x.a*1.3:x.a,vCu,vec2(2048.,1280.));if(uPasse<.5){float flor=step(.5,abs(vTin.r-vTin.g)*3.2);vec3 n=n0,g=normalize(cross(dFdx(vGW),dFdy(vGW))+1e-9);
if(ds<22.){if(dot(g,n0)<0.)g=-g;vec3 nm=texture2D(tRn,vCu).xyz*2.-1.;n=normalize(mix(n,vira(g,vCu,normalize(nm+vec3(0.,0.,.25))),.50*smoothstep(22.,14.,ds)));}
vec3 c=x.rgb*vTin*mix(1.,.72+.56*vTo,1.-.55*flor);c*=1.+.13*vRj*sin(uT*6.+vCu.x*190.+3.*sin(vCu.y*140.+uT*1.7));/* tremor da folha: só no brilho */c*=mix(clamp(dot(x.rgb,vec3(.3,.6,.1))*17.,.35,2.1),1.,.45+.55*flor);c=mix(c,c*vec3(1.22,1.02,.70),step(.86,vTo)*(1.-flor)*.55);if(vCu.y<.2)c*=vec3(1.0,.74,.78);/* folha da palmeira */c*=mix(1.,mix(.42,1.06,smoothstep(.62,.84,vCeu)),vTal);vec2 pf=vGW.xz+vGW.y*vec2(.62,-.45);float fres=.34+1.35*smoothstep(.40,.62,texture2D(tNev,pf*.085).r*.6+texture2D(tNev,pf*.31+.4).r*.4);c*=mix(vec3(1.),vec3(1.04,1.16,1.),vTal);if(flor<.5){c*=vec3(.70,.82,.68);fres*=.45;}c=mix(c,dot(c,vec3(.3,.6,.1))*vec3(.80,.62,.42),.75*smoothstep(CH+.08,CH-.08,vGW.y)*smoothstep(-.4,.2,vArv-.5));diffuseColor.rgb=luzFolha(c,n,V,vCeu*mix(1.,1.25,flor),vSo*sombraP(vGW)*smoothstep(-.20,.16,vCeu)*mix(1.,mix(.24,1.12,smoothstep(-.50,.45,dot(n0,uSol)))*mix(.50,1.18,smoothstep(.38,.74,vCeu))*fres,vTal),flor);}}`, 'verde arvore');
    const o = m.onBeforeCompile; m.onBeforeCompile = s => { o(s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition=viewMatrix*vec4(transformed,1.);gl_Position=projectionMatrix*mvPosition;'); }; m.customProgramCacheKey = () => 'verde arvore'; return m; };
  const mats = [0, 1, 2, 3].map(k => k ? mat(k) : null);
  const inst = n => { const a = { iM: new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), iS: new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), iC: new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3) }; for (const k in a) a[k].setUsage(THREE.DynamicDrawUsage); return a; };
  const poeI = (a, i, t, lf, fade) => { a.iM.array.set([t.x, t.y, t.z, t.g], i * 4); a.iS.array.set([t.e, lf, fade, t.s], i * 4); a.iC.array.set(t.i, i * 3); };
  const malha = (e, l, n) => { const g = new THREE.InstancedBufferGeometry(); for (const k in e.at) g.setAttribute(k, e.at[k]); g.setIndex(e.ix[l]); const a = inst(n); for (const k in a) g.setAttribute(k, a[k]); g.instanceCount = 0; const m = new THREE.Mesh(g, mats[CASCA[e.n] || 1]); m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = 'verde ' + e.n; return { g, a, m, n: 0 }; };
  // ---------- imagem de longe: cada espécie de dois lados, cor e relevo ----------
  const TI = nomes.length, LADO = leve ? 256 : 420, VI = 2, AW = Math.ceil(TI / LIN) * VI * LADO, AH = LIN * LADO, alvo = k => new THREE.WebGLRenderTarget(AW / k, AH / k, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), aC = alvo(1), aNo = alvo(2), cel = i => [(i / LIN | 0) * VI * LADO, i % LIN * LADO];
  { const mb = new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, toneMapped: false, uniforms: { tR: val(tR), tCas: val(c1), uN: val(0), tRn: val(tRn) }, vertexShader: 'attribute vec3 aO;attribute vec4 aN;attribute vec2 aU;varying vec2 u;varying vec3 n,w;varying float t,h;' + CARTAO + 'void main(){vec3 p=position*.001,o=aO*.000125;if(aN.w<-.5/127.)o=cartao(p,o,normalize(vec3(cameraPosition.x,.0,cameraPosition.z)),0.,0.,sorte(p+.37));w=p+o;u=aU/4096.;n=aN.xyz;t=abs(aN.w);h=w.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: 'varying vec2 u;varying vec3 n,w;varying float t,h;uniform sampler2D tR,tCas,tRn;uniform float uN;void main(){bool tr=t<.5/127.;vec4 x=tr?vec4(texture2D(tCas,u).rgb,1.):texture2D(tR,u);if(x.a<.12)discard;float al=tr?1.:(u.y<.21?smoothstep(.40,.78,x.a):smoothstep(.12,.62,x.a));vec3 k=normalize(n);if(!tr){vec3 g=normalize(cross(dFdx(w),dFdy(w))+1e-9);if(dot(g,k)<0.)g=-g;k=normalize(k+g*.95);}gl_FragColor=uN>.5?vec4(k*.5+.5,tr?.16:max(t,.24)):vec4(sqrt(x.rgb),al);}' });
    const cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, 0, .1, 60), al = r.getRenderTarget(), ac = r.autoClear, cc = new THREE.Color(), ca = r.getClearAlpha(); r.getClearColor(cc); r.autoClear = false;
    const lisa = new THREE.WebGLRenderTarget(AW, AH, { samples: 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), cq = new THREE.Scene(), mq = new THREE.ShaderMaterial({ toneMapped: false, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { t: val(lisa.texture) }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,u);}' }), pq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mq); pq.frustumCulled = false; cq.add(pq);
    for (const fim of [aC, aNo]) { const t = lisa; r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); mb.uniforms.uN.value = fim === aNo ? 1 : 0;
      nomes.forEach((n, i) => { const e = E[n], g = new THREE.BufferGeometry(); for (const k in e.at) g.setAttribute(k, e.at[k]); g.setIndex(e.ix[0]); const m = new THREE.Mesh(g, mb); m.frustumCulled = false; mb.uniforms.tCas.value = CC[CASCA[n] || 1][0]; cena.add(m); const [X, Y] = cel(i), w = e.r * 1.03; e.w = w; e.H = e.h * 1.02;
        for (let v = 0; v < VI; v++) { const A = v / VI * TAU; cam.left = -w; cam.right = w; cam.bottom = 0; cam.top = e.H; cam.position.set(Math.sin(A) * 30, 0, Math.cos(A) * 30); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); t.viewport.set(X + v * LADO + 2, Y + 2, LADO - 4, LADO - 4); t.scissor.copy(t.viewport); t.scissorTest = true; r.setRenderTarget(t); r.render(cena, cam); }
        cena.remove(m); }); t.scissorTest = false; t.viewport.set(0, 0, AW, AH); t.scissor.set(0, 0, AW, AH); r.setRenderTarget(fim); r.clear(); r.render(cq, cam); r.setRenderTarget(null); }
    r.setRenderTarget(al); r.autoClear = ac; r.setClearColor(cc, ca); mb.dispose(); lisa.dispose(); mq.dispose(); pq.geometry.dispose(); }
  const LONGE = verde({ tC: val(aC.texture), tN: val(aNo.texture) }, `
vec3 pe=iM.xyz;vec2 dv=cameraPosition.xz-pe.xz;float D=length(dv);dv/=max(D,.01);vec2 la=vec2(dv.y,-dv.x);float esc=iS.x,liga=cameraPosition.y<0.?1.:iS.y;
float az=atan(dv.x,dv.y)-iM.w,k=floor(az/6.28318*2.+.5);k=mod(k,2.);vVi=iM.w;vec2 q=vec2(position.x*iT.x,position.y*iT.y)*esc;if(liga<=0.)q=vec2(0.);
float rj=rajada(pe.xz);vec3 transformed=pe+vec3(la.x*q.x,q.y,la.y*q.x);transformed.xz+=vec2(.8,.35)*sin(uT*.9+pe.x*.31)*q.y*q.y*.0016*(.35+1.5*rj)*uVento;
vMi=fract(iS.w*7.31)>.5?-1.:1.;vLx=position.x;vJau=step(iS.w,-.001);vArv=step(iS.w,1.5)*step(iM.y,2.2);vCu=vec2(iT.z+(k+.5+position.x*vMi*.4922)*${(LADO / AW).toFixed(6)},iT.w+(.0078+position.y*.9844)*${(LADO / AH).toFixed(6)});vTin=iC;vFade=1.-liga;vSo=solar1(pe+vec3(dv.x,0.,dv.y)*iT.x*esc*.55+vec3(0.,q.y*.9+.2,0.)+vec3(la.x,0.,la.y)*q.x*.4+uSol*.5);vAlt=position.y;vDv=dv;`,
    'attribute vec4 iM,iS,iT;attribute vec3 iC;uniform vec3 uSol;varying vec2 vCu,vDv;varying vec3 vTin;varying float vFade,vSo,vVi,vAlt,vMi,vLx,vArv,vJau;', 'uniform sampler2D tC,tN;varying vec2 vCu,vDv;varying vec3 vTin;varying float vFade,vSo,vVi,vAlt,vMi,vLx,vArv,vJau;' + FOLHA, `
if(vFade>.002&&pontilha(gl_FragCoord.xy)>=1.-vFade)discard;vec4 x=texture2D(tC,vCu);diffuseColor.a=recorte(x.a*1.25,vCu,vec2(${AW}.,${AH}.));vec4 q=texture2D(tN,vCu)/max(x.a,.02);x.rgb/=max(x.a,.02);vec3 n=normalize(q.xyz*2.-1.);n.xz=mat2(cos(vVi),-sin(vVi),sin(vVi),cos(vVi))*n.xz;
vec2 la=vec2(vDv.y,-vDv.x);if(vMi<0.)n.xz-=2.*dot(n.xz,la)*la;
float flor=step(.5,abs(vTin.r-vTin.g)*3.2),ce=clamp(q.a,0.,1.),tro=step(ce,.19);vec3 c=x.rgb*x.rgb*mix(vTin,vec3(1.),tro);
// copa com volume: a luz lê uma bola, não uma placa; embaixo e entre as copas escurece
vec2 pn=vec2(dot(vGW.xz,la),vGW.y);float g1=texture2D(tNev,pn*.075+vVi).r,g2=texture2D(tNev,pn*.31+vVi*.7).g,g3=texture2D(tNev,pn*.95).b;
if(tro<.5){vec3 bo=vec3(la.x,0.,la.y)*vLx*1.15+vec3(0.,(vAlt-.42)*1.7,0.)+vec3(vDv.x,0.,vDv.y)*.40;bo.xz+=la*(g1-.5)*1.6;bo.y+=(g2-.5)*1.7;n=normalize(n*.75+bo);float fu=smoothstep(.10,.80,vAlt+(g1-.5)*.45);ce*=mix(.42,1.12,fu);c*=mix(.50,1.10,fu)*(.62+.52*g1+.30*(g2-.4))*(.80+.42*g3);c=mix(c,c*vec3(1.10,1.0,.74),smoothstep(.62,.9,g1)*.4);c*=vec3(.66,.76,.70);}
{float mc=vArv*smoothstep(.24,-.26,vGW.y-CH-(g2-.5)*.7-(g3-.5)*.5);if(mc>.55&&tro<.5){if(abs(vLx)>(vJau>.5?.45:.13))discard;tro=1.;}if(vJau*tro>.5)c=vec3(dot(c,vec3(.33)))*vec3(.27,.23,.18)*(.75+.4*step(.5,fract(vAlt*20.)));c=mix(c*mix(1.,1.45,tro*vArv*(1.-vJau)),c*vec3(.30,.27,.24),mc*tro);}vec3 V=normalize(cameraPosition-vGW);diffuseColor.rgb=luzFolha(c,n,V,ce*mix(1.,1.25,flor),vSo*smoothstep(-.20,.16,ce),flor*(1.-tro));if(tro>.5)diffuseColor.rgb=.3183*c*.72*(uSolC*vSo*max(dot(n,uSol),0.)+ambi(vec3(.98,1.14,1.40)*.62)*(.62+.38*n.y))*(1.-.40*smoothstep(3.,.4,uSolC.r));`, 'verde longe');
  { const o = LONGE.onBeforeCompile; LONGE.onBeforeCompile = s => { o(s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition=viewMatrix*vec4(transformed,1.);gl_Position=projectionMatrix*mvPosition;'); }; LONGE.customProgramCacheKey = () => 'verde longe'; }
  const CAP = 9000, PE = 420, faixa = n => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = inst(n); a.iT = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.iT.setUsage(THREE.DynamicDrawUsage); for (const k in a) g.setAttribute(k, a[k]); g.instanceCount = 0; const m = new THREE.Mesh(g, LONGE); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 1; m.userData.semSombra = true; grupo.add(m); return { g, a, m, n: 0 }; };
  // duas listas de imagem: a mata até 545 m (todas as árvores) e a mata do fim da vista (4 em cada 10, só muda quando entra ou sai um pedaço)
  const F1 = faixa(CAP), F2 = faixa(3500); F1.m.name = 'verde longe'; F2.m.name = 'verde fundo';
  const poe = (a, i, t, lf, fade) => { const m = a.iM.array, s = a.iS.array, c = a.iC.array; let o = i * 4; m[o] = t.x; m[o + 1] = t.y; m[o + 2] = t.z; m[o + 3] = t.g; s[o] = t.e; s[o + 1] = lf; s[o + 2] = fade; s[o + 3] = t.s; o = i * 3; c[o] = t.i[0]; c[o + 1] = t.i[1]; c[o + 2] = t.i[2]; };
  for (const n of nomes) { const e = E[n], [X, Y] = cel(e.i); e.cx = X / AW; e.cy = Y / AH; } const poeT = (a, i, e) => { const v = a.iT.array, o = i * 4; v[o] = e.w; v[o + 1] = e.H; v[o + 2] = e.cx; v[o + 3] = e.cy; };
  const sobe = (a, n) => { for (const k in a) { a[k].clearUpdateRanges(); a[k].addUpdateRange(0, n * a[k].itemSize); a[k].needsUpdate = true; } };
  const M = [], som = []; for (const n of nomes) { const e = E[n]; e.m = (n === 'samam' ? [0] : [0, 1]).map(l => { const q = malha(e, l, PE); q.m.layers.set(1); q.m.userData.semSombra = true; q.m.renderOrder = l ? 1 : 0; grupo.add(q.m); M.push(q); return q; });
    if (n !== 'samam') { const s = malha(e, 1, PE); s.m.layers.set(5); s.m.name = 'copa verde ' + n; s.e = e; s.m.visible = false; grupo.add(s.m); som.push(s); } }
  // ---------- galho caído na beira: um ramo torto com quatro pontas, a ponta na água. Uma malha só para todos ----------
  let gal = null; { const P = [], N = [], U = [], I = [], cano = (A, r0, r1, lad, seg) => { const b = P.length / 3; for (let k = 0; k <= seg; k++) { const f = k / seg, u = 1 - f, p = [0, 1, 2].map(c => u * u * A[0][c] + 2 * u * f * A[1][c] + f * f * A[2][c]), d = [0, 1, 2].map(c => u * (A[1][c] - A[0][c]) + f * (A[2][c] - A[1][c])), l = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1, a = [-d[2] / h, 0, d[0] / h], q = [d[1] * a[2] / l, (d[2] * a[0] - d[0] * a[2]) / l, -d[1] * a[0] / l], r = r0 + (r1 - r0) * f; for (let j = 0; j <= lad; j++) { const w = j / lad * TAU, c = Math.cos(w), s = Math.sin(w), n = [0, 1, 2].map(i => a[i] * c + q[i] * s); P.push(...p.map((v, i) => (v + n[i] * r * (1 + .18 * Math.sin(k * 2.3 + j * 4.1))) * 1000)); N.push(...n.map(v => v * 127), 0); U.push(j / lad * 1100, f * 5200 + 700); } }
      for (let k = 0; k < seg; k++) for (let j = 0; j < lad; j++) { const a = b + k * (lad + 1) + j, c = a + lad + 1; I.push(a, a + 1, c + 1, a, c + 1, c); } };
    cano([[-.35, .10, 0], [.7, .30, .16], [1.75, -.16, -.10]], .062, .026, 6, 6); cano([[.35, .19, .07], [.62, .36, .42], [.95, .52, .70]], .030, .008, 4, 3); cano([[.80, .18, .07], [1.05, .42, -.22], [1.30, .66, -.52]], .027, .007, 4, 3); cano([[1.10, .10, .03], [1.42, .30, .26], [1.70, .38, .55]], .022, .006, 4, 3); cano([[1.22, .06, 0], [1.50, .34, -.10], [1.92, .50, -.20]], .021, .005, 4, 3);
    const g = { position: new THREE.BufferAttribute(new Int16Array(P), 3), aO: new THREE.BufferAttribute(new Int16Array(P.length), 3), aN: new THREE.BufferAttribute(new Int8Array(N), 4, true), aU: new THREE.BufferAttribute(new Uint16Array(U), 2) }; gal = malha({ n: 'galho', at: g, ix: [new THREE.BufferAttribute(new Uint16Array(I), 1)] }, 0, PE); gal.m.userData.semSombra = true; grupo.add(gal.m); M.push(gal); }
  // pedaços ligados: cada um é { V: plantas }. ord fica quase em ordem de distância de um quadro para o outro
  let ord = [], GL = [], u = null, muda = false, t0 = 0; const O = { conta: [0, 0, 0], faz, todos: 0, fundo: 0, cheio: 0, dt: 0, nomes };
  O.liga = V => { for (const t of V) { t.k = -1; (t.t === 'galho' ? GL : ord).push(t); } muda = true; };
  O.desliga = V => { const s = new Set(V); ord = ord.filter(t => !s.has(t)); GL = GL.filter(t => !s.has(t)); muda = true; };
  Object.defineProperty(O, 'arvores', { get: () => ord });
  /** mata do fim da vista: lista pronta, trocada de uma vez */
  O.poeFundo = (L, cx, cz, raio) => { let n = 0; for (const V of L) for (const t of V) { if (!t.fino || n >= 3500) continue; const li = clamp((raio - Math.hypot(t.x - cx, t.z - cz)) / 130); if (li <= .02) continue; poe(F2.a, n, t, li, 0); poeT(F2.a, n++, t.E); } F2.g.instanceCount = O.fundo = n; F2.m.visible = n > 0; if (n) sobe(F2.a, n); };
  /** sombra: enche a lista de uma espécie por vez (uma por quadro) e deixa só ela ligada */
  O.nSombra = som.length; O.sombra = (i, cx, cz, R) => { som.forEach((q, j) => { q.m.visible = j === i; }); if (i < 0) return 0; const q = som[i]; let n = 0; for (const t of ord) if (t.E === q.e && n < PE && Math.abs(t.x - cx) < R + t.r && Math.abs(t.z - cz) < R + t.r && Math.hypot(t.x - cx, t.z - cz) < R * 1.45) poe(q.a, n++, t, q.e.c.s, 0); q.g.instanceCount = n; q.m.visible = n > 0; if (n) sobe(q.a, n); return n; };
  const PR = { sombra: .36, angico: .28, jovem: .20, larga: .36, emerg: .34, alta: .20, cipo: .28, cortina: .16, jauari: .55 };
  /** troncos com o pé na água perto do ponto: [x, z, raio] */
  O.troncos = (x, z, R) => { const L = []; for (const t of ord) { if (PR[t.t] && t.y < .25 && Math.abs(t.x - x) < R && Math.abs(t.z - z) < R) L.push([t.x, t.z, PR[t.t] * t.e]); } for (const t of GL) if (t.y < .1 && Math.abs(t.x - x) < R && Math.abs(t.z - z) < R) L.push([t.x + Math.cos(t.g) * .5 * t.e, t.z + Math.sin(t.g) * .5 * t.e, .22 * t.e]); return L; };
  O.antes = (c, refl) => { const m = c.matrixWorld.elements, cx = m[12], cy = m[13], cz = m[14], h = Math.min(1.5, Math.atan(1 / c.projectionMatrix.elements[0]) + .12); if (refl && u) return;
    const ag = performance.now(), dt = O.dt || Math.min(.1, (ag - t0) / 1000); t0 = ag; if (u && !muda && Math.hypot(cx - u[0], cz - u[1]) < .35 && m[8] * u[2] + m[9] * u[3] + m[10] * u[4] > .9965 && Math.abs(h - u[5]) < .02) return; const pulo = !u || Math.hypot(cx - u[0], cz - u[1]) > 6; muda = false; u = [cx, cz, m[8], m[9], m[10], h]; const co = Math.cos(h), si = Math.sin(h);
    for (const t of ord) t.d = Math.sqrt((t.x - cx) * (t.x - cx) + (t.z - cz) * (t.z - cz)); ord.sort((a, b) => a.d - b.d); for (const q of M) q.n = 0; let nl = 0;
    for (let j = 0; j < ord.length; j++) { const t = ord[j], e = t.E, d = t.d, D1 = e.k[1] * (t.e > 1 ? Math.sqrt(t.e) : 1), al = d > D1 - (t.k > .5 ? 1.2 : 0) ? 1 : 0;
      if (pulo || t.k < 0) t.k = al; else if (t.k !== al) { t.k = al ? Math.min(1, t.k + dt * 2.2) : Math.max(0, t.k - dt * 2.2); muda = muda || t.k !== al; }
      // some e aparece aos poucos, sempre longe: árvore entre 510 e 545 m, moita e samambaia no fim do alcance de cada uma
      const li = t.ate < 1e8 ? clamp((t.ate - d) / (t.ate * .22)) : t.fino ? 1 : clamp((545 - d) / 35); if (li > .01 && t.k > 0 && nl < CAP) { poe(F1.a, nl, t, t.k * li, 0); poeT(F1.a, nl++, e); }
      if (t.k >= 1) continue; const X = t.x - cx, Y = t.y + t.h * .5 - cy, Z = t.z - cz, ra = Math.max(t.r, t.h * .5) + .8, f = X * m[8] + Y * m[9] + Z * m[10]; if (f > ra || Math.abs(X * m[0] + Y * m[1] + Z * m[2]) * co + f * si > ra) continue;
      const l = e.m.length > 1 && d > e.k[0] ? 1 : 0, s = e.m[l]; if (s.n < PE) poe(s.a, s.n++, t, (l ? e.c.s : 1) * (t.e > 1 ? 1 / Math.sqrt(t.e) : 1), t.k); else O.cheio++; }
    for (const t of GL) { const X = t.x - cx, Z = t.z - cz, f = X * m[8] - cy * m[9] + Z * m[10], q = X * X + Z * Z; if (q < 4900 && f < 2.5 && gal.n < PE && Math.abs(X * m[0] - cy * m[1] + Z * m[2]) * co + f * si < 4) poe(gal.a, gal.n++, t, 1, 0); }
    O.todos = nl; F1.g.instanceCount = nl; F1.m.visible = nl > 0; if (nl) sobe(F1.a, nl);
    for (const q of M) { q.g.instanceCount = q.n; q.m.visible = q.n > 0; if (q.n) sobe(q.a, q.n); } };
  return O;
}
