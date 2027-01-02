// Para onde a câmera olha, no plano do chão: serve para não desenhar o que está atrás dela. Não muda a imagem.
/** [rumo, meia abertura] em radianos; meia abertura >= PI = tudo (câmera olhando muito para cima ou para baixo) */
export function olhar(cam) {
  const e = cam.matrixWorld.elements, p = cam.projectionMatrix.elements, dx = -e[8], dy = -e[9], dz = -e[10], h = Math.hypot(dx, dz), tx = (1 + Math.abs(p[8])) / p[0], ty = (1 + Math.abs(p[9])) / p[5];
  const f = h - ty * Math.abs(dy); return f < .15 ? [0, 9] : [Math.atan2(dz, dx), Math.atan(tx / f)];
}
export const volta = a => a - 6.2831853 * Math.round(a / 6.2831853);
