// Chuva: do primeiro pingo ao temporal e de volta ao sol. Tudo o que chove mora aqui:
// o estado do tempo (garoa, chuva, temporal) com a passagem de um para o outro em cerca de um minuto,
// os anéis na água (um ladrilho pequeno calculado a cada quadro, que a água consulta), a gota que pula de volta,
// os riscos no ar em camadas, o molhado que seca devagar e o som (ver mais abaixo).
// A água (agua.js) só inclui AGUA_CHUVA e chama chuvaAgua() e chuvaCor(); o clima (clima.js) chama antes() e depois().
import * as THREE from './three.module.js';
import * as GL from './glob.js';
import { altura } from './terreno.js';
import { raioManual } from './tempoluz.js'; // tempo
const { G, clamp, lerp, sstep, tempo } = GL, val = v => ({ value: v });

// ---------- valores que os outros desenhos podem consultar ----------
// uPinga: quanto chove agora (0 nada, 0,2 garoa, 0,55 chuva, 1 temporal). uGorda: 1 nos primeiros pingos grossos.
// uChV: velocidade da gota em m/s (o vento entorta). tPingo: ladrilho dos anéis (xy inclinação, z coroa clara).
for (const [k, v] of Object.entries({ uPinga: 0, uGorda: 0, tPingo: null, uGoteja: 0 })) G[k] = G[k] || val(v); // uGoteja: quanto pingam as beiras dos telhados (continua um pouco depois da chuva)
G.uChV = G.uChV || val(new THREE.Vector3(1.4, -7.5, .6)); G.uBoiaCh = G.uBoiaCh || val(new THREE.Vector3()); // uBoiaCh: onde está a boia (x, z) e se está na água (0 ou 1)
export const uniformesChuva = () => ({ tPingo: G.tPingo, uPinga: G.uPinga, uGorda: G.uGorda, uBoiaCh: G.uBoiaCh });

// ---------- tempos novos, feitos dos que já existem: assim toda cor nova de sol e de chuva entra neles sozinha ----------
const mist = (a, b, k) => Array.isArray(a) && Array.isArray(b) ? a.map((v, i) => v + (b[i] - v) * k) : typeof a === 'number' && typeof b === 'number' ? a + (b - a) * k : k < .5 ? a : b;
const vezes = (v, k) => Array.isArray(v) ? v.map(x => x * k) : typeof v === 'number' ? v * k : v; // multiplica número ou lista; o que não for número fica como está
const TEMPO = GL.TEMPO;
if (TEMPO && TEMPO.sol && TEMPO.chuva && !TEMPO.garoa) {
  const s = TEMPO.sol, c = TEMPO.chuva, g = {}, t = {};
  for (const k in c) { g[k] = k in s ? mist(s[k], c[k], .6) : c[k]; t[k] = Array.isArray(c[k]) ? c[k].slice() : c[k]; }
  // garoa: céu branco e baixo, sombra quase nenhuma, ar um pouco leitoso, vento manso
  Object.assign(g, { c: .5, n: 0, m: .5, s: vezes(c.s, 3.6), f: .80, fd: .0030, v: 1.15 });
  // temporal: mais escuro, a outra margem some atrás da água que cai, vento forte
  Object.assign(t, { fd: vezes(c.fd, 3.4), b: vezes(c.b, .84), g: vezes(c.g, .93), ce: vezes(c.ce, .9), fc: vezes(c.fc, .93), nc: vezes(c.nc, .93), s: vezes(c.s, .6), v: 2.2 });
  TEMPO.garoa = g; TEMPO.temporal = t;
}
/** quanto chove em cada tempo */
export const TAXA = { garoa: .2, chuva: .55, temporal: 1 };
/** nome para mostrar e recado para quem pesca */
export const NOMES = { auto: ['Automático', 'A hora e o tempo de verdade'], solchuva: ['Chuva com sol', 'Na chuva o peixe come bem. Olho na boia'], noite: ['Noite', ''], tarde: ['Fim de tarde', ''], sol: ['Sol', ''], nevoa: ['Névoa da manhã', ''], garoa: ['Garoa', 'Com garoa o peixe sobe e belisca mais'], chuva: ['Chuva', 'Na chuva o peixe come bem. Olho na boia'], temporal: ['Temporal', 'No temporal o peixe demora mais para pegar'] };

// ---------- trecho que a água inclui ----------
// p: ponto no lago; D: distância do olho; V: rumo do olho; raj: rajada de vento (0 a 1); s: inclinação da onda; vr: aspereza. Devolve o claro das coroas.
export const AGUA_CHUVA = `uniform sampler2D tPingo;uniform float uPinga,uGorda;uniform vec3 uBoiaCh;
    float chH(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
    // pingo grosso: um anel largo e lento por quadrado de c metros, em lugar e hora sorteados, com duas ou três ondinhas atrás da frente
    vec2 chGrossa(vec2 p,float c,float se,float dens,inout float br){vec2 g=p/c,i=floor(g);float r=chH(i+se),t=uT*(.50+.30*r)+r*17.,n=floor(t),f=t-n;if(chH(i+n*.71+se*2.3)>dens)return vec2(0.);
      vec2 q=(g-i-vec2(chH(i+n*.37+se),chH(i.yx+n*.53+se*1.7))*.26-.37)*c;float l=length(q),R=f*c*.335,x=(l-R)/(.016+.020*f),e=exp(-x*x*(x>0.?.9:.11)),a=e*(1.-f)*(1.-f)*smoothstep(0.,.05,f)/(1.+2.2*R);
      br+=exp(-l*l*900.)*smoothstep(.10,0.,f)*1.4;return q/max(l,.004)*sin(x*2.2+.5)*a;}
    float chuvaAgua(vec2 p,float D,vec3 V,float raj,inout vec2 s,inout float vr){if(uPinga<.004)return 0.;const mat2 A=mat2(.906,.423,-.423,.906);
      float k=uPinga,dn=.72+.56*raj;vec4 a=texture2D(tPingo,p*.6667),b=texture2D(tPingo,(A*p)*.37+.31);
      vec2 q=a.xy*.36+(b.xy*A)*.32;float gt=a.z+b.z*.45;
      if(D<24.){float dg=min(1.,.10+k*.62+uGorda*.7),br=0.;vec2 g=chGrossa(p,1.55,3.1,dg,br)+chGrossa(A*p+3.7,1.07,5.3,dg*.9,br)*A+chGrossa(p.yx*1.03+9.1,.71,7.7,dg*.8,br).yx*.8;float m=smoothstep(24.,13.,D);q+=g*.50*m;gt+=br*m;}
      {float bo=1.-.55*uBoiaCh.z*smoothstep(1.2,.3,length(p-uBoiaCh.xy));q*=bo;gt*=bo;} // em volta da boia a chuva marca menos a água, para a beliscada continuar legível
      // de longe os pingos viram um chuvisco miúdo que treme e apaga o espelho
      if(D>5.){vec4 c=texture2D(tPingo,p.yx*.158+.57);q+=c.xy*.42*smoothstep(5.,13.,D);}
      gt+=clamp(-dot(q,V.xz)/max(length(V.xz),.05),-.35,1.)*.55*smoothstep(26.,7.,D);s=s*(1.+.5*k)+q*dn;s-=V.xz*max(dot(s,V.xz)-V.y*.55,0.)/max(dot(V.xz,V.xz),.01);vr+=k*mix(.0014,.0080,smoothstep(4.,24.,D))*dn;return gt*dn;}
    void chuvaCor(inout vec3 co,inout float al,float gt,float D,float raj){if(uPinga<.004)return;float k=uPinga,w=k*(.09+.33*smoothstep(4.,38.,D));
      co*=1.-.22*raj*k;                       // rajada: mancha mais escura que anda pelo lago
      co=mix(co,uFogC*1.04,w);al=mix(al,1.,w); // chuva grossa: a água perde o espelho, fica fosca e clara
      co+=uFogC*gt*.95;}                      // coroa e gota de rebote
`;

