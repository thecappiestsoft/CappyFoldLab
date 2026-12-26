/* CappyFoldLab – rysunki wektorowe: wzór zgięć, miniatury 3D, Kapi. Używane na ekranie, w druku i w eksporcie SVG. © 2026 CappySoft.pl, MIT */
(function (F) {
  'use strict';
  const G = F.geom, FO = F.fold, n2 = v => String(+(+v).toFixed(2)), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const COL = { valley: '#1455c7', mountain: '#c8291a', flat: '#7b8583', ink: '#2c211a', front: '#f7eedb', rear: '#a9764a' };
  /* Kreski w mm: dolina – kreskowana, grzbiet – kreska, kropka, kropka, pomocnicza – kropkowana */
  const DASH = { V: '3.2 1.7', M: '5 1.3 .7 1.3 .7 1.3', F: '.5 1.2' }, KIND = { valley: 'V', mountain: 'M' };
  const line = (a, b, k, w, col, extra = '') => `<line x1="${n2(a[0])}" y1="${n2(a[1])}" x2="${n2(b[0])}" y2="${n2(b[1])}" stroke="${col || (k === 'V' ? COL.valley : k === 'M' ? COL.mountain : COL.flat)}" stroke-width="${w}" stroke-dasharray="${DASH[k]}"${k === 'F' ? ' stroke-linecap="round"' : ''} ${extra}/>`;

  /* Wzór zgięć w układzie (x0, y0, bok) w mm. list: [{a, b, k, step, now}] */
  function pattern(list, points, o) {
    const s = o.size, X = p => [o.x + p[0] * s, o.y + (1 - p[1]) * s], w = o.w || .4, fs = o.font || 4.2; let t = '';
    if (o.fill) t += `<rect x="${o.x}" y="${o.y}" width="${s}" height="${s}" fill="${o.fill}"/>`; if (o.under) t += o.under(X);
    if (o.current) for (const c of list) if (c.step === o.current) { const a = X(c.a), b = X(c.b); t += `<line x1="${n2(a[0])}" y1="${n2(a[1])}" x2="${n2(b[0])}" y2="${n2(b[1])}" stroke="#ffc928" stroke-opacity=".75" stroke-width="${w * 5}" stroke-linecap="round"/>`; }
    for (const c of list) t += line(X(c.a), X(c.b), c.k, c.k === 'F' ? w * .65 : c.step === o.current && o.current ? w * 1.5 : w);
    t += `<rect x="${o.x}" y="${o.y}" width="${s}" height="${s}" fill="none" stroke="${COL.ink}" stroke-width="${o.border || .5}"/>`;
    if (o.numbers) { const done = new Map(); for (const c of list) { if (!c.step) continue; const l = G.dist(c.a, c.b), b = done.get(c.step); if (!b || l > b.l) done.set(c.step, { l, c }); } for (const [n, { c }] of done) { const m = X(G.lerp(c.a, c.b, .42 + .035 * (n % 4))); t += `<circle cx="${n2(m[0])}" cy="${n2(m[1])}" r="2.3" fill="#fff" stroke="${COL.ink}" stroke-width=".2"/><text x="${n2(m[0])}" y="${n2(m[1] + 1.1)}" font-size="3.1" text-anchor="middle" fill="${COL.ink}">${n}</text>`; } }
    const lab = []; for (const [name, p] of Object.entries(points || {})) { const c = X(p); let d = [p[0] < .02 ? -1 : p[0] > .98 ? 1 : .75, p[1] < .02 ? 1 : p[1] > .98 ? -1 : -.8]; if (p[0] < .02 && p[1] > .02 && p[1] < .98) d = [-1, 0]; if (p[0] > .98 && p[1] > .02 && p[1] < .98) d = [1, 0]; if (p[0] > .02 && p[0] < .98 && (p[1] < .02 || p[1] > .98)) d = [0, d[1]]; if (o.labelsIn) d = [p[0] < .02 ? .9 : p[0] > .98 ? -.9 : d[0], p[1] < .02 ? -.9 : p[1] > .98 ? .9 : d[1]]; let q = [c[0] + d[0] * fs * .95, c[1] + d[1] * fs * .95 + fs * .35]; for (let i = 0; i < 4 && lab.some(l => Math.hypot(l[0] - q[0], l[1] - q[1]) < fs * .95); i++) q = [q[0] + fs * .9 * (d[0] > 0 ? 1 : -1), q[1] + (i % 2 ? fs * .5 : 0)]; lab.push(q); t += `<circle cx="${n2(c[0])}" cy="${n2(c[1])}" r="${o.dot || 1}" fill="#fff" stroke="${COL.ink}" stroke-width="${w * .8}"/><text x="${n2(q[0])}" y="${n2(q[1])}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="${COL.ink}" ${o.halo ? `stroke="${o.halo}" stroke-width="${fs * .22}" paint-order="stroke" stroke-linejoin="round"` : ''}>${esc(name)}</text>`; }
    return t;
  }
  /* Zagięcia stanu lekcji do rysunku: wszystkie do kroku upto. Zwykle rodzaj z momentu zginania. */
  const stateCreases = (faces, upto = Infinity) => FO.joined(FO.creases(faces)).filter(c => c.step <= upto).map(c => ({ a: c.a, b: c.b, step: c.step, folded: c.folded, k: KIND[c.kind] }));

  /* Buźka kapibary w układzie stołu (po ostatnim kroku lekcji „Kapibara z kwadratu”) */
  const ell = (x, y, rx, ry, r = 0, a = 0, b = 360) => { const o = []; for (let i = 0; i <= 24; i++) { const t = (a + (b - a) * i / 24) * Math.PI / 180, u = rx * Math.cos(t), v = ry * Math.sin(t); o.push([x + u * Math.cos(r) - v * Math.sin(r), y + u * Math.sin(r) + v * Math.cos(r)]); } return o; };
  const DECOR = { capybara: [{ p: ell(.497, .556, .021, .024, .17), fill: '#6d4526', stroke: '#3f2614' }, { p: ell(.499, .553, .010, .013, .17), fill: '#4a2c18' }, { p: ell(.578, .543, .0115, .0135), fill: '#22160e' }, { p: ell(.5815, .5475, .0038, .0045), fill: '#fff' }, { p: ell(.641, .527, .0055, .0095, .1), fill: '#3f2614' }, { p: ell(.632, .477, .017, .010, .25, 180, 340), stroke: '#3f2614' }] };

  /* Rysunek 3D bez WebGL: rzut równoległy z góry pod kątem, malowanie według warstw. Zwraca {svg, box}. */
  function fold3d(faces, o = {}) {
    const dz = o.dz === undefined ? .0012 : o.dz, tilt = o.tilt === undefined ? .86 : o.tilt, s = o.scale || 100, sh = o.shear || 0, X = (p, z = 0) => [(p[0] + sh * p[1]) * s, -(p[1] * tilt + z) * s]; let t = '', B = [1e9, 1e9, -1e9, -1e9]; const see = q => { B = [Math.min(B[0], q[0]), Math.min(B[1], q[1]), Math.max(B[2], q[0]), Math.max(B[3], q[1])]; };
    const S = faces.slice().sort((a, b) => a.layer - b.layer), top = Math.max(...S.map(f => f.layer)), pts = q => q.map(v => n2(v[0]) + ',' + n2(v[1])).join(' ');
    S.forEach((f, i) => { const q = FO.world(f).map(p => X(p, f.layer * dz)); q.forEach(see); const shade = f.flipped ? ['#a9764a', '#b07d50', '#a27045', '#b5845a'][i % 4] : ['#f7eedb', '#f3e8d1', '#f9f2e3', '#efe3c9'][i % 4]; t += `<polygon points="${pts(q)}" fill="${o.shade ? shade : f.flipped ? COL.rear : COL.front}" stroke="${o.stroke || '#4b3423'}" stroke-width="${o.w || .5}" stroke-linejoin="round"/>`; if (o.creases !== false) f.paper.forEach((a, k) => { const g = f.tags[k]; if (!g || g.step === o.hide) return; const b = f.paper[(k + 1) % f.paper.length], A = X(G.apply(f.T, a), f.layer * dz), C = X(G.apply(f.T, b), f.layer * dz), kind = f.flipped ? FO.OTHER[g.kind] : g.kind; if (g.step === o.current) t += line(A, C, KIND[kind], (o.w || .5) * 1.7, f.flipped ? (kind === 'valley' ? '#d8ecff' : '#ffd9cc') : null); }); });
    for (const d of o.decor || []) { const q = d.p.map(p => X(p, top * dz)); t += d.fill ? `<polygon points="${pts(q)}" fill="${d.fill}"${d.stroke ? ` stroke="${d.stroke}" stroke-width="${s * .005}"` : ''}/>` : `<polyline points="${pts(q)}" fill="none" stroke="${d.stroke}" stroke-width="${s * .008}" stroke-linecap="round"/>`; }
    if (o.arrow) { const { from, to, kind } = o.arrow, a = X(from), b = X(to), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > s * .04) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - Math.max(l * .32, s * .08) * (kind === 'valley' ? 1 : -1)], u = G.mul(G.sub(b, m), 1 / G.dist(b, m)), h = s * .055, e = G.sub(b, G.mul(u, h * .7)), v = [-u[1], u[0]], c = o.arrowColor || '#1b1410'; [m, a, b].forEach(see); t += `<path d="M${pts([a])} Q${pts([m])} ${pts([e])}" fill="none" stroke="${c}" stroke-width="${s * .014}" ${kind === 'mountain' ? `stroke-dasharray="${s * .035} ${s * .02}"` : ''}/><polygon points="${pts([b, G.add(G.sub(b, G.mul(u, h)), G.mul(v, h * .5)), G.sub(G.sub(b, G.mul(u, h)), G.mul(v, h * .5))])}" fill="${kind === 'mountain' ? '#fff' : c}" stroke="${c}" stroke-width="${s * .009}"/>`; } }
    for (const [name, p] of o.points || []) { const c = X(p, top * dz), m = o.center || [.5, .5], d = G.sub(c, X(m)), l = Math.hypot(...d) || 1, q = [c[0] + d[0] / l * s * .07, c[1] + d[1] / l * s * .07]; see([q[0] - s * .04, q[1] - s * .04]); see([q[0] + s * .04, q[1] + s * .04]); t += `<circle cx="${n2(c[0])}" cy="${n2(c[1])}" r="${s * .013}" fill="#fff" stroke="#1b1410" stroke-width="${s * .006}"/><text x="${n2(q[0])}" y="${n2(q[1] + s * .028)}" text-anchor="middle" font-size="${s * .085}" font-weight="700" fill="#1b1410" stroke="#fff" stroke-width="${s * .018}" paint-order="stroke" stroke-linejoin="round">${esc(name)}</text>`; }
    return { svg: t, box: B };
  }
  const wrap = (r, pad, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n2(r.box[0] - pad)} ${n2(r.box[1] - pad)} ${n2(r.box[2] - r.box[0] + 2 * pad)} ${n2(r.box[3] - r.box[1] + 2 * pad)}" ${attrs}>${r.svg}</svg>`;

  /* Kto się rusza i dokąd: strzałka kroku. Punkty z aksjomatu, a gdy ich nie ma, punkt move. */
  function arrow(step, S) {
    const tr = S.tr; if (!tr || tr.open) return null; const a = step.axiom || {}, names = [a.n === 2 ? a.p1 : a.n === 5 || a.n === 6 ? a.p1 : a.n === 7 ? a.p : null, a.n === 2 ? a.p2 : null, step.move].filter(Boolean);
    for (const nm of names) { const p = S.points[nm]; for (let i = 0; i < tr.before.length; i++) if (tr.moving[i] && G.inside(tr.before[i].paper, p, -1e-9)) { const w = G.apply(tr.before[i].T, p); if (Math.abs(G.side(tr.L, w)) > 1e-6) return { name: nm, paper: p, i, from: w, to: G.apply(tr.after[i].T, p), kind: tr.kind }; } }
    return null;
  }
  /* Punkty ważne w kroku, w położeniu dla podanych ścian */
  function stepPoints(step) { const s = new Set(), a = step.axiom || {}, add = v => { for (const m of String(v).match(/[A-Z]/g) || []) s.add(m); }; for (const k of ['p', 'p1', 'p2']) if (a[k]) add(a[k]); for (const k of ['l', 'l1', 'l2']) if (a[k]) add(a[k].replace(/^k\d+/, '')); (step.newPoints || []).forEach(p => s.add(p.name)); if (step.question) for (const [k, v] of Object.entries(step.question.measure)) if (!['kind', 'of'].includes(k) && v !== 'max') add(v); else if (Array.isArray(v)) v.forEach(add); (step.segments || []).forEach(add); return [...s]; }

  let kapiState = null; const kapiFaces = () => kapiState || (kapiState = FO.run(F.lessons.find(l => l.id === 'capybara')).at(-1).faces);
  const kapi = (attrs = '') => wrap(fold3d(kapiFaces(), { tilt: 1, dz: 0, scale: 200, shade: true, creases: false, decor: DECOR.capybara, w: .9 }), 3, attrs);
  F.draw = { COL, DASH, pattern, stateCreases, fold3d, wrap, arrow, stepPoints, DECOR, kapi, esc, n2, line };
})(typeof window === 'undefined' ? globalThis.CFL : window.CFL);
