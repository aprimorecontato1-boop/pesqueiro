// abre o lago ou o rio (js/rumo.js já decidiu)
import(window.RIO ? './rio/inicio_rio.js' : './inicio.js').catch(e => { console.error(e); const p = document.querySelector('#erro'); if (p && !p.textContent) p.textContent = 'O jogo não carregou. Confira a internet e abra de novo.'; });
