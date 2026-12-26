/* CappyFoldLab – wzór zgięć jako graf: podział na odcinki, ściany, warunki Kawasakiego i Maekawy, format FOLD. © 2026 CappySoft.pl, MIT */
(function (F) {
  'use strict';
  const G = F.geom, SQ = F.fold.SQUARE, BORDER = SQ.map((p, i) => ({ a: p, b: SQ[(i + 1) % 4], k: 'B' }));
  /* Przycięcie odcinka do kwadratu kartki */
  function clip(a, b) {
    let t0 = 0, t1 = 1; const d = G.sub(b, a);
    for (const i of [0, 1]) { if (Math.abs(d[i]) < 1e-12) { if (a[i] < -1e-9 || a[i] > 1 + 1e-9) return null; continue; } const u = (0 - a[i]) / d[i], w = (1 - a[i]) / d[i]; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); }
    if (t1 - t0 < 1e-9) return null; const c = p => p.map(v => Math.abs(v) < 1e-9 ? 0 : Math.abs(v - 1) < 1e-9 ? 1 : v); return [c(G.lerp(a, b, t0)), c(G.lerp(a, b, t1))];
  }
  /* Odcinki {a, b, k: 'M' | 'V' | 'F'} → graf bez przecięć {verts, edges: [{u, v, k}]}. Przy nakładaniu wygrywa odcinek późniejszy, brzeg zawsze. */
  function graph(segs) {
    const S = []; for (const s of segs) { if (s.k === 'B') continue; const c = clip(s.a, s.b); if (c && G.dist(c[0], c[1]) > 1e-6) S.push({ a: c[0], b: c[1], k: s.k }); } S.push(...BORDER);
    const V = new G.Verts(), E = new Map();
    for (const s of S) {
      const l = G.dist(s.a, s.b), u = G.mul(G.sub(s.b, s.a), 1 / l), ts = [0, l], x0 = Math.min(s.a[0], s.b[0]) - 1e-6, x1 = Math.max(s.a[0], s.b[0]) + 1e-6, y0 = Math.min(s.a[1], s.b[1]) - 1e-6, y1 = Math.max(s.a[1], s.b[1]) + 1e-6;
      for (const r of S) {
        if (r === s || Math.max(r.a[0], r.b[0]) < x0 || Math.min(r.a[0], r.b[0]) > x1 || Math.max(r.a[1], r.b[1]) < y0 || Math.min(r.a[1], r.b[1]) > y1) continue;
        const ca = G.cross(u, G.sub(r.a, s.a)), cb = G.cross(u, G.sub(r.b, s.a));
        if (Math.abs(ca) < 1e-7) ts.push(G.dot(u, G.sub(r.a, s.a))); if (Math.abs(cb) < 1e-7) ts.push(G.dot(u, G.sub(r.b, s.a)));
        if (ca * cb < 0 && Math.abs(ca) >= 1e-7 && Math.abs(cb) >= 1e-7) ts.push(G.dot(u, G.sub(G.lerp(r.a, r.b, ca / (ca - cb)), s.a)));
      }
      const ids = [...new Set(ts.filter(t => t > -1e-7 && t < l + 1e-7).sort((p, q) => p - q).map(t => V.id(t <= 0 ? s.a : t >= l ? s.b : G.add(s.a, G.mul(u, t)))))];
      for (let i = 0; i + 1 < ids.length; i++) { const a = Math.min(ids[i], ids[i + 1]), b = Math.max(ids[i], ids[i + 1]), key = a + ',' + b; if (!E.has(key) || E.get(key).k !== 'B') { E.delete(key); E.set(key, { u: a, v: b, k: s.k }); } }
    }
    return { verts: V.list, edges: [...E.values()] };
  }
  const segments = g => g.edges.filter(e => e.k !== 'B').map(e => ({ a: g.verts[e.u], b: g.verts[e.v], k: e.k }));
  const star = g => { const N = g.verts.map(() => []); g.edges.forEach((e, i) => { const d = (p, q) => Math.atan2(g.verts[q][1] - g.verts[p][1], g.verts[q][0] - g.verts[p][0]); N[e.u].push({ to: e.v, k: e.k, e: i, a: d(e.u, e.v) }); N[e.v].push({ to: e.u, k: e.k, e: i, a: d(e.v, e.u) }); }); N.forEach(n => n.sort((x, y) => x.a - y.a)); return N; };
  /* Usuwa zbędne punkty: dwa współliniowe odcinki tego samego rodzaju stają się jednym */
  function simplify(segs) {
    let S = segments(graph(segs));
    for (let again = true; again;) { again = false; const g = graph(S), N = star(g); for (const n of N) if (n.length === 2 && n[0].k === n[1].k && n[0].k !== 'B' && Math.abs(Math.sin(n[0].a - n[1].a)) < 1e-7) { const drop = new Set([n[0].e, n[1].e]); S = segments({ verts: g.verts, edges: g.edges.filter((_, i) => !drop.has(i)) }); S.push({ a: g.verts[n[0].to], b: g.verts[n[1].to], k: n[0].k }); again = true; break; } }
    return S;
  }
  /* Ściany grafu, przeciwnie do ruchu wskazówek zegara */
  function faces(g) {
    const N = star(g), used = new Set(), out = [];
    g.verts.forEach((_, u) => N[u].forEach(h => {
      if (used.has(u + ',' + h.to)) return; const f = []; let a = u, b = h.to;
      while (!used.has(a + ',' + b)) { used.add(a + ',' + b); f.push(a); const n = N[b], i = n.findIndex(x => x.to === a), nx = n[(i + n.length - 1) % n.length].to; a = b; b = nx; }
      if (f.length > 2 && G.area(f.map(i => g.verts[i])) > 1e-12) out.push(f);
    }));
    return out;
  }
  /* Warunki w wierzchołkach wewnętrznych. Linie pomocnicze (F) się nie liczą. */
  function check(g) {
    const N = star(g), out = [];
    g.verts.forEach((p, i) => {
      if (N[i].some(n => n.k === 'B')) return; const n = N[i].filter(x => x.k !== 'F'); if (!n.length) return;
      const angles = n.map((x, j) => { let d = (n[(j + 1) % n.length].a - x.a) * 180 / Math.PI; if (d <= 1e-9) d += 360; return d; }), M = n.filter(x => x.k === 'M').length, V = n.length - M;
      const odd = angles.filter((_, j) => j % 2 === 0).reduce((s, a) => s + a, 0), even = 360 - odd, kaw = n.length % 2 === 0 && Math.abs(odd - 180) <= .01, mae = Math.abs(M - V) === 2;
      out.push({ v: i, p, degree: n.length, angles, odd, even, M, V, kawasaki: kaw, maekawa: mae, ok: kaw && mae });
    });
    return out;
  }
  /* Wzór stanu lekcji: złożone zagięcia jako M/V, tylko zaznaczone jako F */
  const fromFaces = list => list.map(c => ({ a: c.a, b: c.b, k: c.folded ? (c.now === 'mountain' ? 'M' : 'V') : 'F', mark: c.kind === 'mountain' ? 'M' : 'V', step: c.step }));

  /* --- FOLD 1.1 --- */
  function toFold(segs, meta = {}) {
    const g = graph(segs), round = v => +v.toFixed(12) + 0, mark = new Map(segs.filter(s => s.mark).map(s => [s, 1])), O = {
      file_spec: 1.1, file_creator: 'CappyFoldLab', file_classes: ['singleModel'], frame_title: meta.title || 'CappyFoldLab', frame_classes: ['creasePattern'], frame_attributes: ['2D'], frame_unit: 'unit',
      vertices_coords: g.verts.map(p => p.map(round)), edges_vertices: g.edges.map(e => [e.u, e.v]), edges_assignment: g.edges.map(e => e.k), faces_vertices: faces(g)
    };
    if (mark.size) O['cappy:edges_marked'] = g.edges.map(e => { const m = G.mid(g.verts[e.u], g.verts[e.v]), s = segs.find(s => Math.abs(G.cross(G.sub(s.b, s.a), G.sub(m, s.a))) < 1e-7 && G.dot(G.sub(m, s.a), G.sub(m, s.b)) < 0); return e.k === 'B' || !s ? null : { kind: s.mark, step: s.step }; });
    if (meta.steps) O['cappy:steps'] = meta.steps; return O;
  }
  /* Import: tylko wzór zgięć. Zwraca {segs, notes: [kody uwag]} albo rzuca błąd z polem code. */
  function fromFold(text) {
    const bad = code => { const e = new Error(code); e.code = code; return e; }; let O = text;
    if (typeof text === 'string') { if (text.length > 5e6) throw bad('foldBig'); try { O = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) { throw bad('foldJson'); } }
    if (!O || typeof O !== 'object') throw bad('foldJson');
    if (!O.vertices_coords && Array.isArray(O.file_frames)) O = O.file_frames.find(f => f && f.vertices_coords && f.edges_vertices) || O;
    const vs = O.vertices_coords, es = O.edges_vertices, as = O.edges_assignment || []; if (!Array.isArray(vs) || !Array.isArray(es) || vs.length < 3) throw bad('foldEmpty'); if (es.length > 3000) throw bad('foldBig');
    if (!vs.every(p => Array.isArray(p) && p.length >= 2 && isFinite(p[0]) && isFinite(p[1]) && typeof p[0] === 'number' && typeof p[1] === 'number') || !es.every(e => Array.isArray(e) && e.length === 2 && vs[e[0]] && vs[e[1]])) throw bad('foldBad');
    if (vs.some(p => Math.abs(p[2] || 0) > 1e-6)) throw bad('fold3d');
    const X = vs.map(p => p[0]), Y = vs.map(p => p[1]), lo = [Math.min(...X), Math.min(...Y)], w = Math.max(...X) - lo[0], h = Math.max(...Y) - lo[1], k = Math.max(w, h), notes = []; if (!(k > 0)) throw bad('foldEmpty');
    if (Math.abs(w - h) > 1e-6 * k) notes.push('foldNotSquare'); const at = i => [(vs[i][0] - lo[0]) / k, (vs[i][1] - lo[1]) / k];
    const segs = []; let odd = false;
    es.forEach((e, i) => { const t = String(as[i] || 'U').toUpperCase(); if (t === 'B') { const a = at(e[0]), b = at(e[1]); if (![0, 1].some(j => [0, 1].some(v => Math.abs(a[j] - v) < 1e-6 && Math.abs(b[j] - v) < 1e-6))) { if (!notes.includes('foldNotSquare')) notes.push('foldNotSquare'); segs.push({ a, b, k: 'F' }); } return; } if (!'MVF'.includes(t)) odd = true; segs.push({ a: at(e[0]), b: at(e[1]), k: 'MVF'.includes(t) ? t : 'F' }); });
    if (odd) notes.push('foldUnassigned'); return { segs: segments(graph(segs)), notes, title: typeof O.frame_title === 'string' ? O.frame_title.slice(0, 80) : '' };
  }
  F.pattern = { clip, graph, segments, simplify, faces, check, star, fromFaces, toFold, fromFold };
})(typeof window === 'undefined' ? globalThis.CFL : window.CFL);
