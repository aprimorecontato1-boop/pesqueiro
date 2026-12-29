// Céu de qualquer hora. O ar limpo vem de uma conta feita antes (dados/ceu_luz.json: espalhamento da luz para 21 alturas do sol); as nuvens são as mesmas da foto do céu do jogo,
// recortadas (img/ceu_nuvem.webp) e iluminadas com a cor da hora. Longe do sol e com dia alto a própria foto continua aparecendo.
// Por cima: teto de chuva que chega e vai embora pelo horizonte, fresta com sol, arco-íris, relâmpago, lua com fase e estrelas de verdade.
import * as THREE from './three.module.js';
import { bin } from './pacote.js';
import { G, clamp } from './glob.js';
const val = v => ({ value: v }), HF = THREE.DataUtils, ES = [-18, -14, -11, -9, -7, -5.5, -4, -2.5, -1, 0, 1, 2.5, 4.5, 7, 10, 15, 22, 31, 48, 65, 90], NV = 32, NA = 24;
export const uniformesCeu = async imagem => { const [b, nuv] = await Promise.all([bin('dados/ceu_luz.json'), imagem('img/ceu_nuvem.webp')]); nuv.wrapS = THREE.RepeatWrapping;
  const H = new Uint16Array(b.buffer ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b), F = new Float32Array(H.length); for (let i = 0; i < H.length; i++) F[i] = HF.fromHalfFloat(H[i]);
  const px = new Uint16Array(NV * NA * 4), t = new THREE.DataTexture(px, NA, NV, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; let ant = 999;
  // o degradê da altura de agora, entre as duas mais perto; só refaz quando o sol andou
  const poe = el => { el = clamp(el, -18, 90); if (Math.abs(el - ant) < .04) return; ant = el; let i = 0; while (i < ES.length - 2 && el >= ES[i + 1]) i++; const k = (el - ES[i]) / (ES[i + 1] - ES[i]), n = NV * NA * 3, a = i * n, c = a + n; for (let j = 0, q = 0; j < n; j += 3, q += 4) { for (let e = 0; e < 3; e++) px[q + e] = HF.toHalfFloat(F[a + j + e] * (1 - k) + F[c + j + e] * k); px[q + 3] = 15360; } t.needsUpdate = true; }; poe(31);
  return { poe, un: { tA: val(t), tNu: val(nuv), uAuto: G.uAuto, uNuA: G.uNuA, uNuS: G.uNuS, uTeto2: G.uTeto2, uTeC: G.uTeC, uArco: G.uArco, uNoite: G.uNoite, uRaio: G.uRaio, uLuaD: G.uLuaD, uLuaL: G.uLuaL, uLuaC: G.uLuaC, uCeuK: G.uCeuK, uSolR: G.uSolR, uSolCor: G.uSolCor, uCob: G.uCob, mEst: G.mEst } }; };
// d: rumo; la: altura em graus; q: lugar na foto; foto: a foto como sempre foi. Devolve o céu do tempo automático
export const CEU = `uniform sampler2D tA,tNu;uniform float uAuto,uArco,uNoite,uLuaC,uCeuK,uCob;uniform vec3 uNuA,uNuS,uTeC,uLuaD,uLuaL,uSolR,uSolCor;uniform vec4 uTeto2,uRaio;uniform mat3 mEst;
float cH(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec3 arco(float g){ // cores do arco-íris: g = graus a partir do ponto oposto ao sol
  float r=(g-40.5)/1.9;vec3 c=vec3(exp(-pow((r-.86)*2.9,2.)),exp(-pow((r-.52)*3.1,2.)),exp(-pow((r-.17)*3.3,2.)));float s=(g-51.8)/3.2;c+=.30*vec3(exp(-pow((s-.10)*2.6,2.)),exp(-pow((s-.45)*2.6,2.)),exp(-pow((s-.82)*2.6,2.)));
  return c+.10*smoothstep(40.8,37.,g)*smoothstep(0.,30.,g);} // por dentro do arco o céu é mais claro
vec3 ceuNovo(vec3 d,float la,vec2 q,vec3 foto){
  float a=max(d.y,0.),b=dot(d,uSolR),bs=max(b,0.);vec2 hs=normalize(uSolR.xz+1e-5),hd=normalize(d.xz+1e-5);float az=acos(clamp(dot(hs,hd),-1.,1.))/3.14159265;
  vec3 ar=texture2D(tA,vec2((az*23.+.5)/24.,(31.*pow(clamp(la/90.,0.,1.),.5556)+.5)/32.)).rgb*uCeuK;
  // anoitecer e amanhecer: laranja no horizonte, amarelo claro logo acima e azul no alto, sem passar pelo roxo
  {float cr=smoothstep(.10,.0,uSolR.y)*smoothstep(-.25,-.13,uSolR.y);if(cr>.004){float sl=.5+.5*dot(hs,hd),y=a*(1.75-.85*sl)*(1.+.9*smoothstep(-.02,-.14,uSolR.y));vec3 g=mix(mix(vec3(2.2,.46,.02),vec3(1.75,.74,.12),smoothstep(0.,.17,y)),vec3(.30,.72,1.55),smoothstep(.13,.40,y));g=mix(vec3(.62,.76,1.05),g,.30+.70*sl);ar=mix(ar,g*dot(ar,vec3(.3,.6,.1))/dot(g,vec3(.3,.6,.1))*(1.+.35*sl*exp(-y*6.)),cr*.95);}}
  // noite: azul fundo, um pouco mais claro no horizonte
  float no=smoothstep(.6,.02,uCeuK);if(no>0.)ar+=no*mix(vec3(.030,.058,.130),vec3(.090,.138,.215),exp(-a*4.5))*(1.+.9*uLuaC*pow(max(dot(d,uLuaD),0.),3.));
  // nuvens da foto: a luz nelas é a da hora
  float n0=textureLod(tNu,q,0.).r,lf=dot(foto,vec3(.3,.6,.1)),n=smoothstep(.22+.3*(1.-min(uCob*2.6+.42,1.)),1.,n0); // a beira rala da foto fica de fora: sem ela não há contorno de recorte
  // de que lado do floco está o sol: compara a nuvem aqui com a nuvem um pouco mais para lá, em duas distâncias
  float sla=asin(clamp(uSolR.y,-1.,1.))*57.2958,dl=atan(uSolR.x,-uSolR.z)-atan(d.x,-d.z);dl-=6.2831853*floor(dl/6.2831853+.5);vec2 ps=normalize(vec2(dl*57.2958*max(cos(la*.01745),.2),la-sla)+1e-4)*vec2(1./360./max(cos(la*.01745),.25),1./96.);
  float lado=clamp(n0-textureLod(tNu,q+ps*.9,0.).r*.6-textureLod(tNu,q+ps*2.4,0.).r*.4,0.,1.)*smoothstep(.15,.7,n0);
  float vol=mix(.42,clamp((lf-.38)/.62,0.,1.15),smoothstep(.55,1.,n0)),fr=.5+.5*b;vec3 nv=uNuA*(.62+.52*vol)+uNuS*(.24+.80*vol+.55*lado)*(.62+.38*fr);nv+=uNuS*(pow(bs,6.)*1.7+.12)*lado;
  nv=mix(nv,ar*1.04,.62*exp(-max(la,0.)*.17)); // no horizonte a nuvem some no ar
  vec3 c=mix(ar,nv,n);
  // com sol alto, a foto. Perto do sol e com o sol baixo, a conta
  float dia=smoothstep(12.,25.,asin(uSolR.y)*57.2958);{float s=.5+.5*dot(hd,hs);vec3 f=min(foto*mix(mix(vec3(.96,.88,.86),vec3(.80,.88,1.),smoothstep(18.,32.,asin(uSolR.y)*57.2958)),vec3(1.),.35*a),vec3(1.15));f+=uNuS*vec3(.42,.36,.30)*exp(-a*(5.5-2.5*s))*(.10+.9*s*s*s)*.5;c=mix(c,f,dia*(.97-.22*smoothstep(.6,.98,b)));}
  // estrelas miúdas e a Via Láctea
  if(uNoite>.01){vec3 e=d*mEst;float f=smoothstep(.03,.30,a),gl=dot(e,vec3(-.8676,-.1981,.4560)),ce=dot(e,vec3(-.0549,-.8734,-.4838));float w=.115+.05*ce,ba=exp(-gl*gl/(w*w));vec2 m=vec2(atan(e.y,e.x)*1.2,e.z*2.3);float nb=texture2D(tNev,m*.21).r,nc=texture2D(tNev,m.yx*.55+.3).b,nd=texture2D(tNev,m*.9+.1).g;
    float v=ba*(.35+.65*smoothstep(-.6,1.,ce))*smoothstep(.12,.85,nb*.65+nc*.35);v*=1.-.65*smoothstep(.10,.0,abs(gl+.02*(nb-.5)))*smoothstep(.38,.72,nd);c+=vec3(.034,.036,.047)*v*f*uNoite*1.8*(1.-.35*uLuaC)*(1.-n);}
  // sol: disco e clarão da cor da hora
  {float g=0.;if(b>.7){float l=log2(max(b,.001));g=(exp2(l*14.)*.0022+exp2(l*90.)*.011)*(1.-.6*n);if(b>.985){float ta=1.-smoothstep(.05,.55,n0);g+=exp2(l*700.)*.09*(.12+.88*ta)+(exp2(l*5000.)*1.1+smoothstep(.99988,.99994,b)*2.)*ta*ta;}}c+=uSolCor*vec3(9.49,9.02,7.92)*g*smoothstep(-.004,.003,d.y);}
  // lua com fase
  if(uLuaC>.004){float m=dot(d,uLuaD);if(m>.96){float R=.0165,x=acos(min(m,1.));c+=vec3(.62,.72,.95)*uLuaC*(exp(-x*9.)*.050+exp(-x*42.)*.20)*(1.-.5*n);
    if(x<R*1.05){vec3 dx=normalize(cross(vec3(0.,1.,0.),uLuaD)),dy=cross(uLuaD,dx);vec2 p=vec2(dot(d,dx),dot(d,dy))/R;float r2=dot(p,p),z=sqrt(max(1.-r2,0.));vec3 N=normalize(dx*p.x+dy*p.y-uLuaD*z);float li=smoothstep(-.06,.22,dot(N,uLuaL)),mar=texture2D(tNev,p*.10+vec2(.23,.61)).r*.62+texture2D(tNev,p*.26+.17).b*.38;
      vec3 lu=vec3(1.75,1.66,1.46)*mix(.50,1.08,smoothstep(.34,.66,mar))*(li+.018);float bo=smoothstep(1.05,.96,sqrt(r2));c=mix(c,max(c,lu*(.35+.65*uLuaC)+c*.4),bo*(1.-.88*n)*uLuaC);}}}
  // teto de chuva: chega de um lado do horizonte, passa por cima e sai do outro
  float te=uTeto2.x;if(te>.003){vec2 p=d.xz/(a+.17);float n1=texture2D(tNev,p*.075+uT*vec2(.0016,.0009)).r,m1=texture2D(tNev,p.yx*.19-uT*vec2(.0021,.0030)).g,f1=texture2D(tNev,p*.52+uT*vec2(.0040,.0012)).b,e=n1*.52+m1*.33+f1*.15,k=smoothstep(.22,.80,e);
    float pos=.5+.5*dot(hd,vec2(-.62,-.785))*(1.-a);if(uTeto2.y>.5)pos=1.-pos;float fe=clamp((te*2.1-(1.-pos)*1.05-.02)*1.35-(1.-k)*.62,0.,1.);
    // fresta: em volta do sol a nuvem abre, com beira acesa
    float ch=smoothstep(.30,.95,te),ab=uTeto2.z*smoothstep(.86,.985,b+(e-.5)*.30+.13*exp(-a*8.)*pow(max(dot(hd,hs),0.),2.)-.06*ch*smoothstep(.1,.4,a));fe*=1.-ab;float gr=fe*(1.-fe)*4.;
    vec3 z=mix(mix(vec3(.23,.262,.305),vec3(.058,.074,.098),ch),mix(vec3(.52,.55,.58),vec3(.215,.245,.280),ch),k*k*(3.-2.*k))*(1.10-.38*a)*uTeC;z=mix(z,uFogC*mix(1.1,.92,uTeto2.z),exp(-a*13.)*(1.-.5*uTeto2.z));
    float ra=pow(max(dot(hd,hs),0.),2.);z+=uNuS*(.02+.26*ra*exp(-a*6.))*uTeto2.z*k*k; // luz do sol por baixo da nuvem
    z+=uSolCor*(gr*pow(bs,5.)*.65+pow(bs,24.)*.10*(1.-.7*fe));c=mix(c,z,fe);
    }
  if(uTeto2.w>.003){float x=atan(d.x,-d.z)-uRaio.y,y0=a-.30,cl=exp(-x*x*7.-y0*y0*9.),lg=exp(-x*x*1.1);vec2 p=d.xz/(a+.17);float t=texture2D(tNev,p*.13+uRaio.w).r*.65+texture2D(tNev,p*.42+uRaio.w*.7).b*.35,v=smoothstep(.36,.72,t);
    // a nuvem acende por dentro, em volta do raio; longe dele o céu quase não muda
    c*=1.+uTeto2.w*(2.6*cl*v+.35*lg);c+=vec3(.62,.70,1.)*uTeto2.w*(.62*cl*v*v+.10*cl+.012);
    if(uRaio.z>.5&&la<24.&&uTeto2.w>.12){float y=la/24.,s=uRaio.w,w=(cH(vec2(floor(y*7.),s))-.5)*(1.-fract(y*7.))+(cH(vec2(floor(y*7.)+1.,s))-.5)*fract(y*7.),w2=(cH(vec2(floor(y*31.),s+3.))-.5)*(1.-fract(y*31.))+(cH(vec2(floor(y*31.)+1.,s+3.))-.5)*fract(y*31.),l=abs(x-w*.10-w2*.022);c+=vec3(.9,.92,1.)*uTeto2.w*(exp(-l*l*160000.)*7.+exp(-l*l*3000.)*.35+exp(-l*30.)*.16)*smoothstep(1.,.80,y)*(.55+.45*cH(vec2(floor(y*13.),s+8.)));
      float y2=y-.42;if(y2<0.&&y2>-.30){float l2=abs(x-w*.10-w2*.03-y2*-.34);c+=vec3(.9,.92,1.)*uTeto2.w*exp(-l2*l2*320000.)*3.*smoothstep(-.30,-.1,y2);}}}
  if(uNevoa>.004){float v=clamp(exp(-a*2.6)*1.02+(texture2D(tNev,d.xz/(a+.17)*.075+uT*vec2(.0016,.0009)).r-.5)*.4*smoothstep(0.,.35,a)+.10,0.,1.);c=mix(c,uNvC*1.12*(1.+.7*pow(bs,4.)),v*uNevoa);}
  if(uArco>.004){float g=acos(clamp(-b,-1.,1.))*57.2958;if(g<58.)c+=arco(g)*uArco*uSolCor*vec3(.44,.40,.38)*smoothstep(-.5,5.,la)*mix(1.,.55,smoothstep(12.,45.,la));}
  return c;}`;
// estrelas: um desenho só, some de dia
export async function criarEstrelas(scene) {
  const r = await fetch('dados/estrelas.json'); if (!r.ok) throw new Error('dados/estrelas.json'); const S = await r.json(), n = S.length, p = new Float32Array(n * 3), k = new Float32Array(n * 2), g = new THREE.BufferGeometry(), R = Math.PI / 18000;
  S.forEach(([ra, de, m, bv], i) => { const c = Math.cos(de * R); p.set([c * Math.cos(ra * R), c * Math.sin(ra * R), Math.sin(de * R)], i * 3); k.set([m / 100, bv / 100], i * 2); }); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 2));
  const uPt = val(1), o = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uT: G.uT, uNoite: G.uNoite, uAuto: G.uAuto, uLuaC: G.uLuaC, mEst: G.mEst, uPt, tNu: val(null), uG: val(0), uCob: G.uCob },
    vertexShader: `attribute vec2 k;uniform mat3 mEst;uniform float uT,uNoite,uAuto,uLuaC,uPt,uG,uCob;uniform sampler2D tNu;varying vec3 vC;void main(){vec3 d=mEst*position;float a=d.y;float l=pow(10.,-.4*(k.x-1.))*.9,tr=1.+(.16+.45*smoothstep(.35,.05,a))*sin(uT*(5.+k.y*3.)+position.x*91.+position.y*57.);
float la=asin(clamp(a,-1.,1.))*57.29578;vec2 q=vec2(atan(d.x,-d.z)*.15915494+.5+uG,clamp((90.-la)/96.,.001,.999));float n=smoothstep(.5-.5*min(uCob*2.6+.42,1.),1.,textureLod(tNu,q,0.).r+.02);
vec3 co=mix(vec3(.72,.82,1.),vec3(1.,.74,.48),clamp((k.y+.1)/1.5,0.,1.));float s=clamp(1.9+2.2*pow(l,.42),2.1,5.2);vC=co*min(pow(l,.32)*4.2,6.)*tr*uNoite*uAuto*smoothstep(-.01,.16,a)*(1.-n);gl_PointSize=s*uPt;vec4 v=projectionMatrix*vec4(mat3(viewMatrix)*d*200.,1.);gl_Position=a<.0||dot(vC,vec3(1.))<.006?vec4(2.,2.,2.,1.):vec4(v.xy,v.w*.999995,v.w);}`,
    fragmentShader: 'varying vec3 vC;void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(vC*exp(-dot(q,q)*13.),1.);}' })); o.name = 'estrelas'; o.frustumCulled = false; o.renderOrder = 51; o.visible = false; scene.add(o); o.userData.uPt = uPt; return o; }
