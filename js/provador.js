// PROVADOR: na aba Pescador (e em "Ver na mão", na tralha) quem aparece é o pescador do jogo, ao vivo, no gramado do lago. Não carrega outro boneco: usa a cena que já está pronta atrás da cabana.
// O dedo dá a volta nele; tocar numa peça leva a câmera até ela. Enquanto o lago não chega, fica a foto.
import { clamp } from './glob.js';
export const LUGAR = [8, 3.4, 5.4]; // x, z, rumo: gramado aberto, com o sol do fim de tarde na frente
//            alvo (altura), quanto da altura cabe na janela, volta
const PLANO = { corpo: [.93, 2.12], tronco: [1.22, 1.02], pernas: [.52, 1.22], pes: [.16, .74], cabeca: [1.665, .50], vara: [1.42, 2.1], mao: [1.2, .74] };
export function criarProvador({ pals, qual, T }) {
  const O = { on: 0 }, v = { y: .93, a: 2.12, yaw: .5, alvo: .5, plano: 'corpo', solta: 9 }, antes = { p: null, q: null, fov: 0, near: 0 }; let pal = pals[0], guarda = null, dedo = null, giro = 0, mx = 0, mz = 0;
  const corpo = () => T() && T().corpo;
  O.pode = () => { const c = corpo(), ca = T() && T().CA; return !!(c && !c.sentado && !(ca && ca.fase && ca.fase !== 'pe')); };
  O.entra = () => { if (O.on) return; const c = corpo(); guarda = [c.pos.x, c.pos.z, c.rumo]; c.poe(...LUGAR); O.on = 1; veste(); v.plano = 'corpo'; v.alvo = v.yaw = -.33; [v.y, v.a] = PLANO.corpo; pal.classList.add('vivo'); };
  const veste = () => { pal = qual(); for (const p of pals) p.classList.toggle('vivo', !!O.on && p === pal); };
  O.sai = () => { if (!O.on) return; O.on = 0; veste(); if (guarda) corpo().poe(...guarda); guarda = null; };
  O.volta = (a, p) => { v.alvo = v.yaw = a; giro = 0; if (p) { PLANO.solto = p; v.plano = 'solto'; [v.y, v.a] = p; } }; // testes e fotos das peças
  O.plano = n => { if (PLANO[n]) v.plano = n; };
  O.poe = (cam, dt) => { if (qual() !== pal) veste(); const c = corpo(), [y, a] = PLANO[v.plano], k = 1 - Math.exp(-dt * 6); v.y += (y - v.y) * k; v.a += (a - v.a) * k; if (!dedo) { v.alvo += giro * dt; giro *= Math.exp(-dt * 3); } v.yaw += (v.alvo - v.yaw) * (1 - Math.exp(-dt * 14));
    antes.p = cam.position.clone(); antes.q = cam.quaternion.clone(); antes.fov = cam.fov; const W = innerWidth, H = innerHeight, r = pal.getBoundingClientRect(), hp = Math.max(80, r.height), f = v.a > 1.3 ? 34 : 34 - 10 * clamp((1.3 - v.a) / .8); cam.fov = f;
    /* perto do rosto a câmera mira a cabeça, que fica um pouco à frente dos pés */ const ps = c.pessoa, na = v.plano === 'mao', hd = ps && ps.p[na ? ps.i.maoR : ps.i.cabeca], u = na ? 1 : v.plano === 'vara' ? 0 : clamp((1.3 - v.a) / .5) * (v.y > 1.4 ? 1 : 0), S = Math.sin(c.rumo), Q = Math.cos(c.rumo); mx += ((hd ? -hd.x * Q + hd.z * S : 0) * u - mx) * k; mz += ((hd ? -hd.x * S - hd.z * Q : 0) * u - mz) * k;
    const D = v.a / (2 * Math.tan(f * Math.PI / 360) * hp / H), t = c.rumo + v.yaw, x = c.pos.x + mx, z = c.pos.z + mz, y0 = c.pos.y; cam.position.set(x + Math.sin(t) * D, y0 + v.y + D * .035, z - Math.cos(t) * D); cam.lookAt(x, y0 + v.y, z);
    cam.setViewOffset(W, H, W / 2 - (r.left + r.width / 2), H / 2 - (r.top + r.height / 2), W, H); cam.updateMatrixWorld(true); };
  O.tira = cam => { if (!antes.p) return; cam.clearViewOffset(); cam.position.copy(antes.p); cam.quaternion.copy(antes.q); cam.fov = antes.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); antes.p = null; };
  for (const pal of pals) { pal.addEventListener('pointerdown', e => { if (!O.on || !pal.classList.contains('vivo') || e.target.closest('button')) return; dedo = { id: e.pointerId, x: e.clientX, t: e.timeStamp }; giro = 0; pal.setPointerCapture(e.pointerId); });
  pal.addEventListener('pointermove', e => { if (!dedo || e.pointerId !== dedo.id) return; const d = (e.clientX - dedo.x) * .0095, s = Math.max(8, e.timeStamp - dedo.t) / 1000; v.alvo += d; giro = giro * .6 + d / s * .4; dedo.x = e.clientX; dedo.t = e.timeStamp; });
  for (const n of ['pointerup', 'pointercancel']) pal.addEventListener(n, e => { if (dedo && e.pointerId === dedo.id) { if (e.timeStamp - dedo.t > 90) giro = 0; giro = clamp(giro, -6, 6); dedo = null; } }); }
  return O;
}
