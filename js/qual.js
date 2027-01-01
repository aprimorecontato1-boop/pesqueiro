// Qual lago abrir: tem de rodar antes de todo o resto (é o primeiro import de inicio.js), porque os módulos do lago leem globalThis.LAGO ao carregar.
const op = new URLSearchParams(location.search + '&' + location.hash.slice(1)), le = f => { try { return f(); } catch (e) { return null; } };
const ida = le(() => sessionStorage.getItem('pesqueiro.ida')) || (/^#[a-z0-9]+$/.test(location.hash) ? location.hash.slice(1) : null), guardado = le(() => JSON.parse(localStorage.getItem('pesqueiro.caderno.1')).escolha.lago);
le(() => sessionStorage.removeItem('pesqueiro.ida')); globalThis.IDA = ida; // ida: veio da cabana trocando de lago, entra direto
{ const salvo = ida || (op.has('passo') ? '' : guardado); globalThis.LAGO = String(op.get('lago') || (salvo === 'represa' || ['rio', 'patria', 'pantanal'].includes(salvo) && !window.RIO ? '' : salvo) || 'pesqueiro'); } // represa: em breve (lagos.js), só abre pelo endereço de teste
if (globalThis.LAGO === 'represa') { const p = document.querySelector('#abre p'); if (p) p.textContent = p.textContent.replace('Catorze peixes no lago', 'Represa: água grande, trapiche de tábua e caiaque. Catorze peixes'); } // enquanto carrega, diz para onde vai
