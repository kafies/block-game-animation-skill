// A stone arch that really breaks. What makes it heavy: the pieces are huge and stay whole. A slab as wide as the road
// bends down like a drawbridge, tears off at its hinge, turns slowly while it falls, and only then comes apart in lumps. Dust pours from every break; the water below is thrown up as high as a house.
import { THREE, V, ss, rng, clamp, Voxels } from './core.js';
const { sin, cos, PI, max, min, hypot, abs, sqrt, floor } = Math, GR = 17;
export class Crumble {
  /**
   * parts: [[voxels, z offset], ...]; y: deck height, x: offset of the meshes, water: height of the water; flames: [[x, y, z, size]] that ride on the stones; spray: a Spray.
   * slabs: [{ z: [from, to], at: second it starts, hinge: z of the end that still holds (left out: it simply drops), al: how fast it bends, tear: angle at which it tears off }]
   */
  constructor(S, { parts, y, x = -.5, water, slabs, flames = [], storm, spray, bursts = [] }) {
    Object.assign(this, { S, y, x, water, spray, z0: slabs[0].z[0], z1: slabs.at(-1).z[1] }); const all = new Map(), r = rng(77);
    for (const [v, dz] of parts) for (const [k, t] of v.m) { const [a, b, c] = k.split(',').map(Number); all.set(`${a},${b},${c + dz}`, t); }
    const saw = (i, x) => i < 1 || i >= slabs.length ? 0 : [0, 1, -1, 1, 0, -1, 0][(x * 5 + i * 3 + 700) % 7] + (x % 3 ? 0 : i % 2 ? 1 : -1) * .6, cut = (i, x) => slabs[i - 1].hinge === slabs[i].z[0] ? -Math.abs(saw(i, x)) : saw(i, x); // the breaks are ragged, never straight
    this.P = slabs.map((s, i) => { const seeds = []; for (let a = -5; a <= 5.1; a += 5) for (let k = s.z[0] + 1.4; k < s.z[1]; k += 2.9) seeds.push([a + (r() - .5) * 2.6, k + (r() - .5) * 1.8, []]); return { ...s, i, seeds, B: [] }; });
    for (const [k, t] of all) { const [a, b, c] = k.split(',').map(Number); let q = this.P[0]; for (let i = 1; i < slabs.length; i++) if (c + .5 >= slabs[i].z[0] + cut(i, a)) q = this.P[i]; q.B.push([a, b, c, t]); let m = 99, o; for (const s of q.seeds) { const d = hypot(a - s[0], c - s[1]) + max(0, -b - 3) * .02; if (d < m) { m = d; o = s; } } o[2].push([a, b, c, t]); }
    const mid = B => [0, 1, 2].map(i => B.reduce((q, b) => q + b[i] + .5, 0) / B.length); this.L = []; this.bursts = bursts;
    for (const p of this.P) { p.c = V(...mid(p.B)); p.sg = p.hinge === undefined ? 0 : p.hinge > p.c.z ? -1 : 1; p.h = V(0, -1, p.hinge ?? 0); p.w = .32 * (p.i % 2 ? 1 : -1); p.roll = (r() - .5) * .5;
      for (const [, , B] of p.seeds) { if (!B.length) continue; const m = mid(B), v = new Voxels(); for (const [a, b, c, t] of B) v.set(a, b, c, t); const mesh = v.mesh(), g = new THREE.Group(); mesh.position.set(-m[0], -m[1], -m[2]); g.add(mesh); g.name = 'bridge'; S.add(g); const M = V(...m), free = p.sg ? abs(m[2] - p.hinge) / (p.z[1] - p.z[0]) : r();
        const l = { p, g, m: M, n: B.length, edge: min(abs(m[2] - p.z[0]), abs(m[2] - p.z[1])), ts: p.at + this.tear(p) + .1 + (1 - free) * .75 + r() * .45, d: M.clone().sub(p.c).multiplyScalar(.16).add(V((r() - .5) * .8, (r() - .4) * .5, (r() - .5) * .8)), w: V((r() - .5) * 1.7, (r() - .5) * .9, (r() - .5) * 1.7), set: new Set(B.map(b => `${b[0]},${b[2]}`)), hits: r(), rock: r() };
        let lo = p.at, hi = p.at + 6; for (let i = 0; i < 26; i++) { const q = (lo + hi) / 2; this.where(l, q).y + this.y < water + .6 ? hi = q : lo = q; } l.tw = hi; const A = this.where(l, hi - .02), C = this.where(l, hi); l.v = C.pos.clone().sub(A.pos).multiplyScalar(50); this.L.push(l); } }
    this.F = flames.map(f => { const k = `${floor(f[0] + .5)},${floor(f[2])}`, l = this.L.find(l => l.set.has(k)) || this.L[0], m = storm.flames([[0, 0, 0, f[3] || 1]]); S.add(m); return { m, l, p: V(f[0] - x - l.m.x, f[1] - y - l.m.y, f[2] - l.m.z) }; });
  }
  /** Seconds between the first movement of a slab and the moment it tears off. */
  tear(p) { return p.sg ? sqrt(2 * p.tear / p.al) : 0; }
  /** Rigid motion of a slab: middle and turn. */
  slab(p, t) {
    const a = t - p.at, R = new THREE.Quaternion(), X = V(1, 0, 0); if (a <= 0) return { c: p.c.clone(), R, a, th: 0 }; if (!p.sg) { const th = p.w * a * ss(0, .5, a) * 1.1; R.setFromAxisAngle(X, th).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), p.roll * a * .7)); return { c: p.c.clone().add(V(0, -GR * a * a / 2, 0)), R, a, th }; }
    const T = this.tear(p), arm = p.c.clone().sub(p.h), om = p.al * T; if (a <= T) { const th = p.sg * p.al * a * a / 2; R.setFromAxisAngle(X, th); return { c: p.h.clone().add(arm.applyQuaternion(R)), R, a, th }; }
    const b = a - T, th = p.sg * (p.tear + om * b * .8); R.setFromAxisAngle(X, p.sg * p.tear); const c = p.h.clone().add(arm.applyQuaternion(R)), rel = c.clone().sub(p.h), v = V(p.sg * om, 0, 0).cross(rel); R.setFromAxisAngle(X, th).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), p.roll * b)); return { c: c.addScaledVector(v, b).add(V(0, -GR * b * b / 2, 0)), R, a, th };
  }
  where(l, t) { const { c, R, a } = this.slab(l.p, t), s0 = max(0, t - l.ts), s = s0 * s0 / (s0 + .18), pos = l.m.clone().sub(l.p.c).applyQuaternion(R).add(c).addScaledVector(l.d.clone().applyQuaternion(R), s * (1 + s * .6)), rot = R.clone(); if (s > 0) rot.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(l.w.x * s, l.w.y * s, l.w.z * s))); return { pos, rot, y: pos.y, a, s }; }
  hide() { this.L.forEach(l => l.g.visible = false); }
  /** Warning signs: stones along the breaks sink by half a block before the slab goes. */
  sink(l, t) { const a = t - l.p.at; return l.edge > 2.4 || a > 0 && l.p.sg === 0 ? 0 : ss(-.7, -.1, a + l.rock * .25) * .3 + ss(-.25, .25, a + l.rock * .1) * .16; } // slowly and never back up: a stone that springs back looks like a hiccup
  /** Height of the road under (x, z), relative to its place at rest. */
  under(x, z, t) { const k = `${floor(x + .5)},${floor(z)}`, l = this.L.find(l => l.set.has(k)); if (!l) return 0; const { th, a, c } = this.slab(l.p, t); if (a <= 0) return -this.sink(l, t); if (!l.p.sg) return c.y - l.p.c.y; const d = abs(l.p.hinge - z); return -d * Math.tan(abs(th)) + (1 / cos(th) - 1) - this.sink(l, t); }
  /** The road as feet feel it: averaged over a step, without the jumps from stone to stone. */
  road(x, z, t) { let y = 0, n = 0; for (let j = -5; j <= 5; j++) { const w = 6 - abs(j); y += w * this.under(x, z + j * .14, t); n += w; } return y / n; }
  /** Draw it; returns the stretch [z0, z1] without a floor. */
  frame(t, fx, { dust = 1, detail = 1 } = {}) {
    const W = this.water, D = this.spray, y = this.y; let on = false;
    for (const [i, l] of this.L.entries()) { const b = t - l.tw, w = this.where(l, min(t, l.tw)), q = w.pos; l.g.visible = b < 1.5; if (!l.g.visible) continue; if (b > 0) { const k = (1 - Math.exp(-b * 4)) / 4; q.x += l.v.x * k; q.y += max(-16, l.v.y) * k * .55 - b * .7; q.z += l.v.z * k; } l.g.position.set(q.x + this.x, q.y + y - this.sink(l, t), q.z); l.g.quaternion.copy(w.rot); if (w.a > -.62) on = true; if (!dust || !D) continue;
      const P = l.g.position; if (w.a > .02 && b < 0 && l.rock < .6) D.dust(P, .25 + w.a * .3, { n: 2, seed: i + 5, size: .8 + l.rock * .8, life: 2.4, sp: 1, spread: [1.6, 1.4, 1.4], al: .24 * ss(.02, .2, w.a), k: .8 }); // stones trail dust while they fall
      if (w.s > 0 && w.s < 1.5) fx.debris(P, w.s, { seed: i + 60, tex: l.rock < .5 ? 'brick' : 'cobble', n: 6, sp: 2.2, up: 1.2, size: .42, floor: W - 1, spread: 1.3, life: 1.6 });
      if (b > 0 && l.hits < .42) D.splash(V(P.x, W, P.z), b, { k: 2.2 + 1.5 * l.rock, q: .34 * detail, seed: i + 3 }); }
    if (dust && D) for (const p of this.P) { const a = t - p.at, T = this.tear(p); for (const [j, z] of p.z.entries()) { const r = rng(p.i * 7 + j); for (let x = -5; x <= 5; x += 2.5) { D.dust(V(x, y - .2, z), a + .12 + r() * .1, { n: 3, seed: p.i * 31 + j * 11 + x, size: .75, life: 1.15, sp: 2.4, up: 1.1, spread: [1.3, .3, .7], al: .42 }); D.dust(V(x, y - 1.6, z), a - .02, { n: 3, seed: p.i * 57 + j * 13 + x, size: 1.0, life: 2.1, sp: 1.6, up: -.6, fall: 3.2, spread: [1.3, .8, .8], al: .4 }); } } if (p.sg) D.dust(V(0, y - 1, p.hinge), a - T, { n: 20, seed: p.i + 400, size: .95, life: 1.3, sp: 3, up: -.4, fall: 1.4, spread: [5.5, 1, .8], al: .4 }); }
    const X = new THREE.Vector3(); for (const f of this.F) { f.m.visible = f.l.g.visible && t < f.l.tw + .05; f.l.g.updateMatrixWorld(true); X.copy(f.p).applyMatrix4(f.l.g.matrixWorld); f.m.position.copy(X); const a = t - f.l.p.at; if (!D || !dust || a <= 0) continue; const i = this.F.indexOf(f); // a burning pillar in free fall leaves a tail of embers; the water puts it out in a burst of steam
      for (let j = 0; j < 9; j++) { const b = (a % .09) + j * .09; if (b > a || t - b > f.l.tw) continue; const w = this.where(f.l, t - b); D.embers(f.p.clone().applyQuaternion(w.rot).add(w.pos).add(V(this.x, y + .3, 0)), b, { n: 5, seed: i * 50 + Math.round((a - b) / .09), sp: 1.6, up: 1.6, life: .9, g: 2, size: 1.5, spread: .35 }); }
      D.dust(V(X.x, W + .4, X.z), t - f.l.tw, { n: 10, seed: i + 700, size: .9, life: 1.8, sp: 1.6, up: 2.6, spread: [.5, .2, .5], al: .5, k: 1.7 }); }
    if (D && dust) for (const [x, z, at, R, s] of this.bursts) { const p = V(x, y - .9, z), a = t - at; D.fire(p, a, { R, seed: s, n: 30, up: 2.4, life: .8 }); D.embers(p, a, { n: 90, seed: s, sp: 9, up: 8, life: 1.5, size: 1.3, spread: .8 }); const lo = V(x * .75, y - 4.4, z); D.fire(lo, a - .05, { R: R * .8, seed: s + 1, n: 22, up: -3.2, life: .75 }); D.embers(lo, a - .05, { n: 60, seed: s + 1, sp: 7, up: -2, life: 1.3, size: 1.3, spread: .8 }); if (a > .05 && a < .75) this.S.light(lo.clone().add(V(0, -1.5, 0)), '#ff8a3a', 60 * (1 - (a - .05) / .7) ** 1.5, 20); if (a > 0 && a < .7) this.S.light(p.clone().add(V(0, 1.4, 0)), '#ff8a3a', 46 * (1 - a / .7) ** 1.5, 20); } // his fire, driven into the stone, comes out where it breaks
    return on || t > 3 ? [this.z0, this.z1] : undefined;
  }
  /** Its own noise, for a shot that begins `from` seconds into the break. */
  static sfx(from, len, near = 1) { return [[.0, 'block.stone.break', 1, 0, .6], [.12, 'block.deepslate_bricks.break', .9, -.2, .55], [.5, 'block.deepslate_bricks.break', .9, .3, .5], [.72, 'entity.generic.explode', .9, 0, .55], [.76, 'item.mace.smash_ground_heavy', .8, 0, .6], [1.0, 'block.stone.break', 1, .3, .45], [1.24, 'entity.generic.explode', .8, -.3, .5], [1.5, 'item.mace.smash_ground_heavy', .7, .2, .5], [1.75, 'block.deepslate_bricks.break', 1, 0, .45], [2.05, 'entity.generic.explode', .8, .2, .45], [2.25, 'entity.player.splash.high_speed', 1 * near, -.2, .5], [2.3, 'entity.generic.splash', 1 * near, -.2, .5], [2.62, 'entity.generic.explode', .5, 0, .4], [2.7, 'entity.player.splash.high_speed', 1 * near, .2, .45], [3.0, 'entity.generic.splash', .9 * near, 0, .4]].map(([t, ...r]) => [t - from, ...r]).filter(q => q[0] >= 0 && q[0] < len); }
}
