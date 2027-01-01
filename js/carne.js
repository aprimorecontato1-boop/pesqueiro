// Carne do peixe: no colo ele é um saco pesado, não uma peça dura. Duas coisas, em cima da coluna que já dobra:
//  1) onde a mão, o antebraço ou a coxa apoia, a pele afunda e a carne sobe na borda (a soma dá zero: o volume não muda);
//  2) a barriga pende para onde o peso puxa, atrasa quando ele sobe ou bate, e balança até parar.
// A conta é uma só, em dois lugares: no sombreador (GLSL) para desenhar e em desloca() para a mão medir a mesma pele.
// Cabeça (até C.op), pedúnculo, olho e raiz das nadadeiras não deformam. Dentro da água o peso some e a forma volta.
import { Vector2, Vector3, Vector4 } from './three.module.js';
export const NTOQUE = 6; const GR = 9.81, PI = Math.PI, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sst = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// quanto cede: afunda = marca do apoio, pende = barriga. Couro é o mais mole; escama dura do pirarucu dobra mais do que afunda
const MOLE = { couro: [1.35, 1.35], pirarucu: [.45, .5], redondo: [.32, .10], gordo: [1.05, .75] /* pesca75: pacu é gordo e cede na mão; tambaqui e tambacu são firmes */, carpa: [.9, .6], filtra: [1, 1], firme: [.45, .2], tilapia: [.4, .2], geral: [.45, .2] };
const TIPO = { pirarara: 'couro', pintado: 'couro', siluro: 'couro', piraiba: 'couro', jau: 'couro', pirarucu: 'pirarucu', tambaqui: 'redondo', tambacu: 'redondo', pacu: 'gordo', carpa: 'carpa', cabecuda: 'filtra', capim: 'firme', tilapia: 'tilapia' };
/** centímetros viram metros aqui: 1 kg quase nada, 12 kg cerca de 2 cm, 35 kg cerca de 4 cm, 90 kg cerca de 7 cm */
export const cede = (id, kg) => { const m = MOLE[TIPO[id] || 'geral'], k = Math.pow(kg / 35, .72); return { marca: .042 * m[0] * Math.min(k, 2.1), pende: .044 * m[1] * Math.min(k, 2.3) }; };
export const uniformes = () => ({ uTo: { value: Array.from({ length: NTOQUE }, () => new Vector4()) }, uTk: { value: Array.from({ length: NTOQUE }, () => new Vector2(100, 100)) }, uMa: { value: new Vector4() }, uMb: { value: new Vector3(.3, .12, .8) } });
export const GLSL = `uniform vec4 uTo[${NTOQUE}];uniform vec2 uTk[${NTOQUE}];uniform vec4 uMa;uniform vec3 uMb;
vec2 carne(vec3 o,vec3 u,vec3 l,inout vec3 n){vec2 s=vec2(0.);if(uMa.w<.5)return s;float m=smoothstep(uMb.x-.01,uMb.x+.1,o.x)*(1.-smoothstep(.84,.97,o.x));if(m<=0.)return s;
float D=0.;vec3 G=vec3(0.);for(int i=0;i<${NTOQUE};i++){float p=uTo[i].w;if(p==0.)continue;vec3 d=o-uTo[i].xyz,k=uTk[i].xyy;float e=dot(d*d,k);if(e<9.){float x=exp(-e);D-=p*(1.-e)*x;G+=p*(2.-e)*x*2.*k*d;}}
s=o.yz/(length(o.yz)+1e-4)*D*m;G*=m;n=normalize(n-(G-n*dot(G,n)));
vec2 g=vec2(dot(uMa.xyz,u),dot(uMa.xyz,l));float a=length(g);if(a>1e-5){vec2 b=g/a,c=vec2(-b.y,b.x);float W=smoothstep(uMb.x-.02,uMb.x+.16,o.x)*(1.-smoothstep(.62,.97,o.x)),h=clamp(dot(o.yz,b)/uMb.y,-1.,1.);s+=(b*mix(.25,1.,.5+.5*h)+c*dot(o.yz,c)/uMb.y*(uMb.z*h-.375))*a*W;}return s;}
`;
export function criarCarne({ U, C, kg, especie, op, ventre, La, T, raio0 }) {
  const Q = cede(especie, kg), M = new Vector3(), VM = new Vector3(), a0 = new Vector3(), pA = new Vector3(), vA = new Vector3(), ac = new Vector3(), v = new Vector3(), To = U.uTo.value, Tk = U.uTk.value, prof = new Float64Array(NTOQUE), up = new Vector3(); let tem = 0, carga = 0;
  U.uMb.value.set(op, Math.max(.04, ventre / C), .8);
  const O = { on: false, Q, U, massa: M }, lim = Q.pende * 2.1, w2 = Math.min(1600, GR / Math.max(Q.pende, 1e-4)), w = Math.sqrt(w2); // a frequência sai do próprio peso: quem pende mais balança mais devagar
  const secao = (s, l) => { const f = cl(s / (1.3 / 16), 0, 15.999), i = f | 0; l.lerpVectors(La[i], La[i + 1], f - i); v.lerpVectors(T[i], T[i + 1], f - i).normalize(); l.addScaledVector(v, -l.dot(v)).normalize(); return up.crossVectors(l, v); };
  const l = new Vector3();
  /** h = tempo; base = ponto preso às mãos (vértebra do meio); peso 0..1,5 quanto do peso está fora da água; toques = [{ s, t, rx, ry, k }] em metros e radianos da casca */
  O.passo = (h, base, peso, toques) => {
    carga += (peso - carga) * (1 - Math.exp(-h * (peso > carga ? 7 : 5))); const vivo = peso > .001 || carga > .004 || VM.lengthSq() > 1e-6; if (!vivo) { if (O.on) { O.on = false; U.uMa.value.set(0, 0, 0, 0); for (const q of To) q.w = 0; M.set(0, 0, 0); VM.set(0, 0, 0); prof.fill(0); } tem = 0; return; }
    if (!tem) { pA.copy(base); vA.set(0, 0, 0); ac.set(0, 0, 0); tem = 1; } const ih = 1 / Math.max(h, 1e-3); a0.subVectors(base, pA).multiplyScalar(ih); pA.copy(base); v.subVectors(a0, vA).multiplyScalar(ih).clampLength(0, 25); vA.copy(a0); ac.lerp(v, 1 - Math.exp(-h * 22)); // aceleração do corpo: a carne fica para trás
    const n = Math.max(1, Math.ceil(h * 150)), d = h / n, k = cl(peso, 0, 1.5); for (let j = 0; j < n; j++) { VM.x += (-w2 * M.x - 2 * .17 * w * VM.x - ac.x * k) * d; VM.y += (-w2 * (M.y + Q.pende * k) - 2 * .17 * w * VM.y - ac.y * k) * d; VM.z += (-w2 * M.z - 2 * .17 * w * VM.z - ac.z * k) * d; M.addScaledVector(VM, d); } if (M.length() > lim) { M.setLength(lim); VM.multiplyScalar(.7); }
    // quanto mais a massa desce, mais o apoio entra nela
    const f = cl(carga * (.55 + .45 * cl(-M.y / Q.pende, 0, 1.8)), 0, 1.5); for (let i = 0; i < NTOQUE; i++) { const q = toques[i], alvo = q ? Q.marca * (q.k ?? 1) * f : 0; prof[i] += (alvo - prof[i]) * (1 - Math.exp(-h * 14)); if (q) { const r = raio0(q.s, q.t) / C, p = To[i]; const py = r * Math.cos(q.t), pz = r * Math.sin(q.t), g = p.w > 1e-5 ? 1 - Math.exp(-h * 12) : 1; p.x += (q.s - p.x) * g; p.y += (py - p.y) * g; p.z += (pz - p.z) * g; Tk[i].set((C / q.rx) ** 2, (C / q.ry) ** 2); } To[i].w = Math.min(prof[i] / C, .3 * Math.hypot(To[i].y, To[i].z)); if (To[i].w < 1e-5) To[i].w = 0; }
    U.uMa.value.set(M.x / C, M.y / C, M.z / C, 1); O.on = true; };
  /** a mesma conta do sombreador, no ponto (x, y, z) do peixe em repouso; devolve o deslocamento em y e z */
  O.desloca = (x, y, z, g1, g2, o) => { o[0] = o[1] = 0; const m = sst(op - .01, op + .1, x) * (1 - sst(.84, .97, x)); if (m <= 0) return o; const R = Math.hypot(y, z) + 1e-4; let D = 0; for (let i = 0; i < NTOQUE; i++) { const p = To[i]; if (!p.w) continue; const k = Tk[i], dx = x - p.x, e0 = dx * dx * k.x; if (e0 > 9) continue; const e = e0 + ((y - p.y) ** 2 + (z - p.z) ** 2) * k.y; if (e < 9) D -= p.w * (1 - e) * Math.exp(-e); } o[0] = y / R * D * m; o[1] = z / R * D * m;
    const a = Math.hypot(g1, g2); if (a > 1e-5) { const b0 = g1 / a, b1 = g2 / a, Rb = U.uMb.value.y, W = a * sst(op - .02, op + .16, x) * (1 - sst(.62, .97, x)), h = cl((y * b0 + z * b1) / Rb, -1, 1), e = .25 + .75 * (.5 + .5 * h), c = (-y * b1 + z * b0) / Rb * (.8 * h - .375); o[0] += (b0 * e - b1 * c) * W; o[1] += (b1 * e + b0 * c) * W; } return o; };
  /** deslocamento da pele na seção s, com os eixos dela (u = cima, l = lado); y, z e resposta em metros */
  O.em = (s, u, l, y, z, o) => { const m = U.uMa.value; O.desloca(s, y / C, z / C, m.x * u.x + m.y * u.y + m.z * u.z, m.x * l.x + m.y * l.y + m.z * l.z, o); o[0] *= C; o[1] *= C; return o; };
  /** para que lado o peso aponta na seção s (ângulo da casca) */
  O.baixo = s => { const u = secao(s, l); return Math.atan2(-l.y, -u.y); };
  return O;
}
/** apoios que se sabe só pelo peso e pela posição das mãos; quem segura pode mandar os pontos certos em m.toca */
export const apoios = (kg, TL, ap, C) => { const L = []; if (kg <= 2 && TL < .52) L.push({ s: (ap[0] + ap[1]) / 2, rx: .040, ry: .050, k: 1 }); else if (kg > 30 || TL > 1.15) { L.push({ s: ap[0], rx: .062, ry: .13, k: 1 }, { s: ap[1], rx: .062, ry: .13, k: 1 }); } else L.push({ s: ap[0], rx: kg > 5 ? .058 : .046, ry: kg > 5 ? .095 : .065, k: 1 }); return L; };
/** pontos certos da pegada: G, cfg = como o corpo segura (corpo.js); frente = para onde o pescador olha */
export const pegada = (c, G, cfg, frente, C) => { const F = c.casca.eixo(.4).l.dot(frente) > 0 ? 1 : -1, bra = G.tipo === 'bracos' || G.tipo === 'junto', L = []; for (const s of G.ms) { const q = cfg[s], b = bra && (s === 'L' || G.tipo === 'bracos'); L.push({ s: q.s, t: q.t * PI / 180 * F, rx: b ? (s === 'R' ? .09 : .062) : .048, ry: b ? .12 : .070, k: 1 }); } if (G.coxa > 0) L.push({ s: G.coxa, rx: .085, ry: .13, k: 1.1 }); return L; };
