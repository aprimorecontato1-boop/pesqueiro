// O lampião da mesa do acampamento: acende sozinho quando escurece e ilumina a barraca, a areia e quem está perto (a conta da luz é a do lago: js/noite.js e glob.js).
import * as THREE from '../three.module.js';
import { G } from '../glob.js'; import { criarNoite } from '../noite.js';
const VAGA = { rio: 1, pantanal: 1, patria: 1, marias: 1, okeechobee: 1, zambeze: 1 }; // onde tem vaga-lume
export function criarLampiao({ scene, camp, chao, mar, id }) {
  // acha o lampião na malha do acampamento: o ponto mais alto daquele canto da mesa
  const de = new THREE.Vector3(), ray = new THREE.Raycaster(de, new THREE.Vector3(0, -1, 0), 0, 1.0); let [x, z] = camp.mundo(2.55, 2.60), y = chao(x, z) + .85, topo = -9; const pts = [], base = chao(x, z);
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const [a, b] = camp.mundo(2.55 + i * .035, 2.60 + j * .035); de.set(a, base + 1.45, b); const h = ray.intersectObject(camp.malha, false)[0]; if (h) { pts.push(h.point); topo = Math.max(topo, h.point.y); } }
  const alto = pts.filter(p => p.y > topo - .12); if (alto.length) { x = alto.reduce((s, p) => s + p.x, 0) / alto.length; z = alto.reduce((s, p) => s + p.z, 0) / alto.length; const mesa = pts.map(p => p.y).filter(v => v > topo - .5 && v < topo - .12).sort((p, q) => p - q); y = (mesa.length ? mesa[mesa.length >> 1] : topo - .32) + .135; }
  const noite = criarNoite({ scene, lampioes: [{ x, y, z, halo: .15 }], frente: .09, vaga: VAGA[id] ? true : 'so', boia: false, grilos: !mar });
  return { ...noite, x, y, z, atualizar(dt) { noite.atualizar(dt, G.uAuto.value > .01 ? Math.asin(G.uSolR.value.y) * 57.29578 : 40, G.uChuva.value); } };
}
