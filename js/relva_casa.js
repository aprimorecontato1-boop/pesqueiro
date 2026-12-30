// O chão e a grama do lago da cabana. O chão mistura quatro fotos (grama, terra, folha seca e lama) lidas cada uma em dois tamanhos e rumos, para nenhum desenho se repetir;
// a grama de perto são tiras baixas da mesma relva, com a cor do chão em que nascem, e somem aos poucos até uns 20 m, onde a foto do chão já basta. (dono: verde)
import * as THREE from './three.module.js';
import { clamp, G } from './glob.js';
import { REG, DEQUES } from './lago.js';
const S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, val = v => ({ value: v });
// cor do gramado em cada lugar: a mesma conta no chão e na folha. Nenhuma mancha se repete a menos de 16 m
const TOM = `vec3 tomRelva(vec2 p){float a=textureLod(tNev,p*.0137+.21,0.).r,b=textureLod(tNev,p*.053+.53,0.).g,s=smoothstep(.30,.72,a*.60+b*.40);return mix(vec3(.80,.88,.82),vec3(1.22,1.10,1.08),s)*(.86+.30*b);}
// quanto o gramado está seco ali: manchas largas e macias, como em gramado de verdade no sol
float secoRelva(vec2 p){float a=textureLod(tNev,p*.0171+.63,1.).g,b=textureLod(tNev,p*.049+.29,0.).r;return smoothstep(.40,.74,a*.62+b*.38)+.9*smoothstep(.60,.68,textureLod(tNev,p*.061+.37,0.).b);}
// três alturas de capim em manchas de 2 a 6 m: 0 = rente, 1 = médio, 2 = alto (a mesma conta no chão e na folha)
float altoRelva(vec2 p){float a=textureLod(tNev,p*.047+.13,0.).g*.62+textureLod(tNev,p*.151+.71,0.).r*.38;return smoothstep(.455,.495,a)+smoothstep(.545,.60,a);}
// verde de grama real tem pouca força (medido em foto: 0,37 a 0,46)
vec3 corRelva(vec3 c,vec3 tom,float seco){float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,.66)*tom;return mix(c,vec3(1.66,1.40,.76)*l*1.04,seco);}
`;
export async function texturasRelva(r, an) {
  const tl = new THREE.TextureLoader(), t = (n, cor, rep, a) => tl.loadAsync(`lagocasa/img/verde_${n}.webp`).then(t => { t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = a; t.premultiplyAlpha = false; r.initTexture && r.initTexture(t); return t; });
  const [relva, grama, terra, lama, folha, nT, nL] = await Promise.all([t('relva', 1, 0, 2), t('grama', 1, 1, an), t('terra', 1, 1, an), t('lama', 1, 1, an), t('folhico', 1, 1, 2), t('terra_n', 0, 1, 2), t('lama_n', 0, 1, 1)]);
  return { relva, grama, terra, lama, folha, nT, nL };
}
/** troca o miolo do material do chão. U: luzes; pars: trechos de conta que o chão da represa também usa */
export function pintaChao(s, { U, TX, LUZCHAO, MOLHA }) {
  Object.assign(s.uniforms, { uArD: G.uArD, tMasc: U.tMasc, tSol: U.tSol, tAmb: U.tAmb, tGr: val(TX.grama), tTe: val(TX.terra), tLm: val(TX.lama), tFo: val(TX.folha), nT: val(TX.nT), nL: val(TX.nL) });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN;uniform float uArD;uniform sampler2D tMasc,tGr,tTe,tLm,tFo,nT,nL;' + LUZCHAO + MOLHA + TOM).replace('#include <map_fragment>', `
/*fundo*/if(vGW.y<-.40&&cameraPosition.y>0.){float w=distance(cameraPosition,vGW)*(-vGW.y)/max(cameraPosition.y-vGW.y,.001)-vGW.y;if(exp(-w*uTurva*.95)<.001){gl_FragColor=vec4(uAgua,1.);return;}}/*fim*/ // fundo do lago que a água barrenta já escondeu por inteiro: pinta direto a cor da água, a mesma que sairia no fim da conta (glob.js)
vec2 p=vec2(vGW.x,-vGW.z),lu=luzUV(vGW.xz);vec3 m=texture2D(tMasc,lu).rgb,LU=vec3(.3,.6,.1);float D=distance(cameraPosition,vGW);
vec4 r1=texture2D(tNev,p*.053+.53),r2=texture2D(tNev,p*.21+.17);float q=(r2.g-.5)*.62+(r1.b-.5)*.34;
// grama: duas leituras de tamanho e rumo diferentes, trocadas por manchas irregulares; a mais clara vence na borda
vec2 pb=mat2(.7648,.6442,-.6442,.7648)*p/2.63+.37;vec3 a1=texture2D(tGr,p/1.79).rgb,a2=texture2D(tGr,pb).rgb;float l1=dot(a1,LU),l2=dot(a2,LU),w=smoothstep(.40,.60,r1.g+(r2.r-.5)*.5+(l2-l1)*2.2);vec3 c=mix(a1,a2,w);float gl=dot(c,LU)/.072;
c=corRelva(c,tomRelva(p)*mix(1.,.82+.36*r2.r,.8),clamp(secoRelva(p)*.46+(r2.b-.5)*.32+(gl-1.)*.16+.03,0.,.85));float hr=altoRelva(p);float lg=smoothstep(8.,15.,D);c*=mix(1.07,mix(.84,1.12,lg),hr*.5)*(1.+(gl-1.)*.22*hr)*(1.+.10*lg);if(D>6.){float g1=texture2D(tNev,p*.93+.11).r,g2=texture2D(tNev,p*2.3+.47).g;c*=1.+smoothstep(6.,13.,D)*smoothstep(60.,30.,D)*((g1-.5)*.75+(g2-.5)*.85)*(.45+.55*min(hr,1.));}
float te=0.,fo=0.,la=0.,dt=1.;vec2 nd=vec2(0.);
if(m.r>.02||m.b>.02){vec3 t1=texture2D(tTe,p/1.31).rgb,t2=texture2D(tTe,mat2(.8776,-.4794,.4794,.8776)*p/2.03+.61).rgb;float d1=dot(t1,LU),d2=dot(t2,LU);vec3 t=mix(t1,t2,smoothstep(.38,.62,r1.a*.5+r1.g*.5+(d2-d1)*1.6));dt=dot(t,LU)/.094;float cb=smoothstep(.74,.98,m.r);t=mix(t,vec3(dot(t,LU))*vec3(1.42,.97,.56),.25)*mix(1.,mix(1.-(dt-1.)*.30,1.,.5),cb);t*=mix(vec3(1.02,.86,.74),vec3(1.18,.97,.80),r1.r)*(.80+.30*r2.g)*mix(.84,1.10,cb)*mix(.85,1.,smoothstep(5.,9.,distance(vGW.xz,vec2(18.,1.))));
float qf=texture2D(tNev,p*.83+.3).g-.5;te=smoothstep(.34,.62,m.r*1.02+(q*.75+qf*.42)*step(.02,m.r)*(1.-.6*cb)-(gl-1.)*.20+(dt-1.)*.06);nd=(texture2D(nT,p/1.31).xy*2.-1.)*te;c=mix(c,t,te);}
if(m.g>.02){vec3 f=texture2D(tFo,mat2(.9553,.2955,-.2955,.9553)*p/1.63).rgb;float fl=dot(f,LU)/.045;fo=smoothstep(.36,.66,m.g*1.02+q*.9+(fl-1.)*.16)*.92;c=mix(c,f*mix(vec3(.92,.86,.72),vec3(1.35,1.22,.98),r2.r),fo);}
if(m.b>.02){vec3 l=texture2D(tLm,p/1.87+.2).rgb;la=smoothstep(.30,.68,m.b+q*.5);c=mix(c,l*vec3(1.12,.98,.86),la);nd=mix(nd,texture2D(nL,p/1.87+.2).xy*2.-1.,la);}
float sg=(1.-te)*(1.-la)*(1.-fo);vec3 n0=nz(vN),n=nz(n0+vec3(nd.x,0.,-nd.y)*.9),nb=nz(mix(n0,n,.35));
float v=texture2D(tSol,lu).r;v*=v;v*=mix(1.,mix(.90,1.,smoothstep(2.5,10.,D)),sg);vec3 am=texture2D(tAmb,lu).rgb;am=ambi(max(am*am*4.,vec3(.085,.09,.08)));v*=sombraP(vGW);am*=pe(vGW);
float nl=max(dot(n,uSol),0.);vec3 E=uSolC*v*nl+am*(.72+.28*n.y/n0.y);
// a linha da água: terra encharcada numa faixa torta de um palmo a dois
float hm=.085+.24*r2.g*r1.b*2.+(dt-1.)*.012,mo=(1.-smoothstep(hm*.45,hm,vGW.y))*smoothstep(-.40,-.06,vGW.y)*(1.-.75*sg);c*=1.-.60*mo;
vec3 V=nz(cameraPosition-vGW),hv=nz(V+uSol);float ru=mix(.94,.46,mo),po=0.;
if(uMolhado>.002){float tr=max(te,la),qm=uMolhado*(1.-mo)*mix(1.,.30,smoothstep(5.,20.,D)),on=r1.r*1.6+r2.b*.55;
po=qm*smoothstep(.75,.98,m.r)*smoothstep(.965,.992,n0.y)*smoothstep(0.,.10,on-1.30-(dt-1.)*.12);
c*=mix(vec3(1.),mix(vec3(.72,.76,.70),vec3(.44,.40,.37),tr),qm)*(1.-.30*po);ru=mix(ru,mix(.84,.50,tr),qm);}
float pw=2./(ru*ru*ru*ru)-2.,fr=.04+.96*pow(max(1.-max(dot(n0,V),0.),0.),5.);
vec3 es=uSolC*v*nl*(1.-.80*max(mo,te*.6))*(pw+2.)/25.13*pow(max(dot(nb,hv),0.),pw)*(.04+.5*pow(max(1.-max(dot(V,hv),0.),0.),5.))*.6+am*.318*fr*(1.-ru)*(.30+.35*mo)*vec3(1.,.92,.80);
// contra o sol a ponta da grama acende um pouco
{float cs=max(-dot(V,uSol),0.);es+=c*vec3(1.05,1.08,.45)*uSolC*v*.3183*sg*cs*cs*.30;}
if(po>.004){vec2 g=uChuva>.01?(anel(p*4.3)+anel(p*5.7+.37))*uChuva*.17:vec2(0.);vec3 wn=nz(vec3(g.x+.012*sin(p.x*9.+uT*1.3),1.,-g.y+.012*sin(p.y*8.-uT))),r=reflect(-V,wn);float F=.02+.98*pow(max(1.-max(dot(wn,V),.02),0.),5.);
E*=1.-po*(.25+.35*F);es=mix(es,ceuM(r,vGW)*F*.60*smoothstep(.03,.7,am.g),po);}
diffuseColor.rgb=(c+.004)*E*.3183+es;
// o morro atrás da mata: verde fundo de folhagem, sem risco de sombra (ninguém chega lá)
{float dm=smoothstep(.40,.14,texture2D(tAmb,lu).g)*smoothstep(24.,40.,D);if(dm>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.016,.009)*ambi(vec3(1.))+uFogC*vec3(.92,1.,1.06)*(1.-exp(-(D-20.)*uArD)),dm*.92);}
{float mt=smoothstep(1.7,3.,vGW.y);if(mt>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.036,.049,.024)*(.55+.9*r1.g*r2.g*2.)*(ambi(vec3(.7))+uSolC*.16)*.3183,mt);}`);
}
/** grama de perto e touceiras da beira. verde: material de folha de js/perto.js */
export function criarRelva({ chao, grupo, verde, U, TX, LUZCHAO, masc, fora, leve }) {
  const L = 3, ALC = 20, MAX = leve ? 7000 : 15000, POR = leve ? 520 : 1000;
  const w = masc.width / 2 | 0, h = masc.height / 2 | 0, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c2 = cv.getContext('2d', { willReadFrequently: true }); c2.drawImage(masc, 0, 0, w, h); const M = c2.getImageData(0, 0, w, h).data, le = (x, z, k) => { const i = (x - REG.x0) / REG.w * w | 0, j = (z - REG.z0) / REG.h * h | 0; return i < 0 || j < 0 || i >= w || j >= h ? 0 : M[((h - 1 - j) * w + i) * 4 + k] / 255; };
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = { iP: new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3), iG: new THREE.InstancedBufferAttribute(new Uint8Array(MAX * 4), 4), iR: new THREE.InstancedBufferAttribute(new Uint8Array(MAX), 1, true) }; for (const k in A) { A[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A[k]); } g.instanceCount = 0;
  // iG: rumo, tamanho (100 = normal), tipo (0 a 3 tira de relva; 4 tufo; 5 haste com semente), acaso
  const mt = verde({ tRe: val(TX.relva), tSol: U.tSol, tAmb: U.tAmb }, `
