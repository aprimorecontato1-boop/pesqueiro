// Noite no lago da cabana: lampião da varanda e lampião da ponta do trapiche alcançando o chão e a água em volta, vaga-lumes e a luzinha da boia. Nenhum poste e nenhuma casa na outra margem.
// A luz das lâmpadas entra em todos os desenhos de perto por um trecho só (glob.js, LAMPADAS) e na água (agua.js). Aqui ficam os objetos e quem acende.
import * as THREE from './three.module.js';
import { G, fx, sstep, clamp } from './glob.js'; import { LAMPIOES } from './lago.js';
const val = v => ({ value: v });
export function criarNoite({ scene, cam, perto, estrutura, lampada }) {
  const N = { on: 0 }, noPesq = (globalThis.LAGO || 'pesqueiro') === 'pesqueiro';
  const lamp = LAMPIOES[0]; // lampião do trapiche (js/trapiche_casa.js)
  // pontos de luz: 0 = boia, depois os lampiões, depois vaga-lumes
  const casas = LAMPIOES.map(l => [l.x, l.y, l.z, .30]), NV = 26, n = 1 + casas.length + NV, p = new Float32Array(n * 3), k = new Float32Array(n * 3), sr = i => { const a = Math.sin(i * 127.1) * 43758.5; return a - Math.floor(a); };
  casas.forEach((c, i) => { p.set(c.slice(0, 3), (i + 1) * 3); k.set([1, c[3], i], (i + 1) * 3); }); for (let i = 0; i < NV; i++) { const q = 1 + casas.length + i, d = i % 2 ? 1 : -1; p.set(i % 3 ? [d * (2.6 + 6 * sr(i + 3)), .5 + 1.3 * sr(i + 50), -2.5 - 9 * sr(i + 90)] : [d * (3.5 + 11 * sr(i + 3)), .35 + 1.3 * sr(i + 50), -1.4 + 5 * sr(i + 90)], q * 3); k.set([2, .6 + .6 * sr(i + 7), sr(i + 11) * 40], q * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 3)); const uB = val(new THREE.Vector4()), uA = val(0), uH = val(800);
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uT: G.uT, uB, uA, uH },
    vertexShader: `attribute vec3 k;uniform float uT,uA,uH;uniform vec4 uB;varying vec4 vC;void main(){vec3 p=position;float t=k.x,a=uA,s=.05;vec3 c=vec3(1.,.62,.28);if(t<.5){p=uB.xyz;a*=uB.w;c=vec3(.42,1.6,.55);s=.085;}else if(t<1.5){s=1.9*k.y;a*=(.55+.03*sin(uT*7.+k.z*9.));c=vec3(1.9,.92,.32);}
else{p+=vec3(sin(uT*.31+k.z)*1.1+sin(uT*.9+k.z*3.)*.25,sin(uT*.43+k.z*2.)*.35,cos(uT*.27+k.z*1.7)*.9);float f=fract(uT*.16*k.y+k.z);a*=smoothstep(0.,.05,f)*smoothstep(.22,.09,f)*1.3;c=vec3(.62,1.,.22);s=.06;}
vC=vec4(c*a,t);vec4 v=viewMatrix*vec4(p,1.);gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*v;gl_PointSize=clamp(projectionMatrix[1][1]*uH*s*2.4/max(-v.z,.2),2.2,60.);}`,
    fragmentShader: 'varying vec4 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC.rgb*(exp(-r*r*26.)*3.2+exp(-r*r*5.)*.20*smoothstep(1.,.6,r)),1.);}' })); pts.name = 'luzes da noite'; pts.frustumCulled = false; pts.renderOrder = 63; pts.visible = false; scene.add(pts); N.pontos = pts;
  N.atualizar = (dt, el, chuva) => { // acende quando escurece, uma lâmpada depois da outra; em temporal muito escuro o quiosque também acende
    { const sm = window.T && window.T.som; if (sm) sm.elSol = el; N.som(sm, sstep(1, -6, el), chuva || 0); } const esc = Math.max(sstep(-.5, -5, el), .55 * sstep(.62, .3, G.uBr.value)), L = G.uLp.value, C = G.uLpC.value; N.on += (esc - N.on) * Math.min(1, dt * 1.6); const q = N.on < .004 ? 0 : N.on; if (lampada) L[0].set(lampada.x, lampada.y, lampada.z, q); { const lt = G.uT.value, fl = .965 + .02 * Math.sin(lt * 7.1) + .015 * Math.sin(lt * 17.3 + 1.3); if (lamp) L[1].set(lamp.x, lamp.y, lamp.z, sstep(.15, 1, q) * fl * .42); else L[1].w = 0; } C[0].set(1, .60, .22).multiplyScalar(1.3); C[1].set(1, .56, .19).multiplyScalar(1.9);
    G.uLpO.value = q; const a = G.uAmb.value, m = (a.x + a.y + a.z) / 3; G.uLpK.value = 1.15 / Math.max(.05, m); uA.value = q; pts.visible = noPesq && q > .01; if (!pts.visible) return;
    const b = window.T && window.T.isca, r = G.uBoiaCh.value; uH.value = innerHeight * .5; if (b && b.p && !b.noAr && b.p.y > -.3 && b.p.y < .5) uB.value.set(b.p.x, b.p.y + .07, b.p.z, sstep(.3, .9, q)); else uB.value.w = 0; };
  // grilos: três vozes finas que cantam em pulsos, feitas na hora em que a primeira noite chega
  let gri = 0; const grilo = (d, sr, voz) => { const M = d.length, seq = [[4350, 2.1, .11], [4720, 3.3, .07], [3950, 1.4, .16]][voz], [f, v, L] = seq; for (let t = 0; t < M / sr - L; t += 1 / v * (.94 + .12 * Math.random())) { const n = L * sr | 0, a = t * sr | 0, g = .10 + .05 * Math.random(); for (let i = 0; i < n; i++) { const x = i / n, p = .5 - .5 * Math.cos(6.2832 * x * Math.max(3, Math.round(L * 32))); d[a + i] += Math.sin(6.2832 * f * i / sr) * p * Math.sin(3.1416 * x) * g; } } };
  N.som = (sm, q, chuva) => { if (!sm) return; sm.noite = q; if (!sm.oficina || q < .05 && !gri) return; const o = sm.oficina(); if (!o) return; if (gri < 3) { o.laco('grilo' + gri, o.novo(6.1 + gri * 1.7, (d, sr) => grilo(d, sr, gri)), o.fundo, 0, 6.1 + gri * 1.7); gri++; return; } const v = q * (1 - .85 * clamp(chuva * 2)); o.vai('grilo0', .20 * v, 1.5); o.vai('grilo1', .11 * v, 1.5); o.vai('grilo2', .15 * v, 1.5); };
  return N;
}
