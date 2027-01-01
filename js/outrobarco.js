/* A outra embarcação, parada na praia: caiaque e barco ficam os dois à vista, e o pescador escolhe andando até um deles. (dono: caiaque)
   Cada uma tem a sua vaga: o caiaque em lago.EMBARQUE, o barco do outro lado, longe da saída dele. */
import * as THREE from './three.module.js';
import { malhasDe, materialDe } from './barcomalha.js';
import { BOLAS } from './barcofis.js';

const volta = ([f, q], p) => [p.x + Math.sin(p.r) * f, p.z - Math.cos(p.r) * f, q];
const caia = lago => ({ x: lago.EMBARQUE.x, z: lago.EMBARQUE.z, r: lago.EMBARQUE.rumo });
/** onde o barco espera: na beira, com água para o casco inteiro e sem fechar a saída do caiaque */
export function vagaDoBarco(lago, CASCO) {
  const q = caia(lago), K = []; for (const a of [0, 1.5, 3, 4.5]) for (const b of BOLAS) { const c = volta(b, q); K.push([c[0] + Math.sin(q.r) * a, c[1] - Math.cos(q.r) * a, c[2]]); }
  const cabe = p => { for (const b of CASCO.bolas) { const [x, z, r] = volta(b, p); for (const [i, j] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (lago.fundo(x + i, z + j) < CASCO.raso + .04) return false; for (const k of K) if (Math.hypot(x - k[0], z - k[1]) < r + k[2] + .7) return false; for (const t of lago.tocos) if (Math.hypot(x - t[0], z - t[1]) < r + t[2] + .5) return false; } return true; };
  let m = null, mk = 99; for (let d = -3; d < 11; d += .3) for (let l = -8; l <= 8; l += .5) for (let r = -1.5; r <= 1.5; r += .25) { const k = d + Math.abs(l + 5) * .25 + Math.abs(r + 1) * .3; if (k >= mk) continue; const p = { x: q.x + l, z: q.z - d, r }; if (cabe(p)) { m = p; mk = k; } }
  return m || { x: q.x, z: q.z - 7, r: q.r };
}
/** círculos do casco parado, para a outra não atravessar */
export const pedras = (lago, tipo, MO) => tipo === 'caiaque' ? BOLAS.map(b => volta(b, caia(lago))) : MO.casco.bolas.map(b => volta(b, vagaDoBarco(lago, MO.casco)));

export async function criarOutro({ scene, lago, tipo, MO, agua, corpo, painel, K, P, pode, ativo, troca }) {
  const cai = tipo === 'caiaque', nome = cai ? 'caiaque' : MO.nome, [M, mat] = await Promise.all([malhasDe(nome), materialDe(nome)]), g = new THREE.Group(), med = M.med, pecas = []; g.name = 'outro';
  const poe = (n, pai, p, r) => { if (!M[n]) return null; const m = new THREE.Mesh(M[n], mat.duro); m.userData.lod = n; m.castShadow = m.receiveShadow = true; if (p) m.position.set(p[0], p[1], p[2]); if (r) m.rotation.x = r; pai.add(m); pecas.push(m); return m; };
  poe('barco', g); if (!cai) { const t = poe('motor', g, med.mot); poe('helice', t, med.hel); if (med.vol) poe('volante', g, med.vol, med.vol[3]); for (const [x, y, z, r] of med.cad) { const c = poe('assento', g, [x, y, z]); if (c) c.rotation.y = r; } } else { const r = poe('remo', g); if (r) { r.position.set(-.285, .232, .12); r.rotation.y = -Math.PI / 2; } }
  const q = cai ? caia(lago) : vagaDoBarco(lago, MO.casco), L = cai ? .40 : MO.w, C = cai ? 1.72 : MO.c, s = Math.sin(q.r), c = Math.cos(q.r); g.position.set(q.x, 0, q.z); g.rotation.order = 'YXZ'; scene.add(g);
  const local = (x, z) => { const a = x - q.x, b = z - q.z; return [-c * a - s * b, s * a - c * b]; };
  const bt = document.createElement('button'); bt.className = 'p-cadeira p-outro'; bt.hidden = true; bt.textContent = cai ? 'Ir de caiaque' : 'Ir de barco'; Object.assign(bt.style, { position: 'absolute', right: 'calc(24px + var(--ar,0px))', bottom: 'calc(236px + var(--ab,0px))', width: '132px', minHeight: '44px', borderRadius: '6px', background: 'rgba(16,22,15,.5)', color: 'var(--tinta)', font: '600 19px/1 var(--cond)', textShadow: '0 1px 5px rgba(0,0,0,.45)', pointerEvents: 'auto', touchAction: 'none' }); painel.appendChild(bt); let id = null, pediu = 0;
  bt.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; P.ent.mexeu++; P.aoTocar && P.aoTocar(); }); bt.addEventListener('pointerup', e => { if (e.pointerId === id) pediu = 1; id = null; });
  let t = 0, era = false; const O = { tipo, g, q, aperta: () => { pediu = 1; }, dist: () => { const [l, f] = local(corpo.pos.x, corpo.pos.z); return Math.hypot(Math.max(0, Math.abs(l) - L), Math.max(0, Math.abs(f) - C)); } };
  /** ponto na areia ou na água rasa, encostado no casco, do lado em que ele já está */
  O.beira = () => { const [l, f] = local(corpo.pos.x, corpo.pos.z), f1 = Math.max(-C * .6, Math.min(C * .6, f)), a = l - Math.max(-L, Math.min(L, l)), b = f - f1, n = Math.hypot(a, b) || 1, l1 = Math.max(-L, Math.min(L, l)), k = Math.min(n, .5) / n, x = l1 + a * k, y = f1 + b * k; return [q.x + s * y - c * x, q.z - c * y - s * x, Math.atan2(q.x + s * f1 - corpo.pos.x, -(q.z - c * f1 - corpo.pos.z))]; };
  const olha = (x, z) => { const a = Math.atan2(x - corpo.pos.x, -(z - corpo.pos.z)) - (K.frente ? K.frente() : K.yaw); return 1.1 * Math.cos(a); };
  O.passo = dt => { t += dt; const d = O.dist(); if (d > 70) { g.visible = false; bt.hidden = true; return; } g.visible = true; const h = agua.onda ? (l, f) => agua.onda(q.x + s * f - c * l, q.z - c * f - s * l) : () => 0, e = Math.min(1, dt * 3); g.position.y += (h(0, 0) * .7 - g.position.y) * e; g.rotation.set((h(0, -C * .7) - h(0, C * .7)) / (C * 1.4) * .6, Math.PI - q.r, Math.sin(t * 1.1) * .006);
    const lg = d > 14; for (const m of pecas) { m.geometry = lg && M[m.userData.lod + '_l'] || M[m.userData.lod]; if (d < 5) m.layers.enable(4); else m.layers.disable(4); }
    const at = ativo(), livre = pode(); /* ele não atravessa o casco parado */ if (!at.em) { const [l, f] = local(corpo.pos.x, corpo.pos.z), a = L + .24, b = C + .24, r = Math.hypot(l / a, f / b); if (r < 1 && r > .02) { const k = 1 / r, x = l * k, y = f * k; corpo.pos.x = q.x + s * y - c * x; corpo.pos.z = q.z - c * y - s * x; } }
    const [bl, bf] = at.F.local(corpo.pos.x, corpo.pos.z), dB = Math.hypot(Math.max(0, Math.abs(bl) - (at.tipo ? MO.w : .40)), Math.max(0, Math.abs(bf) - (at.tipo ? MO.c : 1.72))), perto = livre && !at.em && d < 2.6 && d - olha(q.x, q.z) < dB - olha(at.F.x, at.F.z); /* vale o casco mais perto e para onde ele olha: só um botão aparece */ if (perto !== era) { era = perto; for (const b of painel.querySelectorAll('.p-barco')) b.style.visibility = perto ? 'hidden' : ''; } bt.hidden = !perto; if (perto) { const n = [...painel.querySelectorAll('.p-senta,.p-cadeira')].filter(b => b !== bt && !b.hidden && b.textContent && b.style.visibility !== 'hidden').length; bt.style.bottom = `calc(${236 + 54 * n}px + var(--ab,0px))`; } const fez = pediu; pediu = 0; if (fez && perto) troca(tipo); return perto; };
  O.livrar = () => { g.removeFromParent(); bt.remove(); for (const k in M) if (M[k] && M[k].isBufferGeometry) M[k].dispose(); mat.duro.map.dispose(); mat.duro.normalMap.dispose(); mat.duro.dispose(); mat.pano.dispose(); }; return O;
}