// rajada no ponto, enquanto o jogo não tiver uma só para tudo (glob.rajadaEm): anda uns 4 m/s para +x
const rajada = (x, z, t) => GL.rajadaEm ? GL.rajadaEm(x, z) : sstep(.30, .75, .5 + .32 * Math.sin(x * .045 - t * .18 + 1.7 * Math.sin(z * .031 + t * .05)) + .2 * Math.sin(x * .11 + z * .07 - t * .41));
const VENTO = [.916, .401]; // rumo do vento, o mesmo do capim

export function criarChuva({ renderer: r, scene, cam }) {
  const CEL = typeof matchMedia === 'undefined' || matchMedia('(pointer:coarse)').matches;
  const C = { taxa: 0, gorda: 0, molhado: 0, estado: 'sol' }, grupo = new THREE.Group(); grupo.name = 'chuva'; grupo.visible = false; scene.add(grupo); C.grupo = grupo;
  const A = GL.rnd(77), base = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide };
  const poe = (geo, m, ordem, nome) => { const o = new THREE.Mesh(geo, m); o.name = nome; o.frustumCulled = false; o.renderOrder = ordem; o.layers.set(1); grupo.add(o); return o; };
  const quad = (n, k = 4) => { const q = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * k); for (let i = 0; i < a.length; i++) a[i] = A(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('a', new THREE.InstancedBufferAttribute(a, k)); q.instanceCount = n; return q; };
  G.uTeto = G.uTeto || { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -1, -1)) }; G.uTetoY = G.uTetoY || val(new Float32Array(6));
  const SECO = 'uniform vec4 uTeto[6];uniform float uTetoY[6];float ceuAberto(vec3 p){for(int i=0;i<6;i++){vec4 t=uTeto[i];if(abs(p.x-t.x)<t.z&&abs(p.z-t.y)<t.w&&p.y<uTetoY[i])return 0.;}return 1.;}';
  const uPx = val(.001), uF = val(new THREE.Vector3(0, 0, -1)), uDesl = val(new THREE.Vector3()), uCai = val(0), uComp = val(1 / 38), uAlfa = val(.3), uCor = val(new THREE.Vector3(.5, .55, .6)), uFino = val(1), uSolCh = val(0), uSolG = val(new THREE.Vector3()), uClaG = val(new THREE.Vector3(.5, .55, .6)); G.uGotaS = G.uGotaS || val(new THREE.Vector3());
  const U = { uT: G.uT, uPinga: G.uPinga, uGorda: G.uGorda, uFogC: G.uFogC, uChV: G.uChV, uTeto: G.uTeto, uTetoY: G.uTetoY, uPx, uF, uDesl, uCai, uComp, uFino, uSolCh, uAlfa, uCor, uSolG, uSol: G.uSol, uClaG };

  // ---------- sorteio guardado numa imagem: o ladrilho dos anéis e a gota de rebote leem o mesmo número e por isso caem no mesmo lugar ----------
  const NR = 64, dr = new Uint8Array(NR * NR * 4); for (let i = 0; i < dr.length; i++) dr[i] = A() * 256; const tRnd = new THREE.DataTexture(dr, NR, NR, THREE.RGBAFormat); tRnd.minFilter = tRnd.magFilter = THREE.NearestFilter; tRnd.needsUpdate = true;
  // gota de um quadradinho: centro (xy, em quadradinhos), idade (0 a 1) e se existe nesta vez
  const GOTA = `uniform sampler2D tRnd;uniform float uT;
vec4 gotaCel(vec2 ii,vec2 se,float per,float dens){vec4 e=texelFetch(tRnd,ivec2(mod(ii+se,64.)),0);float t=uT/(per*(.75+.5*e.a))+e.a*17.,c=floor(t);vec4 d=texelFetch(tRnd,ivec2(mod(ii+se+mod(c,64.)*vec2(7.,13.)+vec2(3.,5.),64.)),0);return vec4(d.rg*.4+.3,t-c,step(d.b,dens));}`;
  // camadas do ladrilho: [quadradinhos por lado, semente x, semente y, duração de um anel em segundos, largura da ondinha]
  const CAM = [[5, 0, 0, .64, .040], [8, 17, 5, .56, .050], [11, 31, 23, .50, .060], [16, 47, 41, .45, .075]];
  const uDen = val(new THREE.Vector4()), uAmp = val(new THREE.Vector4());

  // ---------- 1. ladrilho dos anéis: 1,5 m de água com centenas de pingos, calculado a cada quadro numa imagem pequena ----------
  const TL = CEL ? 384 : 512, alvo = new THREE.WebGLRenderTarget(TL, TL, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(4, r.capabilities.getMaxAnisotropy()) });
  G.tPingo.value = alvo.texture; C.ladrilho = alvo;
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const cenaL = new THREE.Scene(), camL = new THREE.Camera(), mL = new THREE.Mesh(tri, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tRnd: val(tRnd), uT: G.uT, uDen, uAmp },
    vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform vec4 uDen,uAmp;${GOTA}
// um anel: nasce pequeno e forte, abre e some. Devolve a inclinação da água (xy) e o claro da coroa (z)
vec3 anel(vec2 g,float n,vec2 se,float per,float dens,float amp,float wl){if(dens<.004)return vec3(0.);vec2 i=floor(g);vec4 d=gotaCel(mod(i,n),se,per,dens);if(d.w<.5)return vec3(0.);float f=d.z;vec2 q=g-i-d.xy;
  float h=fract(d.x*37.+d.y*91.),l=length(q),R=.012+f*.30*(.5+.5*h),w=wl*(1.+.9*f),x=(l-R)/w,a=exp(-x*x*.42)*(1.-f)*(1.-f)*smoothstep(0.,.04,f)*amp*(.55+.45*h);
  float fl=exp(-l*l/(wl*wl*.16))*smoothstep(.13,.02,f)+.42*exp(-x*x*3.)*smoothstep(.22,.04,f);return vec3(q/max(l,.004)*sin(x*2.8+.5)*a,fl*amp);}
