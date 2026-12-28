// Água que cai do telhado e dos sombreiros. Cada canal da telha tem o seu fio: sai da ponta de baixo do canal, desce inteiro uns centímetros,
// quebra em gotas que aceleram com a gravidade e espirra no chão. O risco de cada gota tem o tamanho que uma câmera de verdade mostra (1/50 s): curto em cima, uns 12 cm embaixo.
import * as THREE from './three.module.js';
import { G } from './glob.js';
const rnd = i => (Math.sin(i * 127.1 + 3.7) * 43758.5453 % 1 + 1) % 1;
/** pontas de baixo dos canais da telha, dos dois lados do telhado. malha: peça com atributo aK (x = 4 é telha) */
export function canais(malha) {
  const P = malha.geometry.attributes.position, k = malha.geometry.attributes.aK, c = malha.position, V = []; for (let i = 0; i < P.count; i++) if (Math.round(k.getX(i)) === 4) V.push([P.getX(i) + c.x, P.getY(i) + c.y, P.getZ(i) + c.z]); if (!V.length) return [];
  const z0 = Math.min(...V.map(v => v[2])), z1 = Math.max(...V.map(v => v[2])), O = [];
  for (const s of [-1, 1]) { const zb = s > 0 ? z1 : z0, B = new Map(); for (const v of V) if (Math.abs(v[2] - zb) < .07) { const b = Math.round(v[0] / .03), a = B.get(b); if (!a || v[1] < a[1]) B.set(b, v); }
    const L = [...B.values()].sort((a, b) => a[1] - b[1]), F = []; for (const v of L) if (F.every(f => Math.abs(f[0] - v[0]) > .17)) F.push(v); const ys = F.map(f => f[1]).sort((a, b) => a - b), me = ys[ys.length >> 1]; for (const f of F) if (f[1] < me + .035) O.push([f[0], f[1] + .004, f[2] + s * .006]); }
  return O;
}
/** pontos: [x, y de cima, z, y do chão, vazão 0..1] */
export function criarGoteira(pontos) {
  const A = [], B = []; pontos.forEach((p, i) => { const r = rnd(i), r2 = rnd(i + 311); for (const tipo of [0, 1]) { A.push(p[0], p[1], p[2], p[3]); B.push(r, tipo, p[4] * (.35 + .65 * r2), r2); } });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); g.instanceCount = pontos.length * 2;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: G.uT, uChuva: G.uGoteja || G.uChuva, uFogC: G.uFogC },
    vertexShader: `attribute vec4 a,b;uniform float uT,uChuva;varying vec4 vU;varying vec4 vB;void main(){float H=a.y-a.w;vec3 p=vec3(a.x,b.y>.5?a.w-.01+position.y*.17:a.y-position.y*H,a.z),e=p-cameraPosition;float d=length(e),W=b.y>.5?.16:.03;vec3 l=normalize(cross(vec3(0.,1.,0.),e));
p+=l*position.x*W;vU=vec4(position.x*W,b.y>.5?position.y*.17:position.y*H,H,d);vB=b;gl_Position=uChuva<.02||d>26.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec4 vU;varying vec4 vB;uniform float uT,uChuva;uniform vec3 uFogC;
float hs(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
void main(){float cheio=smoothstep(.12,.9,uChuva)*vB.z,P=mix(1.5,.062,sqrt(cheio))*(.75+.5*vB.x),px=max(fwidth(vU.x),1e-5),far=smoothstep(26.,12.,vU.w),al=0.,cl=0.;
if(vB.y<.5){float h=vU.y,v0=.38,t=(sqrt(v0*v0+19.62*h)-v0)/9.81,v=v0+9.81*t;
  for(int j=0;j<3;j++){float fj=float(j),Pj=P*(1.+.37*fj),s=(uT-t)/Pj+vB.x*31.+fj*7.3,k=floor(s),r1=hs(vec2(k,vB.x*97.+fj)),r2=hs(vec2(k+.5,vB.w*83.+fj)),q=(s-k)*Pj-r1*.6*Pj,du=.013+.007/v+.010*r2;
    float ab=.004+.013*min(h,1.6),cx=(r2-.5)*2.*ab,rr=(.0014+.0022*hs(vec2(k,vB.w+fj*3.))),w=max(rr,px*.8),g=smoothstep(0.,du*.35,q)*smoothstep(du,du*.45,q),x=(vU.x-cx)/w,f=g*exp(-x*x*1.5)*min(1.,rr/(px*.8)+.55);
    al=max(al,f*(.55+.45*r1));cl=max(cl,f*exp(-x*x*7.)*(.6+.8*r2));}
  // fio inteiro perto da telha: engrossa e afina com a vazão
  float L=(.03+.16*cheio)*(.7+.3*sin(uT*5.3+vB.x*40.)+.2*sin(uT*13.1+vB.w*70.)),ww=mix(.0034,.0012,clamp(h/max(L,.01),0.,1.))*(.5+.8*cheio),xx=(vU.x-.002*sin(h*60.-uT*9.+vB.x*20.))/max(ww,px*.6);float fi=smoothstep(L,L*.35,h)*exp(-xx*xx*1.4)*smoothstep(.12,.45,cheio)*min(1.,ww/(px*.6)+.15);al=max(al,fi*.36);cl=max(cl,fi*(.15+.5*exp(-pow(xx-.35,2.)*6.)));
  al*=.78;}
else{ // espirro no chão: a mesma gota que chegou abre cinco gotinhas em arco
  float t=(sqrt(.1444+19.62*vU.z)-.38)/9.81,s=(uT-t)/P+vB.x*31.,k=floor(s),r1=hs(vec2(k,vB.x*97.)),q=(s-k)*P-r1*.6*P;if(q<0.){k-=1.;r1=hs(vec2(k,vB.x*97.));q=(s-k)*P-r1*.6*P;}
  if(q<.24)for(int i=0;i<7;i++){float fi=float(i),a=hs(vec2(k+fi*.37,vB.w*51.+fi)),c=hs(vec2(k-fi*.71,vB.x*29.+fi)),X=(a-.5)*1.1*q,Y=(.45+.95*c)*q-4.9*q*q;vec2 d=(vU.xy-vec2(X,Y+.012))/max(vec2(.0024,.0032+.010*abs(.7-9.8*q)*.3),px*.85);al=max(al,exp(-dot(d,d))*step(0.,Y)*(1.-q/.24)*.85);}
  cl=al*.5;}
al*=far*min(1.,uChuva*2.5);if(al<.006)discard;gl_FragColor=vec4(uFogC*(1.15+1.35*cl),al);}` }));
  m.name = 'estr_goteira'; m.frustumCulled = false; m.renderOrder = 59; m.layers.set(1); m.visible = false; return m;
}
