// Coluna do peixe: 17 pontos calculados no processador; a placa de vídeo só veste o corpo em volta deles.
// É o ÚNICO lugar onde o corpo dobra. Serve para qualquer malha em repouso com: focinho em x=0, base da cauda em x=1, y para cima, z para o lado esquerdo do peixe.
import { Vector3, Vector4 } from './three.module.js';
import { GLSL as CARNE, uniformes } from './carne.js'; // peixefis
import { semBarba, PARS_BARBA } from './barbilhao.js'; // couro: barbilhões
import { GLSL as NADA, novos as nadas } from './nadadeira.js'; // a nadadeira cede à mão
export const NE = 17, SMAX = 1.3, DS = SMAX / (NE - 1);
export const criarEspinha = () => ({
  uEs: { value: Array.from({ length: NE }, () => new Vector3()) }, // posição de cada vértebra, em metros, relativa ao grupo
  uLa: { value: Array.from({ length: NE }, () => new Vector4(0, 0, 1, 0)) }, // xyz: lado esquerdo do corpo naquela vértebra; w: quanto a nadadeira atrasa para o lado
  uC: { value: 1 }, // comprimento padrão (focinho até a base da cauda) em metros
  uPt: { value: new Vector4(.15, .15, 0, 0) }, // peitoral esquerda aberta, direita aberta, batida, pélvicas
  uBG: { value: new Vector4(0, 0, 0, 0) }, // boca aberta (rad), brânquia aberta (0..1)
  ...nadas(), ...uniformes(), // peixefis: carne
  ...semBarba(), // couro
});
const PARS = `uniform vec3 uEs[17];uniform vec4 uLa[17];uniform float uC;uniform vec4 uPt,uBG;
#ifdef COM_RAIZ
attribute vec4 aRaiz;
#endif
#ifdef COM_CARA
attribute vec2 aCara;
#endif
#ifdef COM_FLEX
attribute float aFlex;
#endif
void espinha(float x,out vec3 p,out vec3 t,out vec3 l,out vec3 u,out float w){float f=clamp(x/1.3,0.,.99999)*16.;int i=int(f);f-=float(i);
vec3 b=uEs[i],c=uEs[i+1],a=i>0?uEs[i-1]:2.*b-c,d=i<15?uEs[i+2]:2.*c-b;float g=f*f;
p=b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a)));t=normalize(c-a+2.*f*(2.*a-5.*b+4.*c-d)+3.*g*(3.*(b-c)+d-a));
vec4 m=mix(uLa[i],uLa[i+1],f);l=normalize(m.xyz-t*dot(m.xyz,t));u=cross(l,t);w=m.w;p+=t*min(x,0.)*uC;}
vec3 _pr(vec3 q){
#ifdef COM_CARA
{float dx=.11-q.x;q.y-=aCara.x*max(0.,dx)*tan(uBG.x);q.x+=aCara.x*max(0.,dx)*(1.-cos(uBG.x));q.z+=sign(q.z)*aCara.y*uBG.y;}
#endif
#ifdef COM_RAIZ
if(aRaiz.w!=0.){vec3 o=q-aRaiz.xyz;float s=sign(aRaiz.w);float an=abs(aRaiz.w)>.7?(s>0.?uPt.x:uPt.y):uPt.w;float c=cos(an),k=sin(an);o=vec3(c*o.x-k*s*o.z*.4,o.y,o.z+s*k*o.x);float b=uPt.z*(abs(aRaiz.w)>.7?1.:.4);o.y+=b*length(o.xz);q=aRaiz.xyz+o;}
#endif
return q;}
${NADA}
vec3 _tt,_ll,_uu,_pp;float _ww;
${CARNE}` + PARS_BARBA; // couro
const N = `#include <beginnormal_vertex>
espinha(position.x,_pp,_tt,_ll,_uu,_ww);carne(position,_uu,_ll,objectNormal);objectNormal=normalize(_tt*objectNormal.x+_uu*objectNormal.y+_ll*objectNormal.z);
#ifdef COM_BARBA
if(aBarb.x>.5&&uBv>0.){vec3 bp;barba(bp,objectNormal);}
#endif`; // couro
const V = `#include <begin_vertex>
{vec3 q=deita(_pr(position));espinha(q.x,_pp,_tt,_ll,_uu,_ww);
#ifdef COM_FLEX
q.z+=_ww*aFlex*aFlex*(1.-_dk);
#endif
{vec3 o=position,n=vec3(0.,1.,0.);
#ifdef COM_RAIZ
if(aRaiz.w!=0.)o=aRaiz.xyz;
#endif
q.yz+=carne(o,_uu,_ll,n);}
transformed=_pp+(_uu*q.y+_ll*q.z)*uC;} // carne: a nadadeira par anda junto com a raiz dela
#ifdef COM_BARBA
if(aBarb.x>.5&&uBv>0.){vec3 bn;barba(transformed,bn);}
#endif`; // couro
// liga a dobra a qualquer material do three (guarda o que ele já fazia)
export function dobrar(mat, U, geo) {
  const antes = mat.onBeforeCompile, chave = mat.customProgramCacheKey?.bind(mat), D = (geo.attributes.aRaiz ? '#define COM_RAIZ\n' : '') + (geo.attributes.aCara ? '#define COM_CARA\n' : '') + (geo.attributes.aFlex ? '#define COM_FLEX\n' : '') + (geo.attributes.aBarb ? '#define COM_BARBA\n' : ''); // couro: aBarb
 
  mat.onBeforeCompile = (s, r) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + D + PARS).replace('#include <beginnormal_vertex>', N).replace('#include <begin_vertex>', V); antes && antes.call(mat, s, r); };
  const k = 'esp' + D.length + '|' + (chave ? chave() : ''); mat.customProgramCacheKey = () => k; return mat;
}
