// Barbilhões vivos dos peixes de couro. Cada um é uma corrente de 6 nós calculada no processador; a placa de vídeo só veste o fio em volta.
// Na água boiam e varrem para trás com o nado; perto do fundo apalpam; fora da água pendem moles. Não furam a pele, o chão, o tapete nem a mão.
// A malha traz aBarb = (número 1..8, t de 0 na raiz a 1 na ponta, cos*raio, sen*raio); F.C.barb diz onde cada um nasce (medidas de js/peixeforma.js).
import { Vector3 as V3 } from './three.module.js';
const DS = 1.3 / 16; // passo entre vértebras, o mesmo de js/espinha.js (repetido aqui para um arquivo não depender do outro em círculo)
export const NB = 8, NO = 6; // barbilhões (até 8: vundu e bagre-africano têm 4 pares), nós por barbilhão
export const semBarba = () => ({ uBb: { value: Array.from({ length: NB * NO }, () => new V3()) }, uBarbR: { value: Array.from({ length: NB }, () => new V3(0, 1, 0)) }, uBv: { value: 0 } }); // uBv 0 = pose parada da malha
export const PARS_BARBA = `
#ifdef COM_BARBA
attribute vec4 aBarb;uniform vec3 uBb[48],uBarbR[8];uniform float uBv;
void barba(out vec3 p,out vec3 n){int b=int(aBarb.x-.5)*6;float f=clamp(aBarb.y,0.,.9999)*5.;int i=int(f);f-=float(i);
vec3 B=uBb[b+i],C=uBb[b+i+1],A=i>0?uBb[b+i-1]:2.*B-C,D=i<4?uBb[b+i+2]:2.*C-B;
float g=1.-f;p=(g*g*g*A+(3.*f*f*(f-2.)+4.)*B+(3.*g*g*(g-2.)+4.)*C+f*f*f*D)/6.;vec3 t=normalize(g*g*(B-A)+(1.+2.*f*g)*(C-B)+f*f*(D-C)+vec3(1e-6)); // sem quina: a curvatura corre contínua
vec3 r=uBarbR[b/6],x=normalize(r-t*dot(r,t)+vec3(1e-6)),y=cross(t,x);n=x*aBarb.z+y*aBarb.w;p+=n*uC;n=normalize(n);}
#endif`;
const cl = (a, b = 0, c = 1) => Math.min(c, Math.max(b, a)), H = 1 / 90, CD = Math.cos(.47), SD = Math.sin(.47);
/** F.C.barb -> corrente viva. X, T, La: coluna do peixe; casca: pele; chao(x,z): altura do piso */
export function criarBarbas({ barb, C, U, X, T, La, casca, chao, prop = null, op = .3 }) {
  // prop: proporção do tamanho (js/tamanho.js). A raiz acompanha a cabeça esticada; no filhote o barbilhão é mais comprido para o corpo, no velho mais curto e grosso
  if (prop) { const e = Math.pow(prop.olho, .75); barb = barb.map(b => ({ ...b, p: [b.p[0] * prop.cabeca, b.p[1] * prop.alto, b.p[2] * (1 + (prop.largo - 1) * (.6 + .4 * cl(b.p[0] / op)))], L: b.L * e })); }
  const L = barb.map((b, k) => ({ ...b, rz: b.p, seg: b.L * C / (NO - 1), p: Array.from({ length: NO }, () => new V3()), a: Array.from({ length: NO }, () => new V3()), ref: new V3(0, 1, 0), lado: Math.sign(b.p[2]) || 1, fase: k * 1.7 + 1, k })), r0 = new V3(), dir = new V3(), v = new V3(), t = new V3(), u = new V3(), l = new V3(), x = new V3(), org = new V3(), ant = new V3();
  let novo = 1, tr = 0; const O = { lista: L, obst: [], piso: null }; // obst: cápsulas {a,b,r} (dedos, braços); piso: altura do tapete, se houver
  const raiz = (b, boca) => { let [bx, by] = b.rz; const dx = Math.max(0, .11 - bx); if (b.q) { by -= dx * Math.tan(boca); bx += dx * (1 - Math.cos(boca)); } const k = cl(bx / DS); x.lerpVectors(X[0], X[1], k); return r0.copy(x).addScaledVector(u, by * C).addScaledVector(l, b.rz[2] * C); };
  const eixo = () => { t.copy(T[0]).normalize(); l.copy(La[0]).addScaledVector(t, -La[0].dot(t)).normalize(); u.crossVectors(l, t); };
  const local = (a, b, c, lado) => dir.set(0, 0, 0).addScaledVector(t, a).addScaledVector(u, b).addScaledVector(l, c * lado).normalize();
  /** s: { vel: m/s para a frente, boca: rad, calmo: 0..1 (à toa, apalpa), noColo } */
  O.atualizar = (dt, s) => {
    if (dt <= 0) novo = 1; eixo(); const n = Math.min(5, Math.max(1, Math.ceil(dt / H))), h = Math.min(dt, .06) / n || H, corre = cl(Math.abs(s.vel) / 1.3);
    for (let q = 0; q < n; q++) { tr += h;
      for (const b of L) {
        raiz(b, s.boca); const seco = r0.y > .0, piso = Math.max(O.piso ?? -99, chao(r0.x, r0.z)), rente = cl(1 - (r0.y - piso) / (b.L * C * 1.1)), toca = seco ? 0 : rente * s.calmo * (1 - corre), ba = Math.sin(tr * (1.5 + .23 * b.k) + b.fase) * .6 + Math.sin(tr * (3.7 + .31 * b.k) + b.fase * 2.3) * .4, vivo = seco ? .25 : 1 - .75 * corre;
        // para onde o músculo da raiz aponta o fio
        if (b.tipo === 0) local((.30 + .38 * ba * vivo) * (1 - corre) + corre * 1.0 - .25 * toca, (seco ? -.35 : -.16) - .55 * toca + .16 * ba * toca, .95 - .62 * corre, b.lado);
        else local((.18 + .30 * ba * vivo) * (1 - corre) + corre * .95 - .30 * toca, -.95 + .55 * corre + .6 * rente * (1 - corre), (b.tipo === 1 ? .42 : .16) - .1 * corre, b.lado);
        if (novo || r0.distanceTo(b.p[0]) > .6 + .5 * C) { b.p[0].copy(r0); for (let i = 1; i < NO; i++) { b.p[i].copy(b.p[i - 1]).addScaledVector(dir, b.seg); } for (let i = 0; i < NO; i++) b.a[i].copy(b.p[i]); }
        b.p[0].copy(r0); b.a[0].copy(r0);
        for (let i = 1; i < NO; i++) { const p = b.p[i], a = b.a[i], ar = p.y > .004, k = Math.exp(-h * (ar ? 2.6 : 11)); v.subVectors(p, a).multiplyScalar(k); const m = v.length(), mx = 9 * h; if (m > mx) v.multiplyScalar(mx / m); a.copy(p); p.add(v); p.y -= (ar ? 9.81 : .55) * h * h; if (!ar) { p.x += Math.sin(tr * 2.1 + i * .9 + b.fase) * .0016 * h * i; p.z += Math.cos(tr * 1.7 + i * 1.1 + b.fase) * .0016 * h * i; } }
        // a raiz é firme; o resto é um fio que resiste um pouco a dobrar
        const kr = 1 - Math.exp(-h * (seco ? 16 : 26)), kd = 1 - Math.exp(-h * (seco ? 1.1 : 7) * (b.tipo ? .55 : 1)) /* os do queixo são mais moles */; x.copy(b.p[0]).addScaledVector(dir, b.seg); b.p[1].lerp(x, kr); for (let i = 2; i < NO; i++) { v.subVectors(b.p[i - 1], b.p[i - 2]).normalize(); x.copy(b.p[i - 1]).addScaledVector(v, b.seg); b.p[i].lerp(x, kd * (seco ? 1.45 - .27 * i : 1.25 - .16 * i)); } /* fora da água pende pelo peso: a raiz segura, a ponta cai mole */
        for (let r = 0; r < 3; r++) {
          for (let i = 1; i < NO; i++) { v.subVectors(b.p[i], b.p[i - 1]).normalize();
            if (i > 1) { const c = v.dot(ant); if (c < CD) { x.copy(v).addScaledVector(ant, -c); if (x.lengthSq() < 1e-6) x.copy(u).addScaledVector(ant, -u.dot(ant)); v.copy(ant).multiplyScalar(CD).addScaledVector(x.normalize(), SD); } } // carne não faz cotovelo: cada gomo dobra no máximo 27 graus
            const pa = b.p[i - 1], g = Math.max(O.piso ?? -99, chao(pa.x + v.x * b.seg, pa.z + v.z * b.seg)) + b.r * C * (1 - .8 * i / (NO - 1)) + .0008, vy = cl((g - pa.y) / (b.seg * (pa.y > g ? 1.7 : 1)), -1, .9); // o piso manda por último: o fio chega nele deitando aos poucos
            if (v.y < vy) { const hz = Math.hypot(v.x, v.z), e = Math.sqrt(1 - vy * vy); if (hz > .02) { v.x *= e / hz; v.z *= e / hz; } else { x.copy(l).multiplyScalar(b.lado); const m = Math.hypot(x.x, x.z) || 1; v.x = x.x / m * e; v.z = x.z / m * e; } v.y = vy; }
            ant.copy(v); b.p[i].copy(b.p[i - 1]).addScaledVector(v, b.seg); }
          if (r !== 1) continue; for (let i = 1; i < NO; i++) { const p = b.p[i], raio = b.r * C * (1 - .8 * i / (NO - 1)) + .0008; // encosta e escorrega: pele, dedos, chão
            const d = casca.dist(p, b.sx ?? .1); if (d < raio) { const e = casca.eixo(casca.s), c = Math.cos(casca.t), z = Math.sin(casca.t); p.addScaledVector(e.u, c * (raio - d)).addScaledVector(e.l, z * (raio - d)); b.a[i].lerp(p, .35); } b.sx = casca.s > .55 ? .1 : casca.s;
            for (const o of O.obst) { v.subVectors(o.b, o.a); const m = v.lengthSq() || 1e-9, w = cl(x.subVectors(p, o.a).dot(v) / m); x.copy(o.a).addScaledVector(v, w); v.subVectors(p, x); const dd = v.length() || 1e-6, f = o.r + raio - dd; if (f > 0) { p.addScaledVector(v, f / dd); b.a[i].lerp(p, .4); } }
            const g = Math.max(O.piso ?? -99, chao(p.x, p.z)) + raio; if (p.y < g) { p.y = g; b.a[i].lerp(p, .30); } } }
      } novo = 0; eixo(); }
    // entrega: posições relativas ao grupo do peixe e o rumo do lado escuro do fio, sem torcer
    const V = U.uBb.value; for (const b of L) { for (let i = 0; i < NO; i++) V[b.k * NO + i].subVectors(b.p[i], s.org); v.subVectors(b.p[2], b.p[0]).normalize(); x.copy(u).addScaledVector(t, .3); x.addScaledVector(v, -x.dot(v)); if (x.lengthSq() > .02) b.ref.lerp(x.normalize(), .25); b.ref.addScaledVector(v, -b.ref.dot(v)).normalize(); U.uBarbR.value[b.k].copy(b.ref); } U.uBv.value = 1; O.obst.length = 0;
  };
  return O;
}