float tp=floor(iG.z+.5),fc=step(5.5,tp)*step(tp,8.5),al=step(3.5,tp),gi=iG.x/255.*6.28318,ac=iG.w/255.,t=position.y,d=distance(cameraPosition.xz,iP.xz),f=al>.5?1.6:clamp(3.0/(d+.4),.08,1.05),s=(1.-smoothstep(f*.80,f,iR))*(1.-smoothstep(fc>.5?9.:al>.5?18.5:6.0+10.5*fract(ac*5.7),fc>.5?15.:al>.5?23.:9.5+10.5*fract(ac*5.7),d))*(al>.5?1.:smoothstep(.7,1.6,distance(cameraPosition,iP))),r0=al>.5?1.:min(1.7,inversesqrt(min(f,1.)));
vec2 tm=tp<3.5?vec2(.085*r0,.105*sqrt(r0)):tp<4.5?vec2(.36,.72):tp<5.5?vec2(.40,.92):tp<9.5?vec2(.37,1.62):vec2(.168,.88);tm*=iG.y/100.*s;if(al<.5){float hr=altoRelva(vec2(iP.x,-iP.z));tm.y*=.50+.62*min(hr,1.)+1.05*max(hr-1.,0.);tm.x*=.92+.22*hr;}/* vista de cima quem faz a grama é a foto do chão: a tira some */tm*=al>.5?1.:1.-smoothstep(.40,.72,(cameraPosition.y-iP.y)/max(distance(cameraPosition,iP),.1));float ic=tp>9.5?.14+.42*ac:tp>8.5?.02+.34*ac*ac:al>.5?.10+.34*ac:.04+.26*ac;ic*=.6+.6*t;/* a tira fica de frente para a câmera, com um desvio ao acaso: nunca se vê o corte dela */if(al<.5){vec2 fv=cameraPosition.xz-iP.xz;gi=atan(-fv.x,fv.y)+(iG.x/255.-.5)*2.4;}vec3 la=vec3(cos(gi),0.,sin(gi)),di=vec3(-sin(gi),0.,cos(gi));if(al<.5&&ac>.35)di=-di;
vec3 qv=la*position.x*tm.x+(di*sin(ic)+vec3(0.,cos(ic),0.))*tm.y*t;float rj=rajada(iP.xz);{float wq=((sin(uT*1.55+iP.x*.42+iP.z*.31)*.5+.3*sin(uT*3.1+iP.x*1.3-iP.z*.9))*(.45+2.2*rj)+2.4*rj)*qv.y*qv.y*.45*uVento,tq=.55*qv.y+.001;wq/=1.+abs(wq)/tq;qv.y-=.5*wq*wq/tq*.55;qv.xz+=vec2(.8,.35)*wq;}qv.xz+=vec2(0.)+vec2(sin(uT*5.3+iP.x*9.),cos(uT*4.7+iP.z*8.))*qv.y*(.008+.035*rj)*uVento;
if(fc>.5){float ro=iG.x/255.*6.28318,ta=.040*iG.y/100.*s;vec2 q2=vec2(position.x,position.y*2.-1.);qv=vec3(cos(ro)*q2.x-sin(ro)*q2.y,.0,sin(ro)*q2.x+cos(ro)*q2.y)*ta;qv.y=.020+.018*q2.x*sin(ac*40.)*ta*20.+.010*q2.y;la=vec3(1.,0.,0.);di=vec3(0.,0.,1.);ic=1.5;}vec3 transformed=iP+qv;vec3 no=normalize(cross(la,di*sin(ic)+vec3(0.,cos(ic),0.)));vNL=mix(uSol.y,abs(dot(no,uSol)),al>.5?.55:.25);vT=t;vAl=al*(tp>8.5?1.:smoothstep(28.,60.,iG.y)); /* tufo miúdo tem a cor da relva, não a da touceira */
vCu=tp<3.5?vec2(.004+.180*fract(ac*13.7)+.062*(.5+.5*position.x),1.-(tp+.985-.97*t)*.25):tp<4.5?vec2(.253+.244*(.5+.5*position.x),.004+.992*t):vec2(.503+.244*(.5+.5*position.x),.004+.992*t);if(ac>.5&&al>.5)vCu.x=(tp<4.5?.75:1.25)-vCu.x;if(tp>8.5){float mx=ac>.5?position.x:-position.x;vCu=vec2((tp>9.5?.9084:.8136)+.0906*(.5+.5*mx),.004+(tp>9.5?.965:.992)*t);}if(fc>.5){vCu=vec2(.7529+.0567*(.5+.5*position.x),1.-(floor(ac*3.99)+.047+.906*t)*.25);vT=.8;vNL=uSol.y;}vFo=fc>.5?tp-5.:tp>9.5?-1.:0.;
float v=textureLod(tSol,luzUV(iP.xz-uSol.xz*(qv.y/uSol.y)),1.5).r;vSo=v*v;vec3 am=textureLod(tAmb,luzUV(iP.xz),0.).rgb;vAm=ambi(am*am*4.);vTom=tomRelva(vec2(iP.x,-iP.z))*(.86+.30*fract(ac*7.3));vSe=clamp(secoRelva(vec2(iP.x,-iP.z))*.46+.03+(fract(ac*3.7)-.5)*.45,0.,.85);`,
    'uniform float uPasse;attribute vec3 iP;attribute vec4 iG;attribute float iR;uniform vec3 uSol;varying float vSo,vNL,vT,vAl;varying vec3 vAm,vTom;varying vec2 vCu;varying float vSe,vFo;' + LUZCHAO + TOM,
    TOM + 'uniform sampler2D tRe;varying float vSe,vFo;varying float vSo,vNL,vT,vAl;varying vec3 vAm,vTom;varying vec2 vCu;', `
