/* Carne e osso, segunda versão. Entra no lugar de musculo.js: mesmas chamadas (carne, sombraCarne) e os mesmos dados aCor e aMus.
   Além do giro em volta do centro da junta e da torção espalhada, agora:
     - dobra com CONTATO: na dobra de cotovelo, joelho, quadril e axila a carne de um lado encosta na do outro, achata e escapa para os lados; não atravessa nem some
     - ponta de osso, bíceps, antebraço, coxa, panturrilha e nádega mudam de volume com a pose e com a força
     - escápula corre nas costas quando o braço sobe, peitoral enche na frente e estica com o braço alto, barriga cede ao sentar ou curvar, costela enche no ar
     - quem senta ou ajoelha achata no apoio (assento, chão)
   const C = carne(ps); C.prepara(g, manga); C.liga(material); C.atualiza(); C.forca(L, R)
     C.ar = -1..1 (fôlego)   C.assento = altura do assento no corpo, ou null   C.chao = altura do chão no corpo, ou null (só ajoelhado)
     C.pele(g, X, N)  a mesma conta feita sem placa de vídeo, para medir */
import * as THREE from './three.module.js';
import { clamp } from './glob.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, sino = (x, c, l) => Math.exp(-(((x - c) / l) ** 2));
let atual = null; // quem está vestido: a sombra usa a mesma conta
export function sombraCarne(m) { const a = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { a && a.call(m, s, r); atual && atual.sombreador(s); }; m.customProgramCacheKey = () => k + 'Carne2' + (atual ? 1 : 0); m.needsUpdate = true; return m; }
export function carne(ps) {
  const E = ps.medida ? ps.medida.s : 1, n = ps.q.length, J = k => ps.J[ps.i[k]], f = v => (+v).toFixed(5), vec = v => `vec3(${f(v.x)},${f(v.y)},${f(v.z)})`, ND = 8, FE = .28 /* metros que cabem numa correção */, v4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w);
  /* uDc: centro da dobra (xyz) e folga (w); uDn: lado do pai (xyz) e quanto vale (w); uDe: eixo da dobradiça (xyz), uDm: para onde a dobra abre */
  const U = { uQ: { value: Array.from({ length: n }, () => v4(0, 0, 0, 1)) }, uTor: { value: v4() }, uMuL: { value: v4() }, uMuR: { value: v4() }, uPeL: { value: v4() }, uPeR: { value: v4() }, uTr: { value: [v4(), v4()] }, uEs: { value: [new V3(), new V3()] }, uSobe: { value: new THREE.Vector2() }, uCed: { value: new THREE.Vector2() }, uAp: { value: v4(-9, 0, -9, 0) },
    uFo: { value: Array.from({ length: ND }, () => v4()) }, uDc: { value: Array.from({ length: ND }, () => v4()) }, uDn: { value: Array.from({ length: ND }, () => v4()) }, uDe: { value: Array.from({ length: ND }, () => v4()) }, uDm: { value: Array.from({ length: ND }, () => v4()) } };
  const prof = ps.pai.map((_, i) => { let k = 0; while (i >= 0) { i = ps.pai[i]; k++; } return k; });
  const pivo = (a, b, o) => ps.pai[b] === a ? o.copy(ps.J[b]) : ps.pai[a] === b ? o.copy(ps.J[a]) : prof[a] === prof[b] ? o.copy(ps.J[a]).add(ps.J[b]).multiplyScalar(.5) : o.copy(ps.J[prof[a] > prof[b] ? a : b]);
  const lado = {}; for (const s of 'LR') { const d = ps.dir['braco' + s], e = ps.polo['cot' + s].clone(); e.addScaledVector(d, -e.dot(d)).normalize(); lado[s] = e; } // lado de fora da dobra do cotovelo, em repouso
  /* a que dobra cada osso pertence, e de que lado: +1 = pai, -1 = filho */
  const TR = ['quadril', 'lombar', 'torax', 'peito', 'clavL', 'clavR'], DOB = []; for (const s of 'LR') DOB.push({ n: 'ante' + s, s, pai: ['braco' + s], fil: ['ante' + s, 'mao' + s], r: .30, t: 'cot' }); for (const s of 'LR') DOB.push({ n: 'perna' + s, s, pai: ['coxa' + s], fil: ['perna' + s, 'pe' + s], r: .34, t: 'joe' }); for (const s of 'LR') DOB.push({ n: 'coxa' + s, s, pai: ['quadril', 'lombar', 'torax'], fil: ['coxa' + s], r: .32, t: 'qua' }); for (const s of 'LR') DOB.push({ n: 'braco' + s, s, pai: ['torax', 'peito', 'lombar', 'clav' + s], fil: ['braco' + s], r: .46, t: 'axi' });
  const LADO = DOB.map(d => { const m = new Float32Array(n); for (const k of d.pai) m[ps.i[k]] = 1; for (const k of d.fil) m[ps.i[k]] = -1; return m; });
  /* porte: volume do corpo por cima da mesma malha, em metros. Cada número é uma medida que dá para mudar por pessoa em ps.porte (0 = como era; 1 = como está; antes de vestir). Os ossos não mudam, então as pegadas continuam valendo */
  const PO = { ombro: 1, trapezio: 1, peito: 1, costas: 1, cintura: 1, braco: 1, antebraco: 1, pescoco: 1, cede: 1, ...(ps.porte || {}) }, rr = new V3(), porte = (o, s) => { const k = s === 'L' ? 1 : -1, x = Math.abs(o.x) / E, y = o.y / E, z = o.z / E, tr = ss(.34, .23, x); let dx = 0, dy = 0, dz = 0;
      if (tr > 0) { dx += PO.costas * .014 * sino(y, 1.31, .085) * ss(.05, .17, x) * tr; dz -= PO.costas * .007 * sino(y, 1.33, .085) * sino(x, .10, .06) * ss(.0, -.07, z); // costas em V
        dz += PO.peito * .013 * sino(y, 1.352, .058) * sino(x, .090, .062) * ss(.0, .09, z); // peito cheio
        const ci = sino(y, 1.115, .080); dz -= PO.cintura * .022 * ci * ss(.0, .10, z) * tr; dz += PO.cintura * .009 * ci * ss(.0, -.07, z) * sino(x, 0, .10); dx -= PO.cintura * .014 * ci * ss(.05, .16, x) * tr; // cintura
        dy += PO.trapezio * .017 * sino(x, .105, .048) * sino(z, -.020, .060) * ss(1.41, 1.47, y); // trapézio
        const r = Math.hypot(o.x / E, z - .015); if (r < .13) { const a = PO.pescoco * .006 * sino(y, 1.515, .038) * ss(.13, .09, r) / Math.max(r, .02); dx += x * a; dz += (z - .015) * a; } }
      let q = 0; if (x > .15) { const u = rr.copy(o).sub(J('braco' + s)).dot(ps.dir['braco' + s]) / E; rr.addScaledVector(ps.dir['braco' + s], -u * E); const l = rr.length() / E; if (l > .005) { rr.divideScalar(l * E); const fora = ss(-.35, .55, rr.x * k * .72 + rr.y * .62), lo = ss(.15, .20, x); q = lo * ss(.005, .03, l) * (PO.ombro * .014 * sino(u, .050, .062) * fora + PO.braco * .008 * sino(u, .165, .070)); dx += rr.x * k * q; dy += rr.y * q; dz += rr.z * q; }
        const u2 = rr.copy(o).sub(J('ante' + s)).dot(ps.dir['ante' + s]) / E; if (u2 > -.08 && u2 < .3 && x > .33) { rr.addScaledVector(ps.dir['ante' + s], -u2 * E); const l2 = rr.length() / E; if (l2 > .005) { rr.divideScalar(l2 * E); q = PO.antebraco * .007 * sino(u2, .085, .065) * ss(.005, .02, l2); dx += rr.x * k * q; dy += rr.y * q; dz += rr.z * q; } } }
      o.x += dx * k * E; o.y += dy * E; o.z += dz * E; return o; };
  /* ombro redondo: a malha tinha a frente do ombro 13 cm adiante da junta e o topo chato, e com o braço abaixado virava uma quina. Aqui a frente recolhe, o topo arredonda e a linha do pescoço ao braço fica contínua. Muda a própria malha, uma vez, em qualquer peça de roupa */
  const feito = new WeakMap(), arredonda = g => { if (!g || g.userData.pronta || !g.attributes.position || feito.has(g.attributes.position)) return; /* pronta: a malha já vem no talhe certo de fábrica */ const P = g.attributes.position, NO = g.attributes.normal; feito.set(P, 1); const p = new V3(), o = new V3(), h = new V3(), nn = new V3(), e = 5e-4 * E, X = [new V3(), new V3(), new V3()]; let mudou = 0;
    const mapa = (p, s, o) => { const j = J('braco' + s), d = ps.dir['braco' + s], k = s === 'L' ? 1 : -1, x = (p.x - j.x) * k / E, y = (p.y - j.y) / E, z = (p.z - j.z) / E, u = x * d.x * k + y * d.y + z * d.z; o.copy(p); const w = ss(-.110, -.015, x) * ss(-.17, -.06, y) * ss(.22, .09, u) * ss(.16, .09, y); if (w > 0 && z > .025) { const q = z - .025; o.z -= E * w * .52 * q * q / (q + .012); }
      const c = ss(-.03, .02, y) * sino(x, -.030, .05) * sino(z, .005, .06); o.y += E * .007 * c; return porte(o, s); };
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const s = p.x > 0 ? 'L' : 'R'; if (p.y < .90 * E || p.y > 1.64 * E || Math.abs(p.x) > .75 * E) continue; mapa(p, s, o); if (o.distanceToSquared(p) < 1e-10) continue; mudou = 1;
      if (NO) { X.forEach((v, c) => { h.copy(p); h.setComponent(c, h.getComponent(c) + e); mapa(h, s, v).sub(o).divideScalar(e); }); nn.fromBufferAttribute(NO, i); const a = nn.x, b = nn.y, c = nn.z; nn.set(0, 0, 0).addScaledVector(h.crossVectors(X[1], X[2]), a).addScaledVector(h.crossVectors(X[2], X[0]), b).addScaledVector(h.crossVectors(X[0], X[1]), c).normalize(); NO.setXYZ(i, nn.x, nn.y, nn.z); } P.setXYZ(i, o.x, o.y, o.z); }
    if (mudou) { P.needsUpdate = true; if (NO) NO.needsUpdate = true; } };
  const prepara = (g, manga) => { arredonda(g); if (!g || g.getAttribute('aDob')) return; const P = g.attributes.position, NO = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, N = P.count, cor = new Float32Array(N * 4), mu = new Uint8Array(N * 4), m2 = new Uint8Array(N * 4), db = new Uint8Array(N * 4), c = new V3(), t = new V3(), v = new V3(), nn = new V3();
    for (let i = 0; i < N; i++) { c.set(0, 0, 0); let S = 0, m = 0, mw = -1; for (let a = 0; a < 4; a++) { const wa = SW.getComponent(i, a), ia = SI.getComponent(i, a); if (wa > mw) { mw = wa; m = ia; } for (let b = a + 1; b < 4; b++) { const ib = SI.getComponent(i, b), w = wa * SW.getComponent(i, b); if (w < 1e-6 || ia === ib) continue; c.addScaledVector(pivo(ia, ib, t), w); S += w; } } if (S > 1e-5) c.divideScalar(S); else c.copy(ps.J[m]);
      v.fromBufferAttribute(P, i); nn.fromBufferAttribute(NO, i); const s = v.x > 0 ? 'L' : 'R', k = v.x > 0 ? 1 : -1, x = Math.abs(v.x) / E, y = (ps.desce ? ps.desce(v.y) : v.y) / E /* altura no molde de antes: as faixas de músculo foram medidas nele */, z = v.z / E, o = [0, 0, 0, 0], o2 = [0, 0, 0, 0]; let so = 0;
      if (x > .19 && y > .9) { const lb = ps['lb' + s], la = ps['la' + s], q = t.copy(v).sub(J('braco' + s)), u = q.dot(ps.dir['braco' + s]) / lb; q.addScaledVector(ps.dir['braco' + s], -u * lb); const r = Math.max(q.length(), 1e-4), fr = -q.dot(lado[s]) / r; // fr 1 = frente do braço (bíceps), -1 = atrás
        o[0] = sino(u, .56, .22) * (.32 + .68 * ss(-.35, .8, fr)); o[3] = sino(u, .10, .22) * ss(-.02, .06, q.y + .03);
        const q2 = t.copy(v).sub(J('ante' + s)), u2 = q2.dot(ps.dir['ante' + s]) / la, l2 = q2.length(); o[2] = sino(l2, 0, .040) * ss(.35, .9, q2.dot(lado[s]) / Math.max(l2, 1e-4)); o[1] = u2 > -.1 ? sino(u2, .27, .20) : 0; if (manga && manga(i)) so = ss(.45, .97, u2); }
      else if (y < .97 && x < .34) { const lc = ps['lc' + s], lp = ps['lp' + s], q = t.copy(v).sub(J('coxa' + s)), u = q.dot(ps.dir['coxa' + s]) / lc; q.addScaledVector(ps.dir['coxa' + s], -u * lc); const r = Math.max(q.length(), 1e-4), fr = q.z / r; o[0] = sino(u, .52, .26) * ss(-.3, .7, fr) * ss(.0, .05, x); // coxa da frente
        const q2 = t.copy(v).sub(J('perna' + s)), l2 = q2.length(), u2 = q2.dot(ps.dir['perna' + s]) / lp; o[2] = sino(l2, 0, .085) * ss(.2, .8, q2.z / Math.max(l2, 1e-4)); q2.addScaledVector(ps.dir['perna' + s], -u2 * lp); o[1] = u2 > 0 ? sino(u2, .28, .17) * ss(-.1, .8, -q2.z / Math.max(q2.length(), 1e-4)) : 0; // panturrilha
        o[3] = sino(y, .87, .085) * ss(.02, .07, x) * ss(.0, .7, -nn.z); }
      if (y > .8 && x < .27) { o2[0] = sino(y, 1.335, .075) * sino(x, .095, .062) * ss(.15, .75, nn.z); // peitoral
        o2[1] = sino(y, 1.335, .105) * sino(x, .105, .070) * ss(.1, .7, -nn.z); // escápula
        o2[2] = sino(y, 1.055, .085) * (.30 + .70 * ss(-.35, .75, nn.z)) * (1 - ss(.21, .26, x)); // barriga
        o2[3] = sino(y, 1.255, .13) * (.35 + .65 * ss(-.5, .6, nn.z)) * (1 - ss(.17, .24, x)); } // costela
      // dobra que manda neste ponto: a junta mais perto entre as que ele conhece
      let bi = 0, bl = 0, bd = 9; for (let j = 0; j < ND; j++) { const D = DOB[j]; if ((D.s === 'L') !== (v.x >= 0)) continue; let l = 0; for (let a = 0; a < 4; a++) l += SW.getComponent(i, a) * LADO[j][SI.getComponent(i, a)]; let di = v.distanceTo(J(D.n)) / D.r; if (D.t === 'axi' && x > .19 && y > .9) { const lb = ps['lb' + D.s], u = t.copy(v).sub(J(D.n)).dot(ps.dir['braco' + D.s]); di *= 1 + 1.5 * ss(.2, .5, u / lb) * ss(.095, .068, t.addScaledVector(ps.dir['braco' + D.s], -u).length() / E); } /* do meio do braço para baixo quem manda é o cotovelo */ if (di < bd) { bd = di; bi = j; bl = l; } } const pe = 1 - ss(.72, 1, bd);
      db[i * 4] = bi; db[i * 4 + 1] = Math.round(127.5 + 127.5 * clamp(bl * pe, -1, 1)); let wc = 0, wq = 0; for (let a = 0; a < 4; a++) { const w = SW.getComponent(i, a), nm = ps.b[SI.getComponent(i, a)].name; if (/^(coxa|quadril|lombar)/.test(nm)) wq += w; if (/^(perna|coxa)/.test(nm)) wc += w; } db[i * 4 + 2] = Math.round(255 * wq); db[i * 4 + 3] = Math.round(255 * wc);
      cor.set([c.x, c.y, c.z, so], i * 4); for (let q = 0; q < 4; q++) { mu[i * 4 + q] = Math.round(clamp(o[q]) * 255); m2[i * 4 + q] = Math.round(clamp(o2[q]) * 255); } }
    g.setAttribute('aCor', new THREE.BufferAttribute(cor, 4)); g.setAttribute('aMus', new THREE.BufferAttribute(mu, 4, true)); g.setAttribute('aMu2', new THREE.BufferAttribute(m2, 4, true)); g.setAttribute('aDob', new THREE.BufferAttribute(db, 4, true)); };
  /* ---------- a mesma conta na placa de vídeo ---------- */
  const I = k => ps.i[k], ramo = (nm, com, uni, fim) => `if(i==${I(nm)}){e=${vec(ps.dir[nm])};a=uTor.${uni}*(clamp(dot(p-${vec(J(nm))},e)/${f(com)},0.,1.)-${fim});}`, par = `
attribute vec4 aCor,aMus,aMu2,aDob;
#ifdef COM_FORMA
attribute vec4 aF0,aF1,aF2,aF3;uniform vec4 uFo[${ND}]; // xyz = quanto o ponto anda; w = quanto a normal inclina (dois números de 8 bits)
vec4 pesoF(){int i=int(aDob.x*255.+.5);if(i<2){vec4 w=uFo[i];if(w.y<=0.)w.x=max(w.x,.301);return w;}return i<6?uFo[i]:mix(uFo[7],uFo[6],smoothstep(-.10,.10,position.x));} // no meio do peito os dois ombros mandam juntos
vec2 inclina(float w){float c=floor(w*32767.+.5),b=mod(c,256.);return vec2((c-b)/256.,b-128.)/63.5;}
#endif
uniform vec4 uQ[${n}],uTor,uMuL,uMuR,uPeL,uPeR,uTr[2],uAp,uDc[${ND}],uDn[${ND}],uDe[${ND}],uDm[${ND}];uniform vec3 uEs[2];uniform vec2 uSobe,uCed;vec4 gQ;
vec4 qmu(vec4 a,vec4 b){return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}
vec3 qro(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec4 osso(float fi,vec3 p){int i=int(fi+.5);vec4 q=uQ[i];float a=0.;vec3 e=vec3(0.);
${ramo('anteL', ps.laL, 'x', '0.')}else ${ramo('anteR', ps.laR, 'y', '0.')}else ${ramo('bracoL', ps.lbL, 'z', '1.')}else ${ramo('bracoR', ps.lbR, 'w', '1.')}
return a==0.?q:qmu(q,vec4(e*sin(a*.5),cos(a*.5)));}
vec3 cede(vec3 p){float k=p.x>0.?uCed.x:uCed.y,x=abs(p.x);if(k<.0001)return vec3(0.);float w=smoothstep(${f(.095 * E)},${f(.185 * E)},x)*smoothstep(${f(1.24 * E)},${f(1.43 * E)},p.y)*(1.-smoothstep(${f(.22 * E)},${f(.36 * E)},x));return vec3(-.35*sign(p.x),-1.,0.)*(k*w);}
vec3 musculo(vec3 p,vec3 n){bool l=p.x>0.;bool b=p.y<${f(.97 * E)}&&abs(p.x)<${f(.34 * E)};vec4 m=b?(l?uPeL:uPeR):(l?uMuL:uMuR);return n*(dot(aMus,m)+dot(aMu2,l?uTr[0]:uTr[1]))+(l?uEs[0]:uEs[1])*aMu2.y-(l?${vec(ps.dir.anteL)}*uSobe.x:${vec(ps.dir.anteR)}*uSobe.y)*aCor.w;}
float macio(float d,float r){float a=clamp(d+r,0.,2.*r);return d>r?d:a*a/(4.*r);}
vec3 encosta(vec3 x){int i=int(aDob.x*255.+.5);vec4 N=uDn[i];float l=aDob.y*2.-1.;if(N.w>.001&&abs(l)>.02){vec3 v=x-uDc[i].xyz;float g=sign(l),d=dot(v,N.xyz)*g,q=(macio(d,uDc[i].w)-d)*smoothstep(.05,.6,abs(l))*N.w*smoothstep(-.02,.03,dot(v,uDm[i].xyz));x+=N.xyz*g*q+uDe[i].xyz*(q*uDe[i].w*clamp(dot(v,uDe[i].xyz)*25.,-1.,1.))+uDm[i].xyz*(q*uDm[i].w);}
float h=x.y-uAp.x,q=(macio(h,.018)-h)*uAp.y*aDob.z;x.y+=q;x.x+=q*.22*sign(x.x);h=x.y-uAp.z;q=(macio(h,.008)-h)*uAp.w*aDob.w;x.y+=q;return x;}`;
  const sombreador = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + par)
    .replace('#include <skinbase_vertex>', `#include <skinbase_vertex>
#ifdef USE_SKINNING
{vec4 a=osso(skinIndex.x,position),b=osso(skinIndex.y,position);gQ=a*skinWeight.x+b*skinWeight.y;if(skinWeight.z>0.){b=osso(skinIndex.z,position);gQ+=b*skinWeight.z;b=osso(skinIndex.w,position);gQ+=b*skinWeight.w;}gQ=normalize(gQ);}
#endif`)
    .replace('#include <skinnormal_vertex>', `#ifdef USE_SKINNING
#ifdef COM_FORMA
{vec4 w=pesoF();vec2 d=inclina(aF0.w)*w.x+inclina(aF1.w)*w.y+inclina(aF2.w)*w.z+inclina(aF3.w)*w.w;vec3 n=normalize(objectNormal);float a=-1./(1.+max(n.y,-.98)),b=n.x*n.z*a;objectNormal=normalize(n+d.x*vec3(b,-n.z,1.+n.z*n.z*a)+d.y*vec3(1.+n.x*n.x*a,-n.x,b));}
#endif
objectNormal=qro(gQ,objectNormal);
#endif`)
    .replace('#include <skinning_vertex>', `#ifdef USE_SKINNING
{transformed+=musculo(position,normalize(vec3(normal)))+cede(position);
#ifdef COM_FORMA
{vec4 w=pesoF()*${f(FE)};transformed+=aF0.xyz*w.x+aF1.xyz*w.y+aF2.xyz*w.z+aF3.xyz*w.w;}
#endif
vec4 c=bindMatrix*vec4(aCor.xyz,1.);vec4 k=boneMatX*c*skinWeight.x+boneMatY*c*skinWeight.y+boneMatZ*c*skinWeight.z+boneMatW*c*skinWeight.w;k/=dot(skinWeight,vec4(1.));transformed=encosta((bindMatrixInverse*vec4(k.xyz,1.)).xyz+qro(gQ,transformed-aCor.xyz));}
#endif`); };
  /* ---------- por quadro ---------- */
  const q = new Q4(), a = new V3(), b = new V3(), c = new V3(), d = new V3(), ant = [0, 0, 0, 0], carga = { L: 0, R: 0 }, tor = (k, pai, fil, e, mx) => { q.copy(ps.q[pai]).invert().multiply(ps.q[fil]); let w = 2 * Math.atan2(q.x * e.x + q.y * e.y + q.z * e.z, q.w); w -= 2 * PI * Math.round((w - ant[k]) / (2 * PI)); if (Math.abs(w) > PI * 1.08) w -= 2 * PI * Math.sign(w); return ant[k] += clamp(clamp(w, -mx, mx) - ant[k], -.45, .45); }; // torção em volta do osso, seguindo o quadro anterior
  const junta = (p, fi) => { a.copy(ps.dir[p]).applyQuaternion(ps.o(p)); b.copy(ps.dir[fi]).applyQuaternion(ps.o(fi)); return Math.acos(clamp(a.dot(b), -1, 1)); };
  const liga = m => { const fu = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { fu.call(m, s, r); sombreador(s); if (/pelePeito/.test(k)) s.vertexShader = s.vertexShader.replace('+cede(position);', '+cede(position)-normalize(vec3(normal))*(.6*(position.x>0.?uCed.x:uCed.y)*smoothstep(.055,.085,abs(position.x))*smoothstep(1.30,1.40,position.y));'); /* a pele embaixo da camisa recolhe junto, sem furar o pano */ }; m.customProgramCacheKey = () => k + 'Carne2' + (m.defines && 'COM_FORMA' in m.defines ? 'F' : ''); m.needsUpdate = true; };
  const todas = () => { for (const o of ps.corpo.children) if (o.isSkinnedMesh && o.geometry !== o.userData.gC) { prepara(o.geometry); o.userData.gC = o.geometry; } }; // toda malha presa neste esqueleto ganha os dados, também a que chegar depois
  /* eixo da dobradiça de cada junta em repouso */
  const EIXO = DOB.map(D => { if (D.t === 'cot') return new V3().crossVectors(ps.dir['braco' + D.s], lado[D.s]).normalize(); return new V3(1, 0, 0); });
  // a = da junta para o lado do pai; b = da junta para o lado do filho. O plano do meio separa os dois
  const plano = (i, folga, vale, solta, abre) => { const N = U.uDn.value[i], C = U.uDc.value[i], M = U.uDm.value[i], X = U.uDe.value[i], D = DOB[i]; c.copy(a).sub(b); const l = c.length(); if (l < .05) vale = 0; c.divideScalar(Math.max(l, 1e-3)); N.set(c.x, c.y, c.z, vale); const p = ps.p[ps.i[D.n]]; C.set(p.x, p.y, p.z, folga); d.copy(a).add(b); if (d.lengthSq() < 1e-4) { M.set(0, 0, 0, 0); } else { d.normalize(); M.set(d.x, d.y, d.z, abre); } d.crossVectors(c, d).normalize(); X.set(d.x, d.y, d.z, solta); };
  // sinal de cada giro combinado uma vez por osso, medido onde ele emenda no de cima (já com a torção espalhada). Decidido ponto a ponto, vizinhos discordavam perto de meia volta e a camisa rasgava nas costas
  let pai = null; const sA = new Q4(), sB = new Q4(), sT = new Q4(), sinais = () => { pai ||= ps.b.map(b => ps.b.indexOf(b.parent)); const Q = U.uQ.value, T = U.uTor.value; for (let i = 0; i < n; i++) { const v = Q[i], k = pai[i], nm = ps.b[i].name; v.copy(ps.q[i]); if (k < 0) continue; const pn = ps.b[k].name, s = nm.slice(-1); sA.copy(v); sB.copy(Q[k]);
    if (nm === 'braco' + s) sA.multiply(sT.setFromAxisAngle(ps.dir[nm], -T[s === 'L' ? 'z' : 'w'])); if (pn === 'ante' + s) sB.multiply(sT.setFromAxisAngle(ps.dir[pn], T[s === 'L' ? 'x' : 'y'])); if (sA.x * sB.x + sA.y * sB.y + sA.z * sB.z + sA.w * sB.w < 0) v.set(-v.x, -v.y, -v.z, -v.w); } };
  const C = { U, prepara, sombreador, liga, ar: 0, assento: null, chao: null, curva: 0, abdu: { L: 0, R: 0 }, cede: { L: 0, R: 0 }, forca: (l, r) => { carga.L = clamp(l); carga.R = clamp(r); }, atualiza() { todas(); formas(); U.uTor.value.set(tor(0, I('anteL'), I('maoL'), ps.dir.anteL, 2.0), tor(1, I('anteR'), I('maoR'), ps.dir.anteR, 2.0), tor(2, I('clavL'), I('bracoL'), ps.dir.bracoL, 1.8), tor(3, I('clavR'), I('bracoR'), ps.dir.bracoR, 1.8)); sinais();
    // tronco dobrado para a frente: soma das curvas da coluna, mais a coxa que sobe contra ele
    q.copy(ps.o('quadril')).invert().multiply(ps.o('peito')); const cur = C.curva = 2 * Math.atan2(q.x, q.w); q.copy(ps.o('torax')).invert(); let sen = 0;
    for (const s of 'LR') { const k = s === 'L' ? 1 : -1, iL = s === 'L' ? 0 : 1, F = carga[s];
      const j1 = junta('braco' + s, 'ante' + s), d1 = clamp(j1 / 2.3), alto = clamp((a.y + .75) / 1.4); a.negate(); plano(iL, .014, ss(.5, 1.3, j1), .30, .12);
      const e = c.copy(ps.dir['braco' + s]).applyQuaternion(ps.o('braco' + s)).applyQuaternion(q), sobe = clamp((e.y + .72) / 1.5), fren = clamp(e.z), cruza = clamp(-e.x * k + .25), eg = C.abdu[s] = sobe; // braço visto do tórax
      (s === 'L' ? U.uMuL : U.uMuR).value.set(.0105 * d1 * d1 + .0075 * F * (.4 + .6 * d1), .0066 * F + .0042 * d1, .0115 * ss(.5, 1.9, j1), .0085 * alto + .004 * F); U.uSobe.value[s === 'L' ? 'x' : 'y'] = .020 * ss(.3, 1.9, j1);
      /* tronco deitado de lado: o ombro de cima cede e o trapézio achata, senão vira corcova. Em pé vale zero; com o braço erguido também */
      d.set(k, 0, 0).applyQuaternion(ps.o('peito')); C.cede[s] = PO.cede * E * .045 * ss(.22, .62, d.y) * ss(.62, .30, sobe); U.uCed.value[s === 'L' ? 'x' : 'y'] = C.cede[s];
      U.uEs.value[iL].set(k * (.020 * sobe + .012 * fren), .026 * sobe, 0);
      a.copy(b.set(k * -.42, -.90, 0)).applyQuaternion(ps.o('torax')).normalize(); b.copy(ps.dir['braco' + s]).applyQuaternion(ps.o('braco' + s)); plano(6 + iL, .012, 0, 0, 0);
      const j2 = junta('coxa' + s, 'perna' + s); a.negate(); plano(2 + iL, .006, ss(.7, 1.6, j2), .55, .12);
      b.copy(ps.dir['coxa' + s]).applyQuaternion(ps.o('coxa' + s)); a.set(0, 1, 0).applyQuaternion(ps.o('lombar')); const j3 = Math.acos(clamp(-a.dot(b), -1, 1)); sen = Math.max(sen, j3); plano(4 + iL, .022, .75 * ss(1.1, 1.9, j3), .15, .10);
      (s === 'L' ? U.uPeL : U.uPeR).value.set(.0050 * ss(.25, 1.3, j2), .0040 * ss(.3, 1.6, j2), .0060 * ss(.5, 1.8, j2), .0060 * ss(1.6, .3, j3));
      U.uTr.value[iL].set(.0070 * fren * (1 - sobe) + .0080 * cruza * .5 + .004 * F - .0050 * sobe, .0050 * sobe + .0030 * fren + .003 * F, 0, 0); }
    const ba = .013 * ss(.25, 1.1, cur) + .006 * ss(.8, 1.7, sen); for (const T of U.uTr.value) { T.z = ba - .0022 * C.ar; T.w = .0042 * C.ar; }
    U.uAp.value.set(C.assento ?? -9, C.assento == null ? 0 : 1, C.chao ?? -9, C.chao == null ? 0 : 1); } };
  /* ---------- quanto vale cada forma de exemplo nesta pose ---------- */
  const EX = { L: [], R: [] }, FI = {}; for (const s of 'LR') { const k = s === 'L' ? 1 : -1; EX[s] = [ps.dir['braco' + s].clone(), new V3(.18 * k, -.98, .02), new V3(k, 0, 0), new V3(.30 * k, .95, .10), new V3(.15 * k, -.05, 1)].map(v => v.normalize()); const fi = (a, b) => Math.exp(-((Math.acos(clamp(a.dot(b), -1, 1)) / 1.05) ** 2)), M = EX[s].map((a, i) => [...EX[s].map(b => fi(a, b)), ...EX[s].map((_, j) => +(i === j))]), m = 5; for (let i = 0; i < m; i++) { const p = M[i][i]; for (let j = 0; j < 2 * m; j++) M[i][j] /= p; for (let r = 0; r < m; r++) if (r !== i) { const f = M[r][i]; for (let j = 0; j < 2 * m; j++) M[r][j] -= f * M[i][j]; } } FI[s] = { fi, inv: M.map(r => r.slice(m)) }; }
  const duas = (T, x) => T.set(x < 1 ? x : Math.max(0, 2 - x), clamp(x - 1, 0, 1.12), 0, 0), formas = () => { q.copy(ps.o('torax')).invert(); for (const s of 'LR') { const iL = s === 'L' ? 0 : 1, F = U.uFo.value;
      a.copy(ps.dir['braco' + s]).applyQuaternion(ps.o('braco' + s)).applyQuaternion(q); const r = EX[s].map(e => FI[s].fi(e, a)), w = [1, 2, 3, 4].map(i => { let v = 0; for (let j = 0; j < 5; j++) v += FI[s].inv[i][j] * r[j]; return clamp(v, -.1, 1.08); }); F[6 + iL].set(w[0], w[1], w[2], w[3]);
      duas(F[iL], junta('braco' + s, 'ante' + s) / 1.2); duas(F[2 + iL], junta('coxa' + s, 'perna' + s) / 1.2); b.copy(ps.dir['coxa' + s]).applyQuaternion(ps.o('coxa' + s)); a.set(0, -1, 0).applyQuaternion(ps.o('quadril')); d.set(0, 0, 1).applyQuaternion(ps.o('quadril')); duas(F[4 + iL], Math.atan2(Math.max(0, b.dot(d)), a.dot(b)) / .9);
      if (C.op.cruz) { /* roupa do corpo5: cada dobra tambem sente a junta vizinha (manga com o braco erguido, coxa com o joelho) */ const e = F[iL], j = F[2 + iL], h = F[4 + iL]; e.z = clamp(w[1] + w[2], 0, 1.1); e.w = clamp(w[3], 0, 1.1); j.z = h.x; j.w = h.y; h.set(0, 0, 0, 0); /* a forma simulada do quadril rasgava o pano da virilha em pontas com a coxa erguida: ali vale só a dobra comum; j.z e j.w já guardaram o ângulo para o joelho */ F[6 + iL].x = junta('braco' + s, 'ante' + s) / 1.2; } } };
  /* ---------- a mesma conta sem placa de vídeo ---------- */
  const macio = (x, r) => x > r ? x : clamp(x + r, 0, 2 * r) ** 2 / (4 * r), pw = new V3(), nw = new V3(), cw = new V3(), Qa = new Q4(), Qb = new Q4(), gQ = new Q4(), e4 = new V3(), w5 = v4(), OS = { [I('anteL')]: ['anteL', 'x', 0, 'laL'], [I('anteR')]: ['anteR', 'y', 0, 'laR'], [I('bracoL')]: ['bracoL', 'z', 1, 'lbL'], [I('bracoR')]: ['bracoR', 'w', 1, 'lbR'] };
  const osso = (i, p, o) => { o.copy(U.uQ.value[i]); const r = OS[i]; if (!r) return o; const e = ps.dir[r[0]], al = U.uTor.value[r[1]] * (clamp(e4.copy(p).sub(J(r[0])).dot(e) / ps[r[3]]) - r[2]); return o.multiply(q.setFromAxisAngle(e, al)); }, sm = (l, h, x) => ss(l, h, x);
  C.op = { musculo: 1, contato: 1, forma: 1, cruz: 0 };
  C.pele = (g, X, Nn, GQ) => { prepara(g); const A = g.attributes, P = A.position, NO = A.normal, SI = A.skinIndex, SW = A.skinWeight, aC = A.aCor, aM = A.aMus, a2 = A.aMu2, aD = A.aDob, N = P.count; X ||= new Float32Array(N * 3); Nn ||= new Float32Array(N * 3); const dot4 = (T, i, u) => T.getX(i) * u.x + T.getY(i) * u.y + T.getZ(i) * u.z + T.getW(i) * u.w;
    for (let i = 0; i < N; i++) { pw.fromBufferAttribute(P, i); nw.fromBufferAttribute(NO, i).normalize(); const l = pw.x > 0, k = l ? 0 : 1, pe = pw.y < .97 * E && Math.abs(pw.x) < .34 * E; gQ.set(0, 0, 0, 0); cw.set(0, 0, 0); let Qr = null, S = 0; const cx = aC.getX(i), cy = aC.getY(i), cz = aC.getZ(i);
      for (let j = 0; j < 4; j++) { const w = SW.getComponent(i, j); if (!w) continue; const o = SI.getComponent(i, j); osso(o, pw, Qb); if (!Qr) Qr = Qa.copy(Qb); const sg = w; gQ.x += Qb.x * sg; gQ.y += Qb.y * sg; gQ.z += Qb.z * sg; gQ.w += Qb.w * sg; e4.set(cx, cy, cz).sub(ps.J[o]).applyQuaternion(ps.q[o]).add(ps.p[o]); cw.addScaledVector(e4, w); S += w; } gQ.normalize(); if (GQ) gQ.toArray(GQ, i * 4); cw.divideScalar(S);
      { const kc = l ? U.uCed.value.x : U.uCed.value.y; if (kc > 1e-4) { const ax = Math.abs(pw.x) / E, wc = kc * ss(.095, .185, ax) * ss(1.24, 1.43, pw.y / E) * (1 - ss(.22, .36, ax)); pw.x -= .35 * (l ? 1 : -1) * wc; pw.y -= wc; } }
      if (C.op.musculo) { const h = dot4(aM, i, pe ? (l ? U.uPeL : U.uPeR).value : (l ? U.uMuL : U.uMuR).value) + dot4(a2, i, U.uTr.value[k]); pw.addScaledVector(nw, h).addScaledVector(U.uEs.value[k], a2.getY(i)).addScaledVector(ps.dir[l ? 'anteL' : 'anteR'], -U.uSobe.value[l ? 'x' : 'y'] * aC.getW(i)); }
      if (C.op.forma && A.aF0) { const o = Math.round(aD.getX(i) * 255), w = o < 6 ? w5.copy(U.uFo.value[o]) : w5.copy(U.uFo.value[7]).lerp(U.uFo.value[6], ss(-.10, .10, P.getX(i))), w4_ = [o < 2 && w.y <= 0 ? Math.max(w.x, .301) : w.x, w.y, w.z, w.w]; let dx = 0, dy = 0; for (let j = 0; j < 4; j++) if (w4_[j]) { const F = A['aF' + j], h = w4_[j] * FE; pw.x += F.getX(i) * h; pw.y += F.getY(i) * h; pw.z += F.getZ(i) * h; if (F.itemSize > 3) { const c = Math.round(F.getW(i) * 32767), b = c & 255; dx += w4_[j] * (c - b) / 256 / 63.5; dy += w4_[j] * (b - 128) / 63.5; } }
        const { x, y, z } = nw, a = -1 / (1 + Math.max(y, -.98)), b = x * z * a; nw.set(x + dx * b + dy * (1 + x * x * a), y - dx * z - dy * x, z + dx * (1 + z * z * a) + dy * b).normalize(); }
      pw.x -= cx; pw.y -= cy; pw.z -= cz; pw.applyQuaternion(gQ).add(cw); nw.applyQuaternion(gQ);
      if (C.op.contato) { const di = Math.round(aD.getX(i) * 255), D = U.uDn.value[di], la = aD.getY(i) * 2 - 1; if (D.w > .001 && Math.abs(la) > .02) { const c0 = U.uDc.value[di], M = U.uDm.value[di], X0 = U.uDe.value[di], vx = pw.x - c0.x, vy = pw.y - c0.y, vz = pw.z - c0.z, sg = Math.sign(la), dd = (vx * D.x + vy * D.y + vz * D.z) * sg, mm = vx * M.x + vy * M.y + vz * M.z, h = (macio(dd, c0.w) - dd) * sm(.05, .6, Math.abs(la)) * D.w * sm(-.02, .03, mm), ee = h * X0.w * clamp((vx * X0.x + vy * X0.y + vz * X0.z) * 25, -1, 1); pw.x += D.x * sg * h + X0.x * ee + M.x * h * M.w; pw.y += D.y * sg * h + X0.y * ee + M.y * h * M.w; pw.z += D.z * sg * h + X0.z * ee + M.z * h * M.w; }
        const Ap = U.uAp.value; let h = pw.y - Ap.x, r = (macio(h, .018) - h) * Ap.y * aD.getZ(i); pw.y += r; pw.x += r * .22 * Math.sign(pw.x); h = pw.y - Ap.z; r = (macio(h, .008) - h) * Ap.w * aD.getW(i); pw.y += r; }
      X[i * 3] = pw.x; X[i * 3 + 1] = pw.y; X[i * 3 + 2] = pw.z; Nn[i * 3] = nw.x; Nn[i * 3 + 1] = nw.y; Nn[i * 3 + 2] = nw.z; } return { X, N: Nn }; };
  return atual = C;
}
