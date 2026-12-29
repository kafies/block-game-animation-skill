// What every heap of loose stones needs, whether it comes from a bridge or a house: cutting blocks into solid boxes, and the holes they leave in soft ground.
import { THREE, V, rng, Voxels } from './core.js';
const { max, min, abs, floor } = Math;
export class Rubble {
  /** Cuts blocks into stones that are true boxes, no side longer than `big`, so that what is seen is exactly what collides. */
  boxes(B, r, big = 4) {
    const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const b of B) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], b[i]); hi[i] = max(hi[i], b[i] + 1); } const d = lo.map((v, i) => hi[i] - v), vol = Q => { if (!Q.length) return 1e9; let v = 1; for (let i = 0; i < 3; i++) { let a = 9e9, c = -9e9; for (const b of Q) { a = min(a, b[i]); c = max(c, b[i] + 1); } v *= c - a; } return v; };
    const full = d[0] * d[1] * d[2] === B.length, k = d.indexOf(max(...d)); if (full && d[k] <= big) return [B]; let best = 1e9, K = k, at = lo[k] + min(d[k] - 1, max(1, Math.round(d[k] / 2 + (r() - .5) * 1.6)));
    if (!full) for (let i = 0; i < 3; i++) for (let c = lo[i] + 1; c < hi[i]; c++) { const v = vol(B.filter(b => b[i] < c)) + vol(B.filter(b => b[i] >= c)); if (v < best) { best = v; K = i; at = c; } }
    return [...this.boxes(B.filter(b => b[K] < at), r, big), ...this.boxes(B.filter(b => b[K] >= at), r, big)];
  }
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
  ground_(t) { for (const h of this.holes) { const b = t - h.tw; h.old.visible = b < 0; for (const [d, o] of h.lv) { o.visible = b >= 0; o.position.y = d * (1 - Math.exp(-b * 24)); } } }
}
