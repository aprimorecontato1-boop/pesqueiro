// Vara armada: o que é de ver e pegar. Vara pesada, suporte de ferro com alarme, chumbada, líder, anzol e iscas de fundo.
/* Não sabe nada da pescaria: quem manda é js/espera.js.
   O suporte é uma peça só, que serve nos dois lugares: no barranco a ponta de ferro entra na terra até a chapa; no píer a estaca passa por fora da última tábua e a mesma chapa, com o grampo de aperto, morde a tábua.
   Referencial do suporte: origem no chão (ou no tampo da tábua), y para cima, +z para a água. */
import * as THREE from './three.module.js';
import { fx, clamp } from './glob.js';
import { criarVara, matPecas, junta, bloco, PASSA } from './rod.js';
const V3 = THREE.Vector3, PI = Math.PI, H = PI / 2;
export const ALTO = .60, ATRAS = -.09, TUBO = .30, PE = .366; // fundo do tubo: altura e recuo; comprimento do tubo; do fundo do tubo até o assento da carretilha
const Cy = (a, b, h, n = 12, o = false) => new THREE.CylinderGeometry(a, b, h, n, 1, o), Lt = (p, n = 18) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), esf = (n = 14, m = 10) => new THREE.SphereGeometry(1, n, m), anel = (r, t, a = 2 * PI) => new THREE.TorusGeometry(r, t, 6, 16, a);
const FERRO = [0x8b9094, .46, .85], PRETO = [0x17181b, .5, .3], TUBOC = [0x23272b, .42, .5], LARJ = [0xe8541a, .45, 0], BORR = [0x141415, .95, 0], CHUMBO = [0x5f6367, .58, .75], ACO = [0xb9bfc4, .22, 1];

/* ---------- vara pesada: a mesma física da outra, mais grossa, com carretilha maior e pé de borracha ---------- */
function pinturaPesada() { // fibra maciça vinho escuro, encastoamento preto e fio branco, ponta branca para ver o toque
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 1024; const x = cv.getContext('2d'), Y = t => 1024 * (1 - t), f = (a, b, c) => { x.fillStyle = c; x.fillRect(0, Y(b), 16, Math.max(1, Y(a) - Y(b))); }; f(0, 1, '#2b0f10'); for (let i = 0; i < 1024; i += 3) { x.fillStyle = 'rgba(255,120,90,.035)'; x.fillRect((i * 7) % 16, i, 5, 2); }
  f(.94, 1, '#ece7d8'); f(.932, .94, '#c23a16'); for (const t of PASSA) { f(t - .017, t + .017, '#0c0b0c'); for (const s of [-1, 1]) f(t + s * .0175 - .0014, t + s * .0175 + .0014, '#d9d4c4'); } f(0, .03, '#0c0b0c'); f(.031, .034, '#d9d4c4');
  const tp = new THREE.CanvasTexture(cv); tp.colorSpace = THREE.SRGBColorSpace; tp.anisotropy = 8; return fx(new THREE.MeshPhysicalMaterial({ map: tp, roughness: .36, metalness: 0, clearcoat: .9, clearcoatRoughness: .1 }), null, 'vara'); }
