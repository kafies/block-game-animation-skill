// Camera work shared by fight stories: one 35 mm lens, a camera with mass, slow roaming, and shots cut out of a Bout.
import { V, clamp, lerp, ss } from './core.js';
import { track } from './fight.js';
const { sin, cos, PI, min, max, hypot } = Math;
export const LENS = 54.4;
/** Slow camera between two placements. */
export const C = (u, p, l, fov = 54.4, { ap = 0, f, roll = 0, e = 1 } = {}) => { const k = e ? ss(0, 1, u) * .5 + u * .5 : u, m = a => Array.isArray(a[0]) ? a[0].map((v, i) => lerp(v, a[1][i], k)) : a, P = m(p); return { p: P, l: m(l), fov, ap, roll, f: f ? hypot(P[0] - f[0], P[1] - f[1], P[2] - f[2]) : 10 }; };
/** Every action shot uses one lens: the camera moves in or out instead of zooming. Long close-ups (under 41 degrees) stay as they are. */
export const prime = c => { if (c.fov < 41) return c; const k = Math.tan(c.fov * PI / 360) / Math.tan(LENS * PI / 360); return { ...c, fov: LENS, p: c.p.map((v, i) => c.l[i] + (v - c.l[i]) * k) }; };
const RIG = (() => { const om = 13, z = .82, d = .02, wd = om * Math.sqrt(1 - z * z), w = Array.from({ length: 24 }, (_, j) => Math.exp(-z * om * (j + .5) * d) * sin(wd * (j + .5) * d)), s = w.reduce((a, b) => a + b); return w.map((v, j) => [(j + .5) * d - .085, v / s]); })();
/** The camera follows its marks like a damped spring. */
export const rig = (cam, t, d) => { const o = { ...cam(t, t / d), p: [0, 0, 0], l: [0, 0, 0] }, tilt = o.dutch !== undefined; if (tilt) o.dutch = 0; for (const [lag, w] of RIG) { const q = min(d + .1, t - lag), c = cam(q, q / d); for (let i = 0; i < 3; i++) { o.p[i] += c.p[i] * w; o.l[i] += c.l[i] * w; } if (tilt) o.dutch += c.dutch * w; } return o; };
/** It never parks: it arrives moving, circles w degrees a second and creeps in. */
export const roam = (c, t, d, w, s) => { const a = s * ((t - d / 2) * w - 1.6 * Math.exp(-t / .4)) * PI / 180, x = c.p[0] - c.l[0], y = c.p[1] - c.l[1], z = c.p[2] - c.l[2], k = 1 - .035 * (t - d / 2); return { ...c, p: [c.l[0] + (x * cos(a) + z * sin(a)) * k, c.l[1] + y * k, c.l[2] + (z * cos(a) - x * sin(a)) * k] }; };
/** Where a fighter's chest is at move time t, in the bout's own space. */
export const who = (b, n, t) => { const s = track(b.tracks[n], t); return [s.p[0], s.y + 1.1, s.p[1]]; };
/**
 * A camera placed by the two fighters: a = degrees round them, counted from the line a -> b (0 looks over b's back at a, 90 from the side, 180 over a's back at b).
 * D distance, y height, ly height looked at, k = 0 aims at a, 1 at b, dutch = tilt in degrees, at = move time whose facing counts (keep it fixed inside a shot, or the camera whirls).
 */
export const round = (b, T, { a = 90, D = 3, y = 1.3, ly = 1.35, k = .5, dutch = 0, at, one = 'steve', two = 'hb', fov = LENS, lift = 0 }) => { const p = who(b, one, T), q = who(b, two, T), P = who(b, one, at ?? T), Q = who(b, two, at ?? T), th = Math.atan2(Q[0] - P[0], Q[2] - P[2]) + a * PI / 180, m = p.map((v, i) => lerp(v, q[i], k)), up = lift * (m[1] - 1.1); return { p: [m[0] + sin(th) * D, max(.16, y + up), m[2] + cos(th) * D], l: [m[0], ly + up, m[2]], fov, dutch }; };
/** Close on one fighter: a = degrees round them from the way they face (0 in front of the face, 180 behind). */
export const close = (b, T, n, { a = 25, D = 2, y = 1.5, ly = 1.6, dutch = 0, at, fov = LENS }) => { const p = who(b, n, T), s = track(b.tracks[n], at ?? T), th = s.ry + a * PI / 180, up = p[1] - 1.1; return { p: [p[0] + sin(th) * D, max(.16, y + up), p[2] + cos(th) * D], l: [p[0], ly + up, p[2]], fov, dutch }; };
let turn = 1;
/** list: [id, from, to, note, camera(move time, u), extra sounds, options]. dress(W, S, T, t, f0, o) builds the set; add(shot) receives each one. */
export const cuts = (bout, add, dress, voice, amb, list) => list.forEach(([id, a, b, say, cam, fx = [], o = {}]) => { const side = turn = -turn, f0 = bout.F(a), d = bout.F(b) - f0; add({ id, d, say, amb: { ...amb, ...o.amb }, still: o.still, blur: o.blur ?? 7, sfx: [...bout.sfx(a, b, voice), ...fx.map(([q, ...r]) => [bout.F(a + q) - f0, ...r])], run: (t, _, W, S) => {
  const T = bout.A(f0 + t), q = bout.o; bout.ft = f0 + t; const L = roam(rig((s, k) => cam(bout.A(f0 + s), k), t, d), t, d, o.orbit ?? 6, side), z = o.z || 1.04, P = L.p.map((v, i) => L.l[i] + (v - L.l[i]) * (i === 1 ? 1 + (z - 1) * .6 : z)), D = hypot(...P.map((v, i) => v - L.l[i]));
  S.zero = V(...L.l.map((v, i) => v + q[i])); dress(W, S, T, t, f0, o); bout.play(T, W, S, o.only); o.fn?.(T, W, S, t); W.key?.(S, V(...P.map((v, i) => v + q[i])), V(...L.l.map((v, i) => v + q[i])), o);
  return prime({ ...L, ...(L.ap ? {} : { ap: o.ap ?? .0045, f: D * Math.tan(L.fov * PI / 360) / Math.tan(LENS * PI / 360) }), p: P.map((v, i) => v + q[i]), l: L.l.map((v, i) => v + q[i]) }); } }); });
export { clamp };
