/* CappyFoldLab – edytor wzoru zgięć: siatka, dorysowywanie, warunki w wierzchołkach. © 2026 CappySoft.pl, MIT */
(function (F) {
  'use strict';
  const G = F.geom, CP = F.pattern, D = F.draw, t = F.t, R = 1000, M = 90, X = p => [M + p[0] * R, M + (1 - p[1]) * R], n = v => (+v).toFixed(1), K = { V: D.COL.valley, M: D.COL.mountain, F: '#6b7a76' }, DASH = { V: '26 13', M: '36 9 5 9 5 9', F: '2 11' };
  class Editor {
    constructor(svg, change) { this.svg = svg; this.change = change; this.segs = []; this.tool = 'V'; this.grid = 8; this.undoS = []; this.redoS = []; this.cur = [.5, .5]; this.from = null; this.to = null; this.sel = null; this.kbd = false; const s = F.store.get('editor', null); if (s && Array.isArray(s.segs)) { try { this.segs = CP.segments(CP.graph(s.segs.filter(q => q && Array.isArray(q.a) && Array.isArray(q.b) && 'MVF'.includes(q.k) && [...q.a, ...q.b].every(Number.isFinite)))); } catch (e) { this.segs = []; } if ([4, 8, 16, 22.5].includes(s.grid)) this.grid = s.grid; } this.bind(); this.refresh(); }
    get divs() { return this.grid === 22.5 ? 8 : this.grid; }
    commit(segs) { this.undoS.push(this.segs); if (this.undoS.length > 100) this.undoS.shift(); this.redoS = []; this.segs = segs; this.sel = null; this.refresh(); }
    load(segs) { this.commit(CP.simplify(segs)); }
    undo() { if (this.undoS.length) { this.redoS.push(this.segs); this.segs = this.undoS.pop(); this.sel = null; this.refresh(); } }
    redo() { if (this.redoS.length) { this.undoS.push(this.segs); this.segs = this.redoS.pop(); this.sel = null; this.refresh(); } }
    refresh() { this.g = CP.graph(this.segs); this.rep = CP.check(this.g); F.store.set('editor', { segs: this.segs.map(s => ({ a: s.a, b: s.b, k: s.k })), grid: this.grid }); this.draw(); if (this.change) this.change(); }
    /* Punkt zaczepienia początku: siatka albo istniejący wierzchołek */
    snap(p) { const c = this.g.verts.slice(), d = this.divs; c.push([Math.round(p[0] * d) / d, Math.round(p[1] * d) / d].map(v => Math.max(0, Math.min(1, v)))); let b = null, m = Infinity; for (const q of c) { const l = G.dist(p, q); if (l < m - 1e-9) { m = l; b = q; } } return b; }
    /* Koniec linii. W trybie 22,5° kierunek jest wielokrotnością 22,5°, a linia kończy się na przecięciu z inną linią lub siatką boków. */
    aim(p) {
      if (this.grid !== 22.5) return this.snap(p); const o = this.from, v = G.sub(p, o); if (G.len(v) < .015) return o; const a = Math.round(Math.atan2(v[1], v[0]) / (Math.PI / 8)) * Math.PI / 8, u = [Math.cos(a), Math.sin(a)], w = G.dot(v, u); let best = null;
      for (const e of this.g.edges) { const q = this.g.verts[e.u], r = this.g.verts[e.v], d = G.sub(r, q), c = G.cross(u, d); if (Math.abs(c) < 1e-9) continue; const f = G.sub(q, o), s = G.cross(f, d) / c, z = G.cross(f, u) / c; if (s > 1e-6 && z > -1e-7 && z < 1 + 1e-7 && (best === null || Math.abs(s - w) < Math.abs(best - w))) best = s; }
      return best === null ? o : G.add(o, G.mul(u, best)).map(v => Math.abs(v) < 1e-9 ? 0 : Math.abs(v - 1) < 1e-9 ? 1 : v);
    }
    finish(q) { const o = this.from; this.from = this.to = null; if (o && q && G.dist(o, q) > 1e-4) this.commit(CP.simplify([...this.segs, { a: o, b: q, k: this.tool }])); else this.draw(); }
    near(p) { let b = null, m = .035; this.g.edges.forEach((e, i) => { if (e.k === 'B') return; const a = this.g.verts[e.u], c = this.g.verts[e.v], d = G.sub(c, a), x = Math.max(0, Math.min(1, G.dot(G.sub(p, a), d) / G.dot(d, d))), l = G.dist(p, G.lerp(a, c, x)); if (l < m) { m = l; b = i; } }); return b; }
    act(p) { const i = this.near(p); if (i === null) return; const E = this.g.edges, e = E[i]; if (this.tool === 'E') this.commit(CP.simplify(CP.segments({ verts: this.g.verts, edges: E.filter(x => x !== e) }))); else if (this.tool === 'Z') this.commit(CP.segments({ verts: this.g.verts, edges: E.map(x => x === e ? { u: x.u, v: x.v, k: { V: 'M', M: 'F', F: 'V' }[x.k] } : x) })); }
    get drawing() { return 'VMF'.includes(this.tool); }
    draw() {
      const d = this.divs; let s = `<rect class="sheet" x="${M}" y="${M}" width="${R}" height="${R}"/>`;
      for (let i = 1; i < d; i++) { const a = X([i / d, 0]), b = X([i / d, 1]), c = X([0, i / d]), e = X([1, i / d]); s += `<path class="gr${i * 2 === d ? ' half' : ''}" d="M${a}L${b}M${c}L${e}"/>`; }
      if (this.grid !== 22.5) for (let i = 0; i <= d; i++) for (let j = 0; j <= d; j++) { const p = X([i / d, j / d]); s += `<circle class="gp" cx="${n(p[0])}" cy="${n(p[1])}" r="4.5"/>`; }
      if (this.from && this.grid === 22.5) for (let i = 0; i < 16; i++) { const c = CP.clip(this.from, G.add(this.from, [2 * Math.cos(i * Math.PI / 8), 2 * Math.sin(i * Math.PI / 8)])); if (c) s += `<path class="fan" d="M${X(c[0]).map(n)}L${X(c[1]).map(n)}"/>`; }
      for (const e of this.g.edges) { if (e.k === 'B') continue; const a = X(this.g.verts[e.u]), b = X(this.g.verts[e.v]); s += `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="${K[e.k]}" stroke-width="${e.k === 'F' ? 5 : 7}" stroke-dasharray="${DASH[e.k]}" ${e.k === 'F' ? 'stroke-linecap="round"' : ''}/>`; }
      s += `<rect class="rim" x="${M}" y="${M}" width="${R}" height="${R}"/>`;
      const S = this.sel === null ? null : this.rep.find(r => r.v === this.sel);
      if (S) { const N = CP.star(this.g)[S.v].filter(x => x.k !== 'F'), c = X(S.p); N.forEach((x, i) => { const a0 = x.a, w = S.angles[i] * Math.PI / 180, r = 78 + (i % 2) * 10, q = []; for (let j = 0; j <= 20; j++) { const a = a0 + w * j / 20; q.push([c[0] + r * Math.cos(a), c[1] - r * Math.sin(a)].map(n)); } const m = a0 + w / 2; s += `<polygon class="wedge w${N.length % 2 ? 2 : i % 2}" points="${n(c[0])},${n(c[1])} ${q.join(' ')}"/><text class="deg" x="${n(c[0] + 125 * Math.cos(m))}" y="${n(c[1] - 125 * Math.sin(m) + 12)}">${F.measure.text('angle', S.angles[i], F.lang)}</text>`; }); }
      this.rep.forEach((r, i) => { const c = X(r.p); s += r.ok ? `<g class="vx ok" data-v="${r.v}"><circle cx="${n(c[0])}" cy="${n(c[1])}" r="20"/><path d="M${n(c[0] - 9)} ${n(c[1])}l6 7l12 -14"/><text x="${n(c[0] + 27)}" y="${n(c[1] - 18)}">${i + 1}</text></g>` : `<g class="vx bad" data-v="${r.v}"><rect x="${n(c[0] - 18)}" y="${n(c[1] - 18)}" width="36" height="36"/><path d="M${n(c[0] - 8)} ${n(c[1] - 8)}l16 16m0 -16l-16 16"/><text x="${n(c[0] + 27)}" y="${n(c[1] - 18)}">${i + 1}</text></g>`; });
      if (this.from) { const a = X(this.from), b = X(this.to || this.from); s += `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="${K[this.tool]}" stroke-width="9" stroke-opacity=".55"/><circle class="hot" cx="${n(a[0])}" cy="${n(a[1])}" r="13"/><circle class="hot" cx="${n(b[0])}" cy="${n(b[1])}" r="13"/>`; }
      if (this.kbd || (this.hover && this.drawing && !this.from)) { const c = X(this.kbd ? this.cur : this.hover); s += `<circle class="cur" cx="${n(c[0])}" cy="${n(c[1])}" r="18"/>`; }
      this.svg.innerHTML = s;
    }
    bind() {
      const S = this.svg, at = e => { const r = S.getBoundingClientRect(), k = Math.min(r.width, r.height) / (R + 2 * M), x = (e.clientX - r.left - (r.width - k * (R + 2 * M)) / 2) / k, y = (e.clientY - r.top - (r.height - k * (R + 2 * M)) / 2) / k; return [(x - M) / R, 1 - (y - M) / R]; }; S.setAttribute('viewBox', `0 0 ${R + 2 * M} ${R + 2 * M}`);
      S.addEventListener('pointerdown', e => { if (e.button) return; this.kbd = false; const v = e.target.closest('.vx'), p = at(e); if (this.drawing) { this.from = this.snap(p); this.to = this.from; this.down = { v: v && +v.dataset.v, p }; try { S.setPointerCapture(e.pointerId); } catch (x) { /* syntetyczne zdarzenia */ } this.draw(); } else if (v && this.near(p) === null) { this.pick(+v.dataset.v); } else this.act(p); });
      S.addEventListener('pointermove', e => { const p = at(e); if (this.from && this.down) { this.to = this.aim(p); this.draw(); } else if (this.drawing) { const h = this.snap(p); if (!this.hover || !G.same(h, this.hover)) { this.hover = h; this.draw(); } } });
      S.addEventListener('pointerup', e => { if (!this.down) return; const d = this.down, p = at(e); this.down = null; if (G.dist(d.p, p) < .012) { this.from = this.to = null; if (d.v || d.v === 0) this.pick(d.v); else this.draw(); } else this.finish(this.aim(p)); });
      S.addEventListener('pointercancel', () => { this.down = null; this.from = this.to = null; this.draw(); }); S.addEventListener('pointerleave', () => { if (!this.from) { this.hover = null; this.draw(); } });
      S.addEventListener('blur', () => { this.kbd = false; this.from = this.down ? this.from : null; this.draw(); });
      S.addEventListener('keydown', e => {
        const A = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (A) { e.preventDefault(); this.kbd = true; const d = this.divs, P = this.grid === 22.5 ? this.g.verts.concat(this.from ? this.reach() : []) : []; let q = null; if (this.grid === 22.5) { let m = Infinity; for (const p of P) { const w = G.sub(p, this.cur), f = G.dot(w, A), o = Math.abs(G.cross(A, w)); if (f > 1e-4 && o <= f * 1.01 && f + 2 * o < m) { m = f + 2 * o; q = p; } } } if (!q) q = [0, 1].map(i => Math.max(0, Math.min(1, (A[i] ? (A[i] > 0 ? Math.floor(this.cur[i] * d + 1e-6) : Math.ceil(this.cur[i] * d - 1e-6)) + A[i] : Math.round(this.cur[i] * d)) / d))); this.cur = q; if (this.from) this.to = this.grid === 22.5 ? this.aim(q) : q; this.draw(); this.say(); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.kbd = true; if (!this.drawing) this.act(this.cur); else if (!this.from) { this.from = this.snap(this.cur); this.to = this.from; this.draw(); } else this.finish(this.to); }
        else if (e.key === 'Escape' && this.from) { e.stopPropagation(); this.from = this.to = null; this.draw(); }
      });
    }
    reach() { const o = []; for (let i = 0; i < 16; i++) { const u = [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]; for (const e of this.g.edges) { const q = this.g.verts[e.u], d = G.sub(this.g.verts[e.v], q), c = G.cross(u, d); if (Math.abs(c) < 1e-9) continue; const f = G.sub(q, this.from), s = G.cross(f, d) / c, z = G.cross(f, u) / c; if (s > 1e-6 && z > -1e-7 && z < 1 + 1e-7) o.push(G.add(this.from, G.mul(u, s))); } } return o; }
    pick(v) { this.sel = this.sel === v ? null : v; this.draw(); if (this.change) this.change(); }
    say() { if (this.onsay) this.onsay(this.cur.map(v => F.measure.nice(v) || F.measure.dec(v, 3, F.lang)).join(' ; ')); }
  }
  const ray = (d, k, o = [.5, .5]) => ({ a: o, b: G.add(o, [2 * Math.cos(d * Math.PI / 180), 2 * Math.sin(d * Math.PI / 180)]), k });
  F.samples = { cross: () => [ray(0, 'V'), ray(90, 'V'), ray(180, 'V'), ray(270, 'M')], kite: () => [ray(0, 'V'), ray(67.5, 'V'), ray(112.5, 'M'), ray(225, 'V')].map(r => r), fix: () => [ray(0, 'V'), ray(90, 'V'), ray(180, 'M'), ray(270, 'M'), ray(45, 'F')] };
  F.Editor = Editor;
})(window.CFL);