vec4 x=texture2D(tRe,vCu);diffuseColor.a=recorte(x.a,vCu,vec2(2048.,512.));if(vFo<.5){float ro=smoothstep(.98,1.10,x.r/max(x.g,.01));x.rgb=mix(x.rgb,dot(x.rgb,vec3(.3,.6,.1))*vec3(.60,.68,.38),ro*.95);}vec3 c=vFo>.5?x.rgb*(.75+.5*vTom.r):vFo<-.5?x.rgb*vec3(.80,.86,.72)*(.34+.34*vTom.r):corRelva(x.rgb*(1.-.22*vAl),vTom*mix(vec3(1.),vec3(.88,1.02,.74),vAl),vSe*(1.-.66*vAl));if(vFo>.5)c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*.6,.8*smoothstep(3.,.4,uSolC.r));vec3 V=normalize(cameraPosition-vGW);float so=vSo*sombraP(vGW),cs=max(-dot(V,uSol),0.);
if(vAl<.5&&vFo<.5&&vT<.20*fract(sin(floor(vCu.x*90.)*12.99)*437.5))discard;c*=mix(mix(mix(.97,.80,so),1.04,vT),mix(mix(.62,.40,so),1.05,smoothstep(0.,.8,vT)),vAl);diffuseColor.rgb=.3183*(uSolC*so*(c*vNL+c*vec3(1.05,1.08,.45)*(.03+.40*cs*cs)*smoothstep(.1,.8,vT))+vAm*c*mix(.88+.12*vT,.70+.42*vT,vAl));
if(uMolhado>.002)diffuseColor.rgb*=1.-.22*uMolhado;`, 'verde relva');
  const m = new THREE.Mesh(g, mt); m.name = 'capim'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 2; m.layers.set(1); grupo.add(m);
  const tab = DEQUES.map(q => [q[0] - .12, q[1] + .12, q[2] - .1, q[3] + .12]), lad = new Map(), faz = (a, b) => {
    let s = Math.imul(a + 991, 73856093) ^ Math.imul(b + 577, 19349663) | 1; const R = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; for (let i = 0; i < 4; i++) R(); const X = a * L, Z = b * L, mm = chao.margem(X + 1.5, Z + 1.5), tt = chao.mato(X + 1.5, Z + 1.5); if (!(mm > -2.2) || !(tt < 4.5)) return null;
    const p = [], G = [], n0 = Math.ceil(Math.sqrt(POR)); let n = 0, lo = 9, hi = -9;
    for (let k = 0; k < n0 * n0; k++) { const x = X + (k % n0 + R()) / n0 * L, z = Z + ((k / n0 | 0) + R()) / n0 * L, r1 = R(), r2 = R(), r3 = R(), r4 = R(), mg = chao.margem(x, z), t = chao.mato(x, z); if (mg < .30 || t > 2.2) continue;
      const te = le(x, z, 0), fo = le(x, z, 1); if (r1 < S(.12, .42, te) || r1 < S(.35, .95, fo) * .80 || r1 > .25 + .75 * S(.30, .95, mg)) continue; if (tab.some(q => x > q[0] && x < q[1] && z > q[2] && z < q[3])) continue; let e = (.62 + .62 * r2) * (1 - .45 * te) * (.75 + .25 * S(.3, 1.6, mg)) * (1 + .35 * S(-2, .5, t)), cai = 0;
      for (const [tp, a1, b1, c1, d1] of fora) { if (tp === 'r') { if (x > a1 && x < c1 && z > b1 && z < d1) { cai = 1; break; } continue; } const d = Math.hypot(x - a1, z - b1) / c1; if (d < 1) { if (tp === 'c' || r4 > d) { cai = 1; break; } e *= .6 + .4 * d; } } if (cai) continue;
      const y = chao.altura(x, z) - .014; lo = Math.min(lo, y); hi = Math.max(hi, y); p.push(x, y, z); G.push(r3 * 255, Math.min(255, e * 100), r4 * 4 | 0, R() * 255); n++; }
    for (const [ax, az, ar, tp] of O.caidas || []) { const dx = Math.max(X - ax, 0, ax - X - L), dz = Math.max(Z - az, 0, az - Z - L); if (dx * dx + dz * dz > ar * ar) continue; for (let i = 0, q = 64; i < q; i++) { const a = R() * TAU, d = ar * Math.sqrt(R()) * (.35 + .65 * R()), x = ax + Math.cos(a) * d, z = az + Math.sin(a) * d, r1 = R(), r2 = R(), r3 = R(); if (x < X || z < Z || x >= X + L || z >= Z + L || chao.margem(x, z) < .15) continue; const y = chao.altura(x, z); p.push(x, y, z); G.push(r1 * 255, (tp > 6 ? 45 : 75) + 60 * r2, tp, r3 * 255); n++; } }
    if (!n) return null; const o = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [o[i], o[j]] = [o[j], o[i]]; } const P = new Float32Array(n * 3), Q = new Uint8Array(n * 4); o.forEach((i, k) => { for (let c = 0; c < 3; c++) P[k * 3 + c] = p[i * 3 + c]; for (let c = 0; c < 4; c++) Q[k * 4 + c] = G[i * 4 + c]; }); return { p: P, g: Q, n, y: (lo + hi) / 2 }; };
  // touceiras: cada uma são folhas em leque e algumas hastes
  let T = []; const TAU = Math.PI * 2, O = { malhas: [m], feitos: () => lad.size, touceiras: q => { O.caidas = q.caidas; lad.clear(); let s = 77; const R = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; T = q.filter(([, x, z, , e]) => e > .48 || le(x, z, 0) < .10).map(([, x, z, gi, e, ti]) => { const P = [], Q = [], n = ti === 1 ? 5 : 7, k = ti ? 0 : R() < .45 ? 2 : 0; for (let i = 0; i < n + k; i++) { const a = gi + i * 2.4, r = i < n ? (ti === 2 ? .05 : .13) * e * Math.sqrt(i / n) : .08 * e, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; P.push(X, Math.max(chao.altura0(X, Z), -.30) - .03, Z); Q.push((a + 1.57 + (R() - .5)) / TAU % 1 * 255, Math.min(255, (i < n ? .75 + .45 * R() : .9 + .4 * R()) * e * 100), ti === 1 ? 9 : ti === 2 ? 10 : i < n ? 4 : 5, R() * 255); } return { x, z, p: new Float32Array(P), g: new Uint8Array(Q), n: n + k }; }); u = null; } };
  let u = null, falta = false, cheio = false;
  O.antes = (c, refl) => { if (refl) return; const e = c.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14], hh = Math.min(1.5, Math.atan(1 / c.projectionMatrix.elements[0]) + .16), q0 = chao.api ? clamp(chao.api.qualidade, .1, 1) : 1; m.visible = cy < 12; if (cy > 12) { u = null; return; }
    if (u && !falta && Math.hypot(cx - u[0], cz - u[1]) < .45 && e[8] * u[2] + e[9] * u[3] + e[10] * u[4] > .990 && Math.abs(hh - u[5]) < .02 && Math.abs(q0 - u[6]) < .03) return; u = [cx, cz, e[8], e[9], e[10], hh, q0]; falta = false; const co = Math.cos(hh), si = Math.sin(hh), quota = performance.now() + (cheio ? 2 : 1e9), V = []; let N = 0;
    const ve = (X, Y, Z, r) => { const f = X * e[8] + Y * e[9] + Z * e[10]; return f < r && Math.abs(X * e[0] + Y * e[1] + Z * e[2]) * co + f * si < r; }, poe = (t, n, alto) => { n = Math.min(n, MAX - N); if (n <= 0) return; A.iP.array.set(t.p.subarray(0, n * 3), N * 3); A.iG.array.set(t.g.subarray(0, n * 4), N * 4); for (let i = 0; i < n; i++) A.iR.array[N + i] = alto ? 0 : i / t.n * 255; N += n; };
    for (const t of T) { const X = t.x - cx, Z = t.z - cz; if (X * X + Z * Z < 540 && ve(X, .4 - cy, Z, 1.1)) poe(t, t.n, 1); }
    const a0 = Math.floor((cx - ALC) / L), a1 = Math.floor((cx + ALC) / L), b0 = Math.floor((cz - ALC) / L), b1 = Math.floor((cz + ALC) / L); for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const X = (a + .5) * L - cx, Z = (b + .5) * L - cz, d = Math.hypot(X, Z); if (d < ALC + 1.5 && ve(X, .3 - cy, Z, 2.5)) V.push([d, a, b]); }
    V.sort((a, b) => a[0] - b[0]); for (const [d, a, b] of V) { const k = a * 4096 + b; let t = lad.get(k); if (t === undefined) { if (d > 6 && performance.now() > quota) { falta = true; continue; } t = faz(a, b); lad.set(k, t); } if (t) poe(t, Math.ceil(t.n * clamp(2.6 / (Math.max(0, d - 2.) + .4), .07, 1) * q0)); }
    g.instanceCount = N; O.n = N; for (const k in A) { A[k].clearUpdateRanges(); A[k].addUpdateRange(0, N * A[k].itemSize); A[k].needsUpdate = true; } cheio = true; if (lad.size > 700) { const it = lad.keys(); for (let i = 0; i < 250; i++) lad.delete(it.next().value); } };
  return O;
}
