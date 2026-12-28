// Malhas e luz do cenário viajam comprimidas dentro de um JSON: abre em qualquer celular, inclusive por link público.
// Bytes separados em planos (w) antes do gzip: a mesma informação com um terço do tamanho.
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], OR = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
// celular antigo, sem descompressor próprio
export function infla(s, n) {
  const o = new Uint8Array(n); let p = 10, b = 0, k = 0, q = 0, fim = 0; const bits = c => { while (k < c) { b |= s[p++] << k; k += 8; } const v = b & (1 << c) - 1; b >>>= c; k -= c; return v; };
  const arv = L => { const c = new Uint16Array(16), f = new Uint16Array(16), y = new Uint16Array(L.length); for (const l of L) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) f[i] = f[i - 1] + c[i - 1]; L.forEach((l, i) => { if (l) y[f[l]++] = i; }); return { c, y }; };
  const le = t => { let v = 0, a = 0, i = 0; for (let l = 1; l < 16; l++) { v |= bits(1); const c = t.c[l]; if (v - c < a) return t.y[i + v - a]; i += c; a = a + c << 1; v <<= 1; } throw new Error('dados'); };
  while (!fim) {
    fim = bits(1); const t = bits(2); if (!t) { b = k = 0; const l = s[p] | s[p + 1] << 8; p += 4; o.set(s.subarray(p, p + l), q); p += l; q += l; continue; }
    let A, D; if (t === 1) { A = arv(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); D = arv(new Array(30).fill(5)); } else { const a = bits(5) + 257, d = bits(5) + 1, c = bits(4) + 4, L = new Array(19).fill(0); for (let i = 0; i < c; i++) L[OR[i]] = bits(3); const T = arv(L), R = []; while (R.length < a + d) { const y = le(T); if (y < 16) R.push(y); else { const v = y === 16 ? R[R.length - 1] : 0; let m = y === 16 ? 3 + bits(2) : y === 17 ? 3 + bits(3) : 11 + bits(7); while (m--) R.push(v); } } A = arv(R.slice(0, a)); D = arv(R.slice(a)); }
    for (;;) { const y = le(A); if (y < 256) o[q++] = y; else if (y === 256) break; else { let l = LB[y - 257] + bits(LX[y - 257]); const z = le(D), d = DB[z] + bits(DX[z]); while (l--) { o[q] = o[q - d]; q++; } } }
  }
  return o;
}
export async function bin(u) {
  const r = await fetch(u); if (!r.ok) throw new Error(u); const { n, w, d } = await r.json(), t = atob(d), s = new Uint8Array(t.length); for (let i = 0; i < s.length; i++) s[i] = t.charCodeAt(i);
  let a = null; if (typeof DecompressionStream !== 'undefined') try { a = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch (e) { a = null; } if (!a || a.length !== n) a = infla(s, n);
  if (w < 2) return a.buffer; const m = n / w | 0, o = new Uint8Array(n); for (let j = 0, i = 0; j < w; j++) for (let k = j; i < (j + 1) * m; i++, k += w) o[k] = a[i]; o.set(a.subarray(m * w), m * w); return o.buffer;
}
