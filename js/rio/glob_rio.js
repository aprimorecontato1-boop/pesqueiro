// COPIA de glob.js para o rio (etapa 3). Mudancas: ver LEIAME.md
// Valores compartilhados por todos os materiais: hora do dia, neblina do ar e turbidez da água.
import * as THREE from '../three.module.js';
import { ajustaTempo, REPRESA } from '../lago.js'; import { tempoFixo } from '../lagos.js'; import { RIO_JOGO } from './qual_rio.js';
export const G = {
  uT: { value: 0 }, uFogC: { value: new THREE.Vector3(.36, .43, .52) }, uFogD: { value: .0007 },
  // cor do corpo da água iluminada (refletância x luz / pi), direção e força do sol, luz do céu: unidades do cenário calculado
  uAgua: { value: new THREE.Vector3(.058, .077, .036) }, uSol: { value: new THREE.Vector3(-.617, .742, .262).normalize() }, uSolC: { value: new THREE.Vector3(9.49, 9.02, 7.92) },
  uCeu: { value: new THREE.Vector3(1.25, 1.45, 2.13) }, uChao: { value: new THREE.Vector3(.35, .34, .16) }, uVento: { value: 1 }, uTurva: { value: 1 }, uSub: { value: 0 }, uPasse: { value: 0 }, uChuva: { value: 0 }, uMolhado: { value: 0 }, uNevoa: { value: 0 }, uAlagado: { value: new THREE.Vector2(-99, 0) }, /* gigante: altura do mundo até onde a roupa entrou na água; quanto ainda está molhada */
  // ganho de luz (o olho se acostuma com o dia escuro), força da névoa e cor dela, reflexo do céu nas coisas molhadas, ruído de nuvem e névoa
  uLuz: { value: new THREE.Vector3(1, 1, 1) }, uNvC: { value: new THREE.Vector3(.5, .55, .6) }, uNv: { value: new THREE.Vector3(0, 1.5, 0) }, uCeuM: { value: new THREE.Vector3(.5, .55, .6) }, tNev: { value: null }, uBr: { value: 1 },
  // céu fechado (0 a 1), ganho da luz de céu na sombra, cor da mata iluminada e na sombra conforme a hora, ar entre a câmera e a mata, sombra de nuvem, cor do céu e clarão no rumo do sol
  uFech: { value: 0 }, uAmb: { value: new THREE.Vector3(1.14, 1.17, 1.30) }, uTomS: { value: new THREE.Vector3(1, 1, 1) }, uTomA: { value: new THREE.Vector3(1.05, 1.09, 1.22) }, uArD: { value: .0021 }, uNub: { value: .6 }, uCeuT: { value: new THREE.Vector3(1, 1, 1) }, uClar: { value: new THREE.Vector3() },
  // sol baixo com sombra desenhada (js/sol.js): liga, textura, matriz, tamanho do ponto; claridade mínima debaixo das copas; giro do céu
  uSolV: { value: 0 }, tSs: { value: null }, mSs: { value: new THREE.Matrix4() }, uSsP: { value: new THREE.Vector2(1, 1) }, uPiso: { value: new THREE.Vector3(.07, .085, .075) }, uGiro: { value: 0 }, uPe: { value: [new THREE.Vector3(0, -9, 0), new THREE.Vector3(0, -9, 0)] },
  uLz: { value: new THREE.Vector2(1, 1) }, uLA: { value: new THREE.Vector3() }, uFoL: { value: new THREE.Vector3(0, 1, 0) }, /* de onde vem a luz do lugar (uLA): de cima; na foto, js/foto.js vira para a câmera */
  uMata: { value: new THREE.Vector3(.5, .6, .75) }, uMataS: { value: 1.9 }, // natureza: luz do céu e força do sol na mata de longe
  uLp: { value: [new THREE.Vector4(0, 9, 0, 0), new THREE.Vector4(0, 9, 0, 0)] }, uLpC: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uLpO: { value: 0 }, uLpK: { value: 1 }, // tempo: lâmpadas da noite (lugar e força, cor), ligadas, quanto valem sobre a luz ambiente
  uEnvT: { value: new THREE.Vector3(1, 1, 1) }, // tempo: tinta da luz do ambiente
  tSb: { value: null }, mSb: { value: new THREE.Matrix4() }, uSbP: { value: 1 / 1024 }, uSbL: { value: 0 },
};
// uma sombra só, do pescador e de quem está perto, usada pelo chão, pelas tábuas e pelas pessoas
export const SOMBRA = `uniform sampler2D tSb;uniform mat4 mSb;uniform float uSbP,uSbL;
float sombraN(vec3 w,float fz){if(uSbL<.5)return 1.;vec3 s=(mSb*vec4(w,1.)).xyz;if(s.x<.02||s.y<.02||s.x>.98||s.y>.98||s.z>1.)return 1.;float r=1.5*uSbP,z=1.-s.z+fz,a=0.;a+=step(texture2D(tSb,s.xy).r,z)*2.;a+=step(texture2D(tSb,s.xy+vec2(r,r*.4)).r,z);a+=step(texture2D(tSb,s.xy+vec2(-r*.4,r)).r,z);a+=step(texture2D(tSb,s.xy+vec2(-r,-r*.4)).r,z);a+=step(texture2D(tSb,s.xy+vec2(r*.4,-r)).r,z);return a/6.;}
float sombraP(vec3 w){return sombraN(w,.0045);}`;
// névoa rente ao chão: densidade cai com a altura; manchas andam com a brisa. Devolve quanto a névoa cobre (0 a 1)
// uma rajada só para o lago inteiro: mancha de vento que anda a uns 4 m/s para +x e verga capim, folha e água no mesmo instante; e a sombra das nuvens que passam
export const RAJ = `float rajada(vec2 p){vec4 q=textureLod(tNev,p*.017-vec2(.066,.028)*uT,1.);return smoothstep(.34,.70,q.r*.74+q.b*.26);}
float nuvem(vec2 p){return uNub<.01?1.:1.-uNub*.62*smoothstep(.55,.76,textureLod(tNev,p*.0075-vec2(.0075,.0032)*uT,2.).r);}
// tinta do lugar: manchas largas de mato seco e de verde novo, as mesmas no chão e nas lâminas
vec3 tomLugar(vec2 p){vec4 q=textureLod(tNev,p*.033+vec2(.37,.11),0.);float s=smoothstep(.34,.70,q.r*.62+q.b*.38);return mix(vec3(.80,1.02,.76),vec3(1.17,1.06,.84),s);}
// beira molhada: 1 no que a água acabou de lamber, sobe de 4 a 16 cm conforme o lugar
float molhaBeira(vec3 w){float h=.035+.13*textureLod(tNev,w.xz*.19,0.).g;return (1.-smoothstep(h*.55,h,w.y))*step(-.02,w.y);}
`;
// sombra do sol baixo: 1 = pega sol. Cinco leituras já suavizadas pelo aparelho
export const SOLV = `uniform highp sampler2DShadow tSs;uniform mat4 mSs;uniform vec2 uSsP;uniform float uSolV;
float solarR(vec3 w,float r){vec3 s=(mSs*vec4(w,1.)).xyz;if(s.x<.003||s.y<.003||s.x>.997||s.y>.997||s.z>.999||s.z<.0)return 1.;vec2 e=uSsP*r;return texture(tSs,s)*.28+(texture(tSs,s+vec3(e.x,e.y*.4,0.))+texture(tSs,s+vec3(-e.x*.4,e.y,0.))+texture(tSs,s+vec3(-e.x,-e.y*.4,0.))+texture(tSs,s+vec3(e.x*.4,-e.y,0.)))*.18;}
float solar(vec3 w){vec3 s=(mSs*vec4(w,1.)).xyz;if(s.x<.003||s.y<.003||s.x>.997||s.y>.997||s.z>.999)return 1.;vec2 e=uSsP;return (texture(tSs,s+vec3(e.x,e.y*.5,0.))+texture(tSs,s+vec3(-e.x*.9,e.y*.6,0.))+texture(tSs,s+vec3(-e.x*.1,-e.y,0.)))*.3333;}
float solar1(vec3 w){vec3 s=(mSs*vec4(w,1.)).xyz;return s.x<.003||s.y<.003||s.x>.997||s.y>.997||s.z>.999?1.:texture(tSs,s);}
`;
// luz do céu num ponto: o que foi calculado, mais o que rebate de folha em folha debaixo das copas
export const AMBI = `uniform vec3 uAmb,uPiso,uPe[2];
// sola do pé encostada no chão tapa o céu
float pe(vec3 w){vec3 a=(w-uPe[0])*vec3(9.,5.,9.),b=(w-uPe[1])*vec3(9.,5.,9.);float k=dot(a,a),l=dot(b,b);if(min(k,l)>7.)return 1.;return (1.-.62*exp(-k))*(1.-.62*exp(-l));}
vec3 ambi(vec3 a){float q=max(1.-a.g*.6,0.);${REPRESA ? 'a=a*1.15+vec3(.24,.25,.22)*max(1.-a.g*.7,0.);q=max(1.-a.g*.6,0.);return (a+uPiso*q*q*q)*uAmb;' : 'return (a*1.22+uPiso*2.3*q*q*q)*uAmb; /* natureza: sombra de perto mais aberta */'}}
`;
export const NEVOA = `uniform vec3 uNv,uNvC;uniform sampler2D tNev;uniform float uNevoa,uChuva;
float nevoa(vec3 w){vec3 c=cameraPosition,d=w-c;float l=length(d);if(l<4.)return 0.;float a=max(w.y,0.),b=abs(c.y),H=uNv.y,k=(a-b)/H;float m=exp(-b/H)*(abs(k)<.02?1.-k*.5:(1.-exp(-k))/k);
vec2 q=(c.xz+d.xz*.86)*.021+vec2(.0045,.0021)*uT,q2=(c.xz+d.xz*.55)*.034+vec2(-.0036,.0050)*uT;float n=textureLod(tNev,q,1.).r;n=c.y<0.?n:n*.6+textureLod(tNev,q2,1.).r*.4;n=smoothstep(.24,.80,n);
return 1.-exp(-l*uNv.x*(m*(.22+1.5*n)+.10)*smoothstep(4.,21.,l));}
vec3 nevoaC(vec3 d){return uNvC*(1.+.35*pow(max(dot(d,uSol),0.),3.));}`;
// tempo: luz das lâmpadas (js/noite.js) num ponto w com a face virada para n
export const LAMPADAS = `uniform vec4 uLp[2];uniform vec3 uLpC[2];uniform float uLpO,uLpK;
vec3 lampada(vec3 w,vec3 n){vec3 s=vec3(0.);for(int i=0;i<2;i++){vec3 L=uLp[i].xyz-w;float d2=dot(L,L);if(d2<196.&&uLp[i].w>.005){L*=inversesqrt(d2);s+=uLpC[i]*uLp[i].w*(.22+.78*max(dot(n,L),0.))*smoothstep(196.,40.,d2)*(i==0?${REPRESA ? '2.4' : '3.4'}:${REPRESA ? '7.' : '5.6'})/(d2+1.4);}}return s;}
`;
export const PARS = 'varying float vNu;varying vec3 vGW;uniform float uPasse;uniform vec3  uFogC,uAgua,uSol,uSolC,uCeu;uniform float uFogD,uT,uTurva;uniform vec2 uLz;uniform vec3 uLA,uFoL,uLuz,uCeuM,uEnvT;uniform float uMolhado,uBr;\n' + SOLV + AMBI + SOMBRA.replace('return sombraN(w,.0045)', 'return sombraN(w,.0045)*vNu') + '\n' + NEVOA + '\nuniform float uNub;' + RAJ + LAMPADAS;
export const FOG = `{vec3 fd=vGW-cameraPosition;float fl=length(fd);if(any(isnan(gl_FragColor.rgb)))gl_FragColor.rgb=vec3(.010,.009,.007); // galho fininho com normal quebrada
#ifdef MOLHA
if(uMolhado>.01&&vGW.y>0.){vec3 nf=cross(dFdx(vGW),dFdy(vGW));nf/=max(length(nf),1e-9);float cn=dot(nf,fd)/fl;if(cn>0.)nf=-nf;cn=abs(cn);float cima=smoothstep(.62,.96,nf.y),po=smoothstep(.42,.62,texture2D(tNev,vGW.xz*.23).g);
gl_FragColor.rgb*=1.-uMolhado*cima*(.30+.22*po);float lu=dot(gl_FragColor.rgb,vec3(.33));gl_FragColor.rgb+=uCeuM/max(uLuz,vec3(.2))*(.03+.62*pow(max(1.-cn,0.),3.4))*cima*uMolhado*(.35+.65*po)*smoothstep(.0,.05,lu);}
#endif
#ifdef MOLHA
gl_FragColor.rgb*=1.-.34*uChuva; // a luz do ambiente das pessoas já vem do céu inteiro
#endif
if(uLpO>.01&&fl<30.&&vGW.y>-.35){vec3 ng=cross(dFdx(vGW),dFdy(vGW));ng/=max(length(ng),1e-9);if(dot(ng,fd)>0.)ng=-ng;vec3 cn=min(gl_FragColor.rgb,vec3(.35))*dot(uAmb,vec3(.3333))/max(uAmb,vec3(.02)); /* tira o azul da noite antes de pôr a luz da lâmpada */gl_FragColor.rgb+=cn*min(lampada(vGW,ng)*uLpK,vec3(24.));}
gl_FragColor.rgb=gl_FragColor.rgb*uLuz+vec3(.013,.016,.0145)*max(.9-uBr,0.);
if(vGW.y<0.){float ws=(cameraPosition.y-vGW.y)/fl,wl=cameraPosition.y>0.?-vGW.y*(1.+1./sqrt(1.-(1.-ws*ws)*.5653)):fl-vGW.y;/* a luz dobra ao entrar na água (Snell): de longe o raso não vira faixa laranja */wl*=mix(.42,1.,smoothstep(.04,.34,-vGW.y)); /* no palmo da beira ainda se vê o fundo */ vec3 ab=exp(-wl*uTurva*vec3(${RIO_JOGO.absorve.map(v => v.toFixed(3))}) /* rio preto: chá, do dourado para o âmbar; os outros, a cor de cada um */);{float yd=min(-vGW.y,1.6);ab*=exp(-yd*yd*yd*${Math.max(0, 3.7 - 2.2 * RIO_JOGO.turva * Math.min(...RIO_JOGO.absorve)).toFixed(2)}*(1.-smoothstep(.36,.75,ws)));} /* a areia some antes do degrau do fundo; olhando de cima a água segue clara */gl_FragColor.rgb=gl_FragColor.rgb*ab+uAgua*(1.-ab);}
else{float f=1.-exp(-max(fl-10.*smoothstep(.0007,.003,uFogD),0.)*uFogD);float su=pow(max(0.,dot(fd/fl,uSol)),6.);gl_FragColor.rgb=mix(gl_FragColor.rgb,uFogC+uSolC*su*.010,f);if(uNevoa>.004)gl_FragColor.rgb=mix(gl_FragColor.rgb,nevoaC(fd/fl),nevoa(vGW));}}
`;
// cada pessoa recebe a luz do lugar onde está: sombra de árvore corta o sol, lâmpada soma luz quente
// no lado de costas para o sol, ou já na sombra da mata, a conta dava zero: não consulta a sombra. LUZ_PASSA = pele, fio e olho, onde a luz atravessa
export const LUZ = 'vec3 cimaV=(viewMatrix*vec4(uFoL,0.)).xyz;\n' + THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );{\n#if defined( LUZ_PASSA )\nbool bate=true;\n#elif defined( USE_CLEARCOAT )\nbool bate=max(dot(geometryNormal,directLight.direction),dot(geometryClearcoatNormal,directLight.direction))>0.;\n#else\nbool bate=dot(geometryNormal,directLight.direction)>0.;\n#endif\nfloat sl=0.;if(bate){sl=uSolV>.5?solarR(vGW+uSol*.12,2.2):uLz.x;if(sl>0.)sl*=sombraN(vGW+transpose(mat3(viewMatrix))*geometryNormal*.02,.0016);}directLight.color*=sl*vNu;}').replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', 'vec3 irradiance = getAmbientLightIrradiance( ambientLightColor )+uLA*(.62+.38*dot(normal,cimaV));');
export const MAPAS = THREE.ShaderChunk.lights_fragment_maps.replace('irradiance += getIBLIrradiance( geometryNormal );', 'irradiance += getIBLIrradiance( geometryNormal )*uLz.y*uEnvT;') + '\n#if defined( RE_IndirectSpecular )\nradiance*=uLz.y*uEnvT;\n#endif\n';
// liga um material ao mundo: neblina, água por cima do que está submerso, sombra e luz do lugar
// molha: gente e objetos soltos escurecem e brilham em cima quando chove; o cenário de perto cuida do próprio molhado
export function noMundo(s, luz, molha) {
  Object.assign(s.uniforms, G, luz || {});
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;varying float vNu;uniform float uT,uVento,uNub;uniform sampler2D tNev;' + RAJ + SOLV + AMBI).replace('#include <fog_vertex>', 'vGW=cameraPosition+transpose(mat3(viewMatrix))*mvPosition.xyz;vNu=nuvem(vGW.xz);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (molha ? '#define MOLHA\n' : '') + PARS).replace('#include <tonemapping_fragment>', FOG + '#include <tonemapping_fragment>')
    .replace('#include <lights_fragment_begin>', LUZ).replace('#include <lights_fragment_maps>', MAPAS);
}
let n = 0;
// aplica os valores globais + um ajuste próprio do material
export function fx(mat, extra, key) {
  const k = key || 'fx' + (extra ? ++n : 0) + mat.type;
  mat.onBeforeCompile = s => {
    extra && extra(s); noMundo(s, mat.userData.luz, !mat.isMeshBasicMaterial);
  };
  mat.customProgramCacheKey = () => k; return mat;
}
export const rnd = s => { let a = s | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// o mesmo ruído na memória do jogo, para o que se move por conta própria (linha, som, olho)
let RU = null; export const guardaRuido = (px, n) => { RU = { px, n }; };
const le = (u, v, c) => { if (!RU) return .5; const n = RU.n, x = (u - Math.floor(u)) * n, y = (v - Math.floor(v)) * n, i = x | 0, j = y | 0, f = x - i, g = y - j, h = (a, b) => RU.px[((b % n) * n + a % n) * 4 + c] / 255; return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
/** força da rajada no ponto, 0 a 1 (igual à dos desenhos) */
export const rajadaEm = (x, z) => { const t = G.uT.value; const u = x * .017 - .066 * t, v = z * .017 - .028 * t; return sstep(.34, .70, le(u, v, 0) * .74 + le(u, v, 2) * .26); };
/** quanto do sol passa pelas nuvens no ponto */
export const nuvemEm = (x, z) => { const t = G.uT.value; return 1 - G.uNub.value * .62 * sstep(.55, .76, le(x * .0075 - .0075 * t, z * .0075 - .0032 * t, 0)); };

// clima: 'sol' | 'nevoa' | 'chuva' (quem cuida da mata troca esta função pela definitiva)
// ---------- clima: 'sol', 'nevoa' (manhã cedo) ou 'chuva' ----------
export let clima = 'sol'; export const climaAgora = () => clima;
export const ABRE = 'sol'; // hora em que o jogo abre
// chuva, névoa, molhado, sol (força e cor), ganho de luz, céu para reflexos, ar ao longe (cor, densidade), névoa baixa (densidade, altura), cor da névoa, claridade geral, vento
export const TEMPO = {
  sol: { mt: [.52, .62, .72], ms: 5, tv: [.056, .066, .030], tu: 1.5, c: 0, n: 0, m: 0, s: [1.06, .97, .78], g: [1, 1, 1], ce: [1.10, 1.28, 1.80], fc: [.33, .40, .47], fd: .0007, nd: 0, nh: 1.5, f: 0, nc: [.55, .60, .65], b: 1, v: 1, fe: 0, am: [.84, .90, 1.02], ts: [1.10, 1.0, .74], ta: [.62, .70, .74], ar: .0011, nu: .45, ct: [.80, .88, 1], cl: [.05, .04, .02], ag: 1, d: [-.757, .515, -.402], gi: -.1417, pi: [.042, .052, .040] },
  // fim de tarde: sol baixo do outro lado do lago, contra a câmera
  tarde: { mt: [.50, .49, .50], ms: 4.6, tv: [.050, .046, .020], tu: 1.5, c: 0, n: 0, m: 0, s: [1.18, .94, .60], g: [1.10, 1.10, 1.10], ce: [1.25, 1.35, 1.85], fc: [.50, .41, .30], fd: .0006, nd: 0, nh: 1.5, f: 0, nc: [.62, .54, .46], b: 1, v: .9, fe: 0, am: [.96, 1.04, 1.25], ts: [1.12, 1.08, .74], ta: [.60, .72, .84], ar: .0015, nu: 0, ct: [.96, .88, .86], cl: [.30, .17, .06], ag: .60, d: [-.2275, .342, -.912], gi: -.2745, pi: [.085, .098, .074] },
  nevoa: { mt: [.95, 1.02, .92], ms: 2.2, tv: [.040, .046, .030], tu: 1.7, c: 0, n: 1, m: .22, s: [.40, .425, .47], g: [1.22, 1.24, 1.20], ce: [1.15, 1.28, 1.50], fc: [.50, .56, .60], fd: .0050, nd: .021, nh: 1.6, f: .35, nc: [.60, .66, .70], b: .72, v: .45, fe: .575, am: [1, 1, 1], ts: [1, 1, 1], ta: [1, 1, 1], ar: .0050, nu: 0, ct: [1, 1, 1], cl: [0, 0, 0], ag: 1, d: [-.617, .742, .262], gi: 0, pi: [.20, .22, .20] },
  chuva: { mt: [.84, .92, .78], ms: 1, tv: [.050, .056, .032], tu: 2, c: 1, n: 0, m: 1, s: [.035, .036, .04], g: [1.95, 1.87, 1.48], ce: [.95, 1.03, 1.12], fc: [.29, .325, .345], fd: .0058, nd: 0, nh: 1.5, f: 1, nc: [.29, .325, .345], b: .42, v: 1.75, fe: .965, am: [1, 1, 1], ts: [1, 1, 1], ta: [1, 1, 1], ar: .0058, nu: 0, ct: [1, 1, 1], cl: [0, 0, 0], ag: 1, d: [-.617, .742, .262], gi: 0, pi: [.26, .27, .25] },
};
ajustaTempo(TEMPO); // lago2: a represa troca o rumo do sol e o ar
// tempo automático (js/tempoluz.js): on = ligado; pede(nome) = este nome é dele?; registro(dt) = como está agora; perto(sol) = o sol já está no lugar?
export const auto = { on: false, pede: null, registro: null, perto: null }; let ka = 1, jaA = false;
function passaAuto(dt) {
  if (!V0.sol) { V0.sol = G.uSolC.value.clone(); V0.agua = G.uAgua.value.clone(); } const r = auto.registro(dt); clima = r.nome;
  if (corte >= 0) { if (andaCorte(dt)) return false; ka = 1; }
  // o sol saltou de lugar (voltou da cabana, trocou de tempo): muda por baixo da imagem de antes (fusao.js). Quando ele só anda, sol.js refaz a sombra aos poucos
  const S = G.uSol.value, liga = G.uSolV.value < .5, pulo = liga || Math.abs(S.x - r.d[0]) + Math.abs(S.z - r.d[2]) + Math.abs(S.y - r.d[1]) > .09; if (pulo && corte < 0 && !jaA && agora.s[1] > .1 && r.s[1] > .1) { corte = 0; tempo.esc = 1; if (tempo.guarda) tempo.guarda(false); return false; } jaA = false;
  ka = Math.min(1, ka + dt / 6); const k = ka * ka * (3 - 2 * ka), a = agora; for (const i in a) if (r[i] !== undefined) a[i] = k >= 1 ? (Array.isArray(r[i]) ? r[i].slice() : r[i]) : Array.isArray(r[i]) ? r[i].map((v, j) => de[i][j] + (v - de[i][j]) * k) : de[i] + (r[i] - de[i]) * k;
  aplica(a, a.s); S.set(...r.d).normalize(); G.uGiro.value = r.gi; G.uSolV.value = 1; if (pulo && tempo.aoSol) tempo.aoSol(); return true;
}
// troca de uma vez: esc = quanto a imagem de antes ainda cobre (fusao.js). Fica cheia enquanto a sombra nova se faz e depois some devagar
const andaCorte = dt => { corte += dt; if (corte < .07) { tempo.esc = 1; return true; } const k = clamp((corte - .32) / 1.6); tempo.esc = 1 - k * k * (3 - 2 * k); if (k >= 1) { corte = -1; tempo.esc = 0; } return false; };
const V0 = {}; let de = null, para = TEMPO.sol, kt = 1, agora = null;
const copia = o => { const r = {}; for (const k in o) r[k] = Array.isArray(o[k]) ? o[k].slice() : o[k]; return r; };
export const tempo = { b: 1, sol: [1, 1, 1], indo: false, esc: 0, aoSol: null }; let corte = -1, troca = -1;
/** troca o tempo aos poucos (uns 6 s). já = true troca na hora */
export function mudaClima(nome, ja) { if (REPRESA) nome = tempoFixo(nome); /* a luz das margens da represa foi calculada com o sol parado */ if (!ja && agora && tempo.guarda) { tempo.esc = 0; tempo.guarda(true); } if (auto.pede && auto.pede(nome)) { jaA = !!ja; if (ja) auto.pula = true; /* já = entra no tempo certo sem passar pelo céu de antes */ if (!auto.on) { auto.on = true; agora = agora || copia(TEMPO.sol); de = copia(agora); ka = ja ? 1 : 0; corte = !ja && !auto.perto(G.uSol.value) ? 0 : -1; if (corte === 0) auto.pula = true; tempo.indo = false; tempo.esc = 0; } else if (ja) { ka = 1; corte = -1; tempo.esc = 0; } else if (!auto.perto(G.uSol.value)) { de = copia(agora); ka = 0; corte = 0; auto.pula = true; } return; } if (!TEMPO[nome]) nome = 'sol'; const eraNoite = auto.on && G.uNoite && G.uNoite.value > .15; auto.on = false; clima = nome; agora = agora || copia(TEMPO.sol); de = copia(agora); para = TEMPO[nome]; kt = ja ? .9999 : 0; tempo.indo = true; corte = !ja && (eraNoite || agora.s[1] > .3 && para.s[1] > .3) && Math.abs(para.d[0] - G.uSol.value.x) + Math.abs(para.d[2] - G.uSol.value.z) > .05 ? 0 : -1;
  // entrando na chuva ou saindo dela: o sol, já fraco, some atrás da nuvem por um instante e muda de lugar enquanto não aparece
  troca = !ja && corte < 0 && (Math.abs(G.uSol.value.x - para.d[0]) > .02 || Math.abs(G.uSol.value.z - para.d[2]) > .02) ? agora.s[1] <= .3 ? .12 : .8 : -1; }
// escreve um registro de tempo nos valores que todos os desenhos leem
function aplica(a, se) { G.uChuva.value = a.c; G.uNevoa.value = a.n; G.uMolhado.value = a.m; G.uSolC.value.set(V0.sol.x * se[0], V0.sol.y * se[1], V0.sol.z * se[2]); G.uLuz.value.set(...a.g); G.uCeu.value.set(...a.ce); G.uCeuM.value.set(...a.fc).multiplyScalar(1.15); G.uFogC.value.set(...a.fc); G.uFogD.value = a.fd; G.uNv.value.set(a.nd, a.nh, a.f); G.uNvC.value.set(...a.nc); G.uVento.value = a.v; tempo.b = G.uBr.value = a.b; tempo.sol = se; G.uFech.value = a.fe; G.uAmb.value.set(...a.am); G.uTomS.value.set(...a.ts); G.uTomA.value.set(...a.ta); G.uArD.value = a.ar + (REPRESA ? 0 : .0021 * (1 - .7 * a.fe) * Math.min(1, a.fe * 2)); /* mais ar entre os planos só com chuva ou nevoeiro; no sol a mata fica verde e funda (dono: obras do lago) */ G.uNub.value = a.nu; G.uCeuT.value.set(...a.ct); G.uClar.value.set(...a.cl); G.uPiso.value.set(...a.pi); tempo.seco = 1 - a.c; G.uAgua.value.set(...a.tv).multiplyScalar(a.b); G.uTurva.value = a.tu; G.uMata.value.set(...a.mt).multiplyScalar(a.b); G.uMataS.value = a.ms; }
export function passaClima(dt) {
  if (auto.on) return passaAuto(dt);
  // o sol muda de lugar: troca tudo por baixo da imagem de antes, que se dissolve
  if (corte >= 0) { if (andaCorte(dt)) return false; if (tempo.indo) kt = .9999; }
  if (!tempo.indo) return false; if (!V0.sol) { V0.sol = G.uSolC.value.clone(); V0.agua = G.uAgua.value.clone(); }
  kt = Math.min(1, kt + dt / (tempo.dur || 6)); /* chuva.js: a passagem para a chuva demora mais */ const a = agora, k = kt * kt * (3 - 2 * kt), mi = (x, y, q = k) => Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * q) : x + (y - x) * q;
  // a chuva começa depois que o céu fecha e para antes de o sol abrir; o molhado demora mais que tudo
  const kc = para.c > de.c ? sstep(.45, 1, kt) : sstep(0, .6, kt); for (const i in a) a[i] = mi(de[i], para[i], i === 'c' || i === 'm' ? kc : i === 'f' && para.f > de.f ? sstep(0, .55, kt) : k); if (kt >= 1) tempo.indo = false;
  const so = troca < 0 ? 1 : sstep(.15, 1, Math.abs(kt - troca) / .1), se = a.s.map(v => v * so);
  aplica(a, se); if (kt >= (troca < 0 ? 1 : troca)) { a.d = para.d.slice(); a.gi = para.gi; if (Math.abs(G.uSol.value.x - a.d[0]) > .02 || Math.abs(G.uSol.value.z - a.d[2]) > .02) { G.uSol.value.set(...a.d).normalize(); G.uGiro.value = a.gi; G.uSolV.value = a.gi ? 1 : 0; tempo.aoSol && tempo.aoSol(); } } return true; // natureza: água e mata mudam com a hora
}