void main(){vec3 s=${CAM.map(([n, sx, sy, per, wl], i) => `anel(u*${n}.,${n}.,vec2(${sx}.,${sy}.),${per},uDen.${'xyzw'[i]},uAmp.${'xyzw'[i]},${wl})`).join('+')};gl_FragColor=vec4(s,1.);}` }));
  mL.frustumCulled = false; cenaL.add(mL);
  const desenhaLadrilho = () => { const v = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; r.setRenderTarget(alvo); r.render(cenaL, camL); r.setRenderTarget(v); r.autoClear = ac; };

  // ---------- altura do chão, das tábuas e da laje, para saber onde a gota bate (0 = água) ----------
  const AX0 = -24, AZ0 = -14, ANX = 192, ANZ = 136, AL = new Float32Array(ANX * ANZ), tAlt = new THREE.DataTexture(AL, ANX, ANZ, THREE.RedFormat, THREE.FloatType); tAlt.minFilter = tAlt.magFilter = THREE.NearestFilter; let medido = false, linha = 0;
  const ALT = `uniform sampler2D tAlt;float chaoEm(vec2 q){return texelFetch(tAlt,ivec2(clamp((q-vec2(${AX0}.,${AZ0}.))*4.,vec2(0.),vec2(${ANX - 1}.,${ANZ - 1}.))),0).r;}`;
  // mede umas linhas por quadro, enquanto o céu fecha, para o jogo não engasgar; tudo = de uma vez (testes)
  const medeChao = tudo => { const p = C.pecas.perto, piso = p && p.piso ? p.piso : altura; for (let k = tudo ? ANZ : 3; k > 0 && linha < ANZ; k--, linha++) for (let i = 0; i < ANX; i++) AL[linha * ANX + i] = Math.max(0, piso(AX0 + (i + .5) * .25, AZ0 + (linha + .5) * .25)); tAlt.needsUpdate = true; if (linha >= ANZ) medido = true; };
  U.tAlt = val(tAlt); U.tRnd = val(tRnd); U.uDen = uDen;

  // ---------- 2. gota de rebote: no meio de cada anel novo sobe um fiozinho de água com uma gota na ponta ----------
  // três grupos, iguais às três leituras do ladrilho que a água faz de perto: [metros do ladrilho, giro, camada, lado da janela em quadradinhos]
  const GR = [[1.5, 0, 0, 26], [1.5, 0, 1, 30], [1 / .37, 1, 0, 14]], NB = GR.reduce((s, g) => s + g[3] * g[3], 0), gb = new THREE.InstancedBufferGeometry(), ab = new Float32Array(NB * 3);
  { let o = 0; GR.forEach((g, k) => { for (let j = 0; j < g[3]; j++) for (let i = 0; i < g[3]; i++) { ab[o++] = i - g[3] / 2; ab[o++] = j - g[3] / 2; ab[o++] = k; } }); }
  gb.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); gb.setIndex([0, 1, 2, 0, 2, 3]); gb.setAttribute('a', new THREE.InstancedBufferAttribute(ab, 3)); gb.instanceCount = NB;
  C.rebote = poe(gb, new THREE.ShaderMaterial({ ...base, uniforms: U, vertexShader: `attribute vec3 a;uniform vec4 uDen;uniform vec3 uF;uniform float uPx;varying vec3 vQ;varying float vA;${GOTA}${ALT}
