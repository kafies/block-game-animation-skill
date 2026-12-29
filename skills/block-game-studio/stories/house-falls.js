// The shortest example of buildings that come apart: TNT, a creeper, a wall that gives way, and a stone tower. Copy it when a story needs something to blow up or fall down.
import { V, Voxels, creeper, ss, THREE } from '../engine/core.js';
import { env } from '../engine/stage.js';
import { FX } from '../engine/fight.js';
import { Spray } from '../engine/spray.js';
import { Ruin } from '../engine/ruin.js';
const AT = 1.4, TC = 3; // second of the blast; the creeper needs time to walk in
/** A cottage, 9 x 7, that stands on y = 1. */
export function cottage() {
  const H = new Voxels(), X = 4, Z = 3; H.box(-X, 1, -Z, X, 5, Z, 'plank').box(1 - X, 1, 1 - Z, X - 1, 5, Z - 1, 0).box(-X, 1, -Z, X, 1, -Z, 'cobble').box(-X, 1, Z, X, 1, Z, 'cobble').box(-X, 1, -Z, -X, 1, Z, 'cobble').box(X, 1, -Z, X, 1, Z, 'cobble');
  for (const x of [-X, X]) for (const z of [-Z, Z]) H.box(x, 1, z, x, 5, z, 'log'); H.box(-2, 3, Z, -1, 4, Z, 'glass').box(2, 3, Z, 2, 4, Z, 'glass').box(X, 3, -1, X, 4, 0, 'glass').box(-X, 3, -1, -X, 4, 1, 'glass').box(0, 1, Z, 0, 2, Z, 0);
  for (let i = 0; i <= Z + 1; i++) { const z = Z + 1 - i; for (const s of z ? [-1, 1] : [1]) { H.box(-X - 1, 5 + i, s * z, X + 1, 5 + i, s * z, 'dplank'); if (i) H.box(-X - 1, 4 + i, s * z, X + 1, 4 + i, s * z, 'dplank'); } } // the roof: two blocks thick, so that every row lies on the next
  for (const x of [-X, X]) for (let z = 1 - Z; z < Z; z++) for (let y = 6; y < 9 - abs(z); y++) H.set(x, y, z, 'plank'); H.box(3, 1, -2, 3, 2, -1, 'shelf').set(-3, 1, -2, 'craft').set(-2, 1, -2, 'furnace'); return H;
}
/** A stone tower, 9 x 9 and 18 high, with three wooden floors. */
export function tower() {
  const H = new Voxels().box(-4, 1, -4, 4, 16, 4, 'brick').box(-3, 1, -3, 3, 16, 3, 0); for (const y of [6, 11, 16]) H.box(-3, y, -3, 3, y, 3, 'plank'); H.box(-5, 17, -5, 5, 17, 5, 'brick').box(-4, 18, -4, 4, 18, 4, 0);
  for (let i = -5; i <= 5; i += 2) for (const s of [-5, 5]) H.set(i, 18, s, 'brick').set(s, 18, i, 'brick'); H.box(0, 1, 4, 0, 2, 4, 0); for (const y of [4, 9, 14]) for (const s of [-4, 4]) H.box(0, y, s, 0, y + 1, s, 'glass').box(s, y, 0, s, y + 1, 0, 'glass'); return H;
}
const { abs, sin, min, max, floor } = Math, land = () => new Voxels().box(-34, -6, -34, 34, -1, 34, 'dirt').box(-34, 0, -34, 34, 0, 34, 'grass');
function setup(S) {
  const W = { f: {} }; W.spray = new Spray(S, 24000); W.fx = new FX(S); W.crp = creeper(); S.add(W.crp.g); W.tnt = S.add(new Voxels().set(0, 0, 0, 'tnt').mesh());
  const mk = o => () => { const g = land(), ruin = new Ruin(S, { house: cottage(), ground: 1, land: g, spray: W.spray, ...o }); return { ruin, land: S.add(g.mesh()) }; };
  W.sets = { tnt: mk({ fires: 4, blasts: [{ p: [1.5, 1.5, 1.5], t: AT, power: 4 }] }), creeper: mk({ fires: 2, blasts: [{ p: [.5, 1.8, 2.8], t: TC, power: 3.9, lift: .5 }] }), falls: mk({ cuts: [{ t: AT, box: [-4, 1, 2, 4, 3, 3] }] }), tower: mk({ house: tower(), blasts: [{ p: [3.5, 1.5, 6], t: AT, power: 5 }, { p: [-2.5, 1.5, 6], t: AT + .35, power: 5 }] }) }; return W; // every fall is worked out when its shot is drawn for the first time
}
const shot = (id, note, sfx, light, cam, act) => ({ id, d: { tower: 8, creeper: 6.6 }[id] || 5, note, sfx, run: (t, d, W, S) => {
  if (typeof W.sets[id] === 'function') W.sets[id] = W.sets[id](); const Q = W.sets[id]; for (const q of Object.values(W.sets)) if (q.land) { q.land.visible = q === Q; if (q !== Q) q.ruin.hide(); } S.e = env(light); S.waterOn = false; S.focus = V(0, 3, 0); S.ext = 20; W.tnt.visible = false;
  W.fx.begin(); W.spray.begin(); S.late = () => { W.fx.end(S.cam); W.spray.end(S.cam); }; act?.(t, W, S); Q.ruin.frame(t, W.fx); S.shake = Q.ruin.shake(t); return cam(t);
} });
const boom = T => [[T, 'entity.generic.explode', 1.3], [T + .15, 'item.mace.smash_ground_heavy', .8, .2, .6], [T + .6, 'block.wood.break', .9, -.2, .7], [T + .95, 'block.wood.break', 1, .3, .6], [T + 1.3, 'block.stone.break', .8, 0, .7]];
export default { title: 'The House Falls', setup, captions: false, textures: ['particle/note', 'block/tnt_side', 'block/tnt_top', 'block/tnt_bottom'], shots: [
  shot('tnt', 'TNT inside the house: the walls fly apart, the roof comes down after them.', [[.05, 'entity.tnt.primed', .9], ...boom(AT)], 'day', t => ({ p: [16.5 - t * .3, 7.5, 19], l: [0, 3.6, 0], fov: 50 }), (t, W) => { if (t > AT) return; W.tnt.visible = true; const k = 1 + .14 * ss(AT - .25, AT, t); W.tnt.position.set(1.5 - k / 2, 1, 1.5 - k / 2); W.tnt.scale.setScalar(k); }),
  shot('creeper', 'A creeper walks up to the open front door, stops in it, hisses and swells: the front wall bursts outwards, the roof above it jumps and comes down, the back of the house stays.', [[TC - 1.5, 'entity.creeper.primed', 1], ...boom(TC)], 'day', t => ({ p: [10.5 - t * .25, 4.6, 20 - t * .12], l: [.3, 4, 0], fov: 52 }), (t, W, S) => { if (t >= TC) return; const stop = TC - 1.5, far = 2.7 * (min(t, stop) - .5 * max(0, min(t, stop) - stop + .2) ** 2 / .2), f = max(0, (t - stop) / 1.5); /* as in the game: 2.7 blocks a second, the legs go with the way walked, then it stands still and swells for a second and a half */ W.crp.set(.5, 1, 7.2 - far, Math.PI, { t, walk: .945 * ss(stop, stop - .2, t), ph: far * 2.665, swell: 1.4 * f ** 4, flash: floor(f * 10) % 2 ? .35 : 0 }); S.light(V(.5, 2.4, 1.2), '#fff1d0', 40 * f * f, 10); }),
  shot('falls', 'No blast: the front wall gives way, and what rested on it comes down.', [[AT, 'block.wood.break', 1, .2, .6], [AT + .4, 'block.wood.break', 1, 0, .5], [AT + .9, 'item.mace.smash_ground_heavy', .8, 0, .7], [AT + 1.1, 'block.wood.break', 1, -.3, .6]], 'day', t => ({ p: [15 - t * .3, 6, 15], l: [.6, 3.2, .6], fov: 46 })),
  shot('tower', 'Two charges at the foot of a stone tower: the front slides down, a jagged ruin stays.', [...boom(AT), [AT + .35, 'entity.generic.explode', 1.3], [AT + 2, 'item.mace.smash_ground_heavy', .8, .1, .6], [AT + 3, 'block.stone.break', 1, -.2, .6]], 'day', t => ({ p: [22 - t * .2, 8, 27], l: [0, 7.5, 0], fov: 50 })),
] };
