// COPIA de agua.js para o rio (etapa 3). Mudancas: ver LEIAME.md
// O lago: reflexo de verdade (o cenário desenhado de novo, de cabeça para baixo e menor), água verde turva, vento em manchas, anéis, rastro de peixe, espuma e 
import * as THREE from '../three.module.js';
import { RIO_JOGO } from './qual_rio.js';
import { G, LAMPADAS, SOMBRA, NEVOA, RAJ, SOLV, clamp } from '../glob.js';
import { imagem, prepara } from '../longe.js';
import { AGUA_CHUVA, uniformesChuva } from '../chuva.js';
import { margem as margemCasa } from '../terreno_casa.js'; import { REPRESA, AGUA, DEQUES, PAUS_R, arq } from '../lago.js'; // lago2: medidas de cada lago
const val = v => ({ value: v }), HF = THREE.HalfFloatType, GR = 9.81;
const veloc = l => { const k = 6.2832 / l; return Math.sqrt(GR / k + 7.4e-5 * k); };
export function criarAgua({ renderer: r, scene, Q = {}, beira, lado, meio: uMeio = { value: new THREE.Vector2() } }) {
   // água barrenta, verde-amarelada, como nos pesqueiros de verdade
  const L = { uCascoB: null }, NA = 24, NR = 2, NE = 40, T = () => G.uT.value;
  const branco = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); branco.needsUpdate = true; const meio = new THREE.DataTexture(new Uint8Array([128, 128, 0, 255]), 1, 1); meio.needsUpdate = true;
  // ---------- alvo do reflexo e alvo das marcas na água (anéis, rastro, espuma) ----------
  const refl = new THREE.WebGLRenderTarget(4, 4, { type: HF, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); refl.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); refl.scissorTest = true; refl.texture.name = 'reflexo';
  const marca = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const MAPA = [-lado, lado, -lado, lado];
  // sombra do piso na água, centro e tamanho da mata que reflete (lago2)
  const PISO = `float pi=0.;${[].map(([a, b, c, d]) => `{vec2 q=smoothstep(vec2(.35),vec2(-.35),abs(p-vec2(${((a + b) / 2).toFixed(3)},${((c + d) / 2).toFixed(3)}))-vec2(${((b - a) / 2).toFixed(3)},${((d - c) / 2).toFixed(3)}));pi=max(pi,q.x*q.y);}`).join('')}luz=mix(vec3(.80)*(1.-.72*pi),luz,1.-uFech);` , EL = REPRESA ? 'const vec2 EL=vec2(240.,330.);vec2 eq=(p-vec2(2.,-4.))/EL' : 'const vec2 EL=vec2(85.);vec2 eq=(p-cameraPosition.xz)/EL';
  const W = { uCascoB: val(new THREE.Vector4(0, 0, 0, 0)) /* barco grande: a água não entra no casco */, uMeio, tR: val(refl.texture), tZ: val(refl.depthTexture), tM: val(marca.texture), tO: val(meio), tE: val(meio), tL: val(branco), tB: val(meio), mR: val(new THREE.Matrix4()), mRi: val(new THREE.Matrix4()), uTela: val(new THREE.Vector2(1, 1)), uPR: val(new THREE.Vector2(1, 1)), uHz: val(1), uT: G.uT, uVento: G.uVento, uAgua: G.uAgua, uSol: G.uSol, uSolC: G.uSolC, uFogC: G.uFogC, uFogD: G.uFogD, uBr: G.uBr, uFech: G.uFech, uArD: G.uArD, uNub: G.uNub, uSolV: G.uSolV, tSs: G.tSs, mSs: G.mSs, uSsP: G.uSsP, uNv: G.uNv, uNvC: G.uNvC, tNev: G.tNev, uNevoa: G.uNevoa, uChuva: G.uChuva, uLp: G.uLp, uLpC: G.uLpC, uLpO: G.uLpO, uLpK: G.uLpK, uNoite: G.uNoite || val(0), tSb: G.tSb, mSb: G.mSb, uSbP: G.uSbP, uSbL: G.uSbL };
  L.W = W; L.refl = refl; L.marca = marca;
  Object.assign(W, uniformesChuva()); // chuva.js
  const geo = new THREE.BufferGeometry(); if (true) { const LG = RIO_JOGO.mar ? 9000 : 1400 /* o mar vai até o horizonte */, X = RIO_JOGO.mar ? [-LG, -3000, -1000, -260, -70, -18, 18, 70, 260, 1000, 3000, LG] : [-LG, -260, -70, -18, 18, 70, 260, LG], Z = X.slice().reverse(), a = [], ix = []; for (const z of Z) for (const x of X) a.push(x, 0, z); for (let j = 0; j + 1 < Z.length; j++) for (let i = 0; i + 1 < X.length; i++) { const o = j * X.length + i; ix.push(o, o + 1, o + X.length + 1, o, o + X.length + 1, o + X.length); } geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3)); geo.setIndex(ix); } else { const n = 160, a = [0, 0, -31]; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); let q = 20; while (q < 70 && margemCasa(q * c, -31 - q * s) < 1.5 || margemCasa((q + 9) * c, -31 - (q + 9) * s) < 1.5) q += 1; a.push((q + 1) * c, 0, -31 - (q + 1) * s); } const ix = []; for (let i = 1; i <= n; i++) ix.push(0, i, i + 1); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3)); geo.setIndex(ix); }
  const COMUM = `vec2 mapa(vec2 p){return vec2((p.x-(${MAPA[0]}.))/${MAPA[1] - MAPA[0]}.,(${MAPA[3]}.+p.y)/${MAPA[3] - MAPA[2]}.);}`;
  const mat = new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: true, toneMapped: false, uniforms: W,
    vertexShader: 'varying vec3 vW;uniform vec2 uMeio;void main(){vW=position+vec3(uMeio.x,0.,uMeio.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);' + (REPRESA ? '' : 'if(abs(gl_Position.w)<.003)gl_Position.w=-.003;') + '}', /* canto da água bem no plano da câmera rasgava o lago numa pirâmide */
    fragmentShader: `uniform vec4 uCascoB;varying vec3 vW;uniform sampler2D tR,tM,tO,tL,tB,tE;uniform highp sampler2D tZ;uniform mat4 mR,mRi;uniform vec2 uTela,uPR;uniform float uHz;uniform vec2 uMeio;uniform float uT,uVento;uniform vec3 uAgua,uSol,uSolC,uFogC;uniform float uFogD,uBr,uFech,uArD,uNub,uNoite;${SOMBRA}${NEVOA}${RAJ}${SOLV}${LAMPADAS}${COMUM}
    float hh(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
    ${AGUA_CHUVA}
    ${RIO_JOGO.mar ? 'float beM(vec2 p,vec2 m){if(max(abs(p.x-uMeio.x),abs(p.y-uMeio.y))>440.)return -15.;float r=texture2D(tB,m).r*255.;return r>64.?(r-64.)/47.75-3.:(r-64.)/5.33-3.;}' : ''}
    vec2 proj(vec3 h){vec4 q=mR*vec4(h,1.);return q.xy/max(q.w,.01)*.5+.5;}
    vec3 rfl(vec2 q,float l){q.y=uHz-abs(uHz-q.y);return textureLod(tR,q,l).rgb;} // nada refletido vem de baixo do horizonte
    void main(){if(uCascoB.z*uCascoB.z+uCascoB.w*uCascoB.w>.5){vec2 d=vW.xz-uCascoB.xy;float fr=d.x*uCascoB.z-d.y*uCascoB.w,la=abs(d.x*uCascoB.w+d.y*uCascoB.z),k=clamp((fr+.2)/2.75,0.,1.);if(fr>-2.70&&fr<2.35&&la<.80*pow(1.-pow(k,2.1),.86)-.02)discard;}
      vec3 V=cameraPosition-vW;float D=length(V);V/=D;vec2 p=vW.xz,m=mapa(p);
      ${RIO_JOGO.mar ? 'float of=beM(p,m);' : 'float of=max(abs(p.x-uMeio.x),abs(p.y-uMeio.y))>440.?-3.:texture2D(tB,m).r*4.-3.;'}vec3 luz=texture2D(tL,m).rgb;luz*=luz;{${PISO}}if(uSolV>.5)luz=mix(vec3(.22,.28,.38),vec3(.86,.84,.78),mix(1.,solar1(vW),smoothstep(.02,.8,uSolC.y)));luz*=mix(vec3(.42,.48,.60),vec3(1.),nuvem(p)); // dia fechado: some a sombra das árvores, fica a do píer
      if(uSbL>.5)luz*=mix(vec3(.17,.20,.28),vec3(1.),sombraP(vW));
      vec4 mk=texture2D(tM,gl_FragCoord.xy*uTela);
      // vento em manchas: onde passa, encrespa; onde não passa, espelho. Ao longe a mancha fica quase por igual: vista rente, a parte lisa virava uma faixa escura atravessada no brilho do sol
      float raj=mix(rajada(p),.5,.88*smoothstep(7.,24.,D)),am=mix(uSolV>.5?.0095+.008*smoothstep(15.,5.,D):.0056,.024,raj)*uVento*(.35+.65*smoothstep(.1,-2.6,of));
      const mat2 A=mat2(.906,.423,-.423,.906),B=mat2(.788,-.616,.616,.788);
      vec3 a=texture2D(tO,p*.2+vec2(.012,.055)*uT).rgb,b=texture2D(tO,A*p*.083+vec2(-.018,.036)*uT).rgb,c=texture2D(tO,B*p*.47+vec2(.05,.09)*uT).rgb;
      vec2 sa=(a.xy-.5)*6.4,sb=(b.xy-.5)*6.4,sc=(c.xy-.5)*6.4;sb=sb*A;sc=sc*B;
      float va=max(a.z*20.48-dot(sa,sa),0.),vb=max(b.z*20.48-dot(sb,sb),0.),vc=max(c.z*20.48-dot(sc,sc),0.);
      vec2 s=(sa*.60+sb*.62+sc*.50)*am;float vr=(va*.36+vb*.38+vc*.25)*am*am+.000004;
      if(D<20.){vec3 d=texture2D(tO,A*p*1.07+vec2(.09,.16)*uT).rgb;vec2 sd=((d.xy-.5)*6.4)*A;float k=smoothstep(20.,6.,D)*.75*am*(.35+.65*raj);s+=sd*k;} // o que a distância apagou vira aspereza
      float calma=clamp(1.-mk.a,0.,1.);s=s*calma+mk.xy/(1.+length(mk.xy)*1.3);
      ${RIO_JOGO.mar ? `float esp=0.,cri=0.;{ // mar: marola larga que vem do largo; perto da praia ela empina, quebra e vira espuma
        float la=smoothstep(-2.,-12.,of),lg=exp(-D*.011);const vec2 k1=vec2(.52,-.43),k2=vec2(.19,-1.02),k3=vec2(-1.28,-1.05),k4=vec2(2.0,-1.3);float ba=.75+.5*texture2D(tE,p*.011+uT*.002).g;
        float w1=dot(k1,p)+uT*2.57,w2=dot(k2,p)+uT*3.19+1.1*sin(p.x*.06),w3=dot(k3,p)+uT*4.02,w4=dot(k4,p)+uT*4.84;
        vec2 on=(k1*cos(w1)*.062+k2*cos(w2)*.038+k3*cos(w3)*.018*exp(-D*.03)+k4*cos(w4)*.010*exp(-D*.05))*ba;s+=on*lg*(.18+.82*la)*(.45+.55*uVento);vr+=.0008*(1.-lg);
        if(of>-14.5){vec2 gr=vec2(beM(p+vec2(1.2,0.),mapa(p+vec2(1.2,0.)))-beM(p-vec2(1.2,0.),mapa(p-vec2(1.2,0.))),beM(p+vec2(0.,1.2),mapa(p+vec2(0.,1.2)))-beM(p-vec2(0.,1.2),mapa(p-vec2(0.,1.2))));gr/=max(length(gr),.2);
          float n1=texture2D(tE,p*.021).g-.5,n2=texture2D(tE,p*.09+vec2(0.,uT*.006)).g-.5,dm=-of+n1*3.4+n2*.8,f=dm/6.4+uT*.150,q=fract(f),id=floor(f),fo=hh(vec2(id,3.7)),am=(.45+.75*fo)*smoothstep(.16,.50,texture2D(tE,p*.016+vec2(id*.37,id*.19)).g+.18);
          float pe=smoothstep(8.5,2.8,-of),cr=exp(-pow((q<.5?q:q-1.)/.085,2.));cri=cr*am*smoothstep(13.,5.,-of);s+=gr*(sin((q<.5?q:q-1.)*9.)*exp(-pow((q<.5?q:q-1.)/.20,2.))*.20*am*smoothstep(14.,5.,-of));
          esp=am*pe*(exp(-q*5.5)*1.15+.34*exp(-q*1.7)*smoothstep(4.5,.5,-of))*smoothstep(0.,.02,q);
          esp=max(esp,.62*smoothstep(-1.1,-.15,of+.55*sin(uT*.94+n1*9.)+n2*.9));}}` : ''}
      float gt=chuvaAgua(p,D,V,raj,s,vr); // chuva.js: anéis de pingo, chuvisco ao longe, aspereza
      vec3 N=normalize(vec3(-s.x,1.,-s.y));float nv=clamp(dot(N,V),.0,1.);
      float ci=max(nv,sqrt(vr)*.5+.004),ct=sqrt(1.-(1.-ci*ci)*.5653),f1=(ci-1.33*ct)/(ci+1.33*ct),f2=(1.33*ci-ct)/(1.33*ci+ct),F=(f1*f1+f2*f2)*.5;
      // reflexo: acha a que distância está o que reflete e desvia o raio pela inclinação da onda
      vec3 R=reflect(-V,N);R.y=max(R.y,.004);${EL},eu=R.xz/EL;float eA=dot(eu,eu)+1e-6,eB=dot(eq,eu),t=clamp((-eB+sqrt(max(eB*eB-eA*(dot(eq,eq)-1.),0.)))/eA,3.,90.);${REPRESA ? 't=max(t,90.*smoothstep(50.,130.,D));' : ''}
      vec2 u0=proj(vW);float z0=texture2D(tZ,clamp(u0,.001,.999)).r;
      if(z0<.99999){vec4 h=mRi*vec4(u0*2.-1.,z0*2.-1.,1.);vec3 hp=h.xyz/h.w;t=mix(clamp(distance(hp,vW),.02,t),t,smoothstep(13.,24.,distance(hp,cameraPosition)));}
      vec2 u1=proj(vW+R*t);{vec2 de=u1-u0;float ld=length(de*vec2(1.6,1.));u1=u0+de/(1.+ld*2.+ld*ld*90.);} // a onda desvia o reflexo, mas não rasga a imagem: o desvio grande é freado
      float sg=sqrt(vr*.5);vec2 vh=normalize(V.xz);vec3 N2=normalize(vec3(-s.x-vh.x*sg,1.,-s.y-vh.y*sg)),R2=reflect(-V,N2);R2.y=max(R2.y,.004);vec2 bl=proj(vW+R2*t)-u1;
      float ln=length(bl*uPR);bl*=min(1.,uPR.y*.16/max(ln,.001));ln=min(ln,uPR.y*.16);float lo=log2(max(ln*.62,1.));
      vec3 rf=rfl(u1,lo)*.30+(rfl(u1+bl*.62,lo)+rfl(u1-bl*.62,lo))*.23+(rfl(u1+bl*1.35,lo)+rfl(u1-bl*1.35,lo))*.12;
      float raz=smoothstep(.06,-1.3,of+.5*(texture2D(tE,p*.13+vec2(.006,.004)*uT).g-.5)+.05*sin(uT*.9+p.x*.7+p.y*.5));F*=raz;float Fv=min(1.,F*mix(1.35,1.5,smoothstep(3.,22.,D)));${REPRESA ? '{float lr=dot(rf,vec3(.3,.5,.2)),az=max(smoothstep(.02,.34,(rf.b-rf.r)/(rf.b+.001)),smoothstep(.40,.85,lr));rf=mix(rf,min(lr,1.2)*mix(vec3(.42,.52,.38),vec3(.25,.33,.24),smoothstep(12.,60.,D)),az*.92);}' : ''}${REPRESA ? '' : ''}rf=mix(rf,dot(rf,vec3(.35,.5,.15))*vec3(1.04,1.,.92),max(.62*smoothstep(-2.95,-2.,of),.58*smoothstep(26.,8.,D))*smoothstep(-.01,.05,(rf.b-rf.g)/(rf.g+.02))); /* rio: no raso o azul do céu somado ao chá dava roxo */vec3 co=rf*Fv; /* lago2: o céu refletido escurece, a mata refletida fica */ /* natureza: espelho mais forte */
      // faísca do sol, só no rumo dele
      // cada camada de onda fina entra só até onde cabe no ponto da tela; o que não cabe vira largura do brilho. Assim ele fecha em faixa macia ao longe, sem risco nem arco
      vec3 Hs=normalize(V+uSol);vec2 sf=s;float s2=vr*.2+.00006;
      if(dot(V.xz,uSol.xz)<0.){float ST=(.0021+.0050*raj)*uVento*smoothstep(.8,7.,D)*calma,k2=ST*.5;const mat2 C=mat2(.292,.956,-.956,.292),E=mat2(-.485,.875,-.875,-.485);
      vec3 g1=texture2D(tO,C*p*1.73+vec2(.19,.27)*uT).rgb,g2=texture2D(tO,E*p*4.37+vec2(-.41,.33)*uT).rgb;vec2 q1=(g1.xy-.5)*6.4,q2=(g2.xy-.5)*6.4;
      sf+=(q1*C+q2*E)*sqrt(k2);s2+=ST*.03+(max(g1.z*20.48-dot(q1,q1),0.)+max(g2.z*20.48-dot(q2,q2),0.))*.5*k2;vec2 dx=dFdx(sf),dy=dFdy(sf);s2+=min(.18*(dot(dx,dx)+dot(dy,dy)),.02);float lg=smoothstep(6.,24.,D);sf*=1.-.35*lg;s2+=.0003*uVento*lg;}
      vec2 dh=Hs.xz/max(Hs.y,.05)+sf;float ch=max(Hs.y,.05),c2=ch*ch,Dg=exp(-dot(dh,dh)/(2.*s2))/(6.2832*s2*c2*c2);
      vec3 br=uSolC*(.02+.98*pow(1.-max(dot(V,Hs),0.),5.))*Dg*.008/(4.*max(nv,.08));float bm=max(br.r,max(br.g,br.b)),tb=3.;{float lu=1.+14.*uNoite;br*=lu;bm*=lu;tb=mix(3.,.75,uNoite);}br*=tb/(tb+bm); // clareia aos poucos, nunca chapa em branco
      co+=br*clamp(1.-1.7*uFech,0.,1.)*mix(smoothstep(.12,.92,luz.r),1.,.5*smoothstep(12.,34.,D)); // ao longe a sombra da mata não corta a faixa em pedaços
      // corpo da água: o que está embaixo já vem com a cor da água turva; aqui entra a sombra das árvores
      float Lm=clamp(dot(luz,vec3(.3,.5,.2)),0.,1.),ru=clamp(-dot(s,uSol.xz)*6.5,-.38,.6)*luz.r;co+=raz*(1.-F)*uAgua*(max(luz-Lm,vec3(0.))*.8+max(ru,0.));Lm*=1.+min(ru,0.);Lm=mix(1.,Lm,raz);float al=1.-(1.-F)*Lm;
      if(uLpO>.01)co+=(1.-F)*lampada(vW,N)*vec3(.034,.040,.020); // tempo: lâmpada na água barrenta
      // espuma: respingo e linha fina na beira
      if(${RIO_JOGO.mar ? 'esp>.01||' : ''}of>-.38||mk.b>.015){vec2 e1=texture2D(tE,p*.55+s*.12).rg,e2=texture2D(tE,p.yx*.17+vec2(.003,-.004)*uT).rg;float bei=smoothstep(-.22,-.05,of+(e2.g-.5)*.30)*smoothstep(.10,-.02,of)*(.22+.34*smoothstep(.45,.80,e2.r))*${REPRESA ? '.35' : '.30'};
      float de=clamp(max(mk.b,${RIO_JOGO.mar ? 'max(bei,esp)' : 'bei'}),0.,1.3),cob=de*1.22-.16+(e2.g-.5)*.95*min(1.,de*2.+.2),fo=smoothstep(-.06,.46,cob-e1.r)*.78*smoothstep(.02,.16,de);
      fo*=.25+.75*raz;co=mix(co,${RIO_JOGO.mar ? 'vec3(.86,.89,.90)' : 'vec3(.74,.74,.64)'}*uBr*luz*(1.05-.5*e1.r),fo);al=mix(al,1.,fo);} // sem beira nem respingo a conta dava zero
      chuvaCor(co,al,gt,D,raj); // chuva.js: água fosca e clara, mancha de rajada, coroas
      // ar e névoa por cima da água
      float na=1.-exp(-max(D-22.,0.)*max(uFogD-.0007,uArD*.28)*1.4);if(na>.002){co=mix(co,uFogC,na);al=mix(al,1.,na);}if(uNevoa>.004){na=nevoa(vW);co=mix(co,nevoaC(-V),na);al=mix(al,1.,na);}
      gl_FragColor=vec4(co,al);}` });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = -20; scene.add(m); L.malha = m;
  // fundo onde a luz já não chega: só a cor da água
  const f = new THREE.Mesh(new THREE.PlaneGeometry(...(REPRESA ? [2400, 2400] : [2800, 2800])), new THREE.ShaderMaterial({ toneMapped: false, uniforms: { uAgua: G.uAgua, uMeio, uFogC: G.uFogC }, vertexShader: `uniform vec2 uMeio;varying vec2 vD;void main(){vD=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(position.x+uMeio.x,${RIO_JOGO.mar ? '-5.6' : RIO_JOGO.outono ? '-4.2' : '-1.9'},position.y+uMeio.y,1.);}`, fragmentShader: `uniform vec3 uAgua,uFogC;varying vec2 vD;void main(){gl_FragColor=vec4(${RIO_JOGO.mar ? 'mix(uAgua,uFogC,smoothstep(250.,800.,length(vD)))' : 'uAgua'},1.);}`, side: THREE.DoubleSide })); f.frustumCulled = false; f.layers.set(1); f.renderOrder = 40; scene.add(f); L.fundo = f;
  Promise.all([imagem('img/longe_onda.webp'), imagem(arq('img/longe_beira.webp')), REPRESA ? imagem(arq('img/longe_luz.webp')).catch(() => null) : null]).then(([o, b, l]) => {
    W.tO.value = prepara(r, 512, 512, 'uniform sampler2D c;void main(){vec2 s=vec2(texture2D(c,vec2(u.x,u.y*.5)).r,texture2D(c,vec2(u.x,.5+u.y*.5)).r),d=(s-.5)*6.4;gl_FragColor=vec4(s,min(dot(d,d)/20.48,1.),1.);}', { c: val(o) }, { rep: 1, aniso: 4 }); o.dispose(); W.tB.value = beira; b.dispose(); if (l) W.tL.value = l;
    // espuma miúda: grumos e bolhinhas, calculada uma vez
    W.tE.value = prepara(r, 512, 512, `float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float ce(vec2 p,float n){p*=n;vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,n),o=vec2(h(c+n),h(c+n*1.7+3.3));float d=length(g+o-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
      float vn(vec2 p,float n){p*=n;vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(mod(i,n)+n),h(mod(i+vec2(1,0),n)+n),f.x),mix(h(mod(i+vec2(0,1),n)+n),h(mod(i+1.,n)+n),f.x),f.y);}
      void main(){float g=vn(u,5.)*.5+vn(u,11.)*.3+vn(u,23.)*.2;vec2 q=fract(u+vec2(vn(u,9.),vn(u.yx,9.))*.05);float a=vn(q,34.)*.34+vn(q,71.)*.30+vn(q,143.)*.22+smoothstep(.0,.5,ce(q,96.))*.14;gl_FragColor=vec4(clamp((a-.5)*1.7+.5,0.,1.),g,0.,1.);}`, {}, { rep: 1, aniso: 2 });
  }); L.pronto = null;
  // ---------- marcas na água: cada uma é um pedacinho de malha desenhado num alvo pequeno, então não importa quantas são ----------
  const cenaM = new THREE.Scene(), soma = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide };
  // grupo de ondas: a crista anda mais rápido que o conjunto, como na água de verdade
  const ONDA = 'float grupo(float r,float t,float l,out float am){float k=6.2832/l,cp=sqrt(9.81/k+.000074*k),cg=cp*(l<.05?.9:.56),w=l*.75+.13*t+.05*l*t,e=(r-cg*t-l*.3)/w;am=exp(-e*e);return cos(k*(r-cp*t));}';
  const an = Array.from({ length: NA }, () => ({ x: 0, z: 0, t: -99, f: 0, l: .2, d: 1, e: 0 })), aP = new THREE.InstancedBufferAttribute(new Float32Array(NA * 4), 4), aQ = new THREE.InstancedBufferAttribute(new Float32Array(NA * 4), 4); let ka = 0;
  const qd = new THREE.InstancedBufferGeometry(); qd.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); qd.setIndex([0, 1, 2, 0, 2, 3]); qd.setAttribute('a', aP); qd.setAttribute('b', aQ); qd.instanceCount = NA;
  const mA = new THREE.Mesh(qd, new THREE.ShaderMaterial({ ...soma, uniforms: { uT: G.uT, tO: W.tO }, vertexShader: 'attribute vec4 a,b;uniform float uT;varying vec2 q;varying vec4 vA;varying vec2 vB;void main(){float t=uT-a.z,l=b.x,k=6.2832/l,cg=sqrt(9.81/k+.000074*k)*.9,R=max(l*2.4+(cg+.3)*t,b.z*2.4);if(a.w<=0.||t>b.y*4.)R=0.;q=position.xz*R;vA=vec4(t,a.w,b.xy);vB=vec2(b.z,b.w);gl_Position=projectionMatrix*viewMatrix*vec4(a.x+q.x,0.,a.y+q.y,1.);}',
    fragmentShader: `varying vec2 q;varying vec4 vA;varying vec2 vB;uniform sampler2D tO;uniform float uT;${ONDA}void main(){float r=length(q),t=vA.x,l=vA.z,am,w=grupo(r,t,l,am);float f=vA.y*exp(-t/vA.w)/sqrt(1.+r/l*.7)*am*smoothstep(0.,l*.3,r);vec2 s=q/max(r,.01)*w*f;
      float es=0.;if(vB.x>0.){float R=vB.x*(.45+.55*(1.-exp(-t*2.2)));float ir=texture2D(tO,q*.12+vB.xy).r*.55+texture2D(tO,q.yx*.31).g*.45;r+=(ir-.5)*R*1.5;es=(smoothstep(R*1.1,R*.2,r)*exp(-t*1.1)+exp(-pow((r-R)/(.10+.22*R),2.))*exp(-t*.5)*.75)*vB.y;}gl_FragColor=vec4(s,es,0.);}` })); mA.frustumCulled = false; cenaM.add(mA);
  // contato dos paus: marola miúda parada em volta e a água um pouco mais escura encostada
  const pg = new THREE.InstancedBufferGeometry(); pg.setAttribute('position', qd.getAttribute('position')); pg.setIndex(qd.index); const pa = new THREE.InstancedBufferAttribute(new Float32Array(32 * 3), 3); pg.setAttribute('a', pa); pg.instanceCount = 0;
  L.postes = l => { l.slice(0, 32).forEach((q, i) => pa.setXYZ(i, ...q)); pg.instanceCount = Math.min(32, l.length); pa.needsUpdate = true; }; L.postes([]);
  const mP = new THREE.Mesh(pg, new THREE.ShaderMaterial({ ...soma, uniforms: { uT: G.uT }, vertexShader: 'attribute vec3 a;varying vec2 q;varying vec2 v;void main(){q=position.xz*(a.z+.55);v=vec2(a.z,a.x*3.+a.y);gl_Position=projectionMatrix*viewMatrix*vec4(a.x+q.x,0.,a.y+q.y,1.);}',
    fragmentShader: 'varying vec2 q,v;uniform float uT;void main(){float r=length(q),e=max(r-v.x,0.),g=exp(-e*7.);vec2 d=q/max(r,.01);float s=(sin(e*58.-uT*5.3+v.y)*.6+sin(e*34.-uT*3.6+v.y*2.+d.x*2.)*.5)*.028*g*smoothstep(.55,.2,e);s+=exp(-e*e*900.)*.22;gl_FragColor=vec4(d*s,0.,g*.35);}' })); mP.frustumCulled = false; cenaM.add(mP);
  // rastro em V de peixe correndo rente à flor da água
  const ra = Array.from({ length: NR }, () => { const e = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(new Float32Array(NE * 2 * 4), 4), b = new THREE.BufferAttribute(new Float32Array(NE * 2 * 4), 4); a.usage = b.usage = THREE.DynamicDrawUsage; e.setAttribute('a', a); e.setAttribute('b', b); e.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NE * 2 * 3), 3)); const ix = []; for (let i = 0; i < NE - 1; i++) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } e.setIndex(ix); e.setDrawRange(0, 0);
    const o = new THREE.Mesh(e, new THREE.ShaderMaterial({ ...soma, uniforms: { uT: G.uT }, vertexShader: 'attribute vec4 a,b;varying vec4 vB;varying vec2 vN;void main(){vB=b;gl_Position=projectionMatrix*viewMatrix*vec4(a.x,0.,a.y,1.);vN=a.zw;}',
      fragmentShader: `varying vec4 vB;varying vec2 vN;${ONDA}void main(){float l=vB.x,t=max(vB.y,0.),f=vB.z,la=.16+.10*min(t,1.5),am,w=grupo(abs(l),t,la,am);float a=f*exp(-t/1.7)*smoothstep(0.,.10,t)*(.72+.28*sin(vB.w*2.3+l*3.));vec2 s=vN*sign(l)*w*am*a;float mi=exp(-pow(l/(.10+.16*t),2.));s+=vec2(sin(l*31.+t*9.),cos(l*27.-t*7.))*mi*a*.35;gl_FragColor=vec4(s,mi*f*exp(-t*1.5)*.55,0.);}` })); o.frustumCulled = false; o.visible = false; cenaM.add(o); return { o, a, b, p: [], t: -99 }; });
  // ---------- comandos ----------
  const anel = (x, z, l, f, dura, eR = 0, eF = 0) => { const t = T(); let b = 0, bv = 1e9; for (let j = 0; j < NA; j++) { const i = (ka + j) % NA, q = an[i], v = Math.max(q.f, q.eF || 0) * Math.exp(-(t - q.t) / q.d); if (v < bv) { bv = v; b = i; } } if (bv > Math.max(f, eF) * 1.2) return; Object.assign(an[b], { x, z, t, f, l, d: dura, eF }); aP.setXYZW(b, x, z, t, f); aQ.setXYZW(b, l, dura, eR, eF); aP.needsUpdate = aQ.needsUpdate = true; ka = b + 1; };
  /** anel na água. raio: tamanho de quem caiu (m); forca: 0,01 (gota) a 0,4 (peixe grande) */
  L.gota = (x, z, raio = .1, forca = .03) => { const f = .36 * (1 - Math.exp(-Math.abs(forca) * 2.4)) + .008, l = clamp(.07 + raio * .75, .07, .85); anel(x, z, l, f, clamp(1.1 + l * 2.6 + f, 1.2, 3.6)); if (forca > .3) anel(x, z, l * .45, f * .5, 1.4); };
  /** pancada na água: espuma, anéis e respingos. forca 0,2 (isca) a 1,5 (salto de peixe grande) */
  L.espuma = (x, z, forca = .5) => { const f = clamp(forca, .05, 2), R = .12 + .42 * f; anel(x, z, clamp(.12 + .42 * f, .12, .85), clamp(.10 + .24 * f, .1, .45), 1.6 + f, R, clamp(.35 + f * .7, 0, 1.25)); if (f > .3) anel(x, z, .16 + .1 * f, .12 + .1 * f, 1.5); };
  /** peixe correndo rente à superfície: chame a cada quadro enquanto corre. dir = rumo (não precisa ser unitário), forca 0..1 */
  L.rastro = (x, z, dx, dz, forca = .5) => { const t = T(), h = Math.hypot(dx, dz) || 1; dx /= h; dz /= h; let q = ra.find(q => t - q.t < 1.5 && q.p.length && Math.hypot(q.p[0].x - x, q.p[0].z - z) < 1.6); if (!q) { q = ra.reduce((a, b) => a.t < b.t ? a : b); q.p = []; } q.t = t; const u = q.p[1] || q.p[0]; const e = { x, z, dx, dz, f: clamp(forca, 0, 1.4) * .26, t }; if (u && q.p.length > 1 && Math.hypot(u.x - x, u.z - z) < .14) q.p[0] = e; else { q.p.unshift(e); if (q.p.length > NE) q.p.pop(); } };
  const montaRastro = t => { for (const q of ra) { while (q.p.length && t - q.p[q.p.length - 1].t > 5) q.p.pop(); const n = q.p.length; q.o.visible = n > 1; if (n < 2) continue; for (let i = 0; i < n; i++) { const e = q.p[i], id = t - e.t, l = .35 + id * .62, nx = -e.dz, nz = e.dx; for (let s = 0; s < 2; s++) { const k = s ? 1 : -1; q.a.setXYZW(i * 2 + s, e.x + nx * l * k, e.z + nz * l * k, nx, nz); q.b.setXYZW(i * 2 + s, l * k, id, e.f * Math.min(1, (n - 1 - i) / 5), e.x * 1.7 + e.z); } } q.a.needsUpdate = q.b.needsUpdate = true; q.o.geometry.setDrawRange(0, (n - 1) * 6); } };
  /** altura da água no ponto, para boia e isca balançarem com os anéis */
  L.onda = (x, z) => { const t = T(); let h = (RIO_JOGO.mar ? (Math.sin(.52 * x - .43 * z + t * 2.57) * .050 + Math.sin(.19 * x - 1.02 * z + t * 3.19 + 1.1 * Math.sin(x * .06)) * .028) * (.45 + .55 * G.uVento.value) : 0) + Math.sin(x * 1.9 + z * 2.6 - t * 2.1) * .003 + Math.sin(x * -1.3 + z * 4.1 - t * 3.0) * .002; for (const q of an) { const d = t - q.t; if (q.f <= 0 || d > q.d * 4) continue; const r = Math.hypot(x - q.x, z - q.z), k = 6.2832 / q.l, cp = veloc(q.l), cg = cp * (q.l < .05 ? .9 : .56), w = q.l * .75 + .13 * d + .05 * q.l * d, e = (r - cg * d - q.l * .3) / w; if (e > 2.5 || e < -2.5) continue; h += Math.sin(k * (r - cp * d)) * Math.exp(-e * e) * q.f * Math.exp(-d / q.d) / Math.sqrt(1 + r / q.l * .7) / k; } return h; };
  L.cenaM = cenaM; // ceva: os anéis miúdos da ração entram aqui
  L.atualizar = (dt, t) => { montaRastro(t); };
  // ---------- desenha o reflexo e as marcas (chamar antes do quadro) ----------
  const v = new THREE.PerspectiveCamera(); v.matrixAutoUpdate = false; v.matrixWorldAutoUpdate = false; v.layers.set(0); const pl = new THREE.Vector4(), q4 = new THREE.Vector4(), tam = new THREE.Vector2(), fr = new THREE.Frustum(), mx = new THREE.Matrix4(), cx = REPRESA ? new THREE.Box3(new THREE.Vector3(-900, -.1, -1000), new THREE.Vector3(900, .1, 4)) : new THREE.Box3(new THREE.Vector3(-1400, -.1, -1400), new THREE.Vector3(1400, .1, 1400)), an3 = new THREE.Vector3(); L.escala = .55; L.pulou = false;
  L.refletir = cam => {
    uMeio.value.set(cam.matrixWorld.elements[12], cam.matrixWorld.elements[14]).round(); cx.min.set(uMeio.value.x - 1400, -.1, uMeio.value.y - 1400); cx.max.set(uMeio.value.x + 1400, .1, uMeio.value.y + 1400);
    cam.updateMatrixWorld(); fr.setFromProjectionMatrix(mx.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); L.pulou = !fr.intersectsBox(cx); m.visible = f.visible = !L.pulou; if (L.pulou) return;
    // só paga o espelho se tem água na tela: lança 13 x 8 raios e pergunta ao mapa do rio (refeito só quando a câmera anda ou vira)
    if (L.temAgua) { const c = cam.matrixWorld.elements, k = L.visto; if (!k || Math.hypot(c[12] - k[0], c[13] - k[1], c[14] - k[2]) > .12 || Math.hypot(c[8] - k[3], c[9] - k[4], c[10] - k[5]) > .012 || k[7] !== cam.projectionMatrix.elements[0]) { let ha = c[13] < .05; for (let j = 0; j < 8 && !ha; j++) for (let i = 0; i < 13 && !ha; i++) { an3.set(i / 6 - 1, 1 - j / 3.5, .5).unproject(cam); const dx = an3.x - c[12], dy = an3.y - c[13], dz = an3.z - c[14], s = dy < 0 ? -c[13] / dy : 0, l = s * Math.hypot(dx, dz); if (s > 0) { const u = l > 160 ? 160 / l : 1; for (const q of [u, u * .6]) if (L.temAgua(c[12] + dx * s * q, c[14] + dz * s * q)) { ha = true; break; } } else for (const l2 of [30, 70, 130]) { const h = Math.hypot(dx, dz) || 1; if (L.temAgua(c[12] + dx / h * l2, c[14] + dz / h * l2)) { ha = true; break; } } } L.visto = [c[12], c[13], c[14], c[8], c[9], c[10], ha, cam.projectionMatrix.elements[0]]; } L.semEspelho = !L.visto[6]; if (L.semEspelho) return; }
    r.getDrawingBufferSize(tam); const es = L.escala * (Q.N && Q.N.revela ? 1 : Math.min(1, Math.sqrt(1.7e6 / (tam.x * tam.y)))) /* o espelho é sempre borrado: acima de 1,7 milhão de pontos na tela ele não precisa crescer junto; na foto em alta, cresce */, w = Math.max(8, Math.round(tam.x * es)), h = Math.max(8, Math.round(tam.y * es)); if (refl.width !== w || refl.height !== h) { refl.setSize(w, h); marca.setSize(tam.x >> 1, tam.y >> 1); } W.uTela.value.set(1 / tam.x, 1 / tam.y); W.uPR.value.set(w, h);
    const e = cam.matrixWorld.elements, d = v.matrixWorld.elements; for (let i = 0; i < 3; i++) { const s = i === 1 ? -1 : 1; d[i] = -s * e[i]; d[4 + i] = s * e[4 + i]; d[8 + i] = s * e[8 + i]; d[12 + i] = s * e[12 + i]; } d[3] = d[7] = d[11] = 0; d[15] = 1; v.matrixWorldInverse.copy(v.matrixWorld).invert(); v.near = cam.near; v.far = cam.far;
    v.projectionMatrix.copy(cam.projectionMatrix); const P = v.projectionMatrix.elements, FO = 1.1; P[0] /= FO; P[5] /= FO;
    // linha do horizonte: abaixo dela é que existe água na tela
    an3.set(-e[8], 0, -e[10]).normalize().multiplyScalar(1e4).add(v.position.setFromMatrixPosition(cam.matrixWorld)); an3.y = e[13]; an3.applyMatrix4(cam.matrixWorldInverse); const hy = an3.z < 0 ? P[5] * an3.y / -an3.z : 1, lin = (W.uHz.value = hy * .5 + .5 - 1.5 / h, clamp(Math.ceil((hy * .5 + .5 + .10) * h), 8, h)); refl.scissor.set(0, 0, w, lin);
    // corta o que está abaixo da água, sem custar outra versão de cada material
    const mi = v.matrixWorldInverse.elements; pl.set(mi[4], mi[5], mi[6], d[13] + .015); q4.set((Math.sign(pl.x) + P[8]) / P[0], (Math.sign(pl.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); pl.multiplyScalar(2 / pl.dot(q4)); P[2] = pl.x; P[6] = pl.y; P[10] = pl.z + 1; P[14] = pl.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    W.mR.value.multiplyMatrices(v.projectionMatrix, v.matrixWorldInverse); W.mRi.value.copy(W.mR.value).invert();
    const at = r.shadowMap.autoUpdate, ac = r.autoClear; r.shadowMap.autoUpdate = false; m.visible = false; r.autoClear = true; r.setRenderTarget(refl); r.clear(); r.render(scene, v); m.visible = true; scene.userData.noLugar = true; /* nucleo.js não repete a conta das posições */
    r.setRenderTarget(marca); const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 0); r.clear(); r.render(cenaM, cam); r.setClearColor(cc, ca); r.setRenderTarget(null); r.shadowMap.autoUpdate = at; r.autoClear = ac;
  };
  L.uCascoB = W.uCascoB; return L;
}
