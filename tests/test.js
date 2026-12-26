#!/usr/bin/env node
/* Testy rdzenia: node tests/test.js. Wartości wzorcowe lekcji pochodzą z tests/wzorzec.json (tools/wzorzec.py, bez kodu aplikacji). */
'use strict';
const path = require('path'), fs = require('fs'); for (const f of ['geom', 'axioms', 'fold', 'measure', 'lessons', 'pattern']) require(path.join(__dirname, '..', 'js', f + '.js'));
const { geom: G, axioms: AX, fold: FO, measure: ME, pattern: CP, lessons } = globalThis.CFL, S = AX.solve, r2 = Math.SQRT2, r3 = Math.sqrt(3); let bad = 0, n = 0;
const ok = (c, t) => { n++; if (!c) { bad++; console.log('  BŁĄD ' + t); } }, near = (a, b, t, e = 1e-9) => ok(Math.abs(a - b) < e, `${t}: ${a} zamiast ${b}`), H = t => console.log(t);
const at = (L, p, t) => near(G.side(L, p), 0, t), thro = (L, p, q, t) => { at(L, p, t); at(L, q, t); }, throws = (f, t) => { try { f(); ok(false, t); } catch (e) { ok(true); } };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

H('geometria');
{
  const sq = FO.SQUARE, cut = (P, L) => G.split(P, P.map(p => G.side(L, p)), P.map(() => null)), A = c => c ? Math.abs(G.area(c.poly)) : 0;
  let c = cut(sq, G.line([0, 0], [1, 1])); ok(c.pos.poly.length === 3 && c.neg.poly.length === 3, 'podział przez wierzchołki'); near(A(c.pos), .5, 'pole połowy');
  c = cut(sq, G.line([0, 0], [1, 0])); ok(!(c.pos && c.neg), 'wzdłuż krawędzi: bez podziału'); near(A(c.pos) + A(c.neg), 1, 'wzdłuż krawędzi: cały kwadrat');
  c = cut(sq, G.line([2, 0], [2, 1])); ok(!(c.pos && c.neg), 'poza wielokątem'); near(A(c.pos) + A(c.neg), 1, 'poza wielokątem: pole');
  c = cut(sq, G.line([0, 0], [1, .5])); ok([c.pos, c.neg].map(x => x.poly.length).sort().join() === '3,4', 'przez wierzchołek i bok'); near(Math.min(A(c.pos), A(c.neg)), .25, 'trójkąt 1/4');
  c = cut(sq, G.line([.3, 0], [.3, 1])); near(Math.min(A(c.pos), A(c.neg)), .3, 'prostokąt 0,3');
  near(G.area([[0, 0], [3, 0], [0, 4]]), 6, 'trójkąt 3-4-5'); near(G.perimeter([[0, 0], [3, 0], [0, 4]]), 12, 'obwód 3-4-5'); near(ME.angle([0, 0], [1, 0], [1, r3]), 60, 'kąt 60°'); near(ME.angle([0, 0], [1, 0], [-1, 1e-12]), 180, 'kąt 180°', 1e-7);
  let o = G.outline([[[0, 0], [2, 0], [2, 1], [0, 1]], [[1, 0], [1, 2], [0, 2], [0, 0]]]); near(o.area, 3, 'suma: litera L'); near(o.perimeter, 8, 'obwód litery L'); ok(o.loops.length === 1 && o.loops[0].length === 6, 'litera L ma 6 wierzchołków');
  o = G.outline([[[0, 0], [1, 0], [1, 1], [0, 1]], [[3, 0], [4, 0], [4, 1], [3, 1]]]); ok(o.loops.length === 2, 'dwa osobne kwadraty'); near(o.area, 2, 'dwa osobne kwadraty: pole');
  o = G.outline([[[0, 0], [3, 0], [3, 1], [0, 1]], [[0, 2], [3, 2], [3, 3], [0, 3]], [[0, 0], [1, 0], [1, 3], [0, 3]], [[2, 0], [3, 0], [3, 3], [2, 3]]]); near(o.area, 8, 'ramka z dziurą'); near(o.perimeter, 16, 'ramka: obwód z dziurą');
  const T = G.compose(G.mirror(G.line([.2, .1], [.9, .7])), G.mirror(G.line([0, 1], [.4, 0]))), p = [.37, .81], q = G.apply(G.invert(T), G.apply(T, p)); ok(G.same(p, q, 1e-12), 'odwrotność izometrii');
}
H('aksjomaty Huzity–Hatoriego');
{
  let L = S[1]([0, 0], [1, 1])[0]; thro(L, [.5, .5], [2, 2], '1: przekątna y = x');
  L = S[2]([0, 0], [1, 0])[0]; thro(L, [.5, 0], [.5, 7], '2: symetralna x = 1/2'); L = S[2]([0, 0], [.5, 1])[0]; thro(L, [0, .625], [1, .125], '2: zgięcie Hagi');
  const bis = S[3](G.line([0, 0], [1, 0]), G.line([0, 0], [0, 1])); thro(bis[0], [0, 0], [1, 1], '3: dwusieczna y = x'); thro(bis[1], [0, 0], [1, -1], '3: dwusieczna y = −x');
  L = S[3](G.line([0, 0], [1, 0]), G.line([5, 1], [2, 1])); ok(L.length === 1, '3: równoległe mają jedno rozwiązanie'); thro(L[0], [0, .5], [1, .5], '3: równoległe y = 1/2');
  L = S[4]([.25, .75], G.line([0, 0], [1, 1]))[0]; thro(L, [.25, .75], [1, 0], '4: prostopadła x + y = 1');
  let a = S[5]([1, 0], [0, 0], G.line([.5, 0], [.5, 1])); ok(a.length === 2, '5: dwa rozwiązania'); thro(a[1], [0, 0], [1, 1 / r3], '5: zgięcie pod kątem 30°'); thro(a[0], [0, 0], [1, -1 / r3], '5: zgięcie pod kątem −30°');
  ok(S[5]([1, 0], [0, 0], G.line([1, 5], [1, 7])).length === 1, '5: styczna, jedno rozwiązanie'); ok(!S[5]([1, 0], [0, 0], G.line([3, 0], [3, 1])).length, '5: za daleko, brak rozwiązań');
  a = S[6]([0, 0], G.line([0, .25], [1, .25]), [0, .5], G.line([0, 0], [1, r3])); ok(a.length === 3, '6: trzy rozwiązania'); a.forEach((K, i) => { const p = G.reflect(K, [0, 0]), q = G.reflect(K, [0, .5]); near(p[1], .25, '6: A na prostej'); near(q[1], r3 * q[0], '6: E na prostej'); near(Math.atan2(p[1], p[0]) * 180 / Math.PI, [140, 80, 20][i], '6: 60°/3, z dokładnością do 60°', 1e-8); });
  /* podwojenie sześcianu (Messer): C na bok AB…, punkt (1; 1/3) na prostą y = 2/3 i róg (1; 0) na x = 0 dzielą bok w stosunku ∛2 : 1 */
  a = S[6]([1, 0], G.line([0, 0], [0, 1]), [1, 1 / 3], G.line([0, 2 / 3], [1, 2 / 3])).map(K => G.reflect(K, [1, 0])[1]).filter(y => y > 0 && y < 1); ok(a.length === 1, '6: Messer, jedno rozwiązanie na boku'); near(Math.max(a[0], 1 - a[0]) / Math.min(a[0], 1 - a[0]), Math.cbrt(2), '6: ∛2', 1e-9);
  L = S[7]([0, 0], G.line([.6, 0], [.6, 1]), G.line([0, 0], [1, 0]))[0]; thro(L, [.3, 0], [.3, 1], '7: x = 0,3'); L = S[7]([0, 0], G.line([0, 1], [1, 0]), G.line([0, 0], [1, 1]))[0]; thro(L, [.25, .25], [.5, 0], '7: x + y = 1/2'); ok(!S[7]([0, 0], G.line([0, 1], [1, 1]), G.line([0, 0], [1, 0])).length, '7: równoległe, brak rozwiązania');
  ok(AX.roots(1, -6, 11, -6).every((x, i) => Math.abs(x - i - 1) < 1e-10), 'równanie 3. stopnia: 1, 2, 3'); ok(AX.roots(0, 1, -3, 2).length === 2 && AX.roots(1, 0, 0, 8).length === 1, 'równania zdegenerowane');
}
H('lekcje a wzorzec niezależny');
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'wzorzec.json'), 'utf8'));
ok(lessons.length === 6, '6 lekcji'); ok(new Set(lessons.flatMap(l => l.steps.map(s => s.axiom && s.axiom.n))).size >= 6, 'lekcje używają co najmniej 5 aksjomatów');
for (const l of lessons) {
  const st = FO.run(l); ok(JSON.stringify(JSON.parse(JSON.stringify(l))) === JSON.stringify(l), l.id + ': lekcja jest czystym JSON-em'); ok(st.length === ref[l.id].length, l.id + ': liczba kroków');
  st.forEach((s, i) => {
    const r = ref[l.id][i], t = l.id + ' krok ' + i + ': ', o = ME.outline(s.faces), sum = s.faces.reduce((a, f) => a + Math.abs(G.area(f.paper)), 0), sumW = s.faces.reduce((a, f) => a + Math.abs(G.area(FO.world(f))), 0);
    near(sum, 1, t + 'suma pól na kartce', 1e-12); near(sumW, 1, t + 'suma pól po złożeniu', 1e-12); ok(s.faces.length === r.sciany, t + 'ściany ' + s.faces.length + ' / ' + r.sciany); near(o.area, r.poleObrysu, t + 'pole obrysu', 1e-7); near(o.perimeter, r.obwod, t + 'obwód', 1e-7); ok(ME.maxLayers(s.faces) === r.warstwy, t + 'warstwy');
    ok(FO.creases(s.faces).every(c => !c.folded || c.now === c.kind), t + 'dolina i grzbiet zgodne z kolejnością warstw');
    ok(s.faces.every(f => f.flipped === (f.T[0] * f.T[3] - f.T[1] * f.T[2] < 0)), t + 'strona papieru zgodna z odbiciem'); const ls = [...new Set(s.faces.map(f => f.layer))].sort((a, b) => a - b); ok(ls.every((x, k) => x === k), t + 'warstwy numerowane po kolei');
    for (let a = 0; a < s.faces.length; a++) for (let b = a + 1; b < s.faces.length; b++) if (s.faces[a].layer === s.faces[b].layer) { const cb = G.centroid(FO.world(s.faces[b])), ca = G.centroid(FO.world(s.faces[a])); ok(!G.inside(FO.world(s.faces[a]), cb, 1e-7) && !G.inside(FO.world(s.faces[b]), ca, 1e-7), t + 'jedna warstwa, a ściany się nakładają'); }
    if (i) { const step = l.steps[i - 1], q = step.question;
      if (s.tr && !s.tr.open) { /* cofnięcie: odbicie po raz drugi przywraca położenie */ const R = G.mirror(s.tr.L); s.tr.after.forEach((f, k) => ok(G.sameT(s.tr.moving[k] ? G.compose(R, f.T) : f.T, s.tr.before[k].T, 1e-12), t + 'zgięcie i cofnięcie')); const prev = FO.run(l, i - 1).at(-1); ok(prev.faces.every((f, k) => G.sameT(f.T, st[i - 1].faces[k].T, 1e-15) && f.layer === st[i - 1].faces[k].layer), t + 'poprzedni krok bez zmian'); }
      ok(!!step.text.pl && !!step.text.en, t + 'teksty PL i EN');
      if (q) { const v = ME.spec(q.measure, s), w = ref.pomiary[l.id][i]; near(v, w, t + 'pomiar a wzór', q.measure.kind === 'angle' ? 1e-6 : 1e-9); const x = ME.text(q.measure.kind, v, 'pl'); ok(x === q.answer || x.endsWith('= ' + q.answer), t + `odpowiedź „${q.answer}” a pomiar „${x}”`); ok(q.pl && q.en && q.why.pl && q.why.en, t + 'pytanie PL i EN'); }
      if (s.tr) for (const u of [0, .25, .5, .75, 1, 1.5, 2]) { const f = FO.frame(st, i, u, 0); let e = 0; for (const it of f.items) { const P = (it.draw || it.f).paper; for (let k = 0; k < P.length; k++) { const a = it.pos(P[k]), b = it.pos(P[(k + 1) % P.length]); e = Math.max(e, Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - G.dist(P[k], P[(k + 1) % P.length]))); } } ok(e < 1e-12, t + 'papier się nie rozciąga w ruchu'); }
      if (s.tr && !s.tr.open) for (const [u, F2] of [[0, s.tr.before], [1, s.tr.after]]) for (const [k, it] of FO.frame(st, i, u, .002).items.entries()) { const p = G.centroid(it.f.paper), a = it.pos(p), b = G.apply(F2[k].T, p); ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - F2[k].layer * .002) < 1e-9, t + 'animacja kończy się w stanie po zgięciu'); }
      const rep = CP.check(CP.graph(CP.fromFaces(FO.creases(s.faces)))); ok(rep.every(v => v.ok), t + 'złożony model spełnia warunki Kawasakiego i Maekawy');
    }
  });
}
{ /* 30 losowych zgięć: brak pełzania geometrii */
  let f = FO.sheet(), k = 0, i = 0; while (k < 30 && i++ < 400) { const w = f.flatMap(FO.world), a = rnd() * 2 * Math.PI, u = [Math.cos(a), Math.sin(a)], L = { n: u, d: Math.max(...w.map(p => G.dot(u, p))) - (k < 1 ? .4 : .012) * (.3 + rnd()) }; try { const t = FO.fold(f, L, rnd() < .5 ? 1 : -1, rnd() < .5 ? 'valley' : 'mountain', k + 1); if (t.after.length > 700) continue; f = t.after; k++; } catch (e) { /* prosta minęła model */ } }
  ok(k === 30, '30 losowych zgięć, jest ' + k); near(f.reduce((s, x) => s + Math.abs(G.area(FO.world(x))), 0), 1, 'suma pól po 30 zgięciach', 1e-10); ok(f.every(x => Math.abs(Math.abs(x.T[0] * x.T[3] - x.T[1] * x.T[2]) - 1) < 1e-13), 'przekształcenia pozostają izometriami'); const cr = FO.creases(f); ok(cr.every(c => !c.folded || c.now === c.kind), 'rodzaje zagięć po 30 zgięciach'); ok(CP.check(CP.graph(CP.fromFaces(cr))).every(v => v.ok), 'warunki w wierzchołkach po 30 zgięciach (' + f.length + ' ścian)');
}
throws(() => FO.fold(FO.sheet(), G.line([2, 0], [2, 1]), 1, 'valley', 1), 'zgięcie poza kartką zgłasza błąd');

