/* CappyFoldLab – scena lekcji: kamera, klatki zgięcia, podpisy i pomiary nad widokiem 3D. © 2026 CappySoft.pl, MIT */
(function (F) {
  'use strict';
  const G = F.geom, FO = F.fold, ME = F.measure, D = F.draw, t = F.t, EPS = .002, NS = 'http://www.w3.org/2000/svg';
  const THEME = { bg: '#0b3934', mat: '#12574e', ink: '#9fdccb', front: '#f8efdc', rear: '#ad7a4d', edge: '#3d291b' };
  const VIEWS = { tilt: { yaw: -.10, pitch: 1.02 }, top: { yaw: 0, pitch: Math.PI / 2 }, side: { yaw: -.32, pitch: .10 } }, ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  class Stage {
    constructor(root, canvas, svg) {
      this.root = root; this.canvas = canvas; this.svg = svg; this.states = null; this.k = 0; this.u = 0; this.cam = { yaw: VIEWS.tilt.yaw, pitch: VIEWS.tilt.pitch, zoom: 1, pan: [0, 0] }; this.goal = null; this.xray = false; this.spread = 0; this.measuring = false; this.tool = 'angle'; this.marks = []; this.pend = null; this.answer = null; this.dirty = true; this.view = 'tilt'; this.inset = [58, 0]; this.pad = [58, 0]; this.onframe = null; this.onhint = null;
      this.gl = new F.gl.Renderer(canvas); this.gl.onrestore = () => { this.dirty = true; }; this.bind(); this.ro = new ResizeObserver(() => { this.dirty = true; }); this.ro.observe(root); this.tick = this.tick.bind(this); this.alive = true; requestAnimationFrame(this.tick);
    }
    destroy() { this.alive = false; this.ro.disconnect(); }
    load(lesson, states) { this.lesson = lesson; this.cam.yaw = VIEWS.tilt.yaw + (lesson.turn || 0); this.states = states; this.k = 0; this.u = 0; this.anim = null; this.clear(); }
    get S() { return this.states[this.k]; } get step() { return this.k ? this.lesson.steps[this.k - 1] : null; }
    end(k = this.k) { const tr = this.states[k].tr; return tr && tr.back ? 2 : 1; }
    get finished() { return !this.S.tr || this.u >= this.end(); }
    clear() { this.marks = []; this.pend = null; this.answer = null; this.dirty = true; this.hint(); }
    go(k, animate) { this.k = clamp(k, 0, this.states.length - 1); this.clear(); if (animate && this.S.tr) this.play(); else { this.anim = null; this.u = this.end(); } this.dirty = true; }
    play() { const tr = this.S.tr; if (!tr) return; this.clear(); this.u = 0; this.anim = { t0: null, wait: tr.open ? 250 : 750, dur: tr.open ? clamp(tr.seq.length * 800, 1200, 2600) : 1500 }; this.dirty = true; }
    pause() { if (this.anim) { this.anim = null; this.dirty = true; } }
    set(u) { this.anim = null; if (this.u !== u) { this.u = u; this.clear(); } }
    look(v) { this.view = v; const V = { yaw: VIEWS[v].yaw + (this.lesson && this.lesson.turn || 0), pitch: VIEWS[v].pitch }; this.goal = { from: Object.assign({}, this.cam), to: { yaw: V.yaw, pitch: V.pitch, zoom: 1, pan: [0, 0] }, t0: null }; const d = this.goal.from.yaw - V.yaw; this.goal.from.yaw = V.yaw + Math.atan2(Math.sin(d), Math.cos(d)); this.dirty = true; }
    zoom(f) { this.goal = null; this.cam.zoom = clamp(this.cam.zoom * f, .5, 6); this.dirty = true; }
    turn(dx, dy) { this.goal = null; this.view = ''; this.cam.yaw -= dx; this.cam.pitch = clamp(this.cam.pitch + dy, -Math.PI / 2, Math.PI / 2); this.dirty = true; }
    tick(now) {
      if (!this.alive) return; requestAnimationFrame(this.tick); if (!this.states || !this.canvas.clientWidth) return;
      if (this.anim) { const a = this.anim, tr = this.S.tr; if (a.t0 === null) a.t0 = now; const x = now - a.t0 - a.wait; if (x <= 0) this.u = 0; else if (x < a.dur) this.u = tr.open ? x / a.dur : ease(x / a.dur); else if (!tr.back) this.finish(); else if (x < a.dur + 550) this.u = 1; else if (x < a.dur + 1650) this.u = 1 + ease((x - a.dur - 550) / 1100); else this.finish(); this.dirty = true; }
      if (this.goal) { const g = this.goal; if (g.t0 === null) g.t0 = now; const x = Math.min(1, (now - g.t0) / 550), e = ease(x), m = (a, b) => a + (b - a) * e; this.cam = { yaw: m(g.from.yaw, g.to.yaw), pitch: m(g.from.pitch, g.to.pitch), zoom: m(g.from.zoom, g.to.zoom), pan: [m(g.from.pan[0], g.to.pan[0]), m(g.from.pan[1], g.to.pan[1])] }; if (x >= 1) this.goal = null; this.dirty = true; }
      const p = this.pad, I = this.inset, dt = Math.min(1, (now - (this.last || now)) / 130); this.last = now; for (const i of [0, 1]) if (p[i] !== I[i]) { p[i] = Math.abs(I[i] - p[i]) < 1 ? I[i] : p[i] + (I[i] - p[i]) * dt; this.dirty = true; }
      if (this.dirty) { this.dirty = false; this.render(); }
    }
    finish() { this.u = this.end(); this.anim = null; if (this.ondone) this.ondone(); }
    /* Wspólny kadr: środek i promień modelu przed zgięciem i po nim, płynnie przechodzące w trakcie ruchu */
    fit() {
      const box = faces => { if (faces.fit) return faces.fit; const w = faces.flatMap(FO.world), x = w.map(p => p[0]), y = w.map(p => p[1]), a = [Math.min(...x), Math.min(...y)], b = [Math.max(...x), Math.max(...y)]; return faces.fit = { c: G.mid(a, b), r: Math.max(.34, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) }; };
      const tr = this.S.tr, b = box(this.S.faces); if (!tr) return b; const a = box(tr.before), x = tr.back ? 0 : clamp(this.u, 0, 1), e = ease(x), B = tr.back ? a : b; return { c: G.lerp(a.c, B.c, e), r: a.r + (B.r - a.r) * e };
    }
    camera() { const f = this.fit(), c = this.cam, fov = .5, w = this.canvas.clientWidth, h = this.canvas.clientHeight; return { yaw: c.yaw, pitch: c.pitch, fov, dist: f.r * .9 / Math.tan(fov / 2) / c.zoom, target: [f.c[0] + c.pan[0], f.c[1] + c.pan[1], Math.max(.03, this.spread ? this.tall * this.eps / 2 : 0)], w, h, top: this.pad[0], bot: this.pad[1] }; }
    /* Oddalenie, przy którym uniesiony papier mieści się w kadrze; liczone dla zbliżenia 1, więc nie walczy z przyciskami + i − */
    roomy(cam) { const z = this.cam.zoom, base = Object.assign({}, cam, { dist: cam.dist * z }), C = F.gl.camera(base, cam.w, cam.h), top = cam.top + 26, bot = cam.h - cam.bot - 22, cy = (cam.top + cam.h - cam.bot) / 2, cx = cam.w / 2; let r = 1; for (const f of this.mesh.faces) for (const p of f.p3) { const q = C.project([p[0] + this.cam.pan[0], p[1] + this.cam.pan[1], p[2]]); r = Math.max(r, Math.abs(q[0] - cx) / (cx - 30), q[1] < cy ? (cy - q[1]) / Math.max(40, cy - top) : (q[1] - cy) / Math.max(40, bot - cy)); } return Object.assign({}, cam, { dist: cam.dist * Math.min(r, 2.2) }); }
    get tall() { return 1 + Math.max(...this.S.faces.map(f => f.layer)); }
    get eps() { return EPS + this.spread * Math.max(0, Math.min(.034, .34 / this.tall) - EPS); }
    frame(eps) { const fr = FO.frame(this.states, this.k, this.u, eps); fr.kind = this.S.tr ? this.S.tr.kind : null; return fr; }
    render() {
      this.gl.resize(); const fr = this.frame(this.eps), mesh = this.mesh = F.gl.build(fr, this.eps, { glow: fr.flat ? 0 : .5 }), cam = this.roomy(this.camera()); this.fr = fr; this.gl.draw(mesh, cam, { theme: THEME, eps: this.eps, xray: this.xray, current: this.k, thick: !fr.flat && Math.max(...fr.items.map(i => i.f.layer)) > 1, line: .0042 }); this.C = F.gl.camera(cam, cam.w, cam.h); this.overlay(); if (this.onframe) this.onframe();
    }

    /* --- Podpisy, strzałka, pomiary: SVG nad obrazem --- */
    where(paper, mesh = this.mesh) { let b = null; for (const f of mesh.faces) if (G.inside(f.paper, paper, -1e-7)) { if (!b || f.layer > b.layer) b = f; } return b && { p: b.pos(paper), f: b }; }
    overlay() {
      const C = this.C, P = p => C.project(p), W = this.canvas.clientWidth, H = this.canvas.clientHeight, u = this.u, tr = this.S.tr, n = v => v.toFixed(1), big = clamp(W / 46, 15, 30); let s = '';
      this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`); const poly = q => q.map(p => { const v = P(p); return n(v[0]) + ',' + n(v[1]); }).join(' ');
      const step = this.step, fold = this.fr.flat;
      if (step && step.decor && this.finished && C.back[2] > .15) { const z = Math.max(...this.mesh.faces.map(f => f.p3[0][2])) + .001; for (const d of D.DECOR[step.decor]) s += d.fill ? `<polygon points="${poly(d.p.map(p => [p[0], p[1], z]))}" fill="${d.fill}"/>` : `<polyline points="${poly(d.p.map(p => [p[0], p[1], z]))}" fill="none" stroke="${d.stroke}" stroke-width="${n(big / 7)}" stroke-linecap="round"/>`; }
      if (this.pickable()) s += this.targets(P, n);
      /* równe odcinki po odkryciu odpowiedzi */
      const marks = this.marks.concat(this.answer || []);
      if (this.answer && step && step.segments) { const L = step.segments.map(q => q.match(/[A-Z]/g).map(x => this.where(this.S.points[x]).p)), len = L.map(q => Math.hypot(...F.gl.v3.sub(q[0], q[1]))), grp = []; L.forEach((q, i) => { let g = grp.findIndex(v => Math.abs(v - len[i]) < .02); if (g < 0) { grp.push(len[i]); g = grp.length - 1; } const a = P(q[0]), b = P(q[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; s += `<line class="seg" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"/>`; for (let j = 0; j <= g && g < 4; j++) { const o = (j - g / 2) * 8; s += `<line class="tick" x1="${n(m[0] + d[0] * o - d[1] * 10)}" y1="${n(m[1] + d[1] * o + d[0] * 10)}" x2="${n(m[0] + d[0] * o + d[1] * 10)}" y2="${n(m[1] + d[1] * o - d[0] * 10)}"/>`; } }); }
      if (tr && !tr.open && u < .12) { const A = D.arrow(step, this.S); if (A) { const q = []; for (let i = 0; i <= 30; i++) { const p = FO.poseIn(tr, A.i, 180 * i / 30, 0)(A.paper); p[2] = p[2] * .62 + this.mesh.lift; q.push(p); } const v = q.map(P), e = v[30], b = v[27], l = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1, d = [(e[0] - b[0]) / l, (e[1] - b[1]) / l], h = big * .95, op = 1 - u / .12, pts = v.slice(0, 29).map(p => n(p[0]) + ',' + n(p[1])).join(' '); s += `<g class="arrow ${tr.kind}" opacity="${n(op)}"><polyline class="halo" points="${pts}"/><polyline points="${pts}"/><polygon points="${n(e[0])},${n(e[1])} ${n(e[0] - d[0] * h - d[1] * h * .5)},${n(e[1] - d[1] * h + d[0] * h * .5)} ${n(e[0] - d[0] * h + d[1] * h * .5)},${n(e[1] - d[1] * h - d[0] * h * .5)}"/></g>`; } }
      /* podpisy punktów, zebrane, gdy leżą w tym samym miejscu */
      const show = step ? D.stepPoints(step) : Object.keys(this.S.points), fresh = new Set(step ? (step.newPoints || []).map(p => p.name) : []), G2 = [], mid = P([...this.fit().c, 0]);
      for (const x of show) { const p = this.S.points[x]; if (!p || (fresh.has(x) && u < 1 && !(tr && tr.open))) continue; const w = this.where(p); if (!w) continue; const v = P(w.p); let hid = false; if (fold && C.back[2] > .3 && !this.xray) { const xy = [w.p[0], w.p[1]]; hid = this.mesh.faces.some(f => f.layer > w.f.layer && G.inside(f.p3, xy, 1e-6)); } const g = G2.find(g => Math.hypot(g.v[0] - v[0], g.v[1] - v[1]) < 7); if (g) { g.t.push(x); g.hid = g.hid && hid; } else G2.push({ v, t: [x], hid }); }
      const put = []; for (const g of G2) { const l = Math.hypot(g.v[0] - mid[0], g.v[1] - mid[1]) || 1, txt = g.t.sort().join(', '), r = big * (.85 + .28 * (txt.length - 1)); let q = [g.v[0] + (g.v[0] - mid[0]) / l * r, g.v[1] + (g.v[1] - mid[1]) / l * big * .95]; if (l < 12) q = [g.v[0] + big * .8, g.v[1] - big * .7]; for (let i = 0; i < 5 && put.some(o => Math.abs(o[0] - q[0]) < big * .9 && Math.abs(o[1] - q[1]) < big * .95); i++) q = [q[0], q[1] - big * .95]; q = [clamp(q[0], big, W - big), clamp(q[1], big, H - big * .6)]; put.push(q); s += `<g class="pt${g.hid ? ' hid' : ''}"><circle cx="${n(g.v[0])}" cy="${n(g.v[1])}" r="${n(big / 5)}"/><text x="${n(q[0])}" y="${n(q[1] + big * .35)}" font-size="${n(big)}">${txt}</text></g>`; }
      for (const m of marks) s += this.mark(m, P, poly, n, big, W, H);
      const foc = this.svg.contains(document.activeElement) ? document.activeElement.dataset.i : null; this.svg.innerHTML = s; if (foc) { const e = this.svg.querySelector(`[data-i="${foc}"]`); if (e) e.focus(); }
    }
    mark(m, P, poly, n, big, W, H) {
      const now = () => m.at.map(a => this.mesh.faces[a.fi].pos(a.paper)); let s = '', c;
      const pts = m.at ? now() : [];
      if (m.kind === 'angle') { const [o, a, b] = pts, V = F.gl.v3, ua = V.unit(V.sub(a, o)), ub = V.unit(V.sub(b, o)), la = Math.hypot(...V.sub(a, o)), lb = Math.hypot(...V.sub(b, o)), r = Math.min(.16, la * .7, lb * .7) || .1, w = m.value * Math.PI / 180, sn = Math.sin(w) || 1, q = []; for (let i = 0; i <= 24; i++) { const x = i / 24, k1 = sn > 1e-6 ? Math.sin((1 - x) * w) / sn : 1 - x, k2 = sn > 1e-6 ? Math.sin(x * w) / sn : x; q.push(o.map((v, j) => v + r * (ua[j] * k1 + ub[j] * k2))); } s += `<polygon class="fill" points="${poly([o, ...q])}"/><polyline class="ray" points="${poly([a, o, b])}"/><polyline class="arc" points="${poly(q)}"/>`; c = P(o.map((v, j) => v + r * 1.75 * (q[12][j] - v) / r)); }
      else if (m.kind === 'length') { s += `<polyline class="ray" points="${poly(pts)}"/>`; for (const p of pts) { const v = P(p); s += `<circle class="dot" cx="${n(v[0])}" cy="${n(v[1])}" r="6"/>`; } c = P(pts[0].map((v, j) => (v + pts[1][j]) / 2)); const a = P(pts[0]), b = P(pts[1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = P([...this.fit().c, 0]); let d = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; if (d[0] * (c[0] - o[0]) + d[1] * (c[1] - o[1]) < 0) d = [-d[0], -d[1]]; const bw = big * (1 + Math.max(m.text.length, (m.sub || '').length * .62) * .28), names = Object.keys(this.S.points).map(x => P(this.where(this.S.points[x]).p)), online = [0, .25, .5, .75, 1].map(k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]), near = (L, q, e) => L.filter(v => Math.abs(v[0] - q[0]) < bw + e && Math.abs(v[1] - q[1]) < big * 1.2 + e).length; let best = Infinity, c0 = c; for (let i = 0; i < 16; i++) for (const g of [2, 3.5, 5, 7]) { const w = i * Math.PI / 8, e = [Math.cos(w), Math.sin(w)], q = [c0[0] + e[0] * (big * g + bw * Math.abs(e[0])), c0[1] + e[1] * big * g], out = q[0] < bw + 8 || q[0] > W - bw - 8 || q[1] < this.pad[0] + big * 1.3 || q[1] > H - this.pad[1] - big * 1.3; const z = (out ? 90 : 0) + near(names, q, big * .9) * 12 + near(online, q, 3) * 12 + g + 2.5 * (1 - e[0] * d[0] - e[1] * d[1]); if (z < best) { best = z; c = q; } } } /* dymek obok odcinka, na zewnątrz modelu */
      else if (m.kind === 'area') { s += `<polygon class="fill" points="${poly(pts)}"/><polygon class="ray" points="${poly(pts)}"/>`; c = P(pts[0].map((_, j) => pts.reduce((a, p) => a + p[j], 0) / pts.length)); }
      else if (m.kind === 'outline' || m.kind === 'perimeter') { const z = Math.max(...this.mesh.faces.flatMap(f => f.p3.map(p => p[2]))); for (const L of m.loops) { const q = poly(L.map(p => [...p, z])); s += (m.kind === 'outline' ? `<polygon class="fill" points="${q}"/>` : '') + `<polygon class="ray" points="${q}"/>`; } const f = this.fit(); c = P([...f.c, z]); }
      else { const v = P(pts[0]); s += `<circle class="dot" cx="${n(v[0])}" cy="${n(v[1])}" r="8"/>`; c = [v[0], v[1] - big * 2.4]; }
      const w = Math.max(m.text.length, (m.sub || '').length * .62) * big * .56 + big * 1.1, h = big * (m.sub ? 2.35 : 1.6), x = clamp(c[0] - w / 2, 6, Math.max(6, W - w - 6)), y = clamp(c[1] - h / 2, 6, Math.max(6, H - h - 6));
      return `<g class="mark">${s}<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(big * .3)}"/><text x="${n(x + w / 2)}" y="${n(y + big * 1.15)}" font-size="${n(big)}">${m.text}</text>${m.sub ? `<text class="sub" x="${n(x + w / 2)}" y="${n(y + big * 1.95)}" font-size="${n(big * .62)}">${m.sub}</text>` : ''}</g>`;
    }

    /* --- Pomiar wskazaniem --- */
    pickable() { return this.measuring && !this.anim && ['angle', 'length', 'area', 'layers'].includes(this.tool); }
    exact() { return F.gl.build(this.frame(0), 0); }
    names(p) { const o = []; for (const [k, q] of Object.entries(this.S.points)) { const w = this.where(q); if (w && Math.hypot(...F.gl.v3.sub(w.p, p)) < .012 + this.eps * 20) o.push(k); } return o[0] || ''; }
    targets(P, n) {
      const M = this.mesh, C = this.C, V = F.gl.v3, seen = [], T = this.tgt = []; let s = ''; const vis = p => { if (this.xray) return true; const q = C.project(p), h = F.gl.pick(M, C.ray(q[0], q[1])); if (!h) return true; const d = Math.hypot(...V.sub(p, C.eye)); return h.t > d - .012 - this.eps * 2; };
      const add = (o, label, html) => { const i = T.push(o) - 1; s += `<g class="tg ${o.type}${this.pend && this.pend.key === o.key ? ' on' : ''}" tabindex="0" role="button" data-i="${i}" aria-label="${label}">${html}</g>`; };
      if (this.tool === 'area' || this.tool === 'layers') { const L = F.gl.order(M.faces, C, M); L.forEach(f => { const fi = M.faces.indexOf(f), c = f.pos(G.centroid(f.paper)); if (!vis(c) && !this.fr.flat) return; add({ type: 'f', fi, key: 'f' + fi }, t('face') + ' ' + (fi + 1), `<polygon points="${f.p3.map(p => { const v = P(p); return n(v[0]) + ',' + n(v[1]); }).join(' ')}"/>`); }); }
      else {
        const E = []; M.faces.forEach((f, fi) => f.paper.forEach((a, i) => { const b = f.paper[(i + 1) % f.paper.length], p = f.pos(a), q = f.pos(b), m = V.sub(p, q).map((v, j) => q[j] + v / 2); if (Math.hypot(...V.sub(p, q)) < .004 || !vis(m)) return; if (E.some(e => (Math.hypot(...V.sub(e.p, p)) + Math.hypot(...V.sub(e.q, q)) < .02 + this.eps * 40) || (Math.hypot(...V.sub(e.p, q)) + Math.hypot(...V.sub(e.q, p)) < .02 + this.eps * 40))) return; E.push({ p, q, fi, a, b }); }));
        for (const e of E) { const a = P(e.p), b = P(e.q), key = 'e' + [e.fi, e.a, e.b].join(), l = `x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}"`; add({ type: 'e', key, e }, t('edge') + ' ' + this.names(e.p) + this.names(e.q), `<line class="hit" ${l}/><line class="see" ${l}/>`); }
        if (this.tool === 'length') { const pt = []; const put = (paper, fi, p) => { if (pt.some(q => Math.hypot(...V.sub(q, p)) < .012 + this.eps * 20) || !vis(p)) return; pt.push(p); const v = P(p); add({ type: 'v', key: 'v' + paper + fi, at: { paper, fi } }, t('point') + ' ' + this.names(p), `<circle class="hit" cx="${n(v[0])}" cy="${n(v[1])}" r="14"/><circle class="see" cx="${n(v[0])}" cy="${n(v[1])}" r="6"/>`); }; for (const q of Object.values(this.S.points)) { const w = this.where(q); if (w) put(q, M.faces.indexOf(w.f), w.p); } M.faces.forEach((f, fi) => f.paper.forEach(a => put(a, fi, f.pos(a)))); }
      }
      return s;
    }
    hit(i, xy) {
      const T = this.tgt[i]; if (!T) return; const X = this.exact(), pos = a => X.faces[a.fi].pos(a.paper), lang = F.lang, push = m => { this.marks.push(m); if (this.marks.length > 4) this.marks.shift(); this.pend = null; if (this.onmeasure) this.onmeasure(m); };
      if (T.type === 'f') {
        if (this.tool === 'area') { const f = this.mesh.faces[T.fi], v = Math.abs(G.area(f.paper)); push({ kind: 'area', at: f.paper.map(p => ({ paper: p, fi: T.fi })), text: ME.text('area', v, lang), sub: t('ofSquare') }); }
        else { const f = this.mesh.faces[T.fi]; let paper = G.centroid(f.paper), k; if (xy) { const h = F.gl.pick(this.mesh, this.C.ray(xy[0], xy[1])); if (h) { const g = h.f, a = g.p3[0], b = g.p3[1], c = g.p3[g.p3.length - 1], V = F.gl.v3, e1 = V.sub(b, a), e2 = V.sub(c, a), v = V.sub(h.h, a), d11 = V.dt(e1, e1), d12 = V.dt(e1, e2), d22 = V.dt(e2, e2), r1 = V.dt(v, e1), r2 = V.dt(v, e2), D0 = d11 * d22 - d12 * d12, x = (r1 * d22 - r2 * d12) / D0, y = (r2 * d11 - r1 * d12) / D0, p0 = g.paper[0]; paper = G.add(p0, G.add(G.mul(G.sub(g.paper[1], p0), x), G.mul(G.sub(g.paper[g.paper.length - 1], p0), y))); T.fi = this.mesh.faces.indexOf(g); k = h.count; } }
          if (this.fr.flat) { const w = X.faces[T.fi].pos(paper); k = ME.stack(X.faces.map(g => g.p3.map(p => [p[0], p[1]])), w); } push({ kind: 'layers', at: [{ paper, fi: T.fi }], text: k + ' ' + F.plural(k) }); }
      } else if (this.tool === 'length') {
        const done = (a, b) => { const v = ME.length(pos(a), pos(b)), nm = this.names(this.mesh.faces[a.fi].pos(a.paper)) + this.names(this.mesh.faces[b.fi].pos(b.paper)); push({ kind: 'length', at: [a, b], text: (nm.length === 2 ? nm + ' = ' : '') + ME.text('length', v, lang), sub: ME.dec(v * 180, 1, lang) + ' ' + t('mmPrint') }); };
        if (T.type === 'e') done({ paper: T.e.a, fi: T.e.fi }, { paper: T.e.b, fi: T.e.fi }); else if (!this.pend) this.pend = T; else if (this.pend.key !== T.key) done(this.pend.at, T.at); else this.pend = null;
      } else {
        const e = T.e, a = P2(this.C.project(e.p)), b = P2(this.C.project(e.q)); let x = .5; if (xy) { const d = G.sub(b, a); x = clamp(G.dot(G.sub(xy, a), d) / (G.dot(d, d) || 1), .05, .95); } T.x = x;
        if (!this.pend) this.pend = T; else if (this.pend.key === T.key) this.pend = null; else { const m = this.angleOf(this.pend, T, X); if (m) push(m); else this.pend = T; }
      }
      this.hint(); this.dirty = true;
    }
    /* Kąt między dwiema krawędziami: wierzchołek w miejscu ich przecięcia, ramiona w stronę wskazanych miejsc */
    angleOf(A, B, X) {
      const V = F.gl.v3, g = T => { const f = X.faces[T.e.fi]; return { p: f.pos(T.e.a), q: f.pos(T.e.b), T }; }, a = g(A), b = g(B), da = V.sub(a.q, a.p), db = V.sub(b.q, b.p), r = V.sub(a.p, b.p), aa = V.dt(da, da), bb = V.dt(db, db), ab = V.dt(da, db), D0 = aa * bb - ab * ab; if (D0 < 1e-10 * aa * bb) return null;
      const s = (ab * V.dt(db, r) - bb * V.dt(da, r)) / D0, t2 = (aa * V.dt(db, r) - ab * V.dt(da, r)) / D0, at = a.p.map((v, i) => v + da[i] * s), on = b.p.map((v, i) => v + db[i] * t2); if (Math.hypot(...V.sub(at, on)) > 1e-6) return null;
      const arm = (g, s0) => g.T.x > s0 ? 1 : 0, pa = arm(a, s) ? a.q : a.p, pb = arm(b, t2) ? b.q : b.p, v = ME.angle(at, pa, pb), pp = (T, s0) => ({ fi: T.e.fi, paper: G.lerp(T.e.a, T.e.b, s0) }); return { kind: 'angle', value: v, at: [pp(A, s), pp(A, arm(a, s)), pp(B, arm(b, t2))], text: ME.text('angle', v, F.lang) };
    }
    whole(kind) { if (!this.fr || !this.fr.flat) { if (this.onhint) this.onhint(t('noFlat')); return; } const X = this.exact(), o = G.outline(X.faces.map(f => f.p3.map(p => [p[0], p[1]]))); this.marks = this.marks.filter(m => m.kind !== 'outline' && m.kind !== 'perimeter'); this.marks.push(kind === 'outline' ? { kind, loops: o.loops, text: ME.text('area', o.area, F.lang), sub: t('ofSquare') } : { kind, loops: o.loops, text: ME.text('length', o.perimeter, F.lang), sub: ME.dec(o.perimeter * 180, 1, F.lang) + ' ' + t('mmPrint') }); this.dirty = true; }
    hint() { if (this.onhint) this.onhint(this.tool === 'angle' ? t(this.pend ? 'hAngle2' : 'hAngle') : this.tool === 'length' ? t(this.pend ? 'hLength2' : 'hLength') : t({ area: 'hArea', layers: 'hLayers', outline: 'hOutline', perimeter: 'hPerim' }[this.tool])); }
    /* Odpowiedź do pytania w kroku, zmierzona na modelu */
    reveal(on) {
      if (on && this.dirty) { this.answer = null; this.dirty = false; this.render(); } /* krok zmienił się przed chwilą: najpierw aktualna siatka */
      const q = this.step && this.step.question; if (!on || !q) { this.answer = null; this.dirty = true; return; } const m = q.measure, v = ME.spec(m, this.S), S = this.S, mesh = this.mesh || F.gl.build(this.frame(this.eps), this.eps), at = n => { const w = this.where(S.points[n], mesh); return { paper: S.points[n], fi: mesh.faces.indexOf(w.f) }; }, text = ME.text(m.kind, v, F.lang), nm = s => s.join('');
      const A = m.kind === 'angle' ? { kind: 'angle', value: v, at: [at(m.at), at(m.from), at(m.to)], text } : m.kind === 'length' ? { kind: 'length', at: [at(m.p1), at(m.p2)], text: nm([m.p1, m.p2]) + ' = ' + text, sub: ME.dec(v * 180, 1, F.lang) + ' ' + t('mmPrint') } : m.kind === 'area' ? (m.of === 'outline' ? { kind: 'outline', loops: ME.outline(S.faces).loops, text, sub: t('ofSquare') } : { kind: 'area', at: m.of.map(at), text, sub: t('ofSquare') }) : null;
      if (m.kind === 'layers') { let fi = 0, w; if (m.at === 'max') w = G.centroid(FO.world(S.faces.slice().sort((a, b) => b.layer - a.layer)[0])); else w = m.at.split(' ').map(x => FO.place(S.faces, S.points[x]).p).reduce((s, p, _, a) => G.add(s, G.mul(p, 1 / a.length)), [0, 0]); const top = S.faces.filter(f => G.inside(FO.world(f), w)).sort((a, b) => b.layer - a.layer)[0]; fi = this.mesh.faces.findIndex(f => f.f === top || f.it.f === top || G.inside(f.paper, G.centroid(top.paper))); this.answer = [{ kind: 'layers', at: [{ fi, paper: G.apply(G.invert(top.T), w) }], text: v + ' ' + F.plural(v) }]; } else this.answer = [A];
      this.dirty = true;
    }

    bind() {
      const el = this.root, ptr = new Map(); let moved = 0, pinch = 0, target = null; const xy = e => { const r = this.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      el.addEventListener('pointerdown', e => { if (e.target.closest('button,input,select,.bubble,.tools')) return; ptr.set(e.pointerId, xy(e)); moved = 0; target = e.target.closest('.tg'); try { el.setPointerCapture(e.pointerId); } catch (x) { /* syntetyczne zdarzenia */ } el.classList.add('drag'); });
      el.addEventListener('pointermove', e => { const a = ptr.get(e.pointerId); if (!a) return; const b = xy(e), d = [b[0] - a[0], b[1] - a[1]]; moved += Math.abs(d[0]) + Math.abs(d[1]); if (moved < 5) return; ptr.set(e.pointerId, b);
        if (ptr.size === 2) { const q = [...ptr.values()], l = G.dist(q[0], q[1]); if (pinch) this.zoom(l / pinch); pinch = l; return; }
        if (e.buttons === 2 || e.shiftKey) { this.goal = null; const k = this.camera().dist * .5 / this.canvas.clientHeight, c = this.cam, dx = -d[0] * k, dy = d[1] * k; c.pan = [c.pan[0] + dx * Math.cos(c.yaw) - dy * Math.sin(c.yaw), c.pan[1] + dx * Math.sin(c.yaw) + dy * Math.cos(c.yaw)]; this.dirty = true; } else this.turn(d[0] * .008, d[1] * .008); });
      const up = e => { if (!ptr.delete(e.pointerId)) return; pinch = 0; if (!ptr.size) el.classList.remove('drag'); if (moved < 5 && target && e.type === 'pointerup') { this.hit(+target.dataset.i, xy(e)); } target = null; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', e => { if (!e.target.closest('.bubble')) e.preventDefault(); });
      el.addEventListener('wheel', e => { if (e.target.closest('.bubble')) return; e.preventDefault(); this.zoom(Math.exp(-e.deltaY * (e.deltaMode ? .04 : .0014))); }, { passive: false });
      this.svg.addEventListener('keydown', e => { const g = e.target.closest('.tg'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); this.hit(+g.dataset.i, null); } });
    }
    /* PNG: obraz WebGL i nałożone podpisy */
    async png(css) {
      this.render(); const W = this.canvas.width, H = this.canvas.height, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(this.canvas, 0, 0);
      const s = this.svg.cloneNode(true); s.querySelectorAll('.tg').forEach(e => e.remove()); s.setAttribute('xmlns', NS); s.setAttribute('width', W); s.setAttribute('height', H); const st = document.createElementNS(NS, 'style'); st.textContent = css; s.prepend(st);
      const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('svg')); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); }); x.drawImage(im, 0, 0, W, H); return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('png')), 'image/png'));
    }
  }
  const P2 = p => [p[0], p[1]];
  F.plural = k => F.lang === 'en' ? t(k === 1 ? 'layer1' : 'layer2') : k === 1 ? t('layer1') : k % 10 > 1 && k % 10 < 5 && (k % 100 < 10 || k % 100 > 20) ? t('layer2') : t('layer5');
  F.Stage = Stage;
})(window.CFL);
