// A small physics engine for heavy blocks: solid boxes with mass, spin and friction that push each other, the ground and walls.
// It runs once while the scene is built and writes down where every box is, so that a film can be drawn in any order and always comes out the same.
const { abs, max, min, sqrt, exp } = Math, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = a => sqrt(dot(a, a));
const axes = q => { const [x, y, z, w] = q; return [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]]; };
/** How two boxes touch: { n: direction from a to b, pts: [[place, depth], ...] }, or null. */
export function touch(a, b) {
  const t = add(b.p, a.p, -1), A = a.X, B = b.X; let best = 1e9, n, kind, ia, ib;
  const test = (L, k, i, j) => { const l = len(L); if (l < 1e-4) return true; L = L.map(v => v / l); let r = 0; for (let m = 0; m < 3; m++) r += a.e[m] * abs(dot(L, A[m])) + b.e[m] * abs(dot(L, B[m])); const d = dot(t, L), pen = r - abs(d); if (pen <= 0) return false; if (k < 2 ? pen < best - 1e-6 : pen < best * .9 - .01) { best = pen; n = d < 0 ? L.map(v => -v) : L; kind = k; ia = i; ib = j; } return true; };
  for (let i = 0; i < 3; i++) if (!test(A[i], 0, i)) return null; for (let i = 0; i < 3; i++) if (!test(B[i], 1, 0, i)) return null; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (!test(cross(A[i], B[j]), 2, i, j)) return null;
  if (kind === 2) { const corner = (o, X, i, s) => { let p = o.p; for (let m = 0; m < 3; m++) if (m !== i) p = add(p, X[m], o.e[m] * (dot(X[m], n) * s > 0 ? 1 : -1)); return p; }, pa = corner(a, A, ia, 1), pb = corner(b, B, ib, -1), u = A[ia], v = B[ib], w = add(pa, pb, -1), uv = dot(u, v), q = 1 - uv * uv; if (q < 1e-4) return null; const s = (uv * dot(v, w) - dot(u, w)) / q, k = (dot(v, w) - uv * dot(u, w)) / q; return { n, pts: [[add(add(pa, u, s), add(pb, v, k)).map(x => x / 2), best]] }; }
  const [R, I, N] = kind ? [b, a, n.map(v => -v)] : [a, b, n], ri = kind ? ib : ia; let f = 0, fd = 0; for (let m = 0; m < 3; m++) { const d = dot(I.X[m], N); if (abs(d) > abs(fd)) { fd = d; f = m; } }
  const c = add(I.p, I.X[f], I.e[f] * (fd > 0 ? -1 : 1)), g = (f + 1) % 3, h = (f + 2) % 3; let poly = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => add(add(c, I.X[g], I.e[g] * x), I.X[h], I.e[h] * y));
  for (const m of [(ri + 1) % 3, (ri + 2) % 3]) for (const s of [1, -1]) { const X = R.X[m], lim = dot(R.p, X) * s + R.e[m], o = [], D = poly.map(p => dot(p, X) * s - lim); poly.forEach((p, i) => { const j = (i + 1) % poly.length; if (D[i] <= 0) o.push(p); if (D[i] < 0 !== D[j] < 0) o.push(add(p, add(poly[j], p, -1), D[i] / (D[i] - D[j]))); }); poly = o; if (!poly.length) return null; }
  const face = dot(R.p, N) + R.e[ri], pts = poly.map(p => [p, face - dot(p, N)]).filter(q => q[1] > 0); return pts.length ? { n, pts } : null;
}
const inv = (b, v) => { let o = [0, 0, 0]; for (let m = 0; m < 3; m++) o = add(o, b.X[m], dot(b.X[m], v) * b.ii[m]); return o; };
export class Boxes {
  /** floor: height of the ground, or (x, z) => height; walls: [z, z]; g: gravity; rate: steps a second; soft(box, speed): how deep this blow drives the box into the ground; wake: 1 = a box falls on when what it lies on moves away. */
  constructor({ floor, walls = [-1e9, 1e9], g = 17, rate = 240, soft = () => 0, wake = 0 }) { Object.assign(this, { floor, walls, g, rate, soft, wake }); this.B = []; this.skip = new Set(); this.t = 0; this.n = 0; if (typeof floor !== 'function') this.floor = () => floor; }
  /** e: half sizes. led: true while somebody else moves it: it pushes, but nothing pushes it. */
  add(e, p, q, tag, density = 1) { const m = e[0] * e[1] * e[2] * 8 * density, b = { id: this.n++, e, p, q, tag, m, im: 1 / m, ii: [1, 2, 0].map((j, i) => { const k = [2, 0, 1][i]; return 3 / (m * (e[j] ** 2 + e[k] ** 2)); }), v: [0, 0, 0], w: [0, 0, 0], r: len(e), led: true, still: 0, deep: 0, X: axes(q) }; this.B.push(b); return b; }
  /** Takes boxes out; whatever slept wakes up, because it may have lain on them. */
  drop(list) { const s = new Set(list); this.B = this.B.filter(b => !s.has(b)); for (const b of this.B) if (b.asleep) { b.asleep = false; b.still = 0; } }
  /** Which boxes are near enough to touch: sorted along x, so that a big heap stays quick. */
  pairs() {
    const B = this.B, O = B.map((b, i) => [b.p[0] - b.r, b.p[0] + b.r, i]).sort((a, b) => a[0] - b[0] || a[2] - b[2]), P = [];
    for (let m = 0; m < O.length; m++) { const [, end, i] = O[m], a = B[i], ia = a.led || a.asleep; for (let n = m + 1; n < O.length && O[n][0] <= end; n++) { const j = O[n][2], b = B[j]; if (ia && (b.led || b.asleep) && (a.led && b.led || a.asleep && b.asleep || !a.v[0] && !a.v[1] && !a.v[2] && !b.v[0] && !b.v[1] && !b.v[2])) continue; if (abs(a.p[1] - b.p[1]) > a.r + b.r || abs(a.p[2] - b.p[2]) > a.r + b.r) continue; P.push(i < j ? [i, j] : [j, i]); } }
    return P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }
  /** All places where boxes touch now. */
  contacts() {
    const C = [], B = this.B, put = (a, b, n, pts) => { for (const [p, d] of pts) C.push({ a, b, n, p, d, j: 0, jt: [0, 0] }); };
    for (const [i, j] of this.pairs()) { const a = B[i], b = B[j], d = add(b.p, a.p, -1), r = a.r + b.r; if (dot(d, d) > r * r) continue; const k = a.id * 4096 + b.id, c = touch(a, b); if (c && (a.free > this.t && b.led && b.tag !== 'earth' || b.free > this.t && a.led && a.tag !== 'earth')) { this.skip.add(k); continue; } /* free: just torn out of a wall, it must not jam against the blocks beside it */ if (!c) { this.skip.delete(k); continue; } if (!this.skip.has(k)) put(a, b, c.n, c.pts); }
    for (const b of B) { if (b.led || b.asleep) continue; const low = [], za = [], zb = [], top = this.floor; for (let i = 0; i < 8; i++) { let p = b.p; for (let m = 0; m < 3; m++) p = add(p, b.X[m], b.e[m] * (i >> m & 1 ? 1 : -1)); const lim = top(p[0], p[2]) - b.deep; if (p[1] < lim) low.push([p, lim - p[1]]); if (p[2] < this.walls[0]) za.push([p, this.walls[0] - p[2]]); if (p[2] > this.walls[1]) zb.push([p, p[2] - this.walls[1]]); }
      put(null, b, [0, 1, 0], low); put(null, b, [0, 0, 1], za); put(null, b, [0, 0, -1], zb); }
    return C;
  }
  step() {
    const dt = 1 / this.rate, B = this.B; this.t += dt; if (this.wake) for (const b of B) if (b.asleep && b.on?.some(([o, p]) => !o.led && abs(o.p[0] - p[0]) + abs(o.p[1] - p[1]) + abs(o.p[2] - p[2]) > .06)) { b.asleep = false; b.still = 0; b.on = null; } // what it lay on has moved: it must not stay in the air
    for (const b of B) { b.X = axes(b.q); if (!b.led && !b.asleep) b.v[1] -= this.g * dt; } const C = this.contacts(), O = [0, 0, 0], at = (b, r) => b ? add(b.v, cross(b.w, r)) : O;
    for (const c of C) { const { a, b, n, p } = c; c.ra = a ? add(p, a.p, -1) : O; c.rb = add(p, b.p, -1); const u = add(at(b, c.rb), at(a, c.ra), -1), vn = dot(u, n); c.vn = vn;
      if (!a && n[1] && vn < -1.5) { const d = this.soft(b, -vn); if (d > b.deep) b.deep = d; b.hit ??= this.t; b.land ??= this.t; } else if (vn < -1.5) { b.hit ??= this.t; if (a) a.hit ??= this.t; if (a?.tag === 'earth') b.land ??= this.t; if (b.tag === 'earth') a.land ??= this.t; } // soft ground gives way and swallows the blow
      if (vn < -.5) { for (const o of [a, b]) if (o?.asleep) { o.asleep = false; o.still = 0; } } const mob = o => o && !o.led && !o.asleep, kk = L => { let k = 0; for (const [o, r] of [[a, c.ra], [b, c.rb]]) if (mob(o)) k += o.im + dot(cross(inv(o, cross(r, L)), r), L); return k; };
      const s = abs(n[0]) < .7 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0]), l = len(s); c.T = [s.map(v => v / l)]; c.T.push(cross(n, c.T[0])); c.ma = mob(a); c.mb = mob(b); c.k = kk(n); c.kt = c.T.map(kk); c.bias = min(2.5, max(0, c.d - .01) * 14) + (vn < -2 ? -vn * .06 : 0); }
    const push = (c, L, j) => { if (c.mb) { c.b.v = add(c.b.v, L, j * c.b.im); c.b.w = add(c.b.w, inv(c.b, cross(c.rb, L)), j); } if (c.ma) { c.a.v = add(c.a.v, L, -j * c.a.im); c.a.w = add(c.a.w, inv(c.a, cross(c.ra, L)), -j); } };
    for (let i = 0; i < 12; i++) for (const c of C) { if (!c.k) continue; let u = add(at(c.b, c.rb), at(c.a, c.ra), -1); const j0 = c.j; c.j = max(0, j0 + (c.bias - dot(u, c.n)) / c.k); push(c, c.n, c.j - j0); for (let m = 0; m < 2; m++) { u = add(at(c.b, c.rb), at(c.a, c.ra), -1); const o = c.jt[m], f = c.j * (c.a ? .6 : .9); c.jt[m] = max(-f, min(f, o - dot(u, c.T[m]) / c.kt[m])); push(c, c.T[m], c.jt[m] - o); } }
    const touched = new Set(); for (const c of C) { touched.add(c.b); if (c.a) touched.add(c.a); }
    for (const b of B) { if (b.led || b.asleep) continue; const k = touched.has(b) ? exp(-dt * 1.2) : 1; b.v = b.v.map(v => v * k); b.w = b.w.map(v => v * k * k); b.p = add(b.p, b.v, dt); const [x, y, z, w] = b.q, [i, j, l] = b.w.map(v => v * dt / 2), q = [x + i * w + j * z - l * y, y + j * w + l * x - i * z, z + l * w + i * y - j * x, w - i * x - j * y - l * z], m = Math.hypot(...q); b.q = q.map(v => v / m);
      if (touched.has(b) && len(b.v) < .25 && len(b.w) < .25) { if ((b.still += dt) > .2) { b.asleep = true; b.on = C.filter(c => c.a && (c.a === b || c.b === b)).map(c => c.a === b ? c.b : c.a).map(o => [o, o.p]); b.v = [0, 0, 0]; b.w = [0, 0, 0]; } } else b.still = 0; }
    return C;
  }
}
