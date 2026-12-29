// Na represa não tem quiosque nem sombreiro: aqui só ficam os lugares de sentar (o desenho deles está em perto_pier.json) e as respostas que o resto do jogo pergunta. (lago2)
import * as THREE from './three.module.js';
import { ASSENTOS } from './lago.js';
export async function criarEstrutura({ scene, perto }) {
  const grupo = new THREE.Group(); grupo.name = 'estrutura'; scene.add(grupo);
  const assentos = ASSENTOS.map(a => ({ ...a, y: perto.piso(a.x, a.z) }));
  const teto = perto.teto = () => Infinity; perto.coberto = () => 0; // tudo a céu aberto
  return { grupo, assentos, teto, naLaje: () => false, pecas: [], qualidade: 1, memoriaMB: 0, atualizar() {} };
}
