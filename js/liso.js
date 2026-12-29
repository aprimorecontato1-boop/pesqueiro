// Bordas lisas. O jogo desenha o mundo em nitidez média (leve) e aqui, em dois passes baratos:
// 1 "alisa": procura os degraus depois da curva de cor (é onde o olho vê) e mistura ao longo da borda;
// 2 "sobe": aumenta até a nitidez da tela do celular seguindo a direção da borda, em vez de esticar os quadradinhos.
// O segundo segue a ideia do FSR 1 (AMD, licença MIT, ver creditos.txt).
import * as THREE from './three.module.js';
const ALISA = `uniform sampler2D t;uniform vec2 px;
void main(){vec4 M=textureLod(t,u,0.);float m=M.a,n=textureLodOffset(t,u,0.,ivec2(0,1)).a,s=textureLodOffset(t,u,0.,ivec2(0,-1)).a,e=textureLodOffset(t,u,0.,ivec2(1,0)).a,w=textureLodOffset(t,u,0.,ivec2(-1,0)).a;
float hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w))),r=hi-lo;if(r<max(.035,hi*.10)){o=vec4(M.rgb,1.);return;}
float ne=textureLodOffset(t,u,0.,ivec2(1,1)).a,nw=textureLodOffset(t,u,0.,ivec2(-1,1)).a,se=textureLodOffset(t,u,0.,ivec2(1,-1)).a,sw=textureLodOffset(t,u,0.,ivec2(-1,-1)).a;
float eh=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e),ev=abs(nw+ne-2.*n)+2.*abs(w+e-2.*m)+abs(sw+se-2.*s);bool H=eh>=ev;
float a=H?s:w,b=H?n:e,ga=abs(a-m),gb=abs(b-m),st=H?px.y:px.x,lm;float g=.25*max(ga,gb);if(ga>=gb){st=-st;lm=.5*(a+m);}else lm=.5*(b+m);
vec2 q=u,d=H?vec2(px.x,0.):vec2(0.,px.y);if(H)q.y+=st*.5;else q.x+=st*.5;
vec2 p1=q-d,p2=q+d;float l1=textureLod(t,p1,0.).a-lm,l2=textureLod(t,p2,0.).a-lm;bool f1=abs(l1)>=g,f2=abs(l2)>=g;
const float P[6]=float[6](1.,1.5,2.,2.,3.,6.);
for(int i=0;i<6;i++){if(f1&&f2)break;if(!f1){p1-=d*P[i];l1=textureLod(t,p1,0.).a-lm;f1=abs(l1)>=g;}if(!f2){p2+=d*P[i];l2=textureLod(t,p2,0.).a-lm;f2=abs(l2)>=g;}}
float d1=H?u.x-p1.x:u.y-p1.y,d2=H?p2.x-u.x:p2.y-u.y,dm=min(d1,d2),L=d1+d2;bool ok=((d1<d2?l1:l2)<0.)!=(m-lm<0.);float k=ok?.5-dm/L:0.;
float sb=clamp(abs((2.*(n+s+e+w)+ne+nw+se+sw)/12.-m)/r,0.,1.);sb=smoothstep(0.,1.,sb);sb=sb*sb*.6;k=max(k,sb);
vec2 v=u;if(H)v.y+=k*st;else v.x+=k*st;o=vec4(textureLod(t,v,0.).rgb,1.);}`;
const SOBE = `const float LISO=.022;uniform sampler2D t;uniform vec2 tm;uniform float g,gr;
float Y(vec3 c){return dot(c,vec3(.5,1.,.5));}
void ta(inout vec3 C,inout float W,vec2 f,vec2 d,vec2 l,float lb,float cl,vec3 c){vec2 v=vec2(dot(f,d),dot(f,vec2(-d.y,d.x)))*l;float d2=min(dot(v,v),cl),B=.4*d2-1.,A=lb*d2-1.;B*=B;A*=A;B=1.5625*B-.5625;float w=B*A;C+=c*w;W+=w;}
void se(inout vec2 d,inout float l,float w,float a,float b,float c,float e,float f){float x=max(abs(e-c),abs(c-b)),dx=e-b;d.x+=dx*w;x=clamp(abs(dx)/max(x,1e-5),0.,1.);l+=x*x*w;float y=max(abs(f-c),abs(c-a)),dy=f-a;d.y+=dy*w;y=clamp(abs(dy)/max(y,1e-5),0.,1.);l+=y*y*w;}
void main(){vec2 pp=u*tm-.5,fp=floor(pp);pp-=fp;ivec2 i0=ivec2(fp),mx=ivec2(tm)-1;
#define T(x,y) texelFetch(t,clamp(i0+ivec2(x,y),ivec2(0),mx),0).rgb
vec3 f=T(0,0),q=T(1,0),j=T(0,1),k=T(1,1),lo=min(min(f,q),min(j,k)),hi=max(max(f,q),max(j,k)),C;
// onde os quatro vizinhos são quase iguais (céu, água calma, pele, tábua lisa) não há borda para seguir: basta a média deles
if(max(hi.r-lo.r,max(hi.g-lo.g,hi.b-lo.b))<LISO)C=mix(mix(f,q,pp.x),mix(j,k,pp.x),pp.y);else{
vec3 b=T(0,-1),c=T(1,-1),e=T(-1,0),h=T(2,0),i=T(-1,1),l=T(2,1),n=T(0,2),z=T(1,2);
float bL=Y(b),cL=Y(c),eL=Y(e),fL=Y(f),gL=Y(q),hL=Y(h),iL=Y(i),jL=Y(j),kL=Y(k),lL=Y(l),nL=Y(n),zL=Y(z);
vec2 d=vec2(0.);float N=0.;se(d,N,(1.-pp.x)*(1.-pp.y),bL,eL,fL,gL,jL);se(d,N,pp.x*(1.-pp.y),cL,fL,gL,hL,kL);se(d,N,(1.-pp.x)*pp.y,fL,iL,jL,kL,nL);se(d,N,pp.x*pp.y,gL,jL,kL,lL,zL);
float R=dot(d,d);if(R<3e-5){d=vec2(1.,0.);}else d*=inversesqrt(R);N*=.5;N*=N;float S=dot(d,d)/max(abs(d.x),abs(d.y));vec2 L=vec2(1.+(S-1.)*N,1.-.5*N);float lb=.5-.29*N,cl=1./lb;
C=vec3(0.);float W=0.;ta(C,W,vec2(0.,-1.)-pp,d,L,lb,cl,b);ta(C,W,vec2(1.,-1.)-pp,d,L,lb,cl,c);ta(C,W,vec2(-1.,1.)-pp,d,L,lb,cl,i);ta(C,W,vec2(0.,1.)-pp,d,L,lb,cl,j);ta(C,W,-pp,d,L,lb,cl,f);ta(C,W,vec2(-1.,0.)-pp,d,L,lb,cl,e);ta(C,W,vec2(1.,1.)-pp,d,L,lb,cl,k);ta(C,W,vec2(2.,1.)-pp,d,L,lb,cl,l);ta(C,W,vec2(2.,0.)-pp,d,L,lb,cl,h);ta(C,W,vec2(1.,0.)-pp,d,L,lb,cl,q);ta(C,W,vec2(1.,2.)-pp,d,L,lb,cl,z);ta(C,W,vec2(0.,2.)-pp,d,L,lb,cl,n);
vec3 av=mix(mix(f,q,pp.x),mix(j,k,pp.x),pp.y);av=mix(av,(b+c+e+h+i+l+n+z)*.125,.5);C/=W;C=clamp(C+(C-av)*.38,lo,hi);}
vec2 G=floor(gl_FragCoord.xy*gr);float a1=fract(52.9829189*fract(dot(G,vec2(.06711056,.00583715))+g)),a2=fract(a1*7.13+fract(dot(G.yx,vec2(.0943,.0371))*31.7+g*3.1)),y=dot(C,vec3(.3,.6,.1));o=vec4(C+(a1-.5)/255.+(a1+a2-1.)*.020*y*(1.-y)*(1.-.6*y),1.);}`;
export function criarLiso({ r, passe }) {
  const al = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }), A = al(), B = al(), px = { value: new THREE.Vector2() };
  const alisa = passe(ALISA, { t: { value: A.texture }, px }), sobe = passe(SOBE, { t: { value: B.texture }, tm: { value: new THREE.Vector2() }, g: { value: 0 }, gr: { value: 1 } }), O = { entra: A, w: 4, h: 4 };
  /** a x b = nitidez do desenho; a tela sai na nitidez do celular (até 4,2 milhões de pontos) e não muda quando o desenho desce ou sobe um degrau */
  let ult = ''; const chave = (w, h, grau) => [w, h, grau ? 1 : 0].join(); O.serve = (w, h, grau) => ult === chave(w, h, grau);
  O.tamanho = (a, b, w, h, grau) => { ult = chave(w, h, grau); let k = Math.min((devicePixelRatio || 1) * w / a, grau ? 1.7 : 2.2); k = Math.max(1, Math.min(k, Math.sqrt(4.2e6 / (a * b)))); O.w = Math.round(a * k); O.h = Math.round(b * k); { const c = r.domElement; if (c.width !== O.w || c.height !== O.h) r.setSize(O.w, O.h, false); } A.setSize(a, b); B.setSize(a, b); px.value.set(1 / a, 1 / b); sobe.uniforms.tm.value.set(a, b); sobe.uniforms.gr.value = Math.min(1, 1.5 / k); };
  O.passa = p => { sobe.uniforms.g.value = (sobe.uniforms.g.value + .618) % 1; p(alisa, B, B.width, B.height); p(sobe, null, O.w, O.h); };
  return O;
}
