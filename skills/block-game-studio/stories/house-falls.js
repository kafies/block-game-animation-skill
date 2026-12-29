// The shortest example of buildings that come apart: TNT, a creeper, a wall that gives way, and a stone tower. Copy it when a story needs something to blow up or fall down.
import { V, Voxels, creeper, ss, THREE } from '../engine/core.js';
import { env } from '../engine/stage.js';
import { FX } from '../engine/fight.js';
import { Spray } from '../engine/spray.js';
import { Ruin } from '../engine/ruin.js';
const AT = 1.4; // second of the blast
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
const { abs, sin, min } = Math, land = () => new Voxels().box(-34, -6, -34, 34, -1, 34, 'dirt').box(-34, 0, -34, 34, 0, 34, 'grass');
function setup(S) {
  const W = { f: {} }; W.spray = new Spray(S, 24000); W.fx = new FX(S); W.crp = creeper(); S.add(W.crp.g); W.tnt = S.add(new Voxels().set(0, 0, 0, 'tnt').mesh());
  const mk = o => () => { const g = land(), ruin = new Ruin(S, { house: cottage(), ground: 1, land: g, spray: W.spray, ...o }); return { ruin, land: S.add(g.mesh()) }; };
  W.sets = { tnt: mk({ fires: 4, blasts: [{ p: [1.5, 1.5, 1.5], t: AT, power: 4 }] }), creeper: mk({ blasts: [{ p: [3.4, 1.8, 5.2], t: AT, power: 3 }] }), falls: mk({ cuts: [{ t: AT, box: [-4, 1, 2, 4, 3, 3] }] }), tower: mk({ house: tower(), blasts: [{ p: [3.5, 1.5, 6], t: AT, power: 5 }, { p: [-2.5, 1.5, 6], t: AT + .35, power: 5 }] }) }; S.W = W; return W; // every fall is worked out when its shot is drawn for the first time
}
const shot = (id, note, sfx, light, cam, act) => ({ id, d: id === 'tower' ? 8 : 5, note, sfx, run: (t, d, W, S) => {
  if (typeof W.sets[id] === 'function') W.sets[id] = W.sets[id](); const Q = W.sets[id]; for (const q of Object.values(W.sets)) if (q.land) { q.land.visible = q === Q; if (q !== Q) q.ruin.hide(); } S.e = env(light); S.waterOn = false; S.focus = V(0, 3, 0); S.ext = 20; W.tnt.visible = false;
  W.fx.begin(); W.spray.begin(); S.late = () => { W.fx.end(S.cam); W.spray.end(S.cam); }; act?.(t, W, S); Q.ruin.frame(t, W.fx); S.shake = Q.ruin.shake(t); return cam(t);
} });
const BOOM = [[AT, 'entity.generic.explode', 1.3], [AT + .15, 'item.mace.smash_ground_heavy', .8, .2, .6], [AT + .6, 'block.wood.break', .9, -.2, .7], [AT + .95, 'block.wood.break', 1, .3, .6], [AT + 1.3, 'block.stone.break', .8, 0, .7]];
export default { title: 'The House Falls', setup, captions: false, textures: ['particle/note', 'block/tnt_side', 'block/tnt_top', 'block/tnt_bottom'], shots: [
  shot('tnt', 'TNT inside the house: the walls fly apart, the roof comes down after them.', [[.05, 'entity.tnt.primed', .9], ...BOOM], 'day', t => ({ p: [16.5 - t * .3, 7.5, 19], l: [0, 3.6, 0], fov: 50 }), (t, W) => { if (t > AT) return; W.tnt.visible = true; const k = 1 + .14 * ss(AT - .25, AT, t); W.tnt.position.set(1.5 - k / 2, 1, 1.5 - k / 2); W.tnt.scale.setScalar(k); }),
  shot('creeper', 'A creeper at the front corner: a hole in the wall, a crater, and the corner of the roof falls.', [[AT - .9, 'entity.creeper.primed', 1], ...BOOM], 'day', t => ({ p: [16 - t * .3, 6, 15], l: [1.4, 3, 1], fov: 46 }), (t, W) => { if (t < AT) { const k = min(1, t / .9), go = 1.7 * (k - k * k * k / 3) * 1.5; W.crp.set(3.4, 1, 6.9 - go, Math.PI, { t, walk: ss(1, .7, k), ph: go * 5.8, swell: ss(AT - .6, AT, t), flash: t > AT - .6 ? .35 * abs(sin((t - AT) * 16)) : 0 }); } }),
  shot('falls', 'No blast: the front wall gives way, and what rested on it comes down.', [[AT, 'block.wood.break', 1, .2, .6], [AT + .4, 'block.wood.break', 1, 0, .5], [AT + .9, 'item.mace.smash_ground_heavy', .8, 0, .7], [AT + 1.1, 'block.wood.break', 1, -.3, .6]], 'day', t => ({ p: [15 - t * .3, 6, 15], l: [.6, 3.2, .6], fov: 46 })),
  shot('tower', 'Two charges at the foot of a stone tower: the front slides down, a jagged ruin stays.', [...BOOM, [AT + .35, 'entity.generic.explode', 1.3], [AT + 2, 'item.mace.smash_ground_heavy', .8, .1, .6], [AT + 3, 'block.stone.break', 1, -.2, .6]], 'day', t => ({ p: [22 - t * .2, 8, 27], l: [0, 7.5, 0], fov: 50 })),
] };
