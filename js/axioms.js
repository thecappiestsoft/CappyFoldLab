/* CappyFoldLab – siedem aksjomatów Huzity–Hatoriego. Każda funkcja zwraca listę możliwych linii zgięcia. © 2026 CappySoft.pl, MIT */
(function (F) {
  'use strict';
  const G = F.geom, { dot, cross, sub, add, mul, dist } = G;
  /* Pierwiastki rzeczywiste a t³ + b t² + c t + d, rosnąco, dopracowane metodą Newtona */
  function roots(a, b, c, d) {
    const m = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)); if (m < 1e-14) return []; let r = [];
    if (Math.abs(a) < 1e-12 * m) {
      if (Math.abs(b) < 1e-12 * m) r = Math.abs(c) < 1e-12 * m ? [] : [-d / c];
      else { const D = c * c - 4 * b * d; if (D > -1e-14 * m * m) { const s = Math.sqrt(Math.max(0, D)), q = -(c + (c < 0 ? -s : s)) / 2; r = q === 0 ? [0] : [q / b, d / q]; } }
    } else {
      const A = b / a, B = c / a, C = d / a, p = B - A * A / 3, q = 2 * A * A * A / 27 - A * B / 3 + C, D = q * q / 4 + p * p * p / 27, s = -A / 3;
      if (Math.abs(p) < 1e-13 && Math.abs(q) < 1e-13) r = [s];
      else if (D > 1e-15) { const w = Math.sqrt(D), u = Math.cbrt(-q / 2 + (q > 0 ? -w : w)); r = [s + u - (u ? p / (3 * u) : 0)]; }
      else { const w = 2 * Math.sqrt(-p / 3), f = Math.acos(Math.max(-1, Math.min(1, 3 * q / (p * w)))) / 3; r = [0, 1, 2].map(k => s + w * Math.cos(f - 2 * Math.PI * k / 3)); }
    }
    r = r.map(t => { for (let i = 0; i < 8; i++) { const f = ((a * t + b) * t + c) * t + d, g = (3 * a * t + 2 * b) * t + c; if (Math.abs(g) < 1e-9 * m) break; t -= f / g; } return t; }).sort((x, y) => x - y);
    return r.filter((t, i) => !i || t - r[i - 1] > 1e-9);
  }
  /* Kierunek prostej w prawo (pionowej w górę), żeby kolejność rozwiązań nie zależała od zapisu prostej */
  const right = L => { const u = G.dir(L); return u[0] < -1e-9 || (Math.abs(u[0]) <= 1e-9 && u[1] < 0) ? mul(u, -1) : u; };
  const A = {
    1: (p, q) => [G.line(p, q)],
    2: (p, q) => [G.bisector(p, q)],
    3: (L, M) => { const k = cross(L.n, M.n), s = dot(L.n, M.n); if (Math.abs(k) < 1e-9) return [{ n: L.n, d: (L.d + Math.sign(s) * M.d) / 2 }]; const o = G.meet(L, M), a = right(L), b = right(M); return [G.line(o, add(o, add(a, b))), G.line(o, add(o, sub(a, b)))]; },
    4: (p, L) => [G.lineN(G.dir(L), p)],
    5: (p, c, L) => { /* p trafia na L, zgięcie przechodzi przez c */
      const s = G.side(L, c), r = dist(p, c), h = r * r - s * s; if (h < -1e-12) return []; const f = sub(c, mul(L.n, s)), w = Math.sqrt(Math.max(0, h)), u = right(L);
      return (w < 1e-7 ? [0] : [-w, w]).map(t => add(f, mul(u, t))).map(q => dist(p, q) < 1e-9 ? G.line(p, c) : G.bisector(p, q));
    },
    6: (p, L, q, M) => { /* p trafia na L, q na M: równanie trzeciego stopnia dla położenia p' = o + t·u */
      const u = right(L), o = G.base(L), c0 = sub(o, p), k = G.side(M, q);
      const cc = [dot(u, u), 2 * dot(u, c0), dot(c0, c0)], w = sub(q, p), wc = [dot(w, u), dot(w, c0)], nc = [dot(M.n, u), dot(M.n, c0)];
      const g = [-cc[0], 2 * wc[0] - cc[1], 2 * wc[1] - cc[2]]; /* 2(q − m)·c, gdzie m = (p + p')/2 */
      return roots(-g[0] * nc[0], k * cc[0] - g[0] * nc[1] - g[1] * nc[0], k * cc[1] - g[1] * nc[1] - g[2] * nc[0], k * cc[2] - g[2] * nc[1]).map(t => add(o, mul(u, t))).filter(P => dist(P, p) > 1e-7).map(P => G.bisector(p, P));
    },
    7: (p, L, M) => { const u = G.dir(M), k = dot(L.n, u); if (Math.abs(k) < 1e-9) return []; const t = -G.side(L, p) / k; return [Math.abs(t) < 1e-9 ? G.lineN(u, p) : G.lineN(u, add(p, mul(u, t / 2)))]; }
  };
  /* Kolejność rozwiązań z pick jest stała: 3 – dwie dwusieczne, 5 i 6 – według położenia obrazu na prostej */
  F.axioms = { solve: A, roots };
})(typeof window === 'undefined' ? globalThis.CFL : window.CFL);
