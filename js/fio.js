// Chicote como corda de verdade: até 32 nós, comprimento exato (não estica) e sem tremer. Só conta, não desenha; roda também no Node.
/* A linha só puxa: frouxa, sai da conta. Dentro da água cada parte vai para a sua velocidade de descida; no ar cai com o próprio peso.
   Metros e segundos; água em y = 0. */
export const NMAX = 32;
export function criarFio() {
  const A = () => new Float64Array(NMAX), X = A(), Y = A(), Z = A(), VX = A(), VY = A(), VZ = A(), AX = A(), AY = A(), AZ = A(), W = A(), CH = new Float64Array(NMAX).fill(-99), nx = A(), ny = A(), nz = A(), C = A(), a = A(), b = A(), c = A(), r = A(), lam = A(), on = new Uint8Array(NMAX);
  const F = { X, Y, Z, VX, VY, VZ, CH, n: 0, L: 0, novo: 1 }; let t0 = [0, 0, 0];
  /** muda o comprimento sem pular: reparte os nós na curva que já existe */
  F.mede = L => { const n = Math.max(8, Math.min(NMAX, 8 + Math.round(L / .11))); if (F.n && !F.novo && (n !== F.n || L !== F.L)) { const m = F.n, px = X.slice(), py = Y.slice(), pz = Z.slice(); for (let i = 0; i < n; i++) { const u = i / (n - 1) * (m - 1), k = Math.min(m - 2, u | 0), f = u - k; X[i] = px[k] + (px[k + 1] - px[k]) * f; Y[i] = py[k] + (py[k + 1] - py[k]) * f; Z[i] = pz[k] + (pz[k + 1] - pz[k]) * f; VX[i] = VY[i] = VZ[i] = 0; } } F.n = n; F.L = L; };
  F.poe = (x, y, z) => { for (let i = 0; i < F.n; i++) { X[i] = x; Y[i] = y - F.L * i / (F.n - 1); Z[i] = z; VX[i] = VY[i] = VZ[i] = 0; } t0 = [x, y, z]; F.novo = 0; };
  const acerta = (N, sg) => { const S = N - 1; for (let s = 0; s < S; s++) { const dx = X[s + 1] - X[s], dy = Y[s + 1] - Y[s], dz = Z[s + 1] - Z[s], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9; nx[s] = dx / l; ny[s] = dy / l; nz[s] = dz / l; C[s] = l - sg; on[s] = C[s] > 0 && W[s] + W[s + 1] > 0 ? 1 : 0; }
    for (let v = 0; v < 4; v++) { for (let s = 0; s < S; s++) { if (!on[s]) { a[s] = c[s] = r[s] = 0; b[s] = 1; continue; } b[s] = (W[s] + W[s + 1]) * 1.002 + 1e-6; a[s] = s && on[s - 1] ? -W[s] * (nx[s - 1] * nx[s] + ny[s - 1] * ny[s] + nz[s - 1] * nz[s]) : 0; c[s] = s < S - 1 && on[s + 1] ? -W[s + 1] * (nx[s + 1] * nx[s] + ny[s + 1] * ny[s] + nz[s + 1] * nz[s]) : 0; r[s] = C[s]; }
      for (let s = 1; s < S; s++) { const m = a[s] / b[s - 1]; b[s] -= m * c[s - 1]; r[s] -= m * r[s - 1]; } lam[S - 1] = r[S - 1] / b[S - 1]; for (let s = S - 2; s >= 0; s--) lam[s] = (r[s] - c[s] * lam[s + 1]) / b[s]; let mal = 0; for (let s = 0; s < S; s++) if (on[s] && lam[s] < 0) { on[s] = 0; mal = 1; } if (!mal) break; }
    for (let s = 0; s < S; s++) if (on[s]) { const q = lam[s], x = nx[s] * q, y = ny[s] * q, z = nz[s] * q; X[s] += x * W[s]; Y[s] += y * W[s]; Z[s] += z * W[s]; X[s + 1] -= x * W[s + 1]; Y[s + 1] -= y * W[s + 1]; Z[s + 1] -= z * W[s + 1]; } };
  const firme = (i, j, sg) => { const x = X[i] - X[j], y = Y[i] - Y[j], z = Z[i] - Z[j], l = Math.hypot(x, y, z), q = sg * 1.004; if (l > q) { const k = q / l; X[i] = X[j] + x * k; Y[i] = Y[j] + y * k; Z[i] = Z[j] + z * k; } };
  /** topo [x,y,z]; o: { massa kg, desce m/s na água, boia 1 = a ponta fica na flor da água, onda altura da água, vx, vz corrente, fim [x,y,z] ponta presa, puxa [vx,vy,vz,força], corpo [x,z,raio,y0,y1] } */
  F.passo = (dt, tx, ty, tz, o) => { const N = F.n, e = N - 1; if (F.novo) F.poe(tx, ty, tz); let dx = tx - t0[0], dy = ty - t0[1], dz = tz - t0[2];
    if (dx * dx + dy * dy + dz * dz > 2.2 * 2.2) { for (let i = 0; i < N; i++) { X[i] += dx; Y[i] += dy; Z[i] += dz; VX[i] = VY[i] = VZ[i] = 0; } t0 = [tx, ty, tz]; dx = dy = dz = 0; } // o topo mudou de lugar de repente: leva tudo junto
    const sub = Math.min(14, Math.max(1, Math.ceil(dt * 150), Math.ceil(Math.hypot(dx, dy, dz) / Math.max(.06, F.L * .25)))), h = dt / sub, sg = F.L / e, m = o.massa || .01, fio = Math.max(.0002, m * .02), on1 = o.onda || 0, fim = o.fim, fx = X[e], fy = Y[e], fz = Z[e], q = o.puxa, B = o.corpo;
    for (let i = 0; i < N; i++) W[i] = i === 0 || i === e && fim ? 0 : i === e ? 1 / m : 1 / fio; let ex = 0, ey = 0, ez = 0; if (fim) { ex = fim[0]; ey = fim[1]; ez = fim[2]; const x = ex - tx, y = ey - ty, z = ez - tz, l = Math.hypot(x, y, z), k = F.L * .995 / (l || 1); if (k < 1) { ex = tx + x * k; ey = ty + y * k; ez = tz + z * k; } }
    for (let k = 1; k <= sub; k++) { const u = k / sub; for (let i = 0; i < N; i++) { AX[i] = X[i]; AY[i] = Y[i]; AZ[i] = Z[i]; }
      for (let i = 1; i < N; i++) { if (!W[i]) continue; const ult = i === e; if (Y[i] < on1 + .001) { const kk = 1 - Math.exp(-h * (ult ? 5 : 11)), so = o.boia ? 1 : 0; let gy = ult ? -(o.desce ?? .3) : -.05, gx = o.vx || 0, gz = o.vz || 0; if (so) gy = Math.max(-.4, Math.min(.4, (on1 - .002 * (1 - i / e) - Y[i]) * 9)); if (ult && q) { gx = q[0]; gy = q[1]; gz = q[2]; } VX[i] += (gx - VX[i]) * kk; VY[i] += (gy - VY[i]) * kk; VZ[i] += (gz - VZ[i]) * kk; } else { const kk = Math.exp(-h * (ult ? o.ar ?? .42 : 2.2)); VX[i] *= kk; VY[i] = VY[i] * kk - 9.81 * h; VZ[i] *= kk; } X[i] += VX[i] * h; Y[i] += VY[i] * h; Z[i] += VZ[i] * h; }
      X[0] = t0[0] + dx * u; Y[0] = t0[1] + dy * u; Z[0] = t0[2] + dz * u; if (fim) { X[e] = fx + (ex - fx) * u; Y[e] = fy + (ey - fy) * u; Z[e] = fz + (ez - fz) * u; }
      for (let i = 1; i < e; i++) { const w = .10; X[i] += ((X[i - 1] + X[i + 1]) / 2 - X[i]) * w; Y[i] += ((Y[i - 1] + Y[i + 1]) / 2 - Y[i]) * w; Z[i] += ((Z[i - 1] + Z[i + 1]) / 2 - Z[i]) * w; } // náilon não faz quina nem nó
      const bate = () => { for (let i = 1; i < N; i++) { if (!W[i]) continue; if (B && Y[i] > B[3] && Y[i] < B[4]) { const x = X[i] - B[0], z = Z[i] - B[1], d = Math.hypot(x, z); if (d < B[2]) { const g = B[2] / (d || 1e-6); X[i] = B[0] + (d ? x : 1e-6) * g; Z[i] = B[1] + z * g; } } if (Y[i] < CH[i]) { Y[i] = CH[i]; const f = Math.exp(-h * 7); X[i] = AX[i] + (X[i] - AX[i]) * f; Z[i] = AZ[i] + (Z[i] - AZ[i]) * f; } } };
      acerta(N, sg); bate(); acerta(N, sg); acerta(N, sg); for (let i = 1; i < N; i++) if (W[i] && Y[i] < CH[i]) Y[i] = CH[i];
      if (!fim) for (let i = 1; i < N; i++) firme(i, i - 1, sg); else for (let v = 0; v < 2; v++) { for (let i = 1; i < e; i++) firme(i, i - 1, sg); for (let i = e - 1; i > 0; i--) firme(i, i + 1, sg); } // tranco forte: o que a conta não fechou, fecha aqui
      const ih = 1 / h; for (let i = 0; i < N; i++) { VX[i] = (X[i] - AX[i]) * ih; VY[i] = (Y[i] - AY[i]) * ih; VZ[i] = (Z[i] - AZ[i]) * ih; const v = Math.hypot(VX[i], VY[i], VZ[i]); if (v > 45) { const g = 45 / v; VX[i] *= g; VY[i] *= g; VZ[i] *= g; } } }
    t0 = [tx, ty, tz]; };
  /** quanto do chicote está esticado, 0 a 1 */
  F.teso = () => { const e = F.n - 1; return Math.hypot(X[e] - X[0], Y[e] - Y[0], Z[e] - Z[0]) / F.L; };
  F.soma = () => { let s = 0; for (let i = 1; i < F.n; i++) s += Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1], Z[i] - Z[i - 1]); return s; };
  return F;
}
