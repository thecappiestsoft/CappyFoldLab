/* CappyFoldLab – pomiary i rozpoznawanie „ładnej” postaci liczby. © 2026 CappySoft.pl, MIT */
(function (F) {
  'use strict';
  const G = F.geom, TOL = 1e-9, KS = [2, 3, 5, 6];
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  function nice(v) {
    if (!isFinite(v)) return null;
    for (let q = 1; q <= 64; q++) { const p = Math.round(v * q); if (Math.abs(v - p / q) < TOL) return q === 1 ? String(p).replace('-', '−') : (p < 0 ? '−' : '') + Math.abs(p) + '/' + q; }
    let best = null;
    for (let c = 1; c <= 24; c++) for (const k of KS) for (let a = -12; a <= 12; a++) { const b = Math.round((v * c - a) / Math.sqrt(k)); if (!b || Math.abs(b) > 12 || Math.abs(v - (a + b * Math.sqrt(k)) / c) >= TOL || gcd(gcd(a, b), c) > 1) continue; const w = c * 2 + Math.abs(a) + Math.abs(b) + (a ? 2 : 0); if (!best || w < best.w) best = { w, a, b, k, c }; }
    if (!best) return null; const { a, b, k, c } = best, r = n => (n === 1 ? '' : n) + '√' + k;
    const s = !a ? (b < 0 ? '−' : '') + r(Math.abs(b)) : b > 0 && a < 0 ? r(b) + ' − ' + -a : (a < 0 ? '−' : '') + Math.abs(a) + (b < 0 ? ' − ' : ' + ') + r(Math.abs(b));
    return c === 1 ? s : a ? '(' + s + ')/' + c : s + '/' + c;
  }
  const niceAngle = d => { for (let q = 1; q <= 4; q++) { const p = Math.round(d * q); if (Math.abs(d - p / q) < 1e-7) return p / q; } return null; };
  const v3 = (a, b) => [b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)], d3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const length = (a, b) => Math.sqrt(d3(v3(a, b), v3(a, b)));
  /* atan2 zamiast samego arcus cosinusa: ta sama wartość, a przy 0° i 180° bez utraty cyfr */
  function angle(at, p, q) { const u = v3(at, p), w = v3(at, q), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; return Math.atan2(Math.sqrt(d3(c, c)), d3(u, w)) * 180 / Math.PI; }
  const outline = faces => G.outline(faces.map(F.fold.world));
  /* Punkt może leżeć dokładnie na zagięciu, między dwiema ścianami tej samej warstwy, więc liczymy tuż obok niego z czterech stron */
  const stack = (polys, w) => Math.max(...[.4, 1.97, 3.54, 5.11].map(a => { const q = [w[0] + 1e-6 * Math.cos(a), w[1] + 1e-6 * Math.sin(a)]; return polys.filter(p => G.inside(p, q, 1e-9)).length; }));
  const layers = (faces, w) => stack(faces.map(F.fold.world), w);
  const maxLayers = faces => Math.max(...faces.map(f => layers(faces, G.centroid(F.fold.world(f)))), ...samples(faces).map(p => layers(faces, p)));
  function* cuts(P) { for (let i = 0; i < P.length; i++) yield [P[i], P[(i + 1) % P.length]]; }
  function samples(faces) { /* najgrubsze miejsce: sprawdzane są punkty tuż obok wszystkich przecięć krawędzi */
    const E = faces.flatMap(f => [...cuts(F.fold.world(f))]), V = new G.Verts(), out = [];
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const u = G.sub(E[i][1], E[i][0]), w = G.sub(E[j][1], E[j][0]), c = G.cross(u, w); if (Math.abs(c) < 1e-9) continue; const d = G.sub(E[j][0], E[i][0]), s = G.cross(d, w) / c, t = G.cross(d, u) / c; if (s > -1e-9 && s < 1 + 1e-9 && t > -1e-9 && t < 1 + 1e-9) V.id(G.add(E[i][0], G.mul(u, s))); }
    for (const p of V.list) for (let k = 0; k < 16; k++) out.push([p[0] + 1e-4 * Math.cos((k + .37) * Math.PI / 8), p[1] + 1e-4 * Math.sin((k + .37) * Math.PI / 8)]);
    return out;
  }
  /* Pomiar zapisany w lekcji, dla stanu po kroku */
  function spec(m, state) {
    const pt = n => F.fold.place(state.faces, state.points[n]).p;
    if (m.kind === 'angle') return angle(pt(m.at), pt(m.from), pt(m.to));
    if (m.kind === 'length') return length(pt(m.p1), pt(m.p2));
    if (m.kind === 'area') return m.of === 'outline' ? outline(state.faces).area : Math.abs(G.area(m.of.map(pt)));
    if (m.kind === 'perimeter') return outline(state.faces).perimeter;
    if (m.kind === 'layers') return m.at === 'max' ? maxLayers(state.faces) : layers(state.faces, m.at.split(' ').map(pt).reduce((s, p, _, a) => G.add(s, G.mul(p, 1 / a.length)), [0, 0]));
    throw new Error('nieznany pomiar ' + m.kind);
  }
  const dec = (v, n, lang) => { const s = (Math.abs(v) < 5e-13 ? 0 : v).toFixed(n).replace('-', '−'); return lang === 'en' ? s : s.replace('.', ','); };
  /* Tekst wyniku: „0,333 = 1/3”, „60°” */
  function text(kind, v, lang) {
    if (kind === 'layers') return String(v);
    if (kind === 'angle') { const a = niceAngle(v); return a === null ? dec(v, 2, lang) + '°' : dec(a, Number.isInteger(a) ? 0 : a * 2 % 1 ? 2 : 1, lang).replace(/(,|\.)(\d)0$/, '$1$2') + '°'; }
    const n = nice(v); if (n && /^−?\d+$/.test(n)) return n; const d = dec(v, 3, lang); return n ? d + ' = ' + n : d;
  }
  F.measure = { nice, niceAngle, length, angle, outline, stack, layers, maxLayers, spec, dec, text };
})(typeof window === 'undefined' ? globalThis.CFL : window.CFL);
