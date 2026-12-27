// Collision for weapons. `touch` measures what a weapon passes through; solid.js keeps it from happening.
import { THREE, V, PX, clamp, ss } from './core.js';
const { max, min, abs, hypot } = Math, Q = THREE.Quaternion;
const M4 = new THREE.Matrix4(), shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
/** Every solid box of a fighter, weapons left out: { o, b: half sizes, part }. */
export function boxes(f) {
  if (f.solids) return f.solids; const L = [], no = new Set(); f.wp?.traverse(o => no.add(o)); const R = new Map(); (f.limbs || []).forEach(([n, j]) => j.children.forEach(o => R.set(o, n)));
  f.g.traverse(o => { if (o.userData.box && !no.has(o)) L.push({ o, b: o.userData.box, part: R.get(o) || (o.userData.head ? 'head' : 'body') }); }); return f.solids = L;
}
/** Middle of every pixel of the weapon, in the world. */
export function cells(f, out = []) { const m = f.wp.children[0]?.children[0]; if (!m?.isInstancedMesh) return []; f.wp.updateWorldMatrix(true, true); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M4); (out[i] ||= V()).setFromMatrixPosition(M4).applyMatrix4(m.matrixWorld); } out.length = m.count; return out; }
/** Closest points of two segments [tip, hilt]. */
export function near([p, q], [r, s]) {
  const d1 = p.clone().sub(q), d2 = r.clone().sub(s), w = q.clone().sub(s), a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(w), c = d1.dot(w), b = d1.dot(d2), den = a * e - b * b; let u = den > 1e-9 ? clamp((b * f - c * e) / den) : 0, v = (b * u + f) / e; if (v < 0) { v = 0; u = clamp(-c / a); } else if (v > 1) { v = 1; u = clamp((b - c) / a); }
  const x = q.clone().addScaledVector(d1, u), y = s.clone().addScaledVector(d2, v); return { u, v, x, y, d: x.distanceTo(y), n: d1.cross(d2).normalize() };
}
/** Seen from one fighter towards the other: where the two swords cross, and how far each is on its owner's side (gap > 0). */
export function across(q, o) {
  const e = o.chest().sub(q.chest()).normalize(), flat = ([a, c]) => [a, c.clone().addScaledVector(a.clone().sub(c), -.35)], S = flat(q.blade()), T = flat(o.blade()), dn = v => v.clone().addScaledVector(e, -v.dot(e)), r = near(S.map(dn), T.map(dn));
  if (r.d > .02 || r.u <= 0 || r.u >= 1 || r.v <= 0 || r.v >= 1) return null; const a = S[1].clone().lerp(S[0], r.u), c = T[1].clone().lerp(T[0], r.v); return { e, a, c, gap: c.clone().sub(a).dot(e) };
}
/** What the weapons go through right now: { 'sword of a in leg of b': depth in pixels }. mem remembers on which side of each other two blades were. */
export function touch(W, mem = {}, floorY) {
  const res = {}, F = Object.entries(W.f).filter(([, f]) => shown(f.g)), C = V(), X = V(), I = new THREE.Matrix4(), note = (k, d) => { if (d > (res[k] || 0)) res[k] = d; };
  for (const [n, f] of F) { if (!f.wp?.children.length || !shown(f.wp) ) continue; const L = cells(f), hr = f.hand('R'), held = !f.stowed, grip = f.wp.getWorldPosition(V()); /* own arms count too: only what lies in the closed hand is allowed to touch it */
    for (const [m, g] of F) for (const s of boxes(g)) { if (!shown(s.o)) continue; const own = n === m && s.part.startsWith('armR'); I.copy(s.o.matrixWorld).invert(); const sc = s.o.matrixWorld.getMaxScaleOnAxis(); for (const p of L) { if (own && (held || hr.distanceTo(grip) < .25) && p.distanceTo(hr) < .27 * f.scale / .9375) continue; X.copy(p).applyMatrix4(I); if (n === m && f.two > .3 && s.part === 'armL' && p.distanceTo(f.hand('L')) < .3) continue; const d = min(s.b[0] - abs(X.x), s.b[1] - abs(X.y), s.b[2] - abs(X.z)) * sc * 16 + (n === m && f.stowed >= 1 && s.part.startsWith('arm') ? .5 : 0) /* on the back the thickness of the blade counts too: an arm that only brushes it is already seen */; if (d > .5) note(`${p.distanceTo(hr) < .24 ? 'handle' : 'SWORD'} of ${n} in ${n === m ? 'own ' : m + ' '}${s.part}`, d); } }
    if (floorY !== undefined) for (const p of L) if (p.y < floorY) note(`SWORD of ${n} in floor`, (floorY - p.y) * 16); }
  for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) { const [a, A] = F[i], [b, B] = F[j], k = a + ' ' + b; if (!A.wp?.children.length || !B.wp?.children.length || !shown(A.wp) || !shown(B.wp)) { mem[k] = null; continue; } const o = near(A.blade(), B.blade()), c = across(A, B), last = mem[k], inside = !!c; if (c && last && last.inside && c.gap * last.gap < 0 && abs(c.gap - last.gap) < 1.2) note(`SWORDS PASS THROUGH each other ${k}`, abs(c.gap - last.gap) * 16); if (o.u > .02 && o.u < .98 && o.v > .02 && o.v < .98 && o.d < .055) note(`SWORDS overlap ${k}`, (.055 - o.d) * 16); mem[k] = { inside, gap: c?.gap }; }
  return res;
}
