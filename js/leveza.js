// Segura o peso do quadro: quando a vista passa do teto de triângulos, folha e capim de perto ficam menos numerosos (e um pouco maiores); quando sobra, voltam. (dono: natureza)
// O teto vale sem contar o pescador, mas a conta toda, com ele, fica em até TOTAL (na captura ele, o peixe e o passaguá somam muito). Celular fraco tem teto menor: pouca memória, #leve no endereço, ou o jogo já baixou a nitidez por estar lento (N.grau).
import { REPRESA } from './lago.js';
const TOTAL = REPRESA ? 435e3 : 325e3, TETO = REPRESA ? [385e3, 330e3, 270e3] : [265e3, 230e3, 190e3]; // alto, normal, leve
export function criarLeveza({ N, perto, estrutura, op, pescador }) {
  const fraco = op.has('leve') || (navigator.deviceMemory || 8) <= 3; // o iPhone não informa a memória e pode dizer que tem só 4 núcleos: ali quem decide é N.grau
  const L = { fraco, teto: 0, q: 1, liga: !op.has('semleveza') }; let espera = 0, ult = null, vez = 0, gente = 0;
  const poe = q => { L.q = q; perto.qualidade = q; if (estrutura) estrutura.qualidade = Math.max(.6, q); };
  if (fraco && L.liga) poe(.62);
  L.atualizar = dt => { if (!L.liga || !N.conta || N.conta === ult) return; ult = N.conta; /* conta nova a cada quadro desenhado: sem quadro novo não mexe */ const g = N.grau || 0, t = N.conta.tri - (vez++ % 40 || !pescador ? gente : gente = pescador()); L.teto = Math.min(TETO[fraco || g > 1 ? 2 : g ? 1 : 0], TOTAL - gente); const max = fraco || g > 1 ? .62 : g ? .8 : 1;
    if (L.q > max) return poe(max); if (!(t > 0)) return;
    // desce logo, na medida do que passou; sobe devagar e só com folga, para a folhagem não ficar piscando
    if (t > L.teto) { poe(Math.max(.34, L.q * Math.max(.80, 1 - (t / L.teto - 1) * 1.3 - .01))); espera = 2.5; } else if ((espera -= dt) < 0 && L.q < max && t < L.teto * .86) poe(Math.min(max, L.q + dt * .12)); };
  return L;
}