export function criarVaraPesada(scene) {
  const v = criarVara(scene); v.L = 2.04; const casca = v.grp.children[0], cabo = v.eixo.parent; casca.material = pinturaPesada(); v.grp.name = 'vara-pesada';
  const E = 1.06, cz = .072 - .004 * E, cy = .0125 + .0205 * E, lados = [1, -1].flatMap(s => [[Cy(.0262, .0262, .006, 26), ...PRETO, s * .0352, cy, cz, 0, 0, H], [Cy(.0235, .0205, .004, 26), ...FERRO, s * .0398, cy, cz, 0, 0, -s * H]]);
  const borr = [[Lt([[0, -.034], [.012, -.033], [.0185, -.024], [.0192, -.008], [.0172, .012], [.0150, .016], [0, .016]]), ...BORR, 0, 0, -.318, H], [Cy(.0166, .0166, .05, 16), ...BORR, 0, 0, -.262, H], [Cy(.0160, .0150, .14, 16), ...BORR, 0, 0, .165, H]];
  const m = new THREE.Mesh(junta([...lados, [Cy(.0205, .0205, .040, 22), 0xc9d64a, .5, 0, 0, cy, cz, 0, 0, H], // carretel cheio de linha grossa
    [Lt([[0, -.034], [.012, -.033], [.0185, -.024], [.0192, -.008], [.0172, .012], [.0150, .016], [0, .016]]), ...BORR, 0, 0, -.318, H], [Cy(.0166, .0166, .05, 16), ...BORR, 0, 0, -.262, H], [Cy(.0160, .0150, .14, 16), ...BORR, 0, 0, .165, H]]), matPecas()); m.name = 'pesada'; cabo.add(m); { const gP = m.geometry, base = v.carretel; let gB = null; v.carretel = t => { base(t); m.geometry = v.molinete ? gB ||= junta(borr) : gP; }; } // molinete: some a carretilha grande, fica a borracha do cabo
  const g = casca.geometry.attributes.position, N = v.P.length - 1, S = g.count / (N + 1), base = v.atualizar; v.atualizar = (dt, giro) => { base(dt, giro); const a = g.array; for (let i = 0; i <= N; i++) { const p = v.P[i], k = 1.5 - .15 * i / N; for (let j = 0; j < S; j++) { const o = (i * S + j) * 3; a[o] = p.x + (a[o] - p.x) * k; a[o + 1] = p.y + (a[o + 1] - p.y) * k; a[o + 2] = p.z + (a[o + 2] - p.z) * k; } } }; // engrossa o corpo da vara
  v.guizo.visible = true; v.lm.uniforms.uFio = { value: .00095 }; v.linha.layers.set(1); v.grp.visible = v.linha.visible = false; return v; }
/* mãos vazias: a mesma interface da vara, sem nada para ver. É ela que o corpo "segura" enquanto a vara está no suporte */
export function criarVazia() { const o = { base: new V3(), dir: new V3(0, 1, 0), lado: new V3(1, 0, 0), ponta: new V3(), pontaVel: new V3(), L: 1.2, carga: new V3(), ei: 1, treme: 0, angulo: 0, pega: .046, grp: new THREE.Group(), linha: new THREE.Object3D(), lm: {}, eixo: new THREE.Object3D(), guizo: new THREE.Object3D(), P: [], vazia: true, atualizar() { o.ponta.copy(o.base).addScaledVector(o.dir, 1.2); }, tracarLinha() {} }; return o; }

