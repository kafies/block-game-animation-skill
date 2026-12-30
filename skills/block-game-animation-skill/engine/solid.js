// Collision engine for a fight. Everything is solid: swords, bodies, the floor.
// The whole fight is solved at once instead of frame by frame: find every overlap at 120 steps a second, spread each correction over a few hundredths of a second, look again, until nothing overlaps.
// Because every correction is a smooth bump in time, nothing has to be smoothed afterwards (that would push things back into each other) and nothing can tremble.
import { THREE, V, clamp } from './core.js';
import { boxes, cells, across } from './contact.js';
const { max, min, abs } = Math, Q = THREE.Quaternion, DT = 1 / 120, WIDE = 18, THICK = .1, SKIN = .045, MAX = [1.35, .45, .4, .45];
const KERN = Array.from({ length: 2 * WIDE + 1 }, (_, i) => (1 - ((i - WIDE) / (WIDE + 1)) ** 2) ** 2);
const TRUNK = new Set(['body', 'head', 'legR', 'legL']);
/** Smallest way out of each other for two boxes, or null. */
function apart(a, b) {
  const A = a.o.matrixWorld.elements, B = b.o.matrixWorld.elements, ax = (E, h, i) => V(E[i * 4], E[i * 4 + 1], E[i * 4 + 2]).multiplyScalar(h[i]), P = [0, 1, 2].map(i => ax(A, a.b, i)), R = [0, 1, 2].map(i => ax(B, b.b, i)), d = V(A[12] - B[12], A[13] - B[13], A[14] - B[14]); let best = 1e9, n = null;
  const test = u => { const l = u.length(); if (l < 1e-6) return true; u.divideScalar(l); let r = 0; for (const p of P) r += abs(p.dot(u)); for (const p of R) r += abs(p.dot(u)); const s = d.dot(u), o = r - abs(s); if (o <= 0) return false; if (o < best) { best = o; n = u.clone().multiplyScalar(s < 0 ? -1 : 1); } return true; };
  for (const p of [...P, ...R]) if (!test(p.clone())) return null; for (const p of P) for (const r of R) if (!test(p.clone().cross(r))) return null; return { d: best, n };
}
/** Do two blades cut through each other while they move from A to B? Blades are [tip, base]. Returns where along each blade (0 base, 1 tip), or null. A fast swing passes a thin sword between two steps, so looking at the steps alone is not enough. */
export function swept(a0, a1, b0, b1, M = 6) {
  const m = (p, q, s) => [p[0].clone().lerp(q[0], s), p[1].clone().lerp(q[1], s)], look = s => { const [t, o] = m(a0, a1, s), [w, c] = m(b0, b1, s), d = t.sub(o), e = w.sub(c), n = d.clone().cross(e), l = n.lengthSq(), r = c.clone().sub(o); if (l < 1e-7) return null; return { g: r.dot(n) / Math.sqrt(l), u: r.clone().cross(e).dot(n) / l, v: r.clone().cross(d).dot(n) / l }; };
  let p = look(0); for (let i = 1; i <= M; i++) { const q = look(i / M); if (p && q && p.g * q.g < 0 && abs(p.g - q.g) < .8) { const k = p.g / (p.g - q.g), u = p.u + (q.u - p.u) * k, v = p.v + (q.v - p.v) * k; if (u > 0 && u < 1 && v > 0 && v < 1) return { u, v }; } p = q; } return null;
}
export class Solid {
  /** b: the Bout; free: { name: [[from, to]] } move times in which a sword may enter the floor; cut: the same for the moments of a cut that lands: only the tip may graze the enemy, and nothing shoves the swing off its path; off: moments in which a sword follows its keys alone (check it with `touch`). */
  constructor(b, W, { free = {}, cut = {}, off = {}, tries = 70 } = {}) {
    const N = this.N = Object.keys(b.tracks), { F } = b.clock, f0 = this.f0 = F[0], n = this.n = Math.ceil((F.at(-1) - f0) / DT) + 1, Y = b.o[1], T0 = performance.now();
    this.P = Object.fromEntries(N.map(k => [k, Array.from({ length: n }, () => [V(), V(), V(), V()])]));
    const fx = Object.fromEntries(N.map(k => [k, W.f[k].fixer(q => b.pose(k, q))])), fr = Array.from({ length: n }, (_, i) => { const f = f0 + i * DT, t = b.A(f); b.ft = f; return N.map(k => { if ([...(b.gone[k] || []), ...(b.blink[k] || [])].some(([x, y]) => t >= x && t < y)) return null; const s = b.pose(k, t); return { k, f: W.f[k], s, p0: [...s.p], l0: [...s.fl], r0: [...s.fr], fix: fx[k](t), free: (free[k] || []).some(([x, y]) => t >= x && t < y), cut: (cut[k] || []).some(([x, y]) => t >= x && t < y), off: (off[k] || []).some(([x, y]) => t >= x && t < y) }; }).filter(Boolean); }); b.ft = undefined;
    this.Z = Object.fromEntries(N.map(k => [k, new Array(n).fill(null)])); this.E = Object.fromEntries(N.map(k => [k, new Array(n).fill(null)])); const side = new Array(n).fill(0); let dirty = new Uint8Array(n).fill(1); const want = new Array(n).fill(null); this.log = [];
    for (let it = 0; it < tries; it++) {
      let bad = 0; const X = new Array(n).fill(null); for (let i = 0; i < n; i++) { if (dirty[i]) want[i] = this.look(fr[i], i, Y); X[i] = want[i]?.x || null; }
      // which side of the other blade each sword belongs on: decided once for a whole crossing, by where it is most of the time
      if (it < 3) for (let i = 0; i < n; i++) { if (!X[i]) { side[i] = 0; continue; } let j = i, s = 0; while (j < n && X[j]) s += X[j++].gap + .02; for (let q = i; q < j; q++) side[q] = s < 0 ? -1 : 1; i = j - 1; }
      else for (let i = 0; i < n; i++) if (X[i] && !side[i]) for (let d = 1; d < 14 && !side[i]; d++) side[i] = side[i - d] || side[i + d] || 0;
      const D = Object.fromEntries(N.map(k => [k, new Array(n).fill(null)]));
      for (let i = 0; i < n; i++) { const w = want[i]; if (!w) continue; for (const [k, c, v] of w.list) { const d = D[k][i] ||= [null, null, null, null]; (d[c] ||= V()).add(v); bad++; }
        if (w.x && side[i]) { const { a, c, e, gap, q, o } = w.x, m = THICK - gap * side[i]; if (m > .004) { bad++; const hit = w.hit, g = hit[q.k] === hit[o.k] ? .5 : hit[q.k] ? .15 : .85; for (const [z, at, s, u] of [[q, a, -1, g], [o, c, 1, 1 - g]]) for (const [ch, v] of lever(w.at[z.k], at, e.clone().multiplyScalar(s * side[i] * m * u))) { const d = D[z.k][i] ||= [null, null, null, null]; (d[ch] ||= V()).add(v); } } } }
      // blades that cut through each other between two steps: the one with less steel beyond the crossing is drawn back until it slips off
      let cuts = 0; if (N.length > 1) { const [A, B] = N.map(k => this.E[k]); for (let i = 0; i < n - 1; i++) { if (!A[i] || !A[i + 1] || !B[i] || !B[i + 1]) continue; if (fr[i].some(q => q.cut)) continue; const c = swept(A[i], A[i + 1], B[i], B[i + 1]); if (!c) continue; cuts++; bad++; const la = A[i][0].distanceTo(A[i][1]) * (1 - c.u), lb = B[i][0].distanceTo(B[i][1]) * (1 - c.v), k = la < lb ? 0 : 1; for (const j of [i, i + 1]) { const E = [A, B][k][j], q = fr[j].find(q => q.k === N[k]); if (!q) continue; const v = E[1].clone().sub(E[0]).setLength(min(la, lb) + .05).applyQuaternion(this.Z[N[k]][j]).divideScalar(q.f.scale), d = D[N[k]][j] ||= [null, null, null, null]; (d[1] ||= V()).add(v); } } }
      this.cuts = cuts; this.log.push(bad); if (!bad) break; dirty = new Uint8Array(n);
      for (const k of N) for (let c = 0; c < 4; c++) { const L = D[k]; for (let i = 0; i < n; i++) { let m = 0, any = 0; const v = V(); for (let j = max(0, i - WIDE); j <= min(n - 1, i + WIDE); j++) { const d = L[j]?.[c]; if (!d) continue; const g = KERN[j - i + WIDE]; v.addScaledVector(d, g); m += g; any = 1; } if (!any) continue; const p = this.P[k][i][c].addScaledVector(v, 1.05 / max(1, m)); if (p.length() > MAX[c]) p.setLength(MAX[c]); dirty[i] = 1; } }
    }
    this.ms = performance.now() - T0; for (const k of N) W.f[k].lift = null; if (globalThis.dbgT || globalThis.SOLID) console.warn(`solid: ${n} steps, blades cutting through each other: ${this.cuts}, open overlaps ${this.log.filter((_, i) => i % 6 === 0 || i === this.log.length - 1).join(' > ')}, ${(this.ms / 1000).toFixed(1)}s`);
  }
  /** Everything that overlaps at step i, as corrections: [who, channel, vector]. Channels: turn of the blade, shift of the sword hand, shift of the other hand, shift of the body. */
  look(L, i, Y) {
    const list = [], at = {}, hit = {}; for (const q of L) { const P = this.P[q.k][i]; q.s.push = P; q.s.p = q.p0; shiftBody(q.s, P[3], q.p0, q.l0, q.r0); q.f.apply(q.s, q.fix); q.f.g.updateMatrixWorld(true); at[q.k] = { h: q.f.hand('R'), inv: q.f.torso.getWorldQuaternion(new Q()).invert(), sc: q.f.scale }; this.Z[q.k][i] = at[q.k].inv; this.E[q.k][i] = q.f.wp.children.length && !q.f.stowed ? q.f.blade().map(v => v.clone()) : null; }
    const I = new THREE.Matrix4(), X = V(), B = L.filter(q => q.f.wp.children.length), add = (q, p, m) => { for (const [c, v] of lever(at[q.k], p, m)) list.push([q.k, c, v]); };
    for (const q of B) { if (q.off) continue; const C = cells(q.f, q.f.cellv ||= []), hr = at[q.k].h, hl = q.f.hand('L');
      let worst = 0, act = null; for (const o of L) { const own = o === q, back = own ? q.f.blade()[0].lerp(hr, .5).sub(q.f.chest()).normalize() : q.f.chest().sub(o.f.chest()).normalize();
        for (const s of boxes(o.f)) { if (!own && q.cut || own && (s.part === 'armR2' || s.part === 'armR') || q.s.gripped === o.k && s.part.startsWith('armL')) continue; I.copy(s.o.matrixWorld).invert(); const sc = s.o.matrixWorld.getMaxScaleOnAxis(), g = SKIN / sc; for (const p of C) { X.copy(p).applyMatrix4(I); const d0 = s.b[0] + g - abs(X.x), d1 = s.b[1] + g - abs(X.y), d2 = s.b[2] + g - abs(X.z), m = min(d0, d1, d2); if (m <= .003 || m * sc <= worst) continue; if (own && q.s.two > .3 && s.part === 'armL' && p.distanceTo(hl) < .3) continue; worst = m * sc; act = [p.clone(), s, [X.x, X.y, X.z], back, sc, own, o]; } } }
      if (act) { const [p, s, e, back, sc, own, o] = act, g = SKIN / sc; hit[q.k] = 1; let best = 1e9, mv; for (let a = 0; a < 3; a++) for (const sg of [-1, 1]) { const dist = (s.b[a] + g - sg * e[a]) * sc, dir = V(a === 0 ? sg : 0, a === 1 ? sg : 0, a === 2 ? sg : 0).transformDirection(s.o.matrixWorld), c = dist * (1 + 1.6 * (1 - dir.dot(back))); if (c < best) { best = c; mv = dir.multiplyScalar(dist); } }
        if (own && s.part === 'armL' && !(q.s.two > .3)) { list.push([q.k, 2, mv.clone().applyQuaternion(at[q.k].inv).multiplyScalar(-.7 / q.f.scale)]); mv.multiplyScalar(.35); } else if (!own && s.part.startsWith('leg')) { const out = mv.clone().setY(0); list.push([o.k, 3, out.multiplyScalar(-.3)]); } add(q, p, mv); }
      if (!q.free) { let low = 0, p0; for (const p of C) { const d = Y + .035 - p.y; if (d > low) { low = d; p0 = p; } } if (p0) add(q, p0.clone(), V(0, low, 0)); } }
    // two bodies never stand in each other
    if (L.length > 1) { const [q, o] = L; let d = .05, n = null; for (const a of boxes(q.f)) if (TRUNK.has(a.part)) for (const c of boxes(o.f)) if (TRUNK.has(c.part)) { const r = apart(a, c); if (r && r.d > d) { d = r.d; n = r.n; } } if (n) { n.setY(0); if (n.lengthSq() < .1) n.copy(q.f.chest().sub(o.f.chest())).setY(0); n.normalize().multiplyScalar((d - .04) / 2); list.push([q.k, 3, n.clone()], [o.k, 3, n.clone().negate()]); } }
    let x = null; if (B.length > 1 && !B.some(q => q.cut)) { const r = across(B[0].f, B[1].f); if (r && abs(r.gap) < .95) x = { ...r, q: B[0], o: B[1] }; } return list.length || x ? { list, x, at, hit } : null;
  }
  at(k, f) { const x = clamp((f - this.f0) / DT, 0, this.n - 1.001), i = Math.floor(x), u = x - i, a = this.P[k][i], b = this.P[k][i + 1]; return a.map((v, h) => v.clone().lerp(b[h], u)); }
}
/** A push m at point `at` of a sword, as a turn of the blade and a shift of the hand that holds it. */
function lever({ h, inv, sc }, at, m) { const x = at.distanceTo(h), k = .3 + x * x, v = m.clone().applyQuaternion(inv); return [[0, v.clone().multiplyScalar(x / k)], [1, v.multiplyScalar(.3 / k / sc)]]; }
/** Moves the body by v; feet on the floor stay where they are. */
export function shiftBody(s, v, p0 = s.p, l0 = s.fl, r0 = s.fr) { s.p = [p0[0] + v.x, p0[1] + v.z]; const c = Math.cos(s.ry), n = Math.sin(s.ry), k = 16 / .9375, lx = (v.x * c - v.z * n) * k, lz = (v.x * n + v.z * c) * k, st = a => { const w = clamp(1 - a[1] / 2); return [a[0] - lx * w, a[1], a[2] - lz * w]; }; s.fl = st(l0); s.fr = st(r0); }