{ const S = FO.run(lessons.find(l => l.id === 'capybara')), on = [.5 - .2, .5 - .2]; ok(ME.layers(S[0].faces, [.5, .5]) === 1 && ME.layers(S[8].faces, on) === 2 && ME.layers(S[1].faces, [.5, .5]) === 1, 'warstwy w punkcie na zagięciu'); const R = FO.world, X = S[8].faces.flatMap(R), u = p => (p[0] - p[1]) * Math.SQRT1_2; near(Math.max(...X.map(u)), -Math.min(...X.map(u)), 'głowa kapibary jest symetryczna'); }

H('„ładna” postać');
for (const [v, t] of [[1 / 3, '1/3'], [r3 / 2, '√3/2'], [r2 - 1, '√2 − 1'], [.5, '1/2'], [2, '2'], [0, '0'], [-.25, '−1/4'], [1 + r2, '1 + √2'], [(1 + Math.sqrt(5)) / 2, '(1 + √5)/2'], [2 - r2, '2 − √2'], [r3 / 4, '√3/4'], [63 / 64, '63/64'], [Math.sqrt(6) / 3, '√6/3'], [1 - r3 / 3, '(3 − √3)/3']]) ok(ME.nice(v) === t, `${v} → ${ME.nice(v)} zamiast ${t}`);
for (const [v, t] of [[60, '60°'], [22.5, '22,5°'], [59.99999999, '60°'], [67.25, '67,25°'], [100 / 3, '33,33°']]) ok(ME.text('angle', v, 'pl') === t, `kąt ${v} → ${ME.text('angle', v, 'pl')} zamiast ${t}`);
{ let hit = 0; for (let i = 0; i < 3000; i++) if (ME.nice(rnd() * 2) !== null) hit++; ok(hit <= 2, 'wartości losowe nie mają „ładnej” postaci, trafień: ' + hit); ok(ME.nice(1 / 3 + 1e-8) === null && ME.nice(NaN) === null, 'prawie 1/3 to nie 1/3'); ok(ME.niceAngle(41.234567) === null, 'kąt bez ładnej postaci'); }