/* ---------- suporte com alarme ---------- */
export function criarSuporte(scene) {
  const S = { raiz: new THREE.Group(), giro: 0, el: .9, aceso: 0, T0: new V3() }, mat = matPecas(), cabeca = new THREE.Group(), tubo = new THREE.Group(); S.raiz.name = 'suporte'; S.raiz.add(cabeca); cabeca.add(tubo); S.raiz.visible = false; scene.add(S.raiz);
  const pe = new THREE.Mesh(junta([[Cy(.0085, .0085, .98, 10), ...FERRO, 0, .20, 0], [Cy(.0085, .0008, .07, 10), ...FERRO, 0, -.325, 0], // estaca e ponta
    [bloco(.062, .007, .092, .3, 12, 6), ...FERRO, 0, .0035, -.040], [bloco(.030, .075, .009, .3, 12, 6), ...FERRO, 0, -.034, -.083], [bloco(.030, .008, .060, .3, 12, 6), ...FERRO, 0, -.074, -.056], [Cy(.0048, .0048, .062, 8), ...ACO, 0, -.080, -.040], [Cy(.012, .012, .005, 12), ...ACO, 0, -.052, -.040], [Cy(.0032, .0032, .055, 6), ...ACO, 0, -.112, -.040, 0, 0, H], // chapa e grampo
    [Cy(.0068, .0068, .115, 8), ...FERRO, .052, .085, 0, 0, 0, H], [Cy(.0088, .0088, .05, 10), ...BORR, .092, .085, 0, 0, 0, H], // estribo de pisar
    [Cy(.0135, .0135, .06, 14), ...PRETO, 0, .665, 0], [bloco(.022, .034, .05, .4, 12, 6), ...PRETO, 0, .690, -.004]]), mat);
  const tb = new THREE.Mesh(junta([[Lt([[0, 0], [.0245, 0], [.0245, TUBO], [.0212, TUBO], [.0212, .012], [0, .012]], 20), ...TUBOC], [Lt([[.0246, TUBO - .020], [.0256, TUBO - .019], [.0256, TUBO + .001], [.0236, TUBO + .003], [.0212, TUBO]], 20), ...LARJ], [Lt([[.0246, .10], [.0262, .102], [.0262, .150], [.0246, .152]], 18), ...PRETO],
    [bloco(.030, .046, .024, .35, 12, 8), 0x1b1d20, .5, .1, 0, TUBO - .072, -.0345], [bloco(.022, .012, .003, .5, 10, 6), 0x3b4046, .3, .3, 0, TUBO - .083, -.0468], [Cy(.0012, .0012, .05, 5), ...PRETO, .012, TUBO - .03, -.034]]), mat); // caixa do alarme virada para o pescador
  tubo.add(tb); S.raiz.add(pe); const led = new THREE.Mesh(new THREE.SphereGeometry(.0068, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3a0d08 })); led.position.set(0, TUBO - .060, -.0470); tubo.add(led);
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,150,1)'); gr.addColorStop(.16, 'rgba(255,70,36,.75)'); gr.addColorStop(.5, 'rgba(255,30,10,.16)'); gr.addColorStop(1, 'rgba(255,20,0,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  const luz = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); luz.position.set(0, TUBO - .060, -.052); luz.scale.setScalar(.001); luz.visible = false; tubo.add(luz);
  for (const o of [pe, tb]) o.layers.enable(4); // faz sombra junto com o pescador
  const lo = new THREE.Color(0x3a0d08), hi = new THREE.Color(9, .9, .35);
  S.acende = k => { S.aceso = k; led.material.color.copy(lo).lerp(hi, k); luz.visible = k > .02; luz.scale.setScalar(.05 + .17 * k); luz.material.opacity = k; };
  S.ajusta = (el, giro) => { S.el = el; S.giro = giro; cabeca.rotation.y = giro; tubo.position.set(0, ALTO, ATRAS); tubo.rotation.x = H - el; };
  // rumo 0 = -z do mundo: +z do suporte aponta para (sen, -cos)
  S.quat = (rumo, o = new THREE.Quaternion()) => o.setFromAxisAngle(new V3(0, 1, 0), PI - rumo);
  // onde a vara fica quando está dentro do tubo; sai = metros que ela está puxada para fora
  S.encaixe = (x, y, z, rumo, o, sai = 0) => { const h = rumo - S.giro, s = Math.sin(h), c = -Math.cos(h), ce = Math.cos(S.el), se = Math.sin(S.el), l = PE + sai; o.dir.set(s * ce, se, c * ce); o.base.set(x + s * ATRAS, y + ALTO, z + c * ATRAS).addScaledVector(o.dir, l); o.lado.set(-c, 0, s); return o; };
  S.ajusta(.9, 0); return S; }

