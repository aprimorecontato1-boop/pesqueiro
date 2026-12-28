// internet de celular falha: cada arquivo tem 5 tentativas antes de o jogo desistir. Entra antes de tudo (js/inicio.js)
import { ImageLoader } from './three.module.js';
const PAUSA = [400, 1000, 2200, 4500], dorme = ms => new Promise(r => setTimeout(r, ms)), busca = window.fetch.bind(window);
export const nome = u => String(u && u.url || u).split(/[?#]/)[0].split('/').slice(-2).join('/');
window.fetch = async (u, o) => {
  if (o && o.method && o.method !== 'GET') return busca(u, o);
  for (let k = 0; ; k++) try { const r = await busca(u, o); if (!r.ok && (r.status >= 500 || r.status === 408 || r.status === 429)) throw new Error(r.status); const b = await r.arrayBuffer(); return new Response(r.status === 204 ? null : b, { status: r.status, headers: r.headers }); } // lê até o fim aqui: queda no meio do arquivo também conta
  catch (e) { if (o && o.signal && o.signal.aborted) throw e; if (k >= PAUSA.length) throw new Error(nome(u)); await dorme(PAUSA[k]); }
};
export const insiste = async f => { for (let k = 0; ; k++) try { return await f(); } catch (e) { if (k >= PAUSA.length) throw e; await dorme(PAUSA[k]); } };
const carrega = ImageLoader.prototype.load; ImageLoader.prototype.load = function (u, ok, anda, erro) { let k = 0; const vai = () => carrega.call(this, u, ok, anda, () => { if (k < PAUSA.length) setTimeout(vai, PAUSA[k++]); else if (erro) erro(new Error(nome(u))); }); return vai(); };
// falhou mesmo assim: recarrega sozinho uma vez e depois mostra o botão
export function desiste(e, onde) {
  let n = 0; try { n = +sessionStorage.getItem('pesqueiro.volta') || 0; } catch (_) {} const arq = e && e.message && e.message.length < 60 ? ': ' + e.message : '';
  const el = document.querySelector('#erro'); el.textContent = 'A internet falhou ao baixar o jogo (' + onde + arq + ').';
  if (n < 1) { try { sessionStorage.setItem('pesqueiro.volta', n + 1); } catch (_) { n = 1; } if (n < 1) { el.textContent += ' Tentando de novo.'; setTimeout(() => location.reload(), 1500); return; } }
  if (!document.querySelector('#de-novo')) { const b = document.createElement('button'); b.id = 'de-novo'; b.textContent = 'Tentar de novo'; b.style.cssText = 'display:block;margin-top:12px'; b.addEventListener('click', () => location.reload()); el.after(b); }
}
export const abriu = () => { try { sessionStorage.removeItem('pesqueiro.volta'); } catch (_) {} };
