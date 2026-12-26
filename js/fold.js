/* CappyFoldLab – model papieru: ściany, warstwy, zgięcie proste, rozkładanie, przebieg lekcji i położenia 3D. © 2026 CappySoft.pl, MIT */
(function (F) {
  'use strict';
  const G = F.geom, OTHER = { valley: 'mountain', mountain: 'valley' }, SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];
  /* Ściana: paper (wielokąt na kartce), tags (krawędzie: null = brzeg albo {step, kind}), T (kartka → stół), layer (0 = najniżej), flipped */
  const sheet = () => [{ paper: SQUARE, tags: [null, null, null, null], T: G.ID, layer: 0, flipped: false }];
  const world = f => f.paper.map(p => G.apply(f.T, p));

  /* Wspólne krawędzie ścian: {a, b, ids:[wierzchołki], sides:[{f, i}]} */
  function edges(faces) {
    const V = new G.Verts(), E = new Map();
    faces.forEach(f => { const v = f.paper.map(p => V.id(p)); v.forEach((a, i) => { const b = v[(i + 1) % v.length], k = a < b ? a + ',' + b : b + ',' + a; if (!E.has(k)) E.set(k, { a: V.list[a], b: V.list[b], ids: [a, b], sides: [] }); E.get(k).sides.push({ f, i }); }); });
    return { verts: V.list, list: [...E.values()], V };
  }
  const pack = faces => { const s = [...new Set(faces.map(f => f.layer))].sort((a, b) => a - b), m = new Map(s.map((l, i) => [l, i])); faces.forEach(f => { f.layer = m.get(f.layer); }); return faces; };

  /* Zgięcie proste wszystkich warstw. sign: po której stronie prostej papier się przesuwa.
     Wynik: before (ściany pocięte, przed ruchem), after (po ruchu), te same indeksy; moving[i]. */
  function fold(faces, L, sign, kind, step) {
    const before = [], moving = [];
    for (const f of faces) {
      const c = G.split(f.paper, world(f).map(p => sign * G.side(L, p)), f.tags);
      for (const [part, mv] of [[c.neg, false], [c.pos, true]]) if (part) { before.push({ paper: part.poly, tags: part.tags.slice(), T: f.T, layer: f.layer, flipped: f.flipped }); moving.push(mv); }
    }
    if (!moving.includes(true) || !moving.includes(false)) throw new Error('zgięcie: linia nie przecina modelu');
    const ls = k => before.filter((_, i) => moving[i] === k).map(f => f.layer), up = kind === 'valley', pick = up ? Math.max : Math.min, sum = pick(...ls(false)) + pick(...ls(true)) + (up ? 1 : -1), R = G.mirror(L);
    const after = before.map((f, i) => moving[i] ? { paper: f.paper, tags: f.tags, T: G.compose(R, f.T), layer: sum - f.layer, flipped: !f.flipped } : { paper: f.paper, tags: f.tags, T: f.T, layer: f.layer, flipped: f.flipped });
    before.forEach((f, i) => { f.i = i; });
    for (const e of edges(before).list) if (e.sides.length === 2 && moving[e.sides[0].f.i] !== moving[e.sides[1].f.i]) { const t = { step, kind: e.sides[0].f.flipped ? OTHER[kind] : kind }; for (const s of e.sides) s.f.tags[s.i] = t; }
    return { before, after: pack(after), moving, L: sign > 0 ? L : { n: G.mul(L.n, -1), d: -L.d }, kind, hinge: sum / 2 };
  }
  /* Rozłożenie całej kartki: zagięcia zostają */
  const open = faces => faces.map(f => ({ paper: f.paper, tags: f.tags, T: G.ID, layer: 0, flipped: false }));

  /* Zagięcia na kartce. folded: czy papier jest tu teraz złożony; now: rodzaj wynikający z ułożenia warstw */
  function creases(faces) {
    const out = [];
    for (const e of edges(faces).list) {
      if (e.sides.length !== 2) continue; const [s, r] = e.sides, t = s.f.tags[s.i] || r.f.tags[r.i]; if (!t) continue;
      const folded = !G.sameT(s.f.T, r.f.T), lo = s.f.flipped ? r.f : s.f, hi = s.f.flipped ? s.f : r.f;
      out.push({ a: e.a, b: e.b, kind: t.kind, step: t.step, folded, now: folded ? (hi.layer > lo.layer ? 'valley' : 'mountain') : null });
    }
    return out;
  }
  /* Sklejanie współliniowych kawałków tego samego zagięcia, do rysowania i druku */
  function joined(list) {
    const out = list.map(c => Object.assign({}, c));
    for (let again = true; again;) { again = false; for (let i = 0; i < out.length && !again; i++) for (let j = i + 1; j < out.length; j++) { const p = out[i], q = out[j]; if (p.kind !== q.kind || p.step !== q.step || p.folded !== q.folded) continue; const e = [[p.a, p.b], [p.b, p.a]].flatMap(x => [[q.a, q.b], [q.b, q.a]].map(y => [x, y])).find(([x, y]) => G.same(x[1], y[0], 1e-6) && Math.abs(G.cross(G.sub(x[1], x[0]), G.sub(y[1], y[0]))) < 1e-7 && G.dot(G.sub(x[1], x[0]), G.sub(y[1], y[0])) > 0); if (e) { p.a = e[0][0]; p.b = e[1][1]; out.splice(j, 1); again = true; break; } } }
    return out;
  }

  /* Punkt kartki → stół; ściany wspólne w tym punkcie dają ten sam wynik */
  function place(faces, p) { let best = null, m = -Infinity; for (const f of faces) for (const e of [1e-9, -1e-7]) if (G.inside(f.paper, p, e)) { if (e > m) { m = e; best = f; } break; } if (!best) throw new Error('punkt poza kartką'); return { p: G.apply(best.T, p), f: best }; }
  /* Stół → kartka, przez najwyższą (albo najniższą) ścianę w tym miejscu */
  function lift(faces, w, low) { let b = null; for (const f of faces) if (G.inside(world(f), w, -1e-7) && (!b || (low ? f.layer < b.layer : f.layer > b.layer))) b = f; if (!b) throw new Error('w tym miejscu nie ma papieru'); return G.apply(G.invert(b.T), w); }

  /* --- Lekcja: wykonanie kroków --- */
  function resolver(faces, names) {
    const pt = n => { if (!names.points[n]) throw new Error('nieznany punkt ' + n); return place(faces, names.points[n]).p; };
    const ln = n => { if (names.lines[n]) { const [p, q] = names.lines[n], w = place(faces, p).p; let v = place(faces, q).p; if (G.dist(w, v) < 1e-7) v = place(faces, G.mid(p, q)).p; return G.line(w, v); } const m = n.match(/^([A-Z]\d?)([A-Z]\d?)$/); if (!m) throw new Error('nieznana prosta ' + n); return G.line(pt(m[1]), pt(m[2])); };
    const ends = n => names.lines[n].map(p => place(faces, p).p).sort((p, q) => Math.abs(p[0] - q[0]) > 1e-7 ? p[0] - q[0] : p[1] - q[1]);
    return { pt, ln, ends };
  }
  function solve(ax, R) {
    const { pt, ln } = R, S = F.axioms.solve, all = { 1: () => S[1](pt(ax.p1), pt(ax.p2)), 2: () => S[2](pt(ax.p1), pt(ax.p2)), 3: () => S[3](ln(ax.l1), ln(ax.l2)), 4: () => S[4](pt(ax.p), ln(ax.l)), 5: () => S[5](pt(ax.p1), pt(ax.p2), ln(ax.l)), 6: () => S[6](pt(ax.p1), ln(ax.l1), pt(ax.p2), ln(ax.l2)), 7: () => S[7](pt(ax.p), ln(ax.l1), ln(ax.l2)) }[ax.n]();
    const L = all[ax.pick || 0]; if (!L) throw new Error('aksjomat ' + ax.n + ' nie ma tu rozwiązania'); return L;
  }
  function define(def, faces, still, R, low) {
    const [op, a, b, c] = def.split(' '); let w;
    if (op === 'mid') w = G.mid(R.pt(a), R.pt(b));
    else if (op === 'at') { const [p, q] = c.split('/'); w = G.lerp(R.pt(a), R.pt(b), p / q); } /* „at N W 1/4”: ćwierć drogi od N do W */
    else if (op === 'meet') w = G.meet(R.ln(a), R.ln(b));
    else if (op === 'land') w = R.pt(a); /* miejsce, w które trafił punkt */
    else if (op === 'end') w = R.ends(a)[+b]; /* koniec zagięcia: 0 – lewy (niższy), 1 – prawy (wyższy) */
    else throw new Error('nieznana definicja ' + def);
    try { return lift(still, w, low); } catch (e) { return lift(faces, w, low); }
  }
  /* Lista stanów: states[0] to czysta kartka, states[k] po kroku k. Stan: {faces, points, lines, tr}. tr opisuje ruch, który do stanu doprowadził. */
  function run(lesson, upto = Infinity) {
    let names = { points: Object.assign({}, lesson.points), lines: {} }, faces = sheet(); const states = [{ faces, points: names.points, lines: {}, tr: null }];
    lesson.steps.slice(0, upto).forEach((s, k) => {
      names = { points: Object.assign({}, names.points), lines: Object.assign({}, names.lines) }; let tr;
      if (s.open) { let from = k; while (from > 0 && !states[from].flat) from--; tr = { open: true, seq: states.slice(from + 1, k + 1).map(x => x.tr).filter(t => t && !t.back), before: faces }; faces = open(faces); const R = resolver(faces, names); for (const d of s.newPoints || []) names.points[d.name] = define(d.def, faces, faces, R, false); }
      else {
        const L = solve(s.axiom, resolver(faces, names)), m = G.side(L, resolver(faces, names).pt(s.move)); if (Math.abs(m) < 1e-9) throw new Error('krok ' + (k + 1) + ': punkt ruchu leży na linii zgięcia');
        const ex = clip(faces, L); tr = fold(faces, L, Math.sign(m), s.kind, k + 1); tr.back = !!s.unfoldAfter;
        const still = tr.after.filter((_, i) => !tr.moving[i]), R = resolver(tr.after, names), R0 = tr.back ? resolver(tr.before, names) : R; /* przy „zegnij i rozłóż” tylko „land” patrzy na złożoną kartkę */
        names.lines['k' + (k + 1)] = ex.map(w => lift(still, w, s.kind === 'mountain'));
        for (const d of s.newPoints || []) { const land = !tr.back || d.def.startsWith('land'); names.points[d.name] = define(d.def, land ? tr.after : tr.before, land ? still : tr.before, land ? R : R0, s.kind === 'mountain'); }
        faces = tr.back ? tr.before : tr.after;
      }
      states.push({ faces, points: names.points, lines: names.lines, tr, flat: faces.every(f => G.sameT(f.T, G.ID)) });
    });
    return states;
  }
  /* Odcinek prostej leżący na modelu */
  function clip(faces, L) {
    const u = G.dir(L), o = G.base(L); let lo = Infinity, hi = -Infinity;
    for (const f of faces) { const w = world(f), s = w.map(p => G.side(L, p)); w.forEach((p, i) => { const j = (i + 1) % w.length, add = q => { const t = G.dot(u, G.sub(q, o)); lo = Math.min(lo, t); hi = Math.max(hi, t); }; if (Math.abs(s[i]) < 1e-9) add(p); else if (s[i] * s[j] < 0 && Math.abs(s[j]) >= 1e-9) add(G.lerp(p, w[j], s[i] / (s[i] - s[j]))); }); }
    return [G.add(o, G.mul(u, lo)), G.add(o, G.mul(u, hi))];
  }

  /* --- Położenie 3D. pose zwraca funkcję (punkt kartki) → [x, y, z]; ang w stopniach, eps to odstęp warstw --- */
  function poseIn(tr, i, ang, eps) {
    const b = tr.before[i], a = tr.after[i], z0 = b.layer * eps, k = ang / 180;
    if (!tr.moving[i]) return p => { const w = G.apply(b.T, p); return [w[0], w[1], z0 + k * (a.layer - b.layer) * eps]; };
    const c = Math.cos(ang * Math.PI / 180), s = Math.sin(ang * Math.PI / 180) * (tr.kind === 'valley' ? 1 : -1), H = tr.hinge * eps, zEnd = 2 * H - z0, fix = k * (a.layer * eps - zEnd), n = tr.L.n;
    return p => { const w = G.apply(b.T, p), d = G.side(tr.L, w), e = d * c - (z0 - H) * s; return [w[0] + (e - d) * n[0], w[1] + (e - d) * n[1], H + d * s + (z0 - H) * c + fix]; };
  }
  const flatPose = (f, eps) => p => { const w = G.apply(f.T, p); return [w[0], w[1], f.layer * eps]; };
  /* Klatka: lista {f, pos}. u: 0…1 składanie; przy kroku „zegnij i rozłóż” 1…2 rozkładanie. */
  function frame(states, k, u, eps) {
    const S = states[k], tr = S.tr; if (!tr) return { items: S.faces.map(f => ({ f, pos: flatPose(f, eps) })), angle: 0, flat: true };
    if (tr.open) {
      const n = tr.seq.length, x = Math.min(1, Math.max(0, u)) * n, j = Math.min(n - 1, Math.floor(x)), t = tr.seq[n - 1 - j], ang = 180 * (1 - (x - j));
      if (u >= 1 || !n) return { items: S.faces.map(f => ({ f, pos: flatPose(f, eps) })), angle: 0, flat: true }; if (u <= 0) return { items: tr.before.map(f => ({ f, pos: flatPose(f, eps) })), angle: 180, flat: true };
      return { items: S.faces.map(f => { const c = G.centroid(f.paper), i = t.before.findIndex(b => G.inside(b.paper, c)); return { f: t.after[i].flipped === t.before[i].flipped ? t.before[i] : t.before[i], draw: f, pos: poseIn(t, i, ang, eps) }; }), angle: ang, flat: ang === 0 || ang === 180 };
    }
    const ang = 180 * (u <= 1 ? Math.max(0, u) : tr.back ? Math.max(0, 2 - u) : 1), src = ang >= 180 ? tr.after : tr.before;
    return { items: src.map((f, i) => ({ f, pos: poseIn(tr, i, ang, eps), moving: tr.moving[i] })), angle: ang, flat: ang <= 0 || ang >= 180 };
  }

  F.fold = { SQUARE, OTHER, sheet, world, edges, fold, open, creases, joined, place, lift, resolver, solve, run, clip, frame, poseIn };
})(typeof window === 'undefined' ? globalThis.CFL : window.CFL);