H('warunki w edytorze');
{
  const ray = (deg, k, o = [.5, .5]) => ({ a: o, b: G.add(o, [2 * Math.cos(deg * Math.PI / 180), 2 * Math.sin(deg * Math.PI / 180)]), k }), one = s => { const c = CP.check(CP.graph(s)); ok(c.length === 1, 'jeden wierzchołek, jest ' + c.length); return c[0]; };
  let c = one([ray(0, 'V'), ray(90, 'V'), ray(180, 'V'), ray(270, 'M')]); ok(c.ok && c.M === 1 && c.V === 3, 'zgięcie na cztery: oba warunki');
  c = one([ray(0, 'V'), ray(90, 'V'), ray(180, 'M'), ray(270, 'M')]); ok(c.kawasaki && !c.maekawa, 'M = V: Maekawa niespełniony'); c = one([ray(0, 'V'), ray(80, 'V'), ray(180, 'V'), ray(270, 'M')]); ok(!c.kawasaki && c.maekawa, '80° + 90°: Kawasaki niespełniony'); near(Math.min(c.odd, c.even), 170, 'suma co drugiego kąta 170°', 1e-9);
  c = one([ray(0, 'V'), ray(120, 'V'), ray(240, 'M')]); ok(!c.kawasaki, 'trzy zgięcia: Kawasaki niespełniony'); c = one([ray(10, 'V'), ray(55, 'V'), ray(140, 'V'), ray(275, 'M')]); near(c.even, 180, 'kąty 45, 85, 135, 95', 1e-9); ok(c.ok, 'wierzchołek nieregularny');
  c = one([ray(0, 'V'), ray(90, 'V'), ray(180, 'V'), ray(270, 'M'), ray(45, 'F')]); ok(c.ok && c.degree === 4, 'linia pomocnicza się nie liczy'); ok(!CP.check(CP.graph([{ a: [0, .5], b: [1, .5], k: 'V' }])).length, 'samo zgięcie na pół nie ma wierzchołka'); ok(!CP.check(CP.graph([ray(0, 'F'), ray(90, 'F')])).length, 'same linie pomocnicze bez oceny');
  const g = CP.graph([{ a: [0, 0], b: [1, 1], k: 'V' }, { a: [0, 1], b: [1, 0], k: 'M' }]); ok(g.verts.length === 5 && g.edges.length === 8 && CP.faces(g).length === 4, 'przecięcie tworzy wierzchołek i 4 ściany'); ok(CP.simplify(CP.segments(g)).length === 4, 'skrzyżowanie zostaje podzielone'); ok(CP.simplify([{ a: [0, .5], b: [.5, .5], k: 'V' }, { a: [.5, .5], b: [1, .5], k: 'V' }]).length === 1, 'współliniowe kawałki sklejone');
}
H('FOLD');
for (const l of lessons) {
  const st = FO.run(l).at(-1), segs = CP.fromFaces(FO.creases(st.faces)), O = CP.toFold(segs, { title: l.title.pl, steps: l.steps }), txt = JSON.stringify(O), back = CP.fromFold(txt), key = s => s.map(x => [x.k, ...[x.a, x.b].map(p => p.map(v => v.toFixed(8)).join(' ')).sort()].join('|')).sort().join('\n');
  ok(key(CP.segments(CP.graph(segs))) === key(back.segs) && !back.notes.length, l.id + ': eksport i import dają ten sam wzór'); ok(O.faces_vertices.length === st.faces.length, l.id + ': liczba ścian w FOLD'); near(O.faces_vertices.reduce((s, f) => s + G.area(f.map(i => O.vertices_coords[i])), 0), 1, l.id + ': ściany FOLD pokrywają kartkę');
  ok(O.file_spec === 1.1 && O.file_creator === 'CappyFoldLab' && O.frame_classes[0] === 'creasePattern' && O.edges_vertices.length === O.edges_assignment.length && O.edges_assignment.every(a => 'BMVF'.includes(a)) && O['cappy:steps'].length === l.steps.length, l.id + ': pola FOLD');
}
for (const [t, c] of [['{', 'foldJson'], ['{}', 'foldEmpty'], ['null', 'foldJson'], ['{"vertices_coords":[[0,0],[1,0],[1,"x"]],"edges_vertices":[[0,1]]}', 'foldBad'], ['{"vertices_coords":[[0,0],[1,0],[1,1]],"edges_vertices":[[0,9]]}', 'foldBad'], ['{"vertices_coords":[[0,0,0],[1,0,1],[1,1,0]],"edges_vertices":[[0,1]]}', 'fold3d']]) { let e = null; try { CP.fromFold(t); } catch (x) { e = x.code; } ok(e === c, `zły plik: ${e} zamiast ${c}`); }
{ const r = CP.fromFold({ vertices_coords: [[-200, -200], [200, -200], [200, 200], [-200, 200], [0, -200], [0, 200]], edges_vertices: [[0, 4], [4, 1], [1, 2], [2, 5], [5, 3], [3, 0], [4, 5]], edges_assignment: ['B', 'B', 'B', 'B', 'B', 'B', 'U'] }); ok(r.segs.length === 1 && r.segs[0].k === 'F' && G.same(r.segs[0].a, [.5, 0]) && r.notes.join() === 'foldUnassigned', 'obcy plik w skali ±200 i linia U'); }
console.log(bad ? `BŁĘDY: ${bad} z ${n}` : `Wszystko w porządku: ${n} sprawdzeń`); process.exit(bad ? 1 : 0);
