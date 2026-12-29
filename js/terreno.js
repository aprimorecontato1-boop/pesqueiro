// Forma do lago e do chão do lago aberto: a do pesqueiro está em terreno_casa.js (sem mudança), a da represa em terreno_represa.js. Jogo: x direita, y para cima, lago para -z. Metros; água em y = 0.
import { REPRESA } from './lago.js'; import * as C from './terreno_casa.js'; import * as R from './terreno_represa.js';
export { ruido, fbm } from './ruido.js';
/** distância até a beira em metros: negativa dentro da água */
export const margem = REPRESA ? R.margem : C.margem, altura = REPRESA ? R.altura : C.altura, trilha = REPRESA ? R.trilha : C.trilha;
