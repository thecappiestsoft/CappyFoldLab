/* CappyFoldLab – geometria 2D: wektory, proste, izometrie, podział wielokąta wypukłego, obrys sumy wielokątów. © 2026 CappySoft.pl, MIT */
(function (F) {
  'use strict';
  const EPS = 1e-9;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1], cross = (a, b) => a[0] * b[1] - a[1] * b[0], len = a => Math.hypot(a[0], a[1]);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const same = (a, b, e = 1e-7) => Math.abs(a[0] - b[0]) < e && Math.abs(a[1] - b[1]) < e;

  /* Prosta: n·p = d, n ma długość 1 */
  function line(p, q) { const v = sub(q, p), l = len(v); if (l < EPS) throw new Error('prosta: punkty się pokrywają'); const n = [-v[1] / l, v[0] / l]; return { n, d: dot(n, mid(p, q)) }; }
  const lineN = (n, p) => { const l = len(n); n = [n[0] / l, n[1] / l]; return { n, d: dot(n, p) }; };
  const side = (L, p) => dot(L.n, p) - L.d;
  const dir = L => [L.n[1], -L.n[0]];
  const base = L => mul(L.n, L.d);
  const reflect = (L, p) => { const s = 2 * side(L, p); return [p[0] - s * L.n[0], p[1] - s * L.n[1]]; };
  const bisector = (p, q) => lineN(sub(q, p), mid(p, q));
  function meet(L, M) { const D = cross(L.n, M.n); return Math.abs(D) < EPS ? null : [(L.d * M.n[1] - M.d * L.n[1]) / D, (L.n[0] * M.d - M.n[0] * L.d) / D]; }
  const sameLine = (L, M, e = 1e-7) => Math.abs(cross(L.n, M.n)) < e && Math.abs(L.d - Math.sign(dot(L.n, M.n)) * M.d) < e;

  /* Izometria [a,b,c,d,e,f]: x' = ax + cy + e, y' = bx + dy + f */
  const ID = [1, 0, 0, 1, 0, 0];
  const apply = (T, p) => [T[0] * p[0] + T[2] * p[1] + T[4], T[1] * p[0] + T[3] * p[1] + T[5]];
  const compose = (S, T) => [S[0] * T[0] + S[2] * T[1], S[1] * T[0] + S[3] * T[1], S[0] * T[2] + S[2] * T[3], S[1] * T[2] + S[3] * T[3], S[0] * T[4] + S[2] * T[5] + S[4], S[1] * T[4] + S[3] * T[5] + S[5]];
  const mirror = L => { const [x, y] = L.n, d = L.d; return [1 - 2 * x * x, -2 * x * y, -2 * x * y, 1 - 2 * y * y, 2 * d * x, 2 * d * y]; };
  const invert = T => { const e = T[4], f = T[5]; return [T[0], T[2], T[1], T[3], -(T[0] * e + T[1] * f), -(T[2] * e + T[3] * f)]; }; /* macierz ortogonalna: odwrotność = transpozycja */
  const sameT = (S, T, e = 1e-7) => S.every((v, i) => Math.abs(v - T[i]) < e);

  const area = P => { let s = 0; for (let i = 0; i < P.length; i++) s += cross(P[i], P[(i + 1) % P.length]); return s / 2; };
  const perimeter = P => P.reduce((s, p, i) => s + dist(p, P[(i + 1) % P.length]), 0);
  const centroid = P => { const o = P[0]; let a = 0, x = 0, y = 0; for (let i = 1; i + 1 < P.length; i++) { const u = sub(P[i], o), v = sub(P[i + 1], o), c = cross(u, v); a += c; x += c * (u[0] + v[0]) / 3; y += c * (u[1] + v[1]) / 3; } return Math.abs(a) < 1e-15 ? o : [o[0] + x / a, o[1] + y / a]; };
  /* Czy p leży w wielokącie wypukłym (dowolna orientacja); m > 0 wymaga odstępu od krawędzi */
  function inside(P, p, m = 0) { const s = Math.sign(area(P)); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = dist(a, b); if (l > 1e-12 && s * cross(sub(b, a), sub(p, a)) / l < m) return false; } return true; }

  /* Podział wielokąta wypukłego. dists[i] to odległość ze znakiem i-tego wierzchołka od prostej; tags[i] opisuje krawędź i → i+1.
     Zwraca {pos, neg}: {poly, tags} albo null. Wierzchołki bliżej niż eps leżą na prostej, więc nie powstają skrawki. */
  function split(poly, dists, tags, cutTag = null, eps = EPS) {
    const n = poly.length, s = dists.map(d => d > eps ? 1 : d < -eps ? -1 : 0);
    if (!s.includes(-1)) return s.includes(1) ? { pos: { poly, tags }, neg: null } : { pos: null, neg: null };
    if (!s.includes(1)) return { pos: null, neg: { poly, tags } };
    const half = k => {
      const p = [], t = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        if (s[i] === k) { p.push(poly[i]); t.push(tags[i]); if (s[j] === -k) { p.push(lerp(poly[i], poly[j], dists[i] / (dists[i] - dists[j]))); t.push(cutTag); } }
        else if (s[i] === 0) { if (s[j] === k) { p.push(poly[i]); t.push(tags[i]); } else if (s[(i + n - 1) % n] === k) { p.push(poly[i]); t.push(cutTag); } }
        else if (s[j] === k) { p.push(lerp(poly[i], poly[j], dists[i] / (dists[i] - dists[j]))); t.push(tags[i]); }
      }
      return { poly: p, tags: t };
    };
    return { pos: half(1), neg: half(-1) };
  }

  /* Słownik wierzchołków z tolerancją: ten sam punkt policzony dwiema drogami dostaje jeden numer */
  class Verts {
    constructor(e = 1e-6) { this.e = e; this.list = []; this.cells = new Map(); }
    id(p) {
      const x = Math.round(p[0] / this.e / 4), y = Math.round(p[1] / this.e / 4);
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const v of this.cells.get((x + i) + ',' + (y + j)) || []) if (same(this.list[v], p, this.e)) return v;
      const k = x + ',' + y; if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(this.list.length); this.list.push(p); return this.list.length - 1;
    }
  }

  /* Obrys sumy wielokątów wypukłych: odcinki z wnętrzem po lewej. Każdą krawędź tnie się w miejscach przecięć,
     a kawałek zostaje, gdy tylko jedna jego strona jest przykryta papierem. */
  function outline(polys) {
    const P = polys.map(p => area(p) < 0 ? p.slice().reverse() : p), box = P.map(p => [Math.min(...p.map(v => v[0])), Math.min(...p.map(v => v[1])), Math.max(...p.map(v => v[0])), Math.max(...p.map(v => v[1]))]);
    const covered = q => P.some((p, i) => q[0] > box[i][0] && q[0] < box[i][2] && q[1] > box[i][1] && q[1] < box[i][3] && inside(p, q, 1e-9));
    const V = new Verts(), seen = new Set(), segs = [];
    for (let i = 0; i < P.length; i++) for (let e = 0; e < P[i].length; e++) {
      const a = P[i][e], b = P[i][(e + 1) % P[i].length], l = dist(a, b); if (l < 1e-7) continue; const u = mul(sub(b, a), 1 / l), ts = [0, l];
      for (let j = 0; j < P.length; j++) {
        if (j === i || box[j][0] > Math.max(a[0], b[0]) + 1e-7 || box[j][2] < Math.min(a[0], b[0]) - 1e-7 || box[j][1] > Math.max(a[1], b[1]) + 1e-7 || box[j][3] < Math.min(a[1], b[1]) - 1e-7) continue;
        for (let k = 0; k < P[j].length; k++) {
          const c = P[j][k], d = P[j][(k + 1) % P[j].length], sc = cross(u, sub(c, a)), sd = cross(u, sub(d, a));
          if (Math.abs(sc) < 1e-7) ts.push(dot(u, sub(c, a))); if (sc * sd < 0 && Math.abs(sc - sd) > 1e-9) ts.push(dot(u, sub(lerp(c, d, sc / (sc - sd)), a)));
        }
      }
      ts.sort((x, y) => x - y);
      for (let k = 0; k + 1 < ts.length; k++) {
        const s = Math.max(0, ts[k]), t = Math.min(l, ts[k + 1]); if (t - s < 1e-7) continue;
        const m = add(a, mul(u, (s + t) / 2)), nn = [-u[1] * 1e-6, u[0] * 1e-6]; if (covered(sub(m, nn)) || !covered(add(m, nn))) continue;
        const p = V.id(add(a, mul(u, s))), q = V.id(add(a, mul(u, t))), key = p + '>' + q; if (p !== q && !seen.has(key)) { seen.add(key); segs.push([p, q]); }
      }
    }
    /* łączenie w pętle i sklejanie współliniowych */
    const from = new Map(); segs.forEach((s, i) => { if (!from.has(s[0])) from.set(s[0], []); from.get(s[0]).push(i); });
    const used = new Set(), loops = [];
    segs.forEach((s0, i0) => {
      if (used.has(i0)) return; const L = []; let i = i0;
      while (i !== undefined && !used.has(i)) {
        used.add(i); L.push(V.list[segs[i][0]]); const p = V.list[segs[i][0]], q = V.list[segs[i][1]], u = sub(q, p);
        i = (from.get(segs[i][1]) || []).filter(k => !used.has(k)).map(k => { const w = sub(V.list[segs[k][1]], q); return { k, a: Math.atan2(cross(u, w), dot(u, w)) }; }).sort((x, y) => y.a - x.a).map(x => x.k)[0];
      }
      const M = L.filter((p, k) => { const a = L[(k + L.length - 1) % L.length], b = L[(k + 1) % L.length]; return Math.abs(cross(sub(p, a), sub(b, p))) > 1e-9 || dot(sub(p, a), sub(b, p)) < 0; }); if (M.length > 2) loops.push(M);
    });
    let A = 0, O = 0; for (const [p, q] of segs) { A += cross(V.list[p], V.list[q]) / 2; O += dist(V.list[p], V.list[q]); }
    return { area: A, perimeter: O, loops };
  }

  F.geom = { EPS, sub, add, mul, dot, cross, len, dist, mid, lerp, same, line, lineN, side, dir, base, reflect, bisector, meet, sameLine, ID, apply, compose, mirror, invert, sameT, area, perimeter, centroid, inside, split, Verts, outline };
})(typeof window === 'undefined' ? (globalThis.CFL = globalThis.CFL || {}) : (window.CFL = window.CFL || {}));
