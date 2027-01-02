import './qual.js';
import { desiste, abriu } from './rede.js'; // antes de tudo: internet que falha
import { REPRESA, MEIO, REG } from './lago.js'; // lago2: decide o lago antes de tudo
import * as THREE from './three.module.js';
import { economia } from './nitidez.js';
import { criarNucleo, criarGravador } from './nucleo.js';
import { G, auto, tempo, mudaClima, passaClima, nuvemEm, ABRE } from './glob.js';
const $ = s => document.querySelector(s), celular = matchMedia('(pointer:coarse)').matches, op = new URLSearchParams(location.search + '&' + location.hash.slice(1));
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .08, REPRESA ? 1600 : 600), Q = { celular }; cam.position.set(.9, 2.5, 5.6); cam.lookAt(.9, 1, -8); cam.layers.enable(1);
const barra = f => { $('#barra i').style.width = Math.round(f * 100) + '%'; FLUXO && FLUXO.progresso(f); };
const falha = (e, onde) => { console.error(onde, e); desiste(e, onde); };
let P = {}, N, grava, roda = false, parado = false;
if (REPRESA) { const { LAGOS } = await import('./lagos.js'), h = $('#abre h1'), p = $('#abre p'); h.textContent = LAGOS.represa.nome; p.textContent = LAGOS.represa.frase; } // lago2: nome do lugar na abertura
// fluxo do jogo: abertura -> cabana -> lago (js/fluxo.js). Os testes automáticos entram direto no lago (#passo=...), como antes; com cabana=1 eles passam pelo fluxo inteiro
const FLUXO = op.has('cabana') || !op.has('passo') && !op.has('direto') ? await (await import('./fluxo.js')).criarFluxo({ op, Q }) : null;
async function inicio() {
  N = await criarNucleo($('#c'), { celular, dpr: +op.get('dpr') || 0 }); if (FLUXO) await FLUXO.cabana({ N, Q, op }); grava = criarGravador(N); Q.N = N; /* foto */ const r = N.r, tam = () => { const w = innerWidth, h = innerHeight; N.tamanho(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); FLUXO && FLUXO.tamanho(w, h); }; addEventListener('resize', tam); tam(); barra(.06);
  const passo = async (nome, onde, f, ate) => { if (FLUXO && nome !== 'perto') await FLUXO.folga(); try { P[nome] = await f(); } catch (e) { falha(e, onde); throw e; } barra(ate); };
  const a = { renderer: r, scene: cena, cam, Q };
  await Promise.all([passo('longe', 'fundo', async () => (await import('./longe.js')).criarLonge(a), .45), passo('perto', 'margem', async () => (await import('./perto.js')).criarPerto(a), .65)]);
  if (P.longe.env) cena.environment = P.longe.env;
  if (MEIO) await passo('meio', 'margens', async () => (await import('./meio_represa.js')).criarMeio({ ...a, ...P }), .67); // lago2: margens de verdade para quem sai de caiaque
  await passo('estrutura', 'quiosque', async () => (await (REPRESA ? import('./estrutura_represa.js') : import('./estrutura_casa.js'))).criarEstrutura({ ...a, perto: P.perto }), .70); // estrutura: antes da pescaria, porque muda perto.piso, luzEm e obstaculos
  { const m = await import('./mata.js'); m.criarInsetos(cena); if (!REPRESA) { P.longe.antes = c => P.perto.antes(c); P.longe.mata.planta(P.perto.verde.arvores); } } // lago da cabana: chão e capim escolhidos para cada câmera; a mata de volta também faz sombra
  P.solBaixo = (await import('./sol.js')).criarSol({ ...a, ...P }); tempo.aoSol = P.solBaixo.muda; { const { opcoes } = await import('./tempoluz.js'); opcoes(op); } const HORA = op.get('hora') || (op.has('passo') && !op.has('tempoh') && !op.has('dia') && !op.has('clima') ? ABRE : 'auto'); /* tempo: o jogo abre no automático; os testes, no sol de sempre */ mudaClima(HORA, true); // o primeiro quadro já sai nessa hora
  await passo('cerca', 'cerca', async () => { if (!REPRESA) return null; /* na cabana quem segura é o mato */ try { return (await import('./cerca.js')).criarCerca({ ...a, ...P }); } catch (e) { console.warn('sem cerca', e); return null; } }, .72); // cerca no fundo do terreno, onde ele para de andar
  const sol = new THREE.DirectionalLight(new THREE.Color().setRGB(1, .9505, .8346), 9.49); sol.position.copy(G.uSol.value).multiplyScalar(30); cena.add(sol, sol.target); P.sol = sol;
  await passo('agua', 'água', async () => (await import('./agua.js')).criarAgua(a), .75);
  await passo('pesca', 'pescador', async () => (await import('./pescaria.js')).criarPescaria({ ...a, ...P, painel: $('#painel') }), .92);
  P.tv = (await import('./tv.js')).criarTV({ painel: $('#painel'), P: window.T.P, estado: () => P.pesca.estado() }); // modo TV
  await passo('margem', 'beira', async () => { try { return await (await (REPRESA ? import('./margem.js') : import('./beira_casa.js'))).criarMargem({ ...a, ...P }); } catch (e) { console.warn('sem beira', e); return null; } }, .93); { const h = HORA; mudaClima(h, true); passaClima(.01); P.solBaixo.comeca(); mudaClima(h, true); } /* a sombra do sol baixo se faz aqui, atrás da barra; a segunda chamada é para clima.js acertar a luz do pescador */ // beira: faixa molhada, pedras, mato alto, taboa, aguapé
  await passo('enseadas', 'enseadas', async () => { if (REPRESA || op.has('semenseadas')) return null; try { return (await import('./enseadas.js')).criarEnseadas({ ...a, ...P }); } catch (e) { console.warn('sem enseadas', e); return null; } }, .932); // natureza: vitória-régia, aguapé, taboa e galho caído
  await passo('vida', 'bichos', async () => { try { return await (await import('./vida.js')).criarVida({ ...a, ...P }); } catch (e) { console.warn('sem bichos', e); return null; } }, .935);
  P.fusao = (await import('./fusao.js')).criarFusao({ tela: N.r.domElement, tempo, repete: () => N.repete && N.repete(), pode: () => N.repete && !N.revela && !(FLUXO && FLUXO.naCabana()) }); // tempo: troca suave
  P.noite = (await import('./noite.js')).criarNoite({ ...a, ...P, lampada: P.estrutura.lampada }); // tempo: poste e luzes de noite
  try { P.leveza = (await import('./leveza.js')).criarLeveza({ N, op, ...P, pescador: () => { const g = window.T && T.corpo && T.corpo.grupo; let n = 0; g && g.traverseVisible(o => { const q = o.isMesh && o.geometry, i = q && (q.index || q.attributes.position); if (i) n += Math.min(i.count, q.drawRange.count) / 3; }); return n; } }); } catch (e) { console.warn('sem leveza', e); } // natureza: teto de triângulos
  await N.aquece(cena, cam); barra(1); roda = true; if (!FLUXO) requestAnimationFrame(quadro);
}
let ant = 0, t = 0; const passoFixo = +op.get('passo') || 0;
function quadro(agora) {
  requestAnimationFrame(quadro); if (parado || N && N.revela /* foto em alta: tudo parado */ || !roda && !(FLUXO && FLUXO.naCabana())) { ant = agora; return; } if (N && !passoFixo && !N.horaDoQuadro(agora - ant)) return; const real = ant ? (agora - ant) / 1000 : 1 / 60; ant = agora; const dt = passoFixo || Math.min(.05, real); if (FLUXO && FLUXO.naCabana()) { if (roda && FLUXO.provando()) { avanca(dt); N.ritmo(real); } else FLUXO.quadro(dt); return; } avanca(dt); if (!passoFixo) { N.ritmo(real); grava.anota(real); }
}
function avanca(dt) { if (N.revela) return; t += dt; G.uT.value = t; P.pesca.atualizar(dt, t); P.tv && P.tv.atualizar(); P.perto.atualizar(dt, t); P.longe.atualizar(dt, t); P.agua.atualizar(dt, t); P.meio && P.meio.atualizar(dt, t, P.agua); P.solBaixo.atualizar(dt); P.noite.atualizar(dt, auto.on ? auto.c.sol.el : 30, G.uPinga ? G.uPinga.value : 0); pisa(); const pv = FLUXO && FLUXO.provando(); if (pv) pv.poe(cam, dt); olha(dt); N.quadro(cena, cam, P.agua.refletir); if (pv) pv.tira(cam); P.fusao && P.fusao(); P.leveza && P.leveza.atualizar(dt); }
// onde estão as solas dos pés, para o contato no chão
function pisa() { const c = window.T && window.T.corpo, s = c && c.pessoa; if (!s || !s.i) return; const h = c.rumo || 0, S = Math.sin(h), Q = Math.cos(h); ['peL', 'peR'].forEach((n, k) => { const p = s.p[s.i[n]]; if (p) G.uPe.value[k].set(c.pos.x - p.x * Q + (p.z + .07) * S, c.pos.y + p.y - .08, c.pos.z - p.x * S - (p.z + .07) * Q); }); }
// o olho se acostuma: abre na sombra da mata, fecha no claro
let olho = 1; const oF = new THREE.Vector3();
function olha(dt) { if (!P.perto.luzEm) return; cam.getWorldDirection(oF); let s = 0, e = 0; for (const [d, p] of [[1.5, .3], [5, .4], [9, .3]]) { const x = cam.position.x + oF.x * d, z = cam.position.z + oF.z * d; if (x < REG.x0 + 1 || x > REG.x0 + REG.w - 1 || z < REG.z0 || z > REG.z0 + REG.h - 1) s += p; else { const l = P.perto.luzEm(x, z); s += p * l.ceu; if (!REPRESA && G.uSolV.value > .5 && G.uSolC.value.x > .05) e += p * (1 - l.sol); /* de manhã e debaixo da copa: na sombra, sem escurecer a tela */ } } const q = 1 + .22 * Math.max(0, 1 - s * 1.15) + .34 * e * e * Math.min(1, G.uSolC.value.x * 3) + .10 * (1 - nuvemEm(cam.position.x, cam.position.z)); olho += (q - olho) * (1 - Math.exp(-dt / (q > olho ? 1.1 : .55))); N.olho = olho; }
addEventListener('visibilitychange', () => { parado = document.hidden; ant = 0; });
$('#entrar').onclick = () => { $('#abre').classList.add('sai'); $('#bt-teste').hidden = !op.has('passo'); /* o botão de teste só aparece nos testes */ P.pesca.comecar && P.pesca.comecar(); setTimeout(() => { $('#abre').hidden = true; }, 800); };
$('#bt-teste').onclick = () => { $('#t-txt').textContent = grava.texto(); $('#teste').hidden = false; }; $('#t-fecha').onclick = () => { $('#teste').hidden = true; };
$('#t-mede').onclick = async e => { const b = e.target; if (b.disabled) return; b.disabled = true; $('#teste').classList.add('mede'); try { const { testaVelocidade } = await import('./velocidade.js'), r = await testaVelocidade({ PV: window.PV, avisa: (i, n) => { b.textContent = `Testando ${i} de ${n}. Não toque na tela`; } }); $('#t-txt').textContent = grava.texto() + '\n\n' + r; } catch (x) { $('#t-txt').textContent += '\nteste não terminou: ' + x.message; } $('#teste').classList.remove('mede'); b.disabled = false; b.textContent = 'Testar de novo'; };
$('#t-copia').onclick = async e => { try { await navigator.clipboard.writeText($('#t-txt').textContent); e.target.textContent = 'Copiado'; } catch (x) { e.target.textContent = 'Segure o texto e copie'; } setTimeout(() => { e.target.textContent = 'Copiar resultado'; }, 2500); };
window.PV = { FLUXO, economia, get N() { return N; }, P, cena, cam, G, THREE, avanca, para: v => { roda = !v; }, desenha: () => N.quadro(cena, cam, P.agua?.refletir) };
if (FLUXO) { $('#abre').hidden = true; requestAnimationFrame(quadro); }
inicio().then(() => { abriu(); $('#abre').classList.add('pronto'); const b = $('#entrar'); b.disabled = false; b.textContent = 'Entrar no lago'; window.PV.pronto = true; if (!op.has('passo')) import('./placa.js').then(m => m.vigia(window.PV.N.r, window.PV.cena)).catch(() => 0); FLUXO && FLUXO.lagoPronto({ P, mudaClima, cam }); import('./pausa.js').then(m => { window.PV.pausa = m.criarPausa({ FLUXO }); }).catch(e => console.warn('sem pausa', e)); }).catch(e => { if (!$('#erro').textContent) falha(e, 'início'); if (FLUXO) FLUXO.falhou($('#erro').textContent); });
