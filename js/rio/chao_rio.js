// Chão do rio: barranco, praia de areia, folhiço da mata e fundo, em quadros grandes; perto da câmera a malha é mais fina.
import { RIO_JOGO } from './qual_rio.js';
import * as THREE from '../three.module.js';
import { fx } from '../glob.js';
import * as T from './terreno_rio.js';
const val = v => ({ value: v }), S = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
export const ATE = 34; // metros de chão para dentro da mata
export function materialChao(tex) {
  return fx(new THREE.MeshBasicMaterial(), s => {
    Object.assign(s.uniforms, { tTe: val(tex.terra), tFo: val(tex.folhico), tLm: val(tex.lama), nT: val(tex.terra_n) });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aL;varying vec3 vN,vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN=normal;vL=aL;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN,vL;uniform sampler2D tTe,tFo,tLm,nT;').replace('#include <map_fragment>', `
float D=distance(cameraPosition,vGW),D0=smoothstep(60.,14.,D);vec2 p=vGW.xz;vec3 LU=vec3(.3,.6,.1);
if(vGW.y<-.5){float w=D*(-vGW.y)/max(cameraPosition.y-vGW.y,.001);if(exp(-w*uTurva*.62)<.001){gl_FragColor=vec4(uAgua,1.);return;}}
vec4 r1=texture2D(tNev,p*.043+.53),r2=texture2D(tNev,p*.21+.17),r3=texture2D(tNev,p*.9+.31);vec3 n0=normalize(vN);
vec3 te=texture2D(tTe,p/1.9).rgb,fo=texture2D(tFo,mat2(.95,.3,-.3,.95)*p/1.7).rgb,lm=texture2D(tLm,p/2.3).rgb;float gt=dot(te,LU)/.094;
// areia de rio de água preta: quase branca, fina, com ondas do vento, folha e graveto que a água largou
float gr=texture2D(tNev,p*7.7).g-.5,g2=texture2D(tNev,p*21.).r-.5;
// ondulação: cristas tortas de um palmo na areia seca, mais miúdas debaixo d'água; na faixa molhada a marola alisa
const vec2 di=vec2(.80,.60);float kw=38.,ph=dot(p,di)*kw+(r2.r-.5)*8.+(r1.r-.5)*20.+(texture2D(tNev,p*.55).r-.5)*3.2,fw=fwidth(ph),on1=(sin(ph)+.28*sin(2.*ph+.9))*smoothstep(2.2,.7,fw),fr0=mix(.25,1.,smoothstep(.02,.13,abs(vGW.y-.035)))*(.30+.70*smoothstep(.30,.62,texture2D(tNev,p*.37+.2).r));
float du=sin(dot(p,vec2(.55,.83))*2.3+r1.r*6.)*.5+sin(dot(p,vec2(-.3,.95))*1.1+r1.b*5.)*.5;
vec3 ar=vec3(.385,.325,.236)*(.88+.20*r1.r+.10*(r2.g-.5))*(1.+(gr*.16+g2*.16)*D0+on1*fr0*.065+du*.035);
// barranco: terra clara de argila com raiz, escura embaixo; por cima folha seca
vec3 ba=${RIO_JOGO.canico ? 'mix(vec3(.120,.088,.054),vec3(.225,.170,.108)' : RIO_JOGO.cerrado ? 'mix(vec3(.092,.046,.024),vec3(.190,.104,.056)' : 'mix(vec3(.034,.025,.016),vec3(.064,.046,.030)'},smoothstep(.35,.7,r2.r+.3*(r1.g-.5)))*(.55+.45*gt)*(.72+.5*r3.r);
${RIO_JOGO.canico ? /* argila seca em camadas finas com pedrisco, sem raiz */ '{float ca=vGW.y*9.+(r1.r-.5)*5.+(r2.g-.5)*2.,q=texture2D(tNev,vec2((p.x+p.y)*.9,vGW.y*2.6)).g;ba*=(.90+.16*sin(ca)+.10*sin(ca*2.7+1.))*mix(.74,1.14,smoothstep(.30,.68,q))*1.35;}' : '{float ra=abs(texture2D(tNev,vec2(p.x+p.y,vGW.y*.55)*.62).g-.5);ba*=mix(.45,1.,smoothstep(.02,.10,ra));}'}
vec3 ch=${RIO_JOGO.canico ? 'mix(te*vec3(1.75,1.55,1.18),fo*vec3(1.18,1.12,.84),smoothstep(.4,.6,r2.g))*(.8+.5*r1.g)' : 'fo*vec3(1.25,1.02,.74)*(.75+.5*r2.g)'};float pl=smoothstep(.80,.95,n0.y);vec3 c=mix(ba,ch,pl*smoothstep(-1.6,-.2,vL.y+1.2*(r2.r-.5)));
float pr=smoothstep(.35,.65,vL.x+(r2.r-.5)*.3)*(1.-smoothstep(-2.5,1.5,vL.y+(r1.r-.5)*5.));c=mix(c,ar,pr);
c=mix(c,mix(ar*.85,vec3(.20,.15,.09)*(.6+.4*gt),1.-pr),.8*smoothstep(.0,-.30,vGW.y));
vec3 n=n0;if(D<18.){vec2 q=texture2D(nT,p/1.9).xy*2.-1.;n=normalize(n0+vec3(q.x,0.,-q.y)*mix(.9,.35,pr)*smoothstep(18.,8.,D));n.xz-=di*(cos(ph)+.56*cos(2.*ph+.9))*.26*fr0*pr*smoothstep(2.2,.7,fw);n=normalize(n);}
float so=mix(solar1(vGW+n0*.05),solarR(vGW+n0*.05,2.6+D*.10),pr)*sombraP(vGW),den=smoothstep(0.,7.,vL.y)*(1.-pr);so*=1.-${RIO_JOGO.canico ? '.12' : RIO_JOGO.cerrado ? '.55' : '.94'}*den; // debaixo da mata o sol quase não entra
float hm=mix(.12+.16*r2.r,.045+.055*r1.r+.040*(r2.r-.5)+.018*(r3.r-.5),pr),mo=(1.-smoothstep(hm*mix(.55,.50,pr),hm,vGW.y));c*=mix(vec3(1.),mix(vec3(.38),vec3(.33,.27,.21),pr),mo*mix(1.,smoothstep(-.22,.0,vGW.y)*.75+.25,pr));
so=mix(so,so*.95+.05,pr);vec3 am=mix(vec3(1.),vec3(1.38,1.22,1.02),pr)*ambi(vec3(.98,1.12,1.40)*mix(1.,.20,den))*(.62+.38*n.y)+uSolC*uSol.y*vec3(.030,.026,.018)*(1.-den);
am*=mix(1.,mix(.46,1.,so),pr*uSolV); // quem tapa o sol tapa também parte do céu: a sombra na areia é funda
vec3 V=normalize(cameraPosition-vGW),h=normalize(V+uSol);diffuseColor.rgb=.3183*c*(uSolC*so*max(dot(n,uSol),0.)+am)+uSolC*so*mo*pow(max(dot(n,h),0.),60.)*.03;{float fi=pr*(1.-smoothstep(.0,.045+.05*r2.r,vGW.y+(r1.r-.5)*.03)),fz=.02+.98*pow(1.-max(dot(n0,V),0.),5.);diffuseColor.rgb=mix(diffuseColor.rgb,mix(uFogC,uCeu*.42,.5)*1.25,fz*.22*max(fi,mo*.35*pr)*smoothstep(-.03,.01,vGW.y));}`);
  }, 'chao do rio');
}
/** parede escura de mata por trás das árvores (uma fita só): tapa o vão entre os troncos */
export function materialParede() {
  return fx(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aA;varying vec2 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=aA;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vA;').replace('#include <map_fragment>', `
vec2 q=vec2(vGW.x*.8+vGW.z*.6,vGW.y);float a=texture2D(tNev,q*.075).r,b=texture2D(tNev,q*.23+.3).g,e=texture2D(tNev,q*.71).b;if(vA.y*(1.-vA.x)<(a*.5+b*.35+e*.5)*3.2-.6)discard;
float l=a*.35+b*.35+e*.5;diffuseColor.rgb=.3183*mix(vec3(.010,.013,.007),vec3(.050,.066,.026),smoothstep(.35,.95,l)*smoothstep(1.,9.,vGW.y))*(ambi(vec3(.7))+uSolC*.22*smoothstep(4.,12.,vGW.y));`); }, 'parede do rio');
}
