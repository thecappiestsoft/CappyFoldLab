/* CappyFoldLab – własny mały renderer WebGL 1: papier z dwiema stronami, linie zgięć, mata z podziałką, cień. Bez bibliotek. © 2026 CappySoft.pl, MIT */
(function (F) {
  'use strict';
  const G = F.geom, FO = F.fold, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  /* Kamera krążąca. pitch 90° to widok z góry. Zwraca macierz i funkcje rzutowania. */
  function camera(c, w, h) {
    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), back = [sy * cp, -cy * cp, sp], right = [cy, sy, 0], up = crs(back, right), f = 1 / Math.tan(c.fov / 2), asp = w / h, top = c.top || 0, bot = c.bot || 0, vis = Math.max(.3, 1 - (top + bot) / h), sh = (bot - top) / h, d = c.dist * Math.max(1 / vis, 1 / asp), eye = c.target.map((v, i) => v + back[i] * d), n = Math.max(.02, d - 3), z = d + 6;
    const V = p => { const q = sub(p, eye); return [dt(q, right), dt(q, up), dt(q, back)]; }, a = f / asp, A = -(z + n) / (z - n), B = -2 * z * n / (z - n), e = [dt(eye, right), dt(eye, up), dt(eye, back)];
    const m = new Float32Array([a * right[0], f * up[0] - sh * back[0], A * back[0], -back[0], a * right[1], f * up[1] - sh * back[1], A * back[1], -back[1], a * right[2], f * up[2] - sh * back[2], A * back[2], -back[2], -a * e[0], -f * e[1] + sh * e[2], -A * e[2] + B, e[2]]);
    const project = p => { const q = V(p); return [(a * q[0] / -q[2] + 1) / 2 * w, (1 - sh - f * q[1] / -q[2]) / 2 * h, -q[2]]; };
    const ray = (x, y) => { const nx = (x / w * 2 - 1) / a, ny = (1 - y / h * 2 - sh) / f; return { o: eye, d: unit([0, 1, 2].map(i => right[i] * nx + up[i] * ny - back[i])) }; };
    return { m, eye, back, right, up, project, ray };
  }

  const VS = `attribute vec3 p;attribute vec3 n;attribute vec4 q;uniform mat4 m;varying vec3 vn,vp;varying vec4 vq;void main(){vn=n;vp=p;vq=q;gl_Position=m*vec4(p,1.);}`;
  /* q: papier – (x, y, 0, blask), linie – (długość, w poprzek 0…1, rodzaj, strona 0/1) */
  const FS_PAPER = `precision highp float;varying vec3 vn,vp;varying vec4 vq;uniform vec3 eye,front,rear;uniform float alpha;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 n=normalize(vn),v=normalize(eye-vp);float s=dot(n,v);vec3 N=s<0.?-n:n;vec3 c=s<0.?rear:front;float l=.70+.30*max(0.,dot(N,normalize(vec3(-.45,.35,.85))));
float g=ns(vq.xy*vec2(210.,34.))*.5+ns(vq.xy*vec2(46.,250.))*.5;c*=l*(.965+.07*g);c+=vq.w*vec3(.10,.09,.05);gl_FragColor=vec4(c*alpha,alpha);}`;
  const FS_LINE = `precision highp float;varying vec3 vn,vp;varying vec4 vq;uniform float alpha,thick;uniform vec3 edge;
void main(){float t=vq.z,a=1.;vec3 c=edge;float back=vq.w;float cur=step(9.5,t);t=mod(t,10.);
if(t<.5){if(vq.y>.55)discard;}else if(t<1.5){if(mod(vq.x,.042)>.026)discard;c=back>.5?vec3(.80,.92,1.):vec3(.07,.33,.78);}else if(t<2.5){float x=mod(vq.x,.066);if((x>.030&&x<.039)||(x>.045&&x<.054)||x>.060)discard;c=back>.5?vec3(1.,.86,.80):vec3(.80,.16,.10);}
if(cur<.5&&t>.5){if(vq.y>.62)discard;}gl_FragColor=vec4(c*alpha,alpha);}`;
  const FS_MAT = `#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
precision highp float;varying vec3 vn,vp;varying vec4 vq;uniform vec3 mat,ink,bg;
float ln(vec2 p,float s,float w){vec2 q=p/s;vec2 d=abs(fract(q-.5)-.5);
#ifdef GL_OES_standard_derivatives
vec2 f=max(fwidth(q),vec2(1e-5));
#else
vec2 f=vec2(.02);
#endif
vec2 a=1.-smoothstep(vec2(w/s),vec2(w/s)+f*1.2,d);vec2 k=clamp(.35/f,0.,1.);a*=k;return max(a.x,a.y);}
void main(){vec2 p=vp.xy;float r=length(p-vec2(.5));float a=ln(p,1./18.,.0006)*.20;a=max(a,ln(p,5./18.,.0012)*.42);vec3 c=mix(mat,ink,a);c=mix(c,bg,smoothstep(1.1,3.4,r));gl_FragColor=vec4(c,1.);}`;
  const FS_SHADOW = `precision mediump float;varying vec3 vn,vp;varying vec4 vq;uniform float alpha;void main(){gl_FragColor=vec4(0.,.03,.03,1.)*alpha;}`;

  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
  class Renderer {
    constructor(canvas) {
      this.c = canvas; const g = this.g = canvas.getContext('webgl', { antialias: true, alpha: false, stencil: true, powerPreference: 'low-power' }) || canvas.getContext('experimental-webgl', { antialias: true, alpha: false, stencil: true });
      if (!g) throw new Error('webgl'); this.lost = false; this.setup();
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.setup(); this.lost = false; if (this.onrestore) this.onrestore(); });
    }
    setup() {
      const g = this.g; g.getExtension('OES_standard_derivatives');
      const prog = fs => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, fs]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error('webgl: ' + g.getShaderInfoLog(h)); g.attachShader(p, h); } ['p', 'n', 'q'].forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); const u = {}; return { p, u: n => u[n] || (u[n] = g.getUniformLocation(p, n)) }; };
      this.P = { paper: prog(FS_PAPER), line: prog(FS_LINE), mat: prog(FS_MAT), shadow: prog(FS_SHADOW) }; this.buf = g.createBuffer(); this.size = 0;
    }
    resize() { const r = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(2, Math.round(this.c.clientWidth * r)), h = Math.max(2, Math.round(this.c.clientHeight * r)); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } }
    /* mesh: {faces: [{poly3, paper, n, glow, tags, key}], links: [...]} – patrz build() */
    draw(mesh, cam, o) {
      if (this.lost) return; const g = this.g, w = this.c.width, h = this.c.height, C = camera(cam, w, h), th = o.theme, bg = hex(th.bg); g.viewport(0, 0, w, h); g.clearColor(...bg, 1); g.clearStencil(0); g.disable(g.CULL_FACE); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT | g.STENCIL_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND);
      const use = P => { g.useProgram(P.p); g.uniformMatrix4fv(P.u('m'), false, C.m); return P; }, send = a => { g.bindBuffer(g.ARRAY_BUFFER, this.buf); g.bufferData(g.ARRAY_BUFFER, a, g.DYNAMIC_DRAW);[3, 3, 4].reduce((off, k, i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, k, g.FLOAT, false, 40, off); return off + k * 4; }, 0); return a.length / 10; };
      const above = C.back[2] > .02;
      if (above) {
        let P = use(this.P.mat); g.uniform3fv(P.u('mat'), hex(th.mat)); g.uniform3fv(P.u('ink'), hex(th.ink)); g.uniform3fv(P.u('bg'), bg); const z = -.004, R = 6, q = [[-R, -R], [R, -R], [R, R], [-R, -R], [R, R], [-R, R]].flatMap(p => [p[0] + .5, p[1] + .5, z, 0, 0, 1, 0, 0, 0, 0]); g.drawArrays(g.TRIANGLES, 0, send(new Float32Array(q)));
        /* cień: kilka rzutów z lekko przesuniętym światłem; szablon pilnuje, żeby nakładki nie ciemniały podwójnie */
        P = use(this.P.shadow); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); g.enable(g.STENCIL_TEST); const N = 7; g.uniform1f(P.u('alpha'), .055);
        for (let k = 0; k < N; k++) { const a = k * 2 * Math.PI / N, r = k ? 1 : 0, lx = .30 + r * .10 * Math.cos(a), ly = -.24 + r * .10 * Math.sin(a), ox = .006 * r * Math.cos(a) + .006, oy = .006 * r * Math.sin(a) - .005, v = []; for (const f of mesh.faces) for (let i = 1; i + 1 < f.p3.length; i++) for (const p of [f.p3[0], f.p3[i], f.p3[i + 1]]) v.push(p[0] + p[2] * lx + ox, p[1] + p[2] * ly + oy, -.0035, 0, 0, 1, 0, 0, 0, 0); g.stencilFunc(g.NOTEQUAL, k + 1, 255); g.stencilOp(g.KEEP, g.KEEP, g.REPLACE); g.drawArrays(g.TRIANGLES, 0, send(new Float32Array(v))); }
        g.disable(g.STENCIL_TEST); g.disable(g.BLEND); g.depthMask(true);
      }
      const faces = mesh.faces, tri = (list, out) => { for (const f of list) for (let i = 1; i + 1 < f.p3.length; i++) for (const k of [0, i, i + 1]) { const p = f.p3[k], q = f.paper[k]; out.push(p[0], p[1], p[2], f.n[0], f.n[1], f.n[2], q[0], q[1], 0, f.glow || 0); } return new Float32Array(out); };
      const paper = a => { const P = use(this.P.paper); g.uniform3fv(P.u('eye'), C.eye); g.uniform3fv(P.u('front'), hex(th.front)); g.uniform3fv(P.u('rear'), hex(th.rear)); g.uniform1f(P.u('alpha'), a); }, lines = a => { const P = use(this.P.line); g.uniform3fv(P.u('edge'), hex(th.edge)); g.uniform1f(P.u('alpha'), a); };
      const links = mesh.links.flat().map(l => ({ p3: l, paper: [[0, 0], [1, 0], [1, 1], [0, 1]], n: unit(crs(sub(l[1], l[0]), sub(l[2], l[0]))) }));
      if (!o.xray) { paper(1); g.drawArrays(g.TRIANGLES, 0, send(tri(faces.concat(links), []))); lines(1); g.drawArrays(g.TRIANGLES, 0, send(strips(faces, o))); }
      else { /* przezroczyste warstwy: od najdalszej do najbliższej, bez zapisu głębokości */
        g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.disable(g.DEPTH_TEST); const S = order(faces, C, mesh); for (const f of S) { paper(.30); g.drawArrays(g.TRIANGLES, 0, send(tri([f], []))); lines(.85); g.drawArrays(g.TRIANGLES, 0, send(strips([f], o))); } g.enable(g.DEPTH_TEST);
      }
      this.cam = C; return C;
    }
  }
  /* Kolejność malowania: w obrębie części ruchomej i nieruchomej decydują warstwy, a między nimi rodzaj zgięcia */
  function order(faces, C, mesh) {
    const up = n => dt(n, C.back) >= 0 ? 1 : -1, still = faces.filter(f => !f.moving), mov = faces.filter(f => f.moving), srt = L => { if (!L.length) return L; const f = L[0], s = up(f.n) * (f.flipped ? -1 : 1); return L.slice().sort((a, b) => s * (a.layer - b.layer)); }, s = srt(still), m = srt(mov);
    return (mesh.kind === 'mountain') === (C.back[2] >= 0) ? m.concat(s) : s.concat(m);
  }
  /* Linie jako paski w płaszczyźnie ściany, osobno po obu stronach papieru: dolina z przodu jest grzbietem z tyłu */
  function strips(faces, o) {
    const out = [], K = { valley: 1, mountain: 2 };
    for (const f of faces) f.paper.forEach((a, i) => {
      const j = (i + 1) % f.paper.length, b = f.paper[j], l = G.dist(a, b); if (l < 1e-6) return; const u = G.mul(G.sub(b, a), 1 / l), t = f.solid[i] || (o.thick && f.tags[i] && f.tags[i].step === o.current) ? null : f.tags[i], cur = t && t.step === o.current, w = (o.line || .0042) * (cur ? 1.5 : 1), inn = [-u[1] * w, u[0] * w], can = u[0] > 1e-9 || (Math.abs(u[0]) <= 1e-9 && u[1] > 0) ? u : G.mul(u, -1), sa = G.dot(a, can) + 9, sb = G.dot(b, can) + 9;
      const P = [f.pos(a), f.pos(b), f.pos(G.add(b, inn)), f.pos(G.add(a, inn))];
      for (const side of [0, 1]) { const k = (side ? -1 : 1) * o.eps * .22, ty = t ? K[side ? FO.OTHER[t.kind] : t.kind] + (cur ? 10 : 0) : 0, v = P.map(p => [p[0] + f.n[0] * k, p[1] + f.n[1] * k, p[2] + f.n[2] * k]), q = [[sa, 0], [sb, 0], [sb, 1], [sa, 1]]; for (const c of [0, 1, 2, 0, 2, 3]) out.push(v[c][0], v[c][1], v[c][2], f.n[0], f.n[1], f.n[2], q[c][0], q[c][1], ty, side); }
    });
    return new Float32Array(out);
  }
  /* Klatka modelu → siatka. Model jest podnoszony tak, żeby nic nie weszło w matę (przy grzbiecie kartkę unosi się ze stołu). */
  function build(fr, eps, opt = {}) {
    let lo = Infinity; const faces = fr.items.map(it => { const f = it.draw || it.f, p3 = f.paper.map(it.pos); for (const p of p3) lo = Math.min(lo, p[2]); return { it, f, p3, paper: f.paper, tags: f.tags, layer: it.f.layer, flipped: it.f.flipped, moving: !!it.moving, solid: [], glow: it.moving && opt.glow ? opt.glow : 0 }; });
    for (const f of faces) { f.p3 = f.p3.map(p => [p[0], p[1], p[2] - lo]); f.pos = p => { const q = f.it.pos(p); return [q[0], q[1], q[2] - lo]; }; let n = [0, 0, 0]; const c = f.p3; for (let i = 1; i + 1 < c.length; i++) { const k = crs(sub(c[i], c[0]), sub(c[i + 1], c[0])); n = n.map((v, j) => v + k[j]); } f.n = unit(n); }
    const links = [], src = faces.map(f => f.f); if (!src.edges || true) for (const e of cachedEdges(src)) { const [s, r] = e, a = faces[s.k], b = faces[r.k]; if (!G.sameT(a.it.f.T, b.it.f.T)) a.solid[s.i] = b.solid[r.i] = true; const n = a.paper.length, p = a.p3[s.i], q = a.p3[(s.i + 1) % n], x = b.pos(a.paper[s.i]), y = b.pos(a.paper[(s.i + 1) % n]); const gap = Math.max(Math.hypot(...sub(p, x)), Math.hypot(...sub(q, y))); if (gap > 1e-5) { /* grzbiet zgięcia wybrzuszony na zewnątrz: im więcej warstw obejmuje, tym dalej sięga, więc zagnieżdżone zgięcia się nie pokrywają */ const u = unit(sub(q, p)), oa = crs(u, a.n), ob = crs(u, b.n), h = .35 * gap / (1 + 5 * gap) / 2, m = (v, w) => v.map((c, j) => (c + w[j]) / 2 + (oa[j] - ob[j]) * h), mp = m(p, x), mq = m(q, y); links.push([[q, p, mp, mq], [mq, mp, x, y]]); } }
    return { faces, links, kind: fr.kind, lift: -lo };
  }
  let memo = { src: null, list: null };
  function cachedEdges(src) { if (memo.src && memo.src.length === src.length && src.every((f, i) => f === memo.src[i])) return memo.list; const no = new Map(src.map((f, i) => [f, i])); memo = { src, list: FO.edges(src).list.filter(e => e.sides.length === 2).map(e => e.sides.map(s => ({ k: no.get(s.f), i: s.i }))) }; return memo.list; }
  /* Pierwsza trafiona ściana i punkt kartki */
  function pick(mesh, ray) {
    let best = null, n = 0; for (const f of mesh.faces) { const d = dt(ray.d, f.n); if (Math.abs(d) < 1e-9) continue; const t = dt(sub(f.p3[0], ray.o), f.n) / d; if (t < 0) continue; const h = ray.o.map((v, i) => v + ray.d[i] * t); const a = f.p3[0], e1 = unit(sub(f.p3[1], a)), e2 = crs(f.n, e1), Q = f.p3.map(p => { const v = sub(p, a); return [dt(v, e1), dt(v, e2)]; }), v = sub(h, a); if (!G.inside(Q, [dt(v, e1), dt(v, e2)])) continue; n++; if (!best || t < best.t) best = { t, f, h }; } if (best) best.count = n; return best;
  }
  F.gl = { Renderer, camera, build, pick, order, v3: { sub, crs, dt, unit } };
})(window.CFL);
