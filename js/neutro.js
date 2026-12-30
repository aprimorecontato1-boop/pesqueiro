// Rosto neutro: o molde nasceu com os cantos da boca erguidos. Aqui eles descem e entram um pouco, na pele e na barba, com a mesma conta.
const CX = .029, CY = 1.6165, SX = .0125, SY = .0125, DESCE = .0050, ENTRA = .0016;
export function neutro(p) {
  for (let i = 0; i < p.length; i += 3) { const y = p[i + 1]; if (y < 1.575 || y > 1.66 || p[i + 2] < .045) continue; const s = p[i] < 0 ? -1 : 1, a = (p[i] * s - CX) / SX, b = (y - CY) / SY, w = Math.exp(-.5 * (a * a + b * b)); p[i] -= s * ENTRA * w; p[i + 1] -= DESCE * w; }
  return p;
}