void main(){const mat2 M=mat2(.906,.423,-.423,.906);int k=int(a.z+.5);float tl=k==2?${(1 / .37).toFixed(4)}:1.5,n=k==1?8.:5.,per=k==1?${CAM[1][3]}:${CAM[0][3]},dens=k==1?uDen.y:uDen.x;vec2 se=k==1?vec2(${CAM[1][1]}.,${CAM[1][2]}.):vec2(0.),of=k==2?vec2(.31):vec2(0.);
  vec2 c=cameraPosition.xz+uF.xz*(k==1?3.4:k==0?4.4:4.6);if(k==2)c=M*c;vec2 i=floor((c/tl+of)*n)+a.xy;vec4 d=gotaCel(mod(i,n),se,per,dens);vec2 p=((i+d.xy)/n-of)*tl;if(k==2)p=p*M;
  float f=d.z/.24,y=chaoEm(p),D=distance(cameraPosition,vec3(p.x,0.,p.y)),tam=(k==1?.62:k==0?1.:1.25)*(.8+.4*fract(d.x*37.));
  float h=.034*tam,w=max(.0085*tam,D*uPx*1.2);vA=d.w*step(f,1.)*step(y,.004)*smoothstep(13.,8.,D)*smoothstep(.8,1.6,D)*min(1.,.0085*tam/w*1.6);vQ=vec3(position.xy,f);
  vec3 l=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec3 P=vec3(p.x,.002,p.y)+l*position.x*w+vec3(0.,position.y*h*1.5,0.);gl_Position=vA<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader: `varying vec3 vQ;varying float vA;uniform vec3 uClaG;void main(){float f=vQ.z,x=vQ.x,y=vQ.y*1.5; // fio que sobe e cai, gota que se solta na ponta, coroa aberta embaixo
  float hj=sin(min(f*1.25,1.)*3.1416)*.78,fio=exp(-x*x*9.)*smoothstep(hj,hj*.55,y)*(1.-f*.7),yd=hj+.10+.22*f,go=exp(-x*x*5.-(y-yd)*(y-yd)*70.)*smoothstep(.12,.3,f)*smoothstep(1.,.75,f);
  float co=exp(-pow((abs(x)-.22-.5*f)*4.5,2.)-y*y*90.)*smoothstep(.5,.08,f)*.45;float al=min(fio+go*1.2+co,1.)*vA;if(al<.012)discard;gl_FragColor=vec4(uClaG*1.75,al*.72);}` }), 57, 'chuva_rebote');

  // ---------- 3. riscos de perto: cada gota é uma, com tamanho, queda e vento; a mais grossa cai mais rápido ----------
  const NRI = CEL ? 3000 : 3400, gri = quad(NRI);
  C.riscos = poe(gri, new THREE.ShaderMaterial({ ...base, uniforms: U, vertexShader: `attribute vec4 a;uniform vec3 uDesl,uChV,uF;uniform float uPx,uComp,uAlfa,uFino,uSolCh;uniform vec3 uSol,uSolG;varying vec3 vS;varying vec2 vU;varying float vA;${SECO}
void main(){vec3 S=vec3(10.,8.,10.);float kq=.78+.44*a.w;vec3 c=cameraPosition+uF*4.4,p=mod(a.xyz*S+uDesl*vec3(1.,kq,1.)-c+S*.5,S)+c-S*.5,v=vec3(uChV.x,uChV.y*kq,uChV.z);
  vec3 e=p-cameraPosition;float d=length(e);vec3 kd=normalize(v),l=normalize(cross(kd,e));float L=length(v)*uComp*(.65+.7*fract(a.w*13.7)),w0=(.0013+.0019*a.w)*uFino,w=max(w0,d*uPx*mix(.72,.55,uSolCh));
  vU=position.xy;vA=min(1.,w0/w)*smoothstep(.8,2.2,d)*smoothstep(9.6,6.4,d)*mix(.3,1.,smoothstep(1.5,4.,d))*(.45+.55*fract(a.w*31.7))*uAlfa*ceuAberto(p);float cs=dot(e/d,uSol);vS=uSolG*(.030+.055*pow(max(cs,0.),3.)+.34*pow(max(cs,0.),12.)+.05*smoothstep(-.70,-.76,cs)*smoothstep(-.95,-.8,cs));{float bri=smoothstep(.55,1.,fract(a.w*91.7+a.x*3.1));vS*=mix(1.,.35+3.2*bri,uSolCh);vA*=mix(1.,.28+1.5*bri,uSolCh);} /* sol na gota: umas poucas faíscam, o resto quase não se vê */vA=min(1.,vA*(1.+min(dot(vS,vec3(.33)),2.2)));
  p+=l*position.x*w-kd*position.y*L;gl_Position=vA<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: 'varying vec2 vU;varying float vA;varying vec3 vS;uniform vec3 uCor;void main(){float a=exp(-vU.x*vU.x*2.6)*smoothstep(0.,.10,vU.y)*smoothstep(1.,.35,vU.y);gl_FragColor=vec4(uCor+vS,a*vA);}' }), 60, 'chuva_riscos');

  // ---------- 3a. na chuva grossa, as gotas que passam a um palmo do olho: riscos largos, compridos e fora de foco, que piscam ----------
  const NOL = 340, gol = quad(NOL), uOlho = val(0); U.uOlho = uOlho;
  C.olho = poe(gol, new THREE.ShaderMaterial({ ...base, uniforms: U, vertexShader: `attribute vec4 a;uniform vec3 uDesl,uChV,uF;uniform float uOlho;uniform vec3 uSol,uSolG;varying vec3 vS;varying vec2 vU;varying float vA;${SECO}
void main(){vec3 S=vec3(2.5);float kq=.85+.3*a.w;vec3 c=cameraPosition+uF*1.05,p=mod(a.xyz*S+uDesl*vec3(1.,kq,1.)-c+S*.5,S)+c-S*.5,v=vec3(uChV.x,uChV.y*kq,uChV.z);
  vec3 e=p-cameraPosition;float d=length(e);vec3 kd=normalize(v),l=normalize(cross(kd,e));float L=length(v)*.034*(.7+.6*fract(a.w*13.7)),w=(.0022+.0028*a.w)*(1.+.4/max(d,.3));
  vU=position.xy;vA=smoothstep(.22,.5,d)*smoothstep(2.2,1.3,d)*(.35+.65*fract(a.w*31.7))*uOlho*ceuAberto(p);float cs=dot(e/d,uSol);vS=uSolG*(.030+.055*pow(max(cs,0.),3.)+.34*pow(max(cs,0.),12.)+.05*smoothstep(-.70,-.76,cs)*smoothstep(-.95,-.8,cs));vA=min(1.,vA*(1.+min(dot(vS,vec3(.33)),2.2)));
  p+=l*position.x*w-kd*position.y*L;gl_Position=vA<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: 'varying vec2 vU;varying float vA;varying vec3 vS;uniform vec3 uCor;void main(){float a=exp(-vU.x*vU.x*3.4)*smoothstep(0.,.3,vU.y)*smoothstep(1.,.45,vU.y);gl_FragColor=vec4(uCor+vS,a*vA);}' }), 61, 'chuva_olho');

  // ---------- 3b. respingo no que é duro (tábua, terra batida, laje): gotinhas que saltam em arco e a poeirinha de água na base ----------
  const NSA = CEL ? 420 : 640, gsa = quad(NSA);
  C.salpicos = poe(gsa, new THREE.ShaderMaterial({ ...base, uniforms: U, vertexShader: `attribute vec4 a;uniform float uT,uPx;uniform vec3 uF;varying vec2 vU;varying vec3 vA;${SECO}${ALT}float hS(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
void main(){float t=uT/(.22+.14*a.z)+a.w*19.,n=mod(floor(t),512.),f=fract(t);vec2 k=vec2(hS(a.xy*7.+n*.137),hS(a.yx*9.+n*.211)),S=vec2(9.),c=cameraPosition.xz+uF.xz*4.6,q=mod(k*S-c+S*.5,S)+c-S*.5;float y=chaoEm(q);
  float d=distance(cameraPosition,vec3(q.x,y,q.y)),w=.019+.022*a.z;w=max(w,d*uPx*2.4);vec3 l=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vU=position.xy;vA=vec3(f,ceuAberto(vec3(q.x,y+.02,q.y))*step(.004,y)*smoothstep(9.5,6.,d)*smoothstep(1.,2.,d),a.z);
  vec3 p=vec3(q.x,y,q.y)+l*position.x*w+vec3(0.,position.y*w*1.5,0.);gl_Position=vA.y<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 vU;varying vec3 vA;uniform vec3 uClaG;void main(){float f=vA.x,a=0.;for(int i=0;i<5;i++){float k=float(i),h=fract(vA.z*(7.3+k*3.1)+k*.37),x=(k-2.)*.36+h*.3-.15;vec2 q=vec2(vU.x-x*f*1.15,vU.y-(1.5+1.7*h)*f*(1.-f*(.75+.35*h)));a+=exp(-dot(q,q)*(90.+110.*h))*(.5+.5*h);}
  a+=exp(-vU.x*vU.x*5.-vU.y*vU.y*26.)*.5*(1.-f);a=min(a,1.)*smoothstep(1.,.5,f)*vA.y;if(a<.01)discard;gl_FragColor=vec4(uClaG*1.8,a*.55);}` }), 58, 'chuva_salpicos');

  // ---------- 4. chuva ao longe: três cortinas a 9, 17 e 30 m, presas ao mundo (andando, a de perto passa mais depressa que a de longe) ----------
  // desenho dos riscos: cada um é comprido e fino, com brilho próprio
  const RW = 256, RH = 512, ris = new Uint8Array(RW * RH); { const f = new Float32Array(RW * RH); for (let i = 0; i < 520; i++) { const x = A() * RW, y = A() * RH, c = 18 + A() * 52, fo = .22 + .78 * A() * A(), l = .5 + A() * .45; for (let j = 0; j < c; j++) { const e = Math.sin(Math.PI * (j + .5) / c) ** .6 * fo; for (let k = -2; k <= 2; k++) { const px = Math.floor(x) + k, dd = (px + .5 - x) / l, q = ((Math.floor(y) + j) % RH) * RW + ((px + RW) % RW); f[q] = Math.max(f[q], e * Math.exp(-dd * dd)); } } } for (let i = 0; i < f.length; i++) ris[i] = f[i] * 255; }
  const tRis = new THREE.DataTexture(ris, RW, RH, THREE.RedFormat); tRis.unpackAlignment = 1; tRis.wrapS = tRis.wrapT = THREE.RepeatWrapping; tRis.generateMipmaps = true; tRis.minFilter = THREE.LinearMipmapLinearFilter; tRis.magFilter = THREE.LinearFilter; tRis.needsUpdate = true;
  C.cortina = poe(tri, new THREE.ShaderMaterial({ ...base, uniforms: { ...U, tRis: val(tRis), tNev: G.tNev }, vertexShader: 'varying vec3 vR;void main(){vec2 n=position.xy;vR=transpose(mat3(viewMatrix))*vec3((n.x+projectionMatrix[2][0])/projectionMatrix[0][0],(n.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.);gl_Position=vec4(n,(projectionMatrix[2][2]*-8.+projectionMatrix[3][2])/8.,1.);}',
    fragmentShader: `varying vec3 vR;uniform sampler2D tRis,tNev;uniform float uT,uCai,uAlfa,uPinga,uPx,uSolCh;uniform vec3 uChV,uCor,uSol,uSolG;
// uma cortina a R metros: o desenho fica preso ao chão do mundo e escorrega ao longo do próprio risco
float cort(vec3 n,vec2 td,float sg,float R,float cai,float se){vec3 P=cameraPosition+n*R;float q=P.y*sg,m=uSolCh>.5?2.:1.,lo=log2(max(R*uPx*230.*m,1.));vec2 w=td*td; // com sol o desenho sai com metade do tamanho: fio curto e fino
  return textureLod(tRis,vec2((P.x+q*td.x)*.9*m+se,(P.y+cai)*.21*m+se*1.7),lo).r*w.x+textureLod(tRis,vec2((P.z+q*td.y)*.9*m+se+.5,(P.y+cai)*.21*m+.37),lo).r*w.y;}
void main(){vec3 d=normalize(vR);float h=max(length(d.xz),.08),e=d.y/h,g=e<0.?(cameraPosition.y-.3)/-e:99.;vec3 n=vec3(d.x/h,e,d.z/h);vec2 td=vec2(-n.z,n.x); // td: para a direita de quem olha; g: a que distância o olhar bate no chão
  float sg=dot(uChV.xz,td)/-uChV.y,s=0.;
  s+=cort(n,td,sg,9.,uCai,0.)*.62*smoothstep(8.5,12.,g);s+=cort(n,td,sg,17.,uCai,.31)*.50*smoothstep(16.,22.,g);s+=cort(n,td,sg,30.,uCai,.67)*.44*smoothstep(28.,38.,g);
  // a chuva vem em panos: uns mais cheios que outros, andando com o vento
  float pa=textureLod(tNev,vec2(atan(d.x,-d.z)*.5+uT*.016,e*.3+uT*.07),0.).r;s*=(.55+.9*pa)*smoothstep(1.7,.4,e);float a=s*uAlfa*mix(.7,1.2,uPinga)*(1.-.90*uSolCh);if(a<.004)discard;float cs=max(dot(d,uSol),0.);vec3 lz=uSolG*(.022+.05*cs*cs*cs+.26*pow(cs,14.));gl_FragColor=vec4(uCor+lz,min(a*(1.+min(dot(lz,vec3(.5)),1.6)),.8));}` }), 55, 'chuva_cortina');

  // ---------- quem manda no tempo ----------
  C.pecas = {}; /** liga a chuva ao resto do jogo (sem isso ela mesma procura em window.PV e window.T) */ C.liga = p => Object.assign(C.pecas, p);
  const acha = () => { const P = C.pecas, pv = window.PV && window.PV.P, t = window.T; if (pv) for (const k of ['perto', 'agua', 'estrutura', 'pesca']) if (!P[k] && pv[k]) P[k] = pv[k]; if (t) for (const k of ['som', 'corpo', 'isca']) if (!P[k] && t[k]) P[k] = t[k]; if (t && !P.painel && t.P) P.painel = t.P; };
  // botão do tempo: sol, névoa, garoa, chuva, temporal. O desenho do botão é o mesmo da chuva; o nome aparece escrito no meio da tela
  const ORDEM = ['auto', 'sol', 'tarde', 'solchuva', 'garoa', 'chuva', 'temporal', 'nevoa', 'noite'], DES = { solchuva: 'chuva', garoa: 'chuva', chuva: 'chuva', temporal: 'chuva' }, modoAgora = () => GL.auto.on ? GL.auto.modo : GL.clima, mostra = (P, n) => { P.clima(DES[n] || n); }; let ligado = false, tenta = 0; // os tempos sem chuva que o jogo tiver, depois os de chuva
  const ligaBotao = () => { const P = C.pecas.painel; if (!P || !P.clima) return; ligado = true; mostra(P, modoAgora()); P.aoClima = () => { const n = ORDEM[(ORDEM.indexOf(modoAgora()) + 1) % ORDEM.length]; C.muda(n); const s = C.pecas.som; if (s && s.clique) s.clique(); }; };
  /** troca o tempo com a passagem inteira e avisa na tela */
  C.muda = n => { if (!TEMPO || !TEMPO[n] && !NOMES[n]) return; GL.mudaClima(n); const P = C.pecas.painel; if (P && P.clima) mostra(P, n); const nm = NOMES[n]; if (P && P.fim && nm) P.fim(nm[0], nm[1], nm[1] ? 4.2 : 2.2); };
  let eraAuto = false, est = 'sol', r0 = 0, r1 = 0, p = 1, seg = 6, trocou = false, ja = false, raj = .3, relogio = 0, grossa = 0;
  const dura = para => { const a = C.taxa, b = TAXA[para] || 0; return a < .02 && b < .02 ? 0 : a < .02 ? 38 + 34 * b : b < .02 ? 34 + 26 * a : 24; }; // segundos: do seco à chuva, da chuva ao seco, de uma chuva a outra
  /** chamado antes de o clima andar: vê se o tempo mudou e diz quanto demora a passagem */
  C.antes = dt => { relogio += dt; if (!ligado && (tenta -= dt) < 0) { tenta = .5; acha(); ligaBotao(); } const n = GL.clima; if (GL.auto.on) { est = C.estado = n; p = 1; trocou = false; eraAuto = true; return; } if (eraAuto) { eraAuto = false; est = '-'; } if (n !== est) { r0 = C.taxa; r1 = TAXA[n] || 0; seg = dura(n); tempo.dur = ja ? 0 : seg || 0; est = C.estado = n; p = 0; trocou = true; } };
  /** chamado depois de o clima andar: chuva, molhado, vento e os desenhos */
  C.depois = dt => {
    if (trocou) { trocou = false; if (ja || !tempo.indo || !seg) { p = 1; if (ja || seg) C.molhado = r1 > .02 ? 1 : 0; } ja = false; } // troca na hora (testes): pula a passagem
    if (p < 1) p = Math.min(1, p + dt / Math.max(seg, .01));
    // primeiro o céu fecha; depois caem uns pingos grossos, a chuva engrossa e firma. Na saída ela rareia antes de o sol abrir
    let tx, go = 0; const au = GL.auto.on && GL.auto.c; if (au) { tx = au.chuva; go = au.gorda; r0 = tx; r1 = Math.max(tx, au.vem); if (ja) { ja = false; C.molhado = tx > .05 ? 1 : 0; } } else // tempo
    if (r1 > r0) { if (r0 < .02) { const a = sstep(.24, .31, p), b = sstep(.42, 1, p); tx = .045 * a + (r1 - .045) * b; go = a * (1 - sstep(.42, .72, p)); } else tx = lerp(r0, r1, sstep(0, 1, p)); }
    else tx = r1 < .02 ? r0 * (1 - sstep(0, .56, p)) : lerp(r0, r1, sstep(0, 1, p));
    C.taxa = G.uPinga.value = tx < .003 ? 0 : tx; C.gorda = G.uGorda.value = go;
    // molhado: sobe em segundos conforme chove, seca em minutos (mais depressa com sol)
    raioManual(dt, tx); const sol = clamp(G.uSolC.value.y / 9), m = C.molhado; C.molhado = tx > .01 ? Math.min(1, m + dt * tx * (1.15 - m) / 7) : Math.max(0, m - dt / lerp(260, 120, sol));
    G.uMolhado.value = Math.max(C.molhado, .22 * G.uNevoa.value);
    if (!medido && (r1 > .02 || tx > .003)) medeChao(p >= 1); // começa a medir o chão assim que a chuva é pedida
    mordida(dt, tx); somChuva(dt, tx); pessoa(dt, tx, sol);
    G.uGoteja.value = Math.max(clamp(tx * 2.2), tx < .01 ? .6 * sstep(.25, .95, C.molhado) : 0); // beira de telhado: pinga enquanto chove e mais um pouco depois
    const chove = tx > .003; grupo.visible = chove; if (!chove) return; if (!C.pecas.perto) acha();
    // vento: a rajada do lugar onde está a câmera entorta a chuva
    const cx = cam.position.x, cz = cam.position.z, rj = rajada(cx, cz, G.uT.value); raj += (rj - raj) * Math.min(1, dt * .8); C.rajada = raj;
    const vf = lerp(3.2, 9, sstep(.1, .8, tx)) * (1 - go) + 8.5 * go, vv = (.5 + 1.8 * raj) * G.uVento.value, v = G.uChV.value; v.set(VENTO[0] * vv, -vf, VENTO[1] * vv);
    uDesl.value.addScaledVector(v, dt); const d = uDesl.value; d.x %= 10; d.z %= 10; if (d.y < -8000) d.y += 8000; uCai.value = (uCai.value + vf * dt) % (100 / 21);
    { const cs = GL.auto.on ? sol : 0; uComp.value = 1 / lerp(lerp(40, 30, tx), 130, cs); uFino.value = lerp(1, .5, cs); uSolCh.value = cs; } uAlfa.value = lerp(.20, .36, tx) * (1 - .5 * go) * (GL.auto.on ? lerp(.80, .60, sol) : 1); /* com sol o fio de chuva brilha sozinho: menos tinta, para não virar cortina branca */ uCor.value.copy(G.uFogC.value).multiplyScalar(1.5); uSolG.value.copy(G.uGotaS.value).multiplyScalar(.62); uClaG.value.copy(G.uFogC.value).addScaledVector(uSolG.value, .034); /* tempo: a gota acende contra o sol */
    gri.instanceCount = Math.max(1, Math.ceil(NRI * clamp(Math.pow(tx, 1.25) * 1.02 + go * .06) * (1 - .35 * uSolCh.value))); C.cortina.visible = tx > .06;
    gsa.instanceCount = Math.ceil(NSA * clamp((tx - .12) * 1.6 + go * .2)); C.salpicos.visible = gsa.instanceCount > 0;
    const ol = sstep(.45, .95, tx); gol.instanceCount = Math.ceil(NOL * ol); C.olho.visible = ol > .01; uOlho.value = .15 * ol;
    grossas(dt, tx, go, cx, cz);
    { const b = C.pecas.isca, q = b && b.p, u = G.uBoiaCh.value; if (q && !b.noAr && q.y > -1 && q.y < .4) u.set(q.x, q.z, 1); else u.z = 0; }
    // ladrilho: na garoa só pinguinho miúdo; na chuva, de todo tamanho; nos primeiros pingos, poucos e grossos
    const q = sstep(.05, .5, tx), g2 = sstep(.3, .9, tx); uDen.value.set(clamp(.10 * go + q * .55 + g2 * .45), clamp(q * .8 + g2 * .2), clamp(.25 + tx * 1.5), clamp(.35 + tx * 1.6)); uAmp.value.set(.75 + .45 * g2 + .3 * go, .8 + .2 * g2, .55 + .45 * q, .40 + .5 * q);
    desenhaLadrilho();
    cam.getWorldDirection(dir); dir.y = 0; uF.value.copy(dir.normalize()); r.getDrawingBufferSize(t2); uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, t2.y);
  };
  const dir = new THREE.Vector3(), t2 = new THREE.Vector2();
  // pingos grossos: cada um abre um anel de verdade na água (os mesmos anéis do peixe e da boia), solta uma gotinha e faz "ploc". Nunca em cima da boia
  const grossas = (dt, tx, go, cx, cz) => { const ag = C.pecas.agua, pe = C.pecas.perto; if (!ag || !ag.gota) return; grossa += dt * (7 * go + 3.2 * sstep(.25, .9, tx)); if (grossa < 1) return; grossa = Math.min(grossa - 1, 1);
    const f = uF.value, a = (Math.random() - .5) * 1.3, d = 1.8 + 9 * Math.random() ** 1.3, x = cx + (f.x * Math.cos(a) - f.z * Math.sin(a)) * d, z = cz + (f.z * Math.cos(a) + f.x * Math.sin(a)) * d;
    if ((pe && pe.margem ? pe.margem(x, z) : -1) > -.25 || pe && pe.madeira && pe.madeira(x, z)) return; const b = C.pecas.isca && C.pecas.isca.p; if (b && (b.x - x) ** 2 + (b.z - z) ** 2 < 2.6) return;
    const k = .5 + .5 * Math.random(); ag.gota(x, z, .05 + .07 * k, .018 + .03 * k * (.6 + .4 * go)); const S = scene.userData.respingos; if (S && S.gota) S.gota(x, .01, z, (Math.random() - .5) * .3, .9 + .7 * k, (Math.random() - .5) * .3, .0022 + .0016 * k);
    const sm = C.pecas.som; if (sm && sm.toca && go > .2) sm.toca('plop', .05 + .07 * k, 1.5 + .7 * Math.random(), { x, z }); };
  // a chuva mexe um pouco com o peixe: na garoa e na chuva ele chega mais cedo, no temporal demora mais
  const mordida = (dt, tx) => { if (tx < .02) return; const t = window.T, a = t && t.aprox; if (!a || typeof a.t !== 'number' || t.bel) return; const fat = tx < .35 ? 1.25 : tx < .8 ? 1.15 : .8; a.t -= dt * (fat - 1); };
  // ---------- 5. o pescador e a tralha: a roupa escurece e brilha, pinga da aba do boné e da ponta da vara, a linha junta gotas ----------
  const uMolhaP = val(0), va = new THREE.Vector3(); let matP = null, tAba = 1, tPonta = 1; C.roupa = 0;
  // o pano molhado fica mais escuro e de cor mais viva, primeiro nos ombros e no boné (onde a chuva bate), depois o resto. A forma dele não muda
  const veste = () => { const co = C.pecas.corpo, m = co && co.material; matP = false; if (!m || !m.isMeshStandardMaterial || !m.map || !m.onBeforeCompile) return; matP = m; const antes = m.onBeforeCompile, chave = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => { antes.call(m, sh, r); const f = sh.fragmentShader; if (!f.includes('#include <emissivemap_fragment>') || !f.includes('#include <common>')) return; sh.uniforms.uMolhaP = uMolhaP;
      sh.fragmentShader = f.replace('#include <common>', '#include <common>\nuniform float uMolhaP;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(uMolhaP>.004){float pano=(vMapUv.x>.7139||vMapUv.y<.3307)?1.:0.,cima=inverseTransformDirection(normal,viewMatrix).y,q=clamp(uMolhaP*1.75-.375*(1.-cima),0.,1.)*pano;vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3333));diffuseColor.rgb=mix(c,mix(vec3(l),c,1.22)*.66,q);}`); };
    m.customProgramCacheKey = () => (chave ? chave.call(m) : '') + '|chuva'; m.needsUpdate = true; };
  // contas de água na linha: pontinhos claros que escorregam devagar pela linha, da ponta da vara para baixo
  const NCO = 12, aco = new Float32Array(NCO * 4), uco = new Float32Array(NCO), gco = new THREE.InstancedBufferGeometry(), atCo = new THREE.InstancedBufferAttribute(aco, 4); atCo.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < NCO; i++) uco[i] = A();
  gco.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); gco.setIndex([0, 1, 2, 0, 2, 3]); gco.setAttribute('a', atCo); gco.instanceCount = NCO;
  C.contas = poe(gco, new THREE.ShaderMaterial({ ...base, uniforms: U, vertexShader: `attribute vec4 a;uniform float uPx;varying vec2 vU;varying float vA;void main(){vec4 v=viewMatrix*vec4(a.xyz,1.);float d=-v.z,w0=.0017,w=max(w0,d*uPx*1.15);vU=position.xy;vA=a.w*min(1.,w0/w*2.4);v.xy+=position.xy*w;gl_Position=vA<.01?vec4(2.,2.,2.,1.):projectionMatrix*v;}`,
    fragmentShader: 'varying vec2 vU;varying float vA;uniform vec3 uFogC;void main(){float r=dot(vU,vU),br=smoothstep(.5,.0,length(vU-vec2(-.3,.35))),a=smoothstep(1.,.55,r)*vA;if(a<.01)discard;gl_FragColor=vec4(uFogC*(.85+2.6*br),a*(.30+.55*br+.22*smoothstep(.35,.9,r)));}' }), 62, 'chuva_contas'); // gota de água: quase transparente no meio, borda um pouco mais marcada e um ponto de brilho C.contas.visible = false;
  const pessoa = (dt, tx, sol) => { const co = C.pecas.corpo; if (!co || !co.pos) return; if (matP === null) veste(); const pe = C.pecas.perto, aberto = !(pe && pe.teto && pe.teto(co.pos.x, co.pos.z) < 99);
    // roupa: encharca em meio minuto de chuva firme (debaixo de teto não), seca em alguns minutos, mais depressa no sol
    const r = C.roupa; C.roupa = aberto && tx > .01 ? Math.min(1, r + dt * tx * (1.12 - r) / 13) : Math.max(0, r - dt / lerp(420, 210, sol)); uMolhaP.value = C.roupa; if (matP && matP.userData.U && matP.userData.U.uMolha) matP.userData.U.uMolha.value = C.roupa;
    const k = aberto ? Math.max(tx, .15 * C.roupa) : .12 * C.roupa, S = scene.userData.respingos, vis = C.roupa > .12 && k > .01; C.contas.visible = false; if (!vis) return;
    if (S && S.gota) { const s = Math.sin(co.rumo), c = Math.cos(co.rumo);
      // aba do boné: a gota junta na ponta da aba e cai
      tAba -= dt * (.5 + 3.4 * k); if (tAba < 0 && co.pessoa && co.pessoa.o && co.pessoa.i) { tAba = .55 + .9 * Math.random(); const ps = co.pessoa; va.set(ABA[0] + (Math.random() - .5) * .08, ABA[1], ABA[2]).applyQuaternion(ps.o('cabeca')).add(ps.p[ps.i.cabeca]); S.gota(co.pos.x - va.x * c + va.z * s, co.pos.y + va.y, co.pos.z - va.x * s - va.z * c, s * .12, -.15, -c * .12, .0019 + .0008 * Math.random()); }
      // ponta da vara
      tPonta -= dt * (.4 + 2.6 * k); if (tPonta < 0 && co.ponta) { tPonta = .6 + 1.1 * Math.random(); S.gota(co.ponta.x, co.ponta.y - .01, co.ponta.z, 0, -.1, 0, .0017 + .0008 * Math.random()); } }
    // linha
    const pt = co.vara && co.vara.pontosLinha, li = co.vara && co.vara.linha; if (!pt || !li || !li.visible) return; let n = 0; while (n < pt.length && pt[n].y > .03) n++; if (n < 3) return; const al = clamp(k * 1.6 + .25 * C.roupa), nn = Math.min(n - 1, Math.max(2, Math.ceil(3.4 / Math.max(.05, pt[0].distanceTo(pt[1]))))); // só nos primeiros metros a partir da ponta da vara, onde dá para ver
    for (let i = 0; i < NCO; i++) { uco[i] += dt * (.035 + .05 * (i % 3)) * (.4 + k); if (uco[i] > 1) uco[i] -= 1; const u = (.03 + .95 * uco[i]) * nn, j = Math.min(n - 2, u | 0), f = u - j, a = pt[j], b = pt[j + 1], o = i * 4; aco[o] = a.x + (b.x - a.x) * f; aco[o + 1] = a.y + (b.y - a.y) * f - .002; aco[o + 2] = a.z + (b.z - a.z) * f; aco[o + 3] = al * Math.min(1, Math.sin(3.1416 * uco[i]) * 4); }
    atCo.needsUpdate = true; C.contas.visible = true; };
  const ABA = [-.03, .108, .19]; C.aba = ABA; // ponta da aba do boné, medida a partir do osso da cabeça (para a frente e um pouco acima)

  // ---------- 6. som: a chuva soa diferente na água, na telha, na folha, na lona e no chão; a mistura segue o que está perto da câmera ----------
  const corta = (fc, sr) => 1 - Math.exp(-6.2832 * fc / sr);
  // leito: chiado entre duas frequências (corte de dois polos em cima), com o fim emendado no começo; devolve o tamanho da volta
  const leito = (d, sr, alto, baixo) => { let a = 0, a2 = 0, b = 0; const ka = corta(alto, sr), kb = corta(baixo, sr), N = d.length, m = 1200; for (let i = 0; i < N; i++) { const w = Math.random() * 2 - 1; a += (w - a) * ka; a2 += (a - a2) * ka; b += (a2 - b) * kb; d[i] = a2 - b; } for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * k + d[N - m + i] * (1 - k); } return N - m; };
  // batidas: n pancadinhas afinadas entre f0 e f1 Hz, que duram de t0 a t1 segundos; clique é o estalo do começo
  const batidas = (d, sr, M, n, f0, f1, t0, t1, v, clique) => { for (let j = 0; j < n; j++) { const at = Math.random() * M | 0, f = 6.2832 * (f0 + (f1 - f0) * Math.random() ** 1.6) / sr, a = v * Math.random() ** 2.2, L = Math.round(sr * (t0 + (t1 - t0) * Math.random())); let x = 0; for (let i = 0; i < L; i++) { const e = 1 - i / L; if (i < 40) x += ((Math.random() * 2 - 1) * clique - x) * .3; else x *= .8; d[(at + i) % M] += (Math.sin(f * i) + x) * a * e * e * e; } } };
  // abafa: tira o agudo que sobrou (a volta passa duas vezes para o começo emendar com o fim); nivela: põe todos no mesmo volume, sem estourar
  const abafa = (d, M, k) => { let x = d[M - 1]; for (let v = 0; v < 2; v++) for (let i = v ? 0 : M - 3000; i < M; i++) { x += (d[i] - x) * k; if (v) d[i] = x; } };
  const nivela = (d, M, alvo) => { let s = 0; for (let i = 0; i < M; i++) s += d[i] * d[i]; const g = alvo / Math.max(Math.sqrt(s / M), 1e-6); for (let i = 0; i < M; i++) { const v = d[i] * g; d[i] = v > .9 ? .9 + .1 * Math.tanh((v - .9) * 10) : v < -.9 ? -.9 - .1 * Math.tanh((-v - .9) * 10) : v; } return M; };
  const SONS = {
    ch_telha: [4.1, (d, sr) => { const M = leito(d, sr, 900, 170); nivela(d, M, .07); batidas(d, sr, M, 1900, 380, 1100, .014, .036, .34, .5); abafa(d, M, corta(2400, sr)); return nivela(d, M, .17); }], // telha de barro: toc surdo e cheio
    ch_folha: [4.7, (d, sr) => { const M = leito(d, sr, 4200, 1500); nivela(d, M, .07); for (let j = 0; j < 3800; j++) { const at = Math.random() * M | 0, a = .2 * Math.random() ** 2, L = Math.round(sr * (.004 + .009 * Math.random())); let x = 0; for (let i = 0; i < L; i++) { x += ((Math.random() * 2 - 1) - x) * .32; d[(at + i) % M] += x * a * Math.sin(3.1416 * i / L); } } return nivela(d, M, .13); }], // folha e capim: chiado macio com tique-tique
    ch_lona: [3.9, (d, sr) => { const M = leito(d, sr, 560, 120); nivela(d, M, .05); batidas(d, sr, M, 1100, 240, 640, .026, .055, .5, .3); abafa(d, M, corta(1500, sr)); return nivela(d, M, .16); }], // lona esticada do sombreiro: tambor grave
    ch_ronco: [5.3, (d, sr) => { const M = leito(d, sr, 420, 120); abafa(d, M, corta(600, sr)); for (let i = 0; i < M; i++) d[i] *= 1 + .22 * Math.sin(6.2832 * 3 * i / M) + .14 * Math.sin(6.2832 * 7 * i / M + 1); return nivela(d, M, .16); }] }; // temporal: o peso da água caindo
  // trovão ao longe: ronco grave que rola, com várias pancadas que se emendam (com corpo acima de 150 Hz, senão o alto-falante do celular não toca)
  const trovao = (d, sr) => { const N = d.length, k1 = corta(520, sr), k2 = corta(150, sr), k3 = corta(55, sr), nb = 4 + (Math.random() * 4 | 0), P = []; for (let j = 0; j < nb; j++) P.push([Math.random() ** 1.5 * 2.4 * sr, (.5 + 1.2 * Math.random()) * sr, .35 + .65 * Math.random()]); P[0][0] = .02 * sr; P[0][2] = 1;
    let a = 0, a2 = 0, b = 0, c = 0, e = 0, em = 0, mx = 0; for (let i = 0; i < N; i++) { if (!(i & 31)) { e = 0; em = 0; for (let j = 0; j < nb; j++) { const t = i - P[j][0]; if (t > 0) { const q = Math.min(1, t / (.05 * sr)) * Math.exp(-t / P[j][1]) * P[j][2]; e += q; em += q * Math.exp(-t / (.25 * sr)); } } }
      const w = Math.random() * 2 - 1; a += (w - a) * k1; a2 += (a - a2) * k1; b += (a2 - b) * k2; c += (b - c) * k3; d[i] = ((b - c) * 2.2 * e + (a2 - b) * (1.6 * em + 1.25 * e)) * (1 - i / N); mx = Math.max(mx, Math.abs(d[i])); } const g = .85 / Math.max(mx, .001); for (let i = 0; i < N; i++) d[i] *= g; };
  C.fabricasDeSom = { SONS, trovao }; // para conferir nos testes
  let of = null, fila = null, somOk = false, proxTrovao = 8, folga = 0; const trov = []; C.trovoes = 0;
  const somChuva = (dt, tx) => { const sm = C.pecas.som; if (!sm || !sm.oficina) return;
    if (!of) { if (r1 < .02 && tx < .003) return; of = sm.oficina(); if (!of) return; fila = Object.keys(SONS); } // os sons só são fabricados na primeira chuva, um de cada vez com meio segundo de folga (para não travar a imagem), enquanto o céu fecha
    if (fila.length) { folga -= dt; if (folga > 0) return; folga = .5; const n = fila.shift(); let M = 0; const b = of.novo(SONS[n][0], (d, sr) => { M = SONS[n][1](d, sr); }); of.laco(n, b, of.fundo, 0, M / of.c.sampleRate); if (!fila.length) { somOk = true; sm.chuvaDeFora = true; } return; }
    if (trov.length < 2 && (r1 > .8 && tx > .3 || GL.auto.on && GL.auto.c && GL.auto.c.raio > .05) && (folga -= dt) < 0) { folga = .5; trov.push(of.novo(6, trovao)); return; }
    // o que está perto do pescador (quem ouve é ele, não a câmera que fica uns metros atrás): quiosque de telha (o primeiro teto), lona dos sombreiros (os outros), água, mato e tábua
    const co = C.pecas.corpo, ou = co && co.pos ? co.pos : cam.position, px = ou.x, pz = ou.z, pe = C.pecas.perto, T = G.uTeto.value; let quio = 0, lona = 0;
    for (let i = 0; i < T.length; i++) { const t = T[i]; if (t.z <= 0) continue; const d = Math.hypot(Math.max(0, Math.abs(px - t.x) - t.z), Math.max(0, Math.abs(pz - t.y) - t.w)), k = d < .01 ? 1 : .5 * clamp(1 - d / (i ? 4 : 7)) ** 2; if (i) lona = Math.max(lona, k); else quio = k; }
    const mad = pe && pe.madeira && pe.madeira(px, pz) ? 1 : 0, mg = pe && pe.margem ? pe.margem(px, pz) : 3, agua = mad ? 1 : clamp(1 - mg / 10), terra = mad ? 0 : clamp(mg / 3), teto = Math.max(quio, lona) > .99 ? 1 : 0, b = tx > .003 ? Math.pow(tx, .75) : 0;
    of.vai('chuva', .85 * b * (.3 + .7 * agua) * (1 - .35 * teto), .5); of.vai('ch_folha', .55 * b * (.2 + .8 * terra) * (1 - .5 * teto), .5); of.vai('ch_telha', .78 * b * quio, .4); of.vai('ch_lona', .74 * b * lona, .4);
    of.vai('pingos', .5 * tx * tx * (teto ? .15 : mad ? 1 : .55), .5); of.vai('ch_ronco', .5 * sstep(.5, 1, tx), 1);
    // trovão ao longe, de vez em quando, só no temporal
    const TV = GL.auto.trovoes; if (TV) { for (let i = TV.length - 1; i >= 0; i--) if ((TV[i][0] -= dt) <= 0) { const [, v, lado] = TV.splice(i, 1)[0]; if (trov.length) { sm.toca(trov[Math.random() * trov.length | 0], Math.min(1, v), .8 + .35 * Math.random(), { lado, saida: of.fundo }); C.trovoes++; } } } else if (tx > .8 && trov.length) { proxTrovao -= dt; if (proxTrovao < 0) { proxTrovao = 16 + 30 * Math.random(); sm.toca(trov[Math.random() * trov.length | 0], .5 + .45 * Math.random(), .8 + .35 * Math.random(), { lado: Math.random() * 1.4 - .7, saida: of.fundo }); C.trovoes++; } } else if (proxTrovao < 6) proxTrovao = 6 + 5 * Math.random(); };

  /** põe o tempo já pronto, sem passagem (testes e fotos) */
  C.forca = nome => { ja = true; GL.mudaClima(nome, true); };
  C.dados = () => ({ roupa: +C.roupa.toFixed(2), goteja: +G.uGoteja.value.toFixed(2), trovoes: C.trovoes, som: somOk, estado: est, taxa: +C.taxa.toFixed(3), gorda: +C.gorda.toFixed(2), molhado: +C.molhado.toFixed(3), p: +p.toFixed(3), seg, rajada: +raj.toFixed(2), riscos: gri.instanceCount });
  if (typeof window !== 'undefined') window.CH = C;
  return C;
}
