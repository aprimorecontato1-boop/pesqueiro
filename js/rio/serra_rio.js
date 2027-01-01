// A serra no fundo: relevo e cor de verdade (Copernicus DEM 30 m e Sentinel-2), numa peça só. Fica sempre atrás de tudo que está perto, mesmo além do alcance da câmera.
import * as THREE from '../three.module.js';
import { RIO_JOGO } from './qual_rio.js';
import { ESC, GIRO } from './terreno_rio.js';
export async function criarSerra({ grupo, meio, G }) {
  if (!RIO_JOGO.serra) return null; const q = await fetch(`dados/${RIO_JOGO.serra}.bin`); if (!q.ok) return null; const b = await q.arrayBuffer(), [n, t] = new Uint32Array(b, 0, 2); let o = 8;
  const xz = new Int16Array(b, o, n * 2); o += n * 4; const h = new Int16Array(b, o, n); o += n * 2 + n % 2 * 2; const ix = new Uint16Array(b, o, t * 3); o += t * 6; const cor = new Uint8Array(b, o, n * 3), P = new Float32Array(n * 3), C = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const a = xz[i * 2] * ESC - GIRO.ox, c = xz[i * 2 + 1] * ESC - GIRO.oz; P[i * 3] = GIRO.c * a - GIRO.s * c; P[i * 3 + 1] = h[i] * .1 * ESC - 1; P[i * 3 + 2] = GIRO.s * a + GIRO.c * c; for (let k = 0; k < 3; k++) C[i * 4 + k] = cor[i * 3 + k]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('cor', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(ix.slice(), 1)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { ...meio.CL, uFogC: G.uFogC, uFogD: G.uFogD },
    vertexShader: 'attribute vec4 cor;varying vec3 vW,vN,vC;void main(){vW=position;vN=normal;vC=cor.rgb*cor.rgb;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);float d=distance(position,cameraPosition);if(gl_Position.w>0.)gl_Position.z=gl_Position.w*(.99990+.00009*clamp(d/9000.,0.,1.));}',
    fragmentShader: `varying vec3 vW,vN,vC;${meio.AR}float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float no(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}
${RIO_JOGO.canico ? 'float n3(vec3 q){float i=floor(q.y),f=fract(q.y);f*=f*(3.-2.*f);return mix(no(q.xz+i*vec2(37.3,17.1)),no(q.xz+(i+1.)*vec2(37.3,17.1)),f);}' : ''}void main(){float d=distance(vW,cameraPosition);vec3 n=normalize(vN);if(n.y<0.)n=-n;vec2 p=vW.xz+vW.y*vec2(.7,-.5);/* copa por copa, só onde o pixel ainda mostra */float a=no(p*.16),b=no(p*.055+9.),e=smoothstep(1400.,300.,d);float a2=no(p*.33+4.);float tx=((a-.5)*1.05+(a2-.5)*.6)*e+(b-.5)*.5;
${RIO_JOGO.canico ? `/* morro seco do Ebro: pedra em camadas deitadas, terra clara e moita rasteira */
float y0=vW.y+4.4*(no(vW.xz*.035)-.5)+1.5*(no(vW.xz*.21)-.5),cam=no(vec2(y0*1.15,no(p*.02)*2.)),c2=no(vec2(y0*3.1,p.x*.05)),ing=smoothstep(.93,.74,n.y),pe2=smoothstep(900.,120.,d);
vec3 c=vC*vec3(1.16,1.06,.90);c=mix(c,vec3(.33,.27,.19)*(.55+.75*cam),ing*.55);c*=1.-.26*smoothstep(.50,.80,c2)*smoothstep(.35,.7,no(p*.11+5.))*(.25+ing)*pe2;c*=.90+.2*n3(vW*3.1)*pe2;
vec3 pm=vW*vec3(1.,.62,1.);float m1=n3(pm*.10),m2=n3(pm*.85+3.),m3=n3(pm*2.3+7.),ve=smoothstep(.0,.22,(vC.g*1.14-vC.r)/max(vC.g,.02)+.30*(b-.40)),lim=.585-.17*ve,mo=smoothstep(lim,lim+.07,m1*.30+m2*.40+m3*.30);float per=smoothstep(1100.,260.,d);mo=mix(.22+.42*ve,mo,per);
c=mix(c,mix(vec3(.030,.040,.016),vec3(.092,.098,.042),smoothstep(.3,.8,m3)),mo*.90);float so2=smoothstep(lim-.07,lim,m1*.30+m2*.40+m3*.30)*(1.-mo)*per;c*=1.-.35*so2;c*=.88+.26*m2*pe2;tx*=.45;` : 'vec3 c=vC*vec3(2.5,2.45,2.3);c=mix(c,c*vec3(.62,.92,.60),smoothstep(.35,.75,b));'}float s=max(dot(n,uSol),0.);c*=(.38+.95*s*uSolV)*(1.+tx)*uBr;float k=1.-exp(-max(d-120.,0.)/4800.);vec3 w=normalize(vW-cameraPosition);c=mix(c,uFogC*vec3(.90,1.,1.10),k);if(uNevoa>.004)c=mix(c,uFogC,clamp(uNevoa,0.,1.));gl_FragColor=vec4(c,1.);}` }));
  m.name = 'serra'; m.frustumCulled = false; m.renderOrder = -40; m.matrixAutoUpdate = false; grupo.add(m); return m;
}
