// A blow into the ground: one big crack, a row of stone spikes that race along the floor, and one crooked spike to step on.
import { THREE, V, ss, rng, Voxels } from './core.js';
const { min, floor, cos, sin, PI } = Math;
/** Textures a story has to list for the crack. */
export const CRACKS = Array.from({ length: 7 }, (_, i) => 'block/destroy_stage_' + i);
/** A spike of blocks, h high, in steps to a thin point. It goes four blocks down, so that it stays rooted when it leans. tex: names, taken by chance. ledge: a crooked one, broken half way up; its edge lies ledge blocks over the floor, the point stands to the side. */
export function spike(i, { h = 1.6, tex = ['obsidian', 'obsidian', 'crying_obsidian'], ledge = 0 } = {}) {
  const r = rng(i * 19 + 5), g = new THREE.Group();
  const box = (w, q, x, y, z, to) => { const m = new Voxels().set(0, 0, 0, tex[floor(r() * tex.length)]).mesh(); m.scale.set(w, q, w); m.position.set(x - w / 2, y, z - w / 2); to.add(m); };
  const one = (H, w, to) => { for (let q = 1; q < 5; q++) box(w * (1 + .06 * q), 1, 0, -q, 0, to); let y = 0; for (const [p, k] of [[.24, 1], [.24, .76], [.22, .52], [.17, .32], [.13, .16]]) { box(w * k, H * p, (r() - .5) * w * .12, y, (r() - .5) * w * .12, to); y += H * p; } };
  if (ledge) { const k = ledge / 1.35, part = (w, q, x, y, z, ry, rz) => { const o = new THREE.Group(); box(w, q * k, 0, 0, 0, o); o.position.set(x, y * k, z); o.rotation.set(0, ry, rz); g.add(o); };
    for (let q = 1; q < 5; q++) box(.74, 1, -.3, -q, .06, g); part(.7, .62, -.3, 0, .06, .3, -.05); part(.56, .5, -.27, .56, .04, .12, -.03); part(.44, .34, -.2, 1.01, .02, 0, 0); part(.3, .42, -.47, 1.0, .1, .4, .1); part(.2, .42, -.53, 1.36, .13, .2, .14); part(.1, .3, -.59, 1.74, .15, .5, .18); h = 2.05 * k; }
  else one(h, .5 + h * .05, g);
  for (const s of [-1, 1]) { const o = new THREE.Group(); one(.45 + r() * .4, .22 + r() * .08, o); o.position.set(s * (.42 + r() * .1), -.1, (r() - .5) * .5); o.rotation.set(-.12, 0, -s * (.08 + r() * .06)); g.add(o); }
  g.rotation.order = 'YXZ'; g.userData.h = h; g.visible = false; return g;
}
/** Shows a spike that shoots up at `a` = 0 (seconds) and sinks back `stay` seconds later. p: its place on the floor; lean: [forwards, turn, sideways]. Dust rises beside it, never in front of it. */
export function rise(m, a, p, { lean = [0, 0, 0], stay = 1.5, spray, seed = 1 } = {}) {
  const k = ss(0, .13, a) * (1 - ss(stay, stay + .32, a)); m.visible = k > 0; if (!m.visible) return; m.position.set(p.x, p.y - (m.userData.h + 3) * (1 - k), p.z); m.rotation.set(...lean);
  if (spray) for (const q of [-1, 1]) spray.dust(V(p.x + q * 1.15, p.y + .1, p.z), a, { n: 2, seed: seed * 2 + q, size: .34, life: .7, sp: .9, up: .5, spread: [.15, .05, .3], al: .3 });
}
/** One big crack: a single block breaking picture, `size` blocks wide, grows on the floor in steps. It stops at the seventh of the ten, because the last ones read as a patch and no longer as a crack. a: seconds since the blow; p: its middle on the floor; from: where the blow landed; tex: the block of the floor, bits of it hop up along the crack. */
export function bigCrack(W, a, p, { size = 7, last = 6, stay = 1.4, from = p, tex = 'stone', color = '#3a3046' } = {}) {
  if (a < 0 || a > stay + .6) return; const n = min(last, floor(a / .06)) - floor((last + 1) * ss(stay, stay + .45, a));
  if (n >= 0) { const w = W.fx.mk('destroy_stage_' + n); if (!w.own) { w.own = 1; Object.assign(w.m.material, { transparent: true, opacity: .95, depthWrite: false, alphaTest: .05, color: new THREE.Color(color) }); w.m.castShadow = false; w.m.receiveShadow = true; } w.L.push([V(p.x, p.y + .004, p.z), null, [size, .0002, size]]); }
  for (let i = 0; i < 16; i++) { const q = i / 16 * PI * 2, c = cos(q), s = sin(q); W.fx.crumbs(V(from.x + c * .45, p.y + .12, from.z + s * .45), a - .01, { tex, seed: i + 300, n: 4, dir: [c * 4.6, 1.2 + 1.8 * rng(i * 13 + 3)(), s * 4.6], floor: () => p.y }); } // the hit itself: a small ring of floor bits round the blade
  const r = rng(77); for (let i = 0; i < 18; i++) { const x = p.x + (r() - .5) * size * .4, z = p.z + (r() - .5) * size * .85, u = r(); W.fx.crumbs(V(x, p.y + .1, z), a - Math.hypot(x - from.x, z - from.z) / 13 - u * .05, { tex, seed: i + 40, n: 9, dir: [(x < p.x ? -1 : 1) * 1.4, 1.4 + 1.8 * u, 0], floor: () => p.y }); }
}
