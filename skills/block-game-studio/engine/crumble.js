// A stone arch that really breaks. What makes it heavy: the pieces are huge and stay whole. A slab as wide as the road
// bends down like a drawbridge, tears off at its hinge, turns slowly while it falls, and only then comes apart in lumps. Dust pours from every break. Over water it is thrown up as high as a house and the stones sink;
// over land they are solid boxes (boxes.js): they push each other, pile up and never go into one another. Soft ground swallows the blow, so a heavy stone hardly hops: it leaves a hole of bare earth and stays.
import { THREE, V, ss, rng, Voxels } from './core.js';
import { Boxes } from './boxes.js';
const { sin, cos, PI, max, min, hypot, abs, sqrt, floor } = Math, GR = 17;
export class Crumble {
  /**
   * parts: [[voxels, z offset], ...]; y: deck height, x: offset of the meshes, water: height of the water, or ground: height of the land below (one of the two); flames: [[x, y, z, size]] that ride on the stones; spray: a Spray.
   * land: the Voxels of that ground, before mesh() is called on them: the stones then make real holes in it.
   * walls: [z, z], the cliffs at both ends (left out: the ends of the road). No stone goes into them.
   * slabs: [{ z: [from, to], at: second it starts, hinge: z of the end that still holds (left out: it simply drops), al: how fast it bends, tear: angle at which it tears off }], or let Crumble.slabs() work them out
   */
  /** Slabs for a road from z0 to z1 that first breaks at `from` (a z, or 'start' | 'middle' | 'end') at second `at`; the break then runs along the road, `delay` seconds from slab to slab. */
  static slabs(z0, z1, { at = 0, from = 'middle', size = 11, delay = .7 } = {}) {
    const n = max(1, Math.round((z1 - z0) / size)), L = (z1 - z0) / n, f = from === 'start' ? 0 : from === 'end' ? n - 1 : from === 'middle' ? n - 1 >> 1 : min(n - 1, max(0, floor((from - z0) / L)));
    return Array.from({ length: n }, (_, i) => { const z = [z0 + i * L, z0 + (i + 1) * L]; return i === f ? { z, at } : { z, at: at + delay * abs(i - f), hinge: z[i < f ? 0 : 1], al: 1.6, tear: .8 }; });
  }
  constructor(S, { parts, y, x = -.5, water, ground, land, slabs, walls = [slabs[0].z[0], slabs.at(-1).z[1]], flames = [], storm, spray, bursts = [] }) {
    Object.assign(this, { S, y, x, water, ground, walls, spray, z0: slabs[0].z[0], z1: slabs.at(-1).z[1] }); const all = new Map(), r = rng(77);
    for (const [v, dz] of parts) for (const [k, t] of v.m) { const [a, b, c] = k.split(',').map(Number); all.set(`${a},${b},${c + dz}`, t); }
    const dry = ground !== undefined, saw = (i, x) => i < 1 || i >= slabs.length ? 0 : dry ? [0, 1, -1, 1][(floor((x + 60) / 3) + i) % 4] : [0, 1, -1, 1, 0, -1, 0][(x * 5 + i * 3 + 700) % 7] + (x % 3 ? 0 : i % 2 ? 1 : -1) * .6, cut = (i, x) => slabs[i - 1].hinge === slabs[i].z[0] ? -Math.abs(saw(i, x)) : saw(i, x); // the breaks are ragged, never straight
    this.P = slabs.map((s, i) => { const seeds = []; for (let a = -5; a <= 5.1; a += 5) for (let k = s.z[0] + 1.4; k < s.z[1]; k += 2.9) seeds.push([a + (r() - .5) * 2.6, k + (r() - .5) * 1.8, []]); return { ...s, i, seeds, B: [] }; });
    for (const [k, t] of all) { const [a, b, c] = k.split(',').map(Number); let q = this.P[0]; for (let i = 1; i < slabs.length; i++) if (c + .5 >= slabs[i].z[0] + cut(i, a)) q = this.P[i]; q.B.push([a, b, c, t]); if (dry) continue; let m = 99, o; for (const s of q.seeds) { const d = hypot(a - s[0], c - s[1]) + max(0, -b - 3) * .02; if (d < m) { m = d; o = s; } } o[2].push([a, b, c, t]); }
    const mid = B => [0, 1, 2].map(i => B.reduce((q, b) => q + b[i] + .5, 0) / B.length); this.L = []; this.bursts = bursts;
    const box = (o, B, c) => { const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const b of B) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], b[i]); hi[i] = max(hi[i], b[i] + 1); } o.o = V(...lo.map((v, i) => (v + hi[i]) / 2)).sub(c); o.e = lo.map((v, i) => (hi[i] - v) / 2); return o; };
    for (const p of this.P) { p.c = V(...mid(p.B)); box(p, p.B, p.c); p.sg = p.hinge === undefined ? 0 : p.hinge > p.c.z ? -1 : 1; if (dry) { p.seeds = this.boxes(p.B, r).map(B => [0, 0, B]); p.h = V(0, min(...p.B.map(b => b[1])), p.hinge ?? 0); const q = p.sg && slabs[p.i - p.sg]; if (q) p.max = max(.2, q.at - p.at); } else p.h = V(0, -1, p.hinge ?? 0); p.w = .32 * (p.i % 2 ? 1 : -1); p.roll = (r() - .5) * .5;
      for (const [, , B] of p.seeds) { if (!B.length) continue; const m = mid(B), v = new Voxels(); for (const [a, b, c, t] of B) v.set(a, b, c, t); const mesh = v.mesh(), g = new THREE.Group(); mesh.position.set(-m[0], -m[1], -m[2]); g.add(mesh); g.name = 'bridge'; S.add(g); const M = V(...m), free = p.sg ? abs(m[2] - p.hinge) / (p.z[1] - p.z[0]) : r();
        const l = { p, g, m: M, n: B.length, edge: min(abs(m[2] - p.z[0]), abs(m[2] - p.z[1])), ts: p.at + this.tear(p) + .1 + (1 - free) * .75 + r() * .45, d: M.clone().sub(p.c).multiplyScalar(.16).add(V((r() - .5) * .8, (r() - .4) * .5, (r() - .5) * .8)), w: V((r() - .5) * 1.7, (r() - .5) * .9, (r() - .5) * 1.7), B, set: new Set(B.map(b => `${b[0]},${b[2]}`)), hits: r(), rock: r() }; box(l, B, M);
        if (ground !== undefined) { this.L.push(l); continue; } let lo = p.at, hi = p.at + 6; for (let i = 0; i < 26; i++) { const q = (lo + hi) / 2; this.where(l, q).y + this.y < water + .6 ? hi = q : lo = q; } l.tw = hi; const A = this.where(l, hi - .02), C = this.where(l, hi); l.v = C.pos.clone().sub(A.pos).multiplyScalar(50); l.hit = C.pos; this.L.push(l); } }
    this.holes = []; if (dry) { this.pile(ground - y, land ? 1 : .3); if (land) this.dig(S, land); }
    this.F = flames.map(f => { const k = `${floor(f[0] + .5)},${floor(f[2])}`, l = this.L.find(l => l.set.has(k)) || this.L[0], m = storm.flames([[0, 0, 0, f[3] || 1]]); S.add(m); return { m, l, p: V(f[0] - x - l.m.x, f[1] - y - l.m.y, f[2] - l.m.z) }; });
  }
  /** Cuts a slab into stones that are true boxes, so that what is seen is exactly what collides. */
  boxes(B, r) {
    const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const b of B) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], b[i]); hi[i] = max(hi[i], b[i] + 1); } const d = lo.map((v, i) => hi[i] - v), vol = Q => { if (!Q.length) return 1e9; let v = 1; for (let i = 0; i < 3; i++) { let a = 9e9, c = -9e9; for (const b of Q) { a = min(a, b[i]); c = max(c, b[i] + 1); } v *= c - a; } return v; };
    const full = d[0] * d[1] * d[2] === B.length, k = d.indexOf(max(...d)); if (full && d[k] <= 4) return [B]; let best = 1e9, K = k, at = lo[k] + min(d[k] - 1, max(1, Math.round(d[k] / 2 + (r() - .5) * 1.6)));
    if (!full) for (let i = 0; i < 3; i++) for (let c = lo[i] + 1; c < hi[i]; c++) { const v = vol(B.filter(b => b[i] < c)) + vol(B.filter(b => b[i] >= c)); if (v < best) { best = v; K = i; at = c; } }
    return [...this.boxes(B.filter(b => b[K] < at), r), ...this.boxes(B.filter(b => b[K] >= at), r)];
  }
  /** The fall over land, worked out once: a slab swings on its hinge until it tears off or strikes something, from then on its stones are free. Heights are relative to the road. */
  pile(floor_, soft) {
    const L = this.L, t0 = this.t0 = min(...this.P.map(p => p.at)) - 1, dt = 1 / 120, W = new Boxes({ floor: floor_, walls: this.walls, g: GR, rate: 120, soft: (b, v) => soft * min(1.3, max(.6, (b.m / 40) ** .33)) * min(.85, v * .045) }), mid = (l, w) => l.o.clone().applyQuaternion(w.rot).add(w.pos); W.t = t0; this.feet = new Map();
    for (const l of L) l.track = []; for (const l of L) { const e = l.p.sg ? abs(l.m.z - l.p.z[l.p.sg > 0 ? 1 : 0]) : l.edge; l.want = e < 2.4 ? .16 + .3 * l.rock : 0; }
    for (const l of L) { const w = this.led(l, t0); l.crack = 0; l.b = W.add(l.e.map(v => v - .015), mid(l, w).toArray(), w.rot.toArray(), l); }
    this.cracks(); const free = (p, t) => { if (p.free) return; p.free = t; for (const l of L) if (l.p === p) { l.b.led = false; l.b.v = l.b.v.map((v, i) => v + l.d.getComponent(i) * .5); } };
    for (let n = 0; n < 120 * 16; n++) { const t = t0 + n * dt; let busy = false;
      for (const l of L) { const b = l.b; if (!b.led) { if (!b.asleep) busy = true; continue; } busy = true; const w = this.led(l, t), u = this.led(l, t + dt), c = mid(l, w), e = mid(l, u), q = u.rot.clone().multiply(w.rot.clone().invert()), s = q.w < 0 ? -2 : 2; b.p = c.toArray(); b.q = w.rot.toArray(); b.v = e.sub(c).toArray().map(v => v / dt); b.w = [q.x, q.y, q.z].map(v => v * s / dt); if (t >= l.p.at + this.tear(l.p) + .001 || t > l.p.at + .1 && w.pos.y - this.low(l, w.rot) < floor_) free(l.p, t); }
      if (!(n & 1)) for (const l of L) { const b = l.b, T = l.track; if (b.asleep && T.done) continue; const q = new THREE.Quaternion(...b.q); T.push([V(...b.p).sub(l.o.clone().applyQuaternion(q)), q]); T.done = b.asleep; if (b.deep > .15 && !b.asleep) this.tread(l, T.at(-1), t, floor_, b.deep); }
      if (!busy) break; for (const c of W.step()) if (c.a) for (const [p, o] of [[c.a, c.b], [c.b, c.a]]) if (p.led && !o.led && t > p.tag.p.at + .25) free(p.tag.p, t); }
    for (const l of L) { l.tw = l.b.land ?? l.b.hit ?? 1e9; l.sunk = l.b.deep; const w = this.where(l, min(l.tw, 1e3)); l.hit = w.pos; l.base = w.pos.y - this.low(l, w.rot); }
  }
  /** Stones at a free edge sink a little before the break, as far as nothing lies under or over them in the way. */
  cracks() { for (const l of this.L) if (l.want && !this.L.some(m => m !== l && m.p === l.p && abs(m.m.x - l.m.x) < m.e[0] + l.e[0] - .1 && abs(m.m.z - l.m.z) < m.e[2] + l.e[2] - .1)) l.crack = l.want; }
  /** Remembers which blocks of the ground a stone presses down, and when. */
  tread(l, [c, R], t, floor_, deep) { if (c.y - this.low(l, R) > floor_ + .05) return; const q = V(), g = this.feet; for (const b of l.B) { q.set(b[0] + .5, b[1] + .5, b[2] + .5).sub(l.m).applyQuaternion(R).add(c); if (q.y > floor_ + .62) continue; const k = `${floor(q.x + this.x)},${floor(q.z)}`, o = g.get(k), d = -max(.4, deep + .12); if (!o) g.set(k, [d, t]); else o[0] = min(o[0], d); } }
  /** Holes where stones strike the bare ground: its own blocks go down under the stone, less around it, and a loose ring is pushed up. */
  dig(S, land) {
    const g = this.ground, r = rng(411), foot = this.feet, ring = new Map(), put = (k, d, t) => { const o = ring.get(k); if (!o) ring.set(k, [d, t]); else { o[0] = min(o[0], d); o[1] = min(o[1], t); } }, G = new Map(), group = (k, i) => { if (!G.has(k)) G.set(k, { old: new Voxels(), lv: new Map() }); const o = G.get(k); if (i === undefined) return o.old; if (!o.lv.has(i)) o.lv.set(i, new Voxels()); return o.lv.get(i); };
    for (const [k, [, t]] of foot) { const [x, z] = k.split(',').map(Number); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const m = max(abs(i), abs(j)), c = `${x + i},${z + j}`, u = r(); if (!m || foot.has(c)) continue; if (m === 1) put(c, u < .75 ? -.28 : -.12, t); else if (u < .06) put(c, u < .03 ? .3 : .16, t); } }
    for (const [k, [d, t]] of [...foot, ...ring]) { const [x, z] = k.split(',').map(Number); if (!land.has(x, g - 1, z) || land.has(x, g, z)) continue; const y = land.m.get(`${x},${g - 1},${z}`), at = Math.round(t * 12) / 12; group(at).set(x, g - 1, z, y); group(at, Math.round(d * 10) / 10).set(x, g - 1, z, ['grass', 'path', 'dirt'].includes(y) ? 'coarse_dirt' : y); land.set(x, g - 1, z, null); }
    const add = v => { const o = new THREE.Group(); o.add(v.mesh()); o.name = 'bridge'; S.add(o); return o; }; for (const [tw, o] of G) this.holes.push({ tw, old: add(o.old), lv: [...o.lv].map(([d, v]) => [d, add(v)]) });
  }
  /** How far the lowest corner of a stone lies below its middle when it is turned by R. */
  low(l, R) { const E = new THREE.Matrix4().makeRotationFromQuaternion(R).elements; return -(E[1] * l.o.x + E[5] * l.o.y + E[9] * l.o.z) + abs(E[1]) * l.e[0] + abs(E[5]) * l.e[1] + abs(E[9]) * l.e[2]; }
  /** Keeps a slab or stone out of the cliffs: what would go in slides along the rock. */
  keep(l, c, R) { const E = new THREE.Matrix4().makeRotationFromQuaternion(R).elements, m = c.z + E[2] * l.o.x + E[6] * l.o.y + E[10] * l.o.z, h = abs(E[2]) * l.e[0] + abs(E[6]) * l.e[1] + abs(E[10]) * l.e[2]; c.z += max(0, this.walls[0] + h - m) - max(0, m + h - this.walls[1]); return c; }
  /** Seconds between the first movement of a slab and the moment it tears off. */
  tear(p) { return p.sg ? min(p.max ?? 99, sqrt(2 * p.tear / p.al)) : 0; }
  /** Rigid motion of a slab: middle and turn. */
  slab(p, t) { const w = this.swing(p, t); if (w.a > 0) this.keep(p, w.c, w.R); return w; }
  swing(p, t) {
    const a = t - p.at, R = new THREE.Quaternion(), X = V(1, 0, 0); if (a <= 0) return { c: p.c.clone(), R, a, th: 0 }; if (!p.sg) { const th = p.w * a * ss(0, .5, a) * 1.1; R.setFromAxisAngle(X, th).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), p.roll * a * .7)); return { c: p.c.clone().add(V(0, -GR * a * a / 2, 0)), R, a, th }; }
    const T = this.tear(p), arm = p.c.clone().sub(p.h), om = p.al * T; if (a <= T) { const th = p.sg * p.al * a * a / 2; R.setFromAxisAngle(X, th); return { c: p.h.clone().add(arm.applyQuaternion(R)), R, a, th }; }
    const b = a - T, th = p.sg * (p.tear + om * b * .8); R.setFromAxisAngle(X, p.sg * p.tear); const c = p.h.clone().add(arm.applyQuaternion(R)), rel = c.clone().sub(p.h), v = V(p.sg * om, 0, 0).cross(rel); R.setFromAxisAngle(X, th).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), p.roll * b)); return { c: c.addScaledVector(v, b).add(V(0, -GR * b * b / 2, 0)), R, a, th };
  }
  /** A stone that is still part of its slab. */
  led(l, t) { const { c, R, a } = this.slab(l.p, t); return { pos: l.m.clone().sub(l.p.c).add(V(0, -this.sink(l, t), 0)).applyQuaternion(R).add(c), rot: R, a }; }
  where(l, t) {
    if (l.track) { const a = t - l.p.at, f = (t - this.t0) * 60, T = l.track; if (f <= 0) { const w = this.led(l, t); return { ...w, y: w.pos.y, s: 0 }; } const i = min(T.length - 1, floor(f)), A = T[i], B = T[min(T.length - 1, i + 1)], k = min(1, f - i), pos = A[0].clone().lerp(B[0], k); return { pos, rot: A[1].clone().slerp(B[1], k), y: pos.y, a, s: max(0, t - (l.p.free ?? 1e9)) }; }
    const { c, R, a } = this.slab(l.p, t), s0 = max(0, t - l.ts), s = s0 * s0 / (s0 + .18), pos = l.m.clone().sub(l.p.c).applyQuaternion(R).add(c).addScaledVector(l.d.clone().applyQuaternion(R), s * (1 + s * .6)), rot = R.clone(); if (s > 0) rot.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(l.w.x * s, l.w.y * s, l.w.z * s))); if (a > 0) this.keep(l, pos, rot); return { pos, rot, y: pos.y, a, s }; }
  hide() { this.L.forEach(l => l.g.visible = false); this.F?.forEach(f => f.m.visible = false); this.ground_(-9); for (const h of this.holes) h.old.visible = false; }
  ground_(t) { for (const h of this.holes) { const b = t - h.tw; h.old.visible = b < 0; for (const [d, o] of h.lv) { o.visible = b >= 0; o.position.y = d * (1 - Math.exp(-b * 24)); } } }
  /** Warning signs: stones along the breaks sink by half a block before the slab goes. */
  sink(l, t) { const a = t - l.p.at; if (l.track) return l.crack ? ss(-.7, -.05, a) * l.crack : 0; return l.edge > 2.4 ? 0 : ss(-.7, -.1, a + l.rock * .25) * .3 + ss(-.25, .25, a + l.rock * .1) * .16; } // slowly and never back up: a stone that springs back looks like a hiccup
  /** Height of the road under (x, z), relative to its place at rest. */
  under(x, z, t) { const k = `${floor(x + .5)},${floor(z)}`, l = this.L.find(l => l.set.has(k)); if (!l) return 0; const { th, a, c } = this.slab(l.p, t); if (a <= 0) return -this.sink(l, t); if (!l.p.sg) return c.y - l.p.c.y - this.sink(l, t); const d = abs(l.p.hinge - z); return -d * Math.tan(abs(th)) + (1 / cos(th) - 1) - this.sink(l, t); }
  /** The road as feet feel it: averaged over a step, without the jumps from stone to stone. */
  road(x, z, t) { let y = 0, n = 0; for (let j = -5; j <= 5; j++) { const w = 6 - abs(j); y += w * this.under(x, z + j * .14, t); n += w; } return y / n; }
  splash(l, i, b, detail, dust) { if (dust && this.spray && b > 0 && l.hits < .42) this.spray.splash(V(l.hit.x + this.x, this.water, l.hit.z), b, { k: 2.2 + 1.5 * l.rock, q: .34 * detail, seed: i + 3 }); }
  /** Draw it; returns the stretch [z0, z1] without a floor. */
  frame(t, fx, { dust = 1, detail = 1 } = {}) {
    const W = this.water, D = this.spray, y = this.y; let on = false;
    for (const [i, l] of this.L.entries()) { const b = t - l.tw, dry = this.ground !== undefined, w = this.where(l, dry ? t : min(t, l.tw)), q = w.pos; if (!i) this.ground_(t); l.g.visible = dry || b < 2.4; if (!l.g.visible) { if (b < 3.4) this.splash(l, i, b, detail, dust); continue; } /* the splash outlives the stone */ if (!dry && b > 0) { const k = (1 - Math.exp(-b * 4)) / 4; q.x += l.v.x * k; q.y += max(-16, l.v.y) * k * .55 - b * .7 - b * b * 1.5; q.z += l.v.z * k; this.keep(l, q, w.rot); } l.g.position.set(q.x + this.x, q.y + y - (dry ? 0 : this.sink(l, t)), q.z); l.g.quaternion.copy(w.rot); if (w.a > -.62) on = true; if (!dust || !D) continue;
      const P = l.g.position; if (w.a > .02 && b < 0 && l.rock < .6) D.dust(P, .25 + w.a * .3, { n: 2, seed: i + 5, size: .8 + l.rock * .8, life: 2.4, sp: 1, spread: [1.6, 1.4, 1.4], al: .24 * ss(.02, .2, w.a), k: .8 }); // stones trail dust while they fall
      if (w.s > 0 && w.s < 1.5) fx.debris(P, w.s, { seed: i + 60, tex: l.rock < .5 ? 'brick' : 'cobble', n: 6, sp: 2.2, up: 1.2, size: .42, floor: dry ? this.ground : W - 1, spread: 1.3, life: 1.6 });
      if (dry) { if (b > 0) { const at = V(l.hit.x + this.x, l.base + y + .2, l.hit.z); D.dust(at, b, { n: 5, seed: i + 900, size: 1.1 + l.rock * .9, life: 2.6, sp: 3.2, up: .9, spread: [1.6, .3, 1.6], al: .42, k: .9 }); if (l.sunk > .15) fx.debris(at, b, { seed: i + 300, tex: 'coarse_dirt', n: Math.round(8 + 16 * l.sunk), sp: 4.5, up: 6.5, size: .3, floor: this.ground, spread: 1.4, life: 2.2 }); else if (l.hits < .5) fx.debris(at, b, { seed: i + 300, tex: 'cobble', n: 5, sp: 3, up: 3, size: .3, floor: l.base + y, spread: 1, life: 1.4 }); } }
      else this.splash(l, i, b, detail, dust); }
    if (dust && D) for (const p of this.P) { const a = t - p.at, T = this.tear(p); for (const [j, z] of p.z.entries()) { const r = rng(p.i * 7 + j); for (let x = -5; x <= 5; x += 2.5) { D.dust(V(x, y - .2, z), a + .12 + r() * .1, { n: 3, seed: p.i * 31 + j * 11 + x, size: .75, life: 1.15, sp: 2.4, up: 1.1, spread: [1.3, .3, .7], al: .42 }); D.dust(V(x, y - 1.6, z), a - .02, { n: 3, seed: p.i * 57 + j * 13 + x, size: 1.0, life: 2.1, sp: 1.6, up: -.6, fall: 3.2, spread: [1.3, .8, .8], al: .4 }); } } if (p.sg) D.dust(V(0, y - 1, p.hinge), a - T, { n: 20, seed: p.i + 400, size: .95, life: 1.3, sp: 3, up: -.4, fall: 1.4, spread: [5.5, 1, .8], al: .4 }); }
    const X = new THREE.Vector3(); for (const f of this.F) { const dry = this.ground !== undefined; f.l.g.updateMatrixWorld(true); X.copy(f.p).applyMatrix4(f.l.g.matrixWorld); f.m.visible = f.l.g.visible && (dry ? V(0, 1, 0).applyQuaternion(f.l.g.quaternion).y > .5 : X.y > W - .9); f.m.position.copy(X); const a = t - f.l.p.at; if (!D || !dust || a <= 0) continue; const i = this.F.indexOf(f); // a burning pillar in free fall leaves a tail of embers; the water puts it out in a burst of steam
      for (let j = 0; j < 9; j++) { const b = (a % .09) + j * .09; if (b > a || t - b > f.l.tw) continue; const w = this.where(f.l, t - b); D.embers(f.p.clone().applyQuaternion(w.rot).add(w.pos).add(V(this.x, y + .3, 0)), b, { n: 5, seed: i * 50 + Math.round((a - b) / .09), sp: 1.6, up: 1.6, life: .9, g: 2, size: 1.5, spread: .35 }); }
      if (!dry) D.dust(V(X.x, W + .4, X.z), t - f.l.tw, { n: 10, seed: i + 700, size: .9, life: 1.8, sp: 1.6, up: 2.6, spread: [.5, .2, .5], al: .5, k: 1.7 }); }
    if (D && dust) for (const [x, z, at, R, s] of this.bursts) { const p = V(x, y - .9, z), a = t - at; D.fire(p, a, { R, seed: s, n: 30, up: 2.4, life: .8 }); D.embers(p, a, { n: 90, seed: s, sp: 9, up: 8, life: 1.5, size: 1.3, spread: .8 }); const lo = V(x * .75, y - 4.4, z); D.fire(lo, a - .05, { R: R * .8, seed: s + 1, n: 22, up: -3.2, life: .75 }); D.embers(lo, a - .05, { n: 60, seed: s + 1, sp: 7, up: -2, life: 1.3, size: 1.3, spread: .8 }); if (a > .05 && a < .75) this.S.light(lo.clone().add(V(0, -1.5, 0)), '#ff8a3a', 60 * (1 - (a - .05) / .7) ** 1.5, 20); if (a > 0 && a < .7) this.S.light(p.clone().add(V(0, 1.4, 0)), '#ff8a3a', 46 * (1 - a / .7) ** 1.5, 20); } // his fire, driven into the stone, comes out where it breaks
    return on || t > 3 ? [this.z0, this.z1] : undefined;
  }
  /** Its own noise, for a shot that begins `from` seconds into the break. near: how loud the water is, 0 over land. */
  static sfx(from, len, near = 1) { return [[.0, 'block.stone.break', 1, 0, .6], [.12, 'block.deepslate_bricks.break', .9, -.2, .55], [.5, 'block.deepslate_bricks.break', .9, .3, .5], [.72, 'entity.generic.explode', .9, 0, .55], [.76, 'item.mace.smash_ground_heavy', .8, 0, .6], [1.0, 'block.stone.break', 1, .3, .45], [1.24, 'entity.generic.explode', .8, -.3, .5], [1.5, 'item.mace.smash_ground_heavy', .7, .2, .5], [1.75, 'block.deepslate_bricks.break', 1, 0, .45], [2.05, 'entity.generic.explode', .8, .2, .45], [2.25, 'entity.player.splash.high_speed', 1 * near, -.2, .5], [2.3, 'entity.generic.splash', 1 * near, -.2, .5], [2.62, 'entity.generic.explode', .5, 0, .4], [2.7, 'entity.player.splash.high_speed', 1 * near, .2, .45], [3.0, 'entity.generic.splash', .9 * near, 0, .4]].map(([t, ...r]) => [t - from, ...r]).filter(q => q[0] >= 0 && q[0] < len && q[2]); }
}
