// Teste de velocidade: roda no próprio celular, desliga uma parte do desenho por vez e mede quanto cada uma custa. Nada fica desligado depois.
// Quem chama entrega PV (inicio.js); aqui o laço do jogo para e este toma conta dos quadros, sempre com a mesma vista.
import { G } from './glob.js';
const espera = () => new Promise(r => requestAnimationFrame(r)), meio = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
export async function testaVelocidade({ PV, avisa, seg = 2.4 }) {
  const { N, P, cena, THREE } = PV, A = N.alvo, tx = A.texture, W = innerWidth, H = innerHeight, d0 = { samples: A.samples, type: tx.type, format: tx.format, w: N.w, h: N.h }, ritmo = N.ritmo, refletir = P.agua.refletir;
  const acha = re => { const L = []; cena.traverseVisible(o => { if ((o.isMesh || o.isPoints) && re.test(o.name || '')) L.push(o); }); return L; }, esconde = re => { const L = re.map ? re : acha(re), m = L.map(o => o.layers.mask); for (const o of L) o.layers.mask = 0; return () => L.forEach((o, i) => { o.layers.mask = m[i]; }); };
  const alvo = q => { Object.assign(tx, { type: q.type ?? d0.type, format: q.format ?? d0.format }); A.samples = q.samples ?? d0.samples; A.dispose(); };
  const gente = () => { const g = window.T && T.corpo && T.corpo.grupo, L = []; g && g.traverse(o => o.isMesh && L.push(o)); return esconde(L); };
  const lados = f => { N.w = 0; const s = N.passos; N.passos = s.map(v => v * f); N.tamanho(W, H); return () => { N.w = 0; N.passos = s; N.tamanho(W, H); }; };
  const casos = [
    ['tudo ligado', null],
    ['sem reflexo da água', () => { P.agua.refletir = () => {}; return () => { P.agua.refletir = refletir; }; }],
    ['sem sombra do pescador', () => { G.semSombra = true; return () => { G.semSombra = false; }; }],
    ['sem bordas suaves', () => { alvo({ samples: 0 }); return () => alvo({}); }],
    ['bordas suaves 2x', () => { alvo({ samples: 2 }); return () => alvo({}); }],
    ['cor compacta', () => { alvo({ type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat }); return () => alvo({}); }],
    ['sem árvores e mato', () => esconde(/^(tronco|folhas|copa|verde|capim|enseada|mata|miolo)/)],
    ['sem chão e pedras', () => esconde(/^(chao|margem)/)],
    ['sem pescador', gente],
    ['metade dos pontos', () => lados(.707)],
    ['nada na tela', () => { const v = cena.children.map(o => o.visible); cena.children.forEach(o => { o.visible = false; }); P.agua.refletir = () => {}; G.semSombra = true; return () => { cena.children.forEach((o, i) => { o.visible = v[i]; }); P.agua.refletir = refletir; G.semSombra = false; }; }],
    ['tudo ligado de novo', null]];
  const R = []; PV.para(true); N.ritmo = () => {};
  try {
    for (let i = 0; i < casos.length; i++) { const [nome, faz] = casos[i]; avisa && avisa(i + 1, casos.length, nome); let volta = null, erro = ''; try { volta = faz && faz(); } catch (e) { erro = ' (não deu)'; } const q = [], js = []; let ant = 0, k = 0; const ini = performance.now();
      try { while (performance.now() - ini < seg * 1000 || q.length < (PV.poucos || 6)) { const t = await espera(); if (document.hidden) { ant = 0; continue; } const a = performance.now(); PV.avanca(1 / 60); js.push(performance.now() - a); if (ant && ++k > 3) q.push(t - ant); ant = t; if (performance.now() - ini > 9000) break; } } catch (e) { erro = ' (falhou: ' + String(e.message).slice(0, 60) + ')'; }
      finally { volta && volta(); } R.push({ nome, ms: meio(q), js: meio(js), erro }); }
  } finally { N.ritmo = ritmo; P.agua.refletir = refletir; G.semSombra = false; PV.para(!!(PV.pausa && PV.pausa.on)); /* começou pausado, termina pausado */ }
  const base = (R[0].ms + R[R.length - 1].ms) / 2; return ['PARTE POR PARTE (milésimos por quadro)', `base: ${base.toFixed(0)} ms, processador ${R[0].js.toFixed(0)} ms, imagem ${d0.w}x${d0.h}`, ...R.map(r => `${r.nome}: ${r.ms.toFixed(0)} (processador ${r.js.toFixed(0)})${r.erro}`)].join('\n');
}
