// Troféu gigante no barco e no caiaque (regra do Anderson, 01/01/2027): até TETO kg o peixe sobe para a foto; acima disso não sai da água.
// A tela escurece, o barco encosta no raso mais perto, ele desce, fica com a água na cintura atrás do peixe e a câmera baixa pega o peixe inteiro
// com a margem e o barco no fundo (é como os guias fotografam esturjão e siluro). Depois de soltar, volta ao barco no mesmo lugar do rio.
import { G } from './glob.js';
export const TETO = 50;
const FU = [.62, .84], BOA = .72;
export function criarTrofeu({ painel, perto, corpo, agua, K, GG, P, ca, peixe, b }) {
  const O = { lugar: null }, veu = document.createElement('div'); Object.assign(veu.style, { position: 'absolute', inset: '0', background: '#050705', opacity: 0, pointerEvents: 'none', zIndex: 0 }); painel.prepend(veu);
  const pisca = faz => { veu.style.transition = 'none'; veu.style.opacity = 1; faz(); setTimeout(() => { veu.style.transition = 'opacity .45s'; veu.style.opacity = 0; }, 320); };
  const M = (x, z) => perto.margem(x, z), F = (x, z) => -perto.terreno(x, z);
  /** o melhor raso em volta: fundo na cintura, água livre para o peixe, sol no rosto, perto daqui */
  O.acha = (x0, z0, comp) => { const sol = G.uSol.value, L = [], junta = perto.junta || (() => {});
    for (let r = 2; r < 190; r += r < 40 ? 2 : 4) { const n = Math.max(12, Math.round(r * 6.28 / 4)); for (let k = 0; k < n; k++) { let x = x0 + Math.sin(k / n * 6.2832) * r, z = z0 - Math.cos(k / n * 6.2832) * r; const m = M(x, z); if (m > 0 || m < -11) continue;
        const e = .8; let gx = M(x - e, z) - M(x + e, z), gz = M(x, z - e) - M(x, z + e); const q = Math.hypot(gx, gz); if (q < .5) continue; gx /= q; gz /= q; // para o fundo
        let d = null; for (let u = m - 1; u < 11; u += .2) { const f = F(x + gx * u, z + gz * u); if (f >= BOA - .05 && f <= FU[1]) { d = u; break; } } if (d === null) continue; x += gx * d; z += gz * d; const alto = Math.max(0, ...[4, 7, 11, 16].map(u => -F(x - gx * u, z - gz * u))); /* barranco alto atrás vira parede na foto: prefere margem baixa */ L.push({ x, z, gx, gz, c: Math.hypot(x - x0, z - z0) * .018 - 1.3 * (gx * sol.x + gz * sol.z) + .55 * Math.max(0, alto - 1.6) }); }
      if (L.length > 260) break; }
    L.sort((p, q) => p.c - q.c); let me = null; const meia = comp / 2 + .35; for (const p of L.slice(0, 120)) { if (me && p.c > me.c) break; junta(p.x, p.z);
      for (const da of [0, .3, -.3]) { const c = Math.cos(da), s = Math.sin(da), n = [p.gx * c - p.gz * s, p.gx * s + p.gz * c], v = p.c + Math.abs(da) * .5; if (me && v >= me.c) continue; let ok = 1;
        for (let k = -meia; k <= meia + .01 && ok; k += meia / 4) for (const r of [.3, .8, 1.4]) { const x = p.x + n[0] * r - n[1] * k, z = p.z + n[1] * r + n[0] * k; if (F(x, z) < .5) { ok = 0; break; } for (const o of perto.obstaculos || []) if (Math.hypot(o[0] - x, o[1] - z) < o[2] + .35) { ok = 0; break; } }
        for (let r = 2; r < 7 && ok; r += 1) for (const a of [.6, -.6]) { const x = p.x + (n[0] * Math.cos(a) - n[1] * Math.sin(a)) * r, z = p.z + (n[0] * Math.sin(a) + n[1] * Math.cos(a)) * r; if (F(x, z) < .3) ok = 0; else for (const o of perto.obstaculos || []) if (Math.hypot(o[0] - x, o[1] - z) < o[2] + 2.4) { ok = 0; break; } /* nem galho na frente da lente */ } // a câmera fica em cima da água
        if (ok) me = { x: p.x, z: p.z, n, h: Math.atan2(n[0], -n[1]), fundo: F(p.x, p.z), c: v }; } }
    return me; };
  /* planta da água não entra na frente da foto */
  const limpo = l => { const A = window.PV && window.PV.aguape; if (A && A.limpa) A.limpa(l && { x: l.x + l.n[0] * 3.4, z: l.z + l.n[1] * 3.4, r: 5.6 }); };
  O.quer = () => !!b() && b().kg > TETO;
  O.vai = () => { const C = ca(), p = peixe(), B = C.F, V = { x: B.x, z: B.z, r: B.rumo }, l = O.lugar = O.acha(V.x, V.z, p.comprimento); if (!l) return false; let foi = false;
    pisca(() => { C.larga(); // o barco encosta atrás dele, de lado para a margem, do lado contrário ao da câmera
      if (window.PV && window.PV.vaiPara && Math.hypot(l.x - V.x, l.z - V.z) > 24) window.PV.vaiPara(l.x, l.z); perto.junta && perto.junta(l.x, l.z, 1); corpo.poe(l.x, l.z, l.h); corpo.vadeia = l.fundo; limpo(l); foi = GG.comecaNoRaso(l, fim); const s = Math.sign(GG.ladoCam || 1), tx = -l.n[1], tz = l.n[0], a = O.barco = { x: l.x - l.n[0] * 1.9 - tx * s * 1.5, z: l.z - l.n[1] * 1.9 - tz * s * 1.5, r: l.h + Math.PI / 2 + s * .12 }; B.poe(a.x, a.z, a.r); K.corte && K.corte(1); });
    function fim(acaba) { pisca(() => { acaba(); limpo(0); corpo.vadeia = 0; C.poe(V.x, V.z, V.r, 'pesca'); if (window.PV && window.PV.vaiPara && Math.hypot(l.x - V.x, l.z - V.z) > 24) window.PV.vaiPara(V.x, V.z); K.corte && K.corte(0); K.comeca(corpo.pos, V.r); K.pitch = -.12; }); }
    return foi; };
  return O;
}
