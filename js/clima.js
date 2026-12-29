// Clima: névoa rente ao lago e chuva com profundidade. Só desenha alguma coisa quando o tempo não está de sol.
import * as THREE from './three.module.js';
import { G, passaClima, tempo, rnd, guardaRuido } from './glob.js';
import { altura } from './terreno.js';
import { REPRESA } from './lago.js';
const MG = REPRESA ? 'q.y-.1+10.5*exp(-pow((q.x+34.)/10.,2.))-3.6*exp(-pow((q.x-21.)/6.5,2.))' : '(length((q-vec2(2.,-29.))/vec2(43.,29.))-1.)*33.'; // distância até a beira, para a névoa subir o barranco (lago2)
import { prepara } from './longe.js';
import { criarChuva } from './chuva.js';
const val = v => ({ value: v });
export function criarClima({ renderer: r, scene, cam }) {
  // ---------- ruído de nuvem e névoa (três tamanhos) e, no quarto canal, riscos de chuva ----------
  const N = 256, A = rnd(5), ris = new Uint8Array(N * N); { const f = new Float32Array(N * N); for (let i = 0; i < 210; i++) { const x = A() * N, y = A() * N, c = 22 + A() * 46, fo = .25 + .75 * A() * A(), l = .55 + A() * .5; for (let j = 0; j < c; j++) { const e = Math.sin(Math.PI * (j + .5) / c) ** .7 * fo; for (let k = -2; k <= 2; k++) { const px = Math.floor(x) + k, d = (px + .5 - x) / l, q = ((Math.floor(y) + j) % N) * N + ((px + N) % N); f[q] = Math.max(f[q], e * Math.exp(-d * d)); } } } for (let i = 0; i < f.length; i++) ris[i] = f[i] * 255; }
  const tr = new THREE.DataTexture(ris, N, N, THREE.RedFormat); tr.unpackAlignment = 1; tr.minFilter = tr.magFilter = THREE.LinearFilter; tr.needsUpdate = true;
  G.tNev.value = prepara(r, N, N, `uniform sampler2D c;float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float vn(vec2 p,float n){p*=n;vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(mod(i,n)+n),h(mod(i+vec2(1,0),n)+n),f.x),mix(h(mod(i+vec2(0,1),n)+n),h(mod(i+1.,n)+n),f.x),f.y);}
    float fb(vec2 p,float n){float a=.5,s=0.,k=0.;for(int i=0;i<5;i++){s+=a*vn(p+float(i)*.137,n);k+=a;a*=.52;n*=2.;}return s/k;}
    void main(){vec2 w=vec2(fb(u+.31,3.),fb(u.yx+.77,3.))-.5;float a=fb(fract(u+w*.22),4.),b=1.-abs(fb(fract(u+w*.12),7.)*2.-1.),d=fb(u,18.);gl_FragColor=vec4(clamp((a-.5)*1.9+.5,0.,1.),clamp((b-.62)*2.1+.4,0.,1.),clamp((d-.5)*2.1+.5,0.,1.),texture2D(c,u).r);}`, { c: val(tr) }, { rep: 1, aniso: 2 }); tr.dispose(); { const px = new Uint8Array(N * N * 4); r.readRenderTargetPixels(G.tNev.value.alvo, 0, 0, N, N, px); guardaRuido(px, N); }
  G.uTeto = G.uTeto || { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -1, -1)) }; G.uTetoY = G.uTetoY || val(new Float32Array(6)); // estrutura: não chove debaixo do quiosque e dos sombreiros
  const SECO = 'uniform vec4 uTeto[6];uniform float uTetoY[6];float ceuAberto(vec3 p){for(int i=0;i<6;i++){vec4 t=uTeto[i];if(abs(p.x-t.x)<t.z&&abs(p.z-t.y)<t.w&&p.y<uTetoY[i])return 0.;}return 1.;}';
  const g = new THREE.Group(); g.visible = false; scene.add(g); const C = { grupo: g }, frente = val(new THREE.Vector3(0, 0, -1)), poe = (geo, m, ordem) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = ordem; o.layers.set(1); o.visible = false; g.add(o); return o; };
  const base = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }, U = { uT: G.uT, tNev: G.tNev, uChuva: G.uChuva, uNevoa: G.uNevoa, uFogC: G.uFogC, uNvC: G.uNvC, uSol: G.uSol, uNv: G.uNv, uF: frente };
  U.uTeto = G.uTeto; U.uTetoY = G.uTetoY; // estrutura
  // ---------- véus de névoa: fatias curvas em volta da câmera, com o desenho preso ao mundo (andam com a brisa, não com o jogador) ----------
  const RA = [39, 31, 24.5, 19.5, 15.5], NS = 48, P = [], IX = []; RA.forEach((R, k) => { for (let i = 0; i <= NS; i++) for (let j = 0; j < 4; j++) P.push(i / NS * 6.2832, j / 3, R); const o = k * (NS + 1) * 4; for (let i = 0; i < NS; i++) for (let j = 0; j < 3; j++) { const q = o + i * 4 + j; IX.push(q, q + 4, q + 5, q, q + 5, q + 1); } });
  const gn = new THREE.BufferGeometry(); gn.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); gn.setIndex(IX);
  C.veu = poe(gn, new THREE.ShaderMaterial({ ...base, uniforms: U, vertexShader: `varying vec3 vW;varying vec2 vV;varying float vL;void main(){float R=position.z;vec2 q=cameraPosition.xz+R*vec2(sin(position.x),-cos(position.x));float mg=${MG};float y0=mg<0.?-.05:.38*smoothstep(0.,1.,mg)+.035*mg;vL=smoothstep(3.,-1.,mg);vV=vec2(position.y,R);
      vW=vec3(q.x,y0+position.y*(2.2+R*.10),q.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader: `varying vec3 vW;varying vec2 vV;varying float vL;uniform sampler2D tNev;uniform float uT,uNevoa;uniform vec3 uNvC,uSol;void main(){float R=vV.y,v=vV.x,s=R*.173;vec2 b=vec2(.021,.012)*uT;
      float n=texture2D(tNev,vW.xz*.043+vec2(vW.y*.05,s)+b*.8).r;if(v>.24+1.05*smoothstep(.22,.82,n+.22))discard;float m=texture2D(tNev,vec2((vW.x*.8+vW.z*.6)*.052+s+b.x,vW.y*.16-uT*.004)).g,f=texture2D(tNev,vec2((vW.x*.8-vW.z*.6)*.16-b.x*2.1,vW.y*.42+s)).b;
      float to=.10+1.05*smoothstep(.22,.82,n+(m-.5)*.35),d=clamp((n-.30)*1.5+(m-.45)*.7+(f-.5)*.5,0.,1.);float a=smoothstep(to,to*.15,v+(f-.5)*.22)*(.12+.88*d)*smoothstep(0.,.14,v)*smoothstep(1.,.75,v);a*=mix(.30,.37,smoothstep(14.,34.,R))*mix(step(R,20.)*.55,1.,vL)*uNevoa;if(a<.003)discard;
      vec3 e=normalize(vW-cameraPosition);vec3 c=uNvC*(.90+.34*d+.10*v)*(1.+.4*pow(max(dot(e,uSol),0.),3.));gl_FragColor=vec4(c,a);}` }), -10);
  // ---------- a chuva (riscos no ar, cortinas ao longe, anéis na água, respingos, molhado e som) mora em chuva.js ----------
  const CH = C.chuva = criarChuva({ renderer: r, scene, cam });
  // ---------- a cada quadro ----------
  let sol = null; const sol0 = val(0), d = new THREE.Vector3();
  C.atualizar = (dt) => {
    CH.antes(dt); // chuva.js: vê se o tempo mudou e quanto dura a passagem
    if (passaClima(dt)) { if (!sol) { scene.traverse(o => { if (o.isDirectionalLight && !sol) sol = o; }); if (sol) sol0.value = sol.color.clone(); } if (sol) { const s = tempo.sol, k = sol0.value; sol.color.setRGB(k.r * s[0], k.g * s[1], k.b * s[2]); sol.position.copy(G.uSol.value).multiplyScalar(30); scene.environmentRotation.y = G.uGiro.value * -6.28318; } }
    CH.depois(dt); // chuva.js: quanto chove, molhado que seca devagar, vento, desenhos
    const n = G.uNevoa.value > .01; g.visible = C.veu.visible = n;
  };
  const t2 = new THREE.Vector2(); return C;
}