/* ---------- chumbada solta na linha, girador, líder, anzol e isca ---------- */
export function criarChicote(scene) {
  const C = { grupo: new THREE.Group(), isca: '' }, mat = matPecas(), mk = (...L) => { const m = new THREE.Mesh(junta(L), mat); m.visible = false; m.layers.enable(4); C.grupo.add(m); return m; }; C.grupo.name = 'chicote'; scene.add(C.grupo);
  C.chumbo = mk([Lt([[0, -.052], [.004, -.050], [.0098, -.034], [.0112, -.025], [.0098, -.014], [.004, .001], [0, .003]], 14), ...CHUMBO], [esf(8, 6), 0xd8342a, .4, 0, 0, -.057, 0, 0, 0, 0, [.0036, .0036, .0036]], [Cy(.0022, .0022, .012, 6), ...ACO, 0, -.066, 0]);
  C.lider = new THREE.Mesh(Cy(.0010, .0010, 1, 5, true), fx(new THREE.MeshStandardMaterial({ color: 0xb8c2c4, roughness: .3 }), null, 'lider')); C.lider.visible = false; C.grupo.add(C.lider);
  const anz = (x = 0, y = 0, e = 1) => [[anel(.0125 * e, .0019 * e, 4.5), ...ACO, x, y - .030 * e, 0, 0, 0, 2.5], [Cy(.0019 * e, .0019 * e, .030 * e, 6), ...ACO, x - .0105 * e, y - .012 * e, 0, 0, 0, -.10], [anel(.0034 * e, .0011 * e), ...ACO, x - .009 * e, y + .004 * e, 0]], olho = (x, y, z) => [[esf(8, 6), 0xd9c36a, .2, 0, x, y, z, 0, 0, 0, [.0052, .0052, .003]], [esf(8, 6), 0x090909, .15, 0, x, y, z * 1.12, 0, 0, 0, [.0031, .0031, .0024]]];
  const tubo = (P, r, n = 28) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => new V3(...p))), n, r, 7);
  C.M = {
    // cabeça e posta de tilápia no mesmo anzol
    posta: mk([esf(), 0x7f8c84, .34, .15, .004, -.050, 0, 0, 0, .25, [.040, .030, .0165]], [esf(), 0xb9bfae, .4, .1, .002, -.060, 0, 0, 0, .25, [.034, .021, .0158]], [Cy(.0285, .0285, .006, 18), 0xb8564c, .5, 0, .036, -.042, 0, 0, 0, H + .25, [1, 1, .56]], [Cy(.0120, .0120, .007, 12), 0xe2c4b4, .5, 0, .0365, -.040, 0, 0, 0, H + .25, [1, 1, .56]], ...olho(-.018, -.047, .0145), ...olho(-.018, -.047, -.0145), [bloco(.016, .0025, .012, .5), 0x4e3f3c, .5, 0, -.035, -.062, 0, 0, 0, .3], ...anz(.004, -.012, 1.25)),
    // tuvira: peixe comprido, escuro, fino no rabo, com a nadadeira ondulada embaixo
    tuvira: mk([tubo([[.030, -.020, 0], [.010, -.034, .004], [-.004, -.060, -.004], [.006, -.095, .004], [-.006, -.135, 0]], .0102), 0x3c3a2f, .3, .05, 0, 0, 0, 0, 0, 0, [1, 1, .62]], [esf(), 0x4a4637, .3, .05, .032, -.019, 0, 0, 0, .5, [.0170, .0112, .0072]], [tubo([[-.006, -.133, 0], [-.012, -.160, .003], [-.004, -.182, 0]], .0042), 0x2e2c25, .35, 0], [tubo([[.022, -.034, 0], [.000, -.052, .004], [-.013, -.075, -.002], [-.006, -.110, .003], [-.014, -.135, 0]], .0026), 0x6d6852, .4, 0], [esf(6, 5), 0x0a0a0a, .2, 0, .040, -.015, .0055, 0, 0, 0, [.0020, .0020, .0016]], [esf(6, 5), 0x0a0a0a, .2, 0, .040, -.015, -.0055, 0, 0, 0, [.0020, .0020, .0016]], ...anz(.030, .004, 1.1)),
    salsicha: mk([new THREE.CapsuleGeometry(.0125, .052, 5, 12), 0xb4513a, .38, 0, .002, -.040, 0, 0, 0, 1.25], [new THREE.CapsuleGeometry(.0122, .040, 5, 12), 0xa94732, .38, 0, -.004, -.068, .004, .4, 0, 1.85], ...anz(0, -.012, 1.25)),
    minhocucu: mk([tubo([[.004, -.004, 0], [.030, -.026, .010], [.002, -.052, .002], [-.026, -.070, .012], [.002, -.094, -.008], [.026, -.120, .004], [.006, -.152, 0], [-.014, -.176, .006]], .0074, 46), 0x7b3b37, .34, 0], [tubo([[.022, -.018, .008], [.028, -.027, .010], [.020, -.037, .008]], .0088, 8), 0xa7655a, .36, 0], [tubo([[-.004, -.006, .002], [-.030, -.030, -.010], [-.008, -.062, -.012], [.018, -.082, -.004]], .0068, 26), 0x874640, .34, 0], ...anz(0, -.004, 1.2)),
    // bola de massa na mola, com quatro anzóis curtos em volta (chuveirinho)
    massa: mk([esf(18, 14), 0xc99a45, .94, 0, 0, -.052, 0, 0, 0, 0, [.031, .034, .031]], [esf(10, 7), 0xb5832f, .95, 0, .014, -.036, .012, 0, 0, 0, [.017, .016, .017]], [esf(10, 7), 0xd8ac58, .95, 0, -.013, -.068, -.010, 0, 0, 0, [.018, .017, .018]], ...[0, 1, 2, 3].map(i => [anel(.0075, .0012), ...ACO, 0, -.004 - i * .005, 0, H]), ...[0, 1, 2, 3].flatMap(i => { const a = i * H + .4, x = Math.cos(a), z = Math.sin(a), y = -.088 - (i % 2) * .018; return [[Cy(.0006, .0006, .075, 4), 0xdadfe0, .4, 0, x * .032, y + .034, z * .032, 0, -a, .28], [anel(.0065, .0011, 4.4), ...ACO, x * .043, y - .008, z * .043, 0, -a, 2.5], [esf(7, 5), i % 2 ? 0xf0ead8 : 0xe9763a, .8, 0, x * .045, y - .012, z * .045, 0, 0, 0, [.0055, .0055, .0055]]]; })) };
  const ve = new V3(), up = new V3(0, 1, 0), pi = new V3(), vi = new V3(), vl = new V3(); let vivo = 0; C.pos = pi;
  C.nenhum = () => { C.chumbo.visible = C.lider.visible = false; for (const k in C.M) C.M[k].visible = false; vivo = 0; };
  /* p: onde a linha chega no chumbo; d: direção da linha naquele ponto (para cima); com = tem isca no anzol. A isca balança com atraso embaixo do líder de 28 cm. */
  C.mostra = (dt, p, d, com = true, l = .27) => { C.chumbo.visible = true; C.chumbo.position.copy(p); C.chumbo.quaternion.setFromUnitVectors(up, d); ve.copy(p).addScaledVector(d, -.072); if (!vivo) { pi.copy(ve); pi.y -= l; vi.set(0, 0, 0); vivo = 1; }
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { vi.y -= 9.81 * h; vi.multiplyScalar(Math.exp(-h * 2.6)); const ox = pi.x, oy = pi.y, oz = pi.z; pi.addScaledVector(vi, h); const dx = pi.x - ve.x, dy = pi.y - ve.y, dz = pi.z - ve.z, q = Math.hypot(dx, dy, dz) || 1; if (q > l) { pi.set(ve.x + dx / q * l, ve.y + dy / q * l, ve.z + dz / q * l); } if (h > 0) vi.set((pi.x - ox) / h, (pi.y - oy) / h, (pi.z - oz) / h).clampLength(0, 9); }
    if (pi.distanceTo(ve) > l * 1.6) { pi.copy(ve); pi.y -= l; vi.set(0, 0, 0); } C.estica(ve, pi, com); };
  C.estica = (a, b, com = true) => { const L = C.lider, l = Math.max(.001, a.distanceTo(b)); L.visible = true; L.position.addVectors(a, b).multiplyScalar(.5); L.scale.set(1, l, 1); vl.subVectors(a, b).multiplyScalar(1 / l); L.quaternion.setFromUnitVectors(up, vl); for (const k in C.M) C.M[k].visible = false; const m = C.M[C.isca] || C.M.posta; if (com) { m.visible = true; m.position.copy(b); m.quaternion.setFromUnitVectors(up, vl); } };
  return C; }
