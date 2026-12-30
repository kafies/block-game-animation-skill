// THE WAY OUT - wordless. Somebody is locked in behind a thick stone wall. One block of TNT, a hole, and the first sunlight.
// It shows a small blast indoors (engine/ruin.js), blocks that are destroyed right beside the charge, and sunlight that falls through the hole (engine/beam.js).
import { V, Voxels, clamp, item, lerp, ss, torch } from '../engine/core.js';
import { env, ENV } from '../engine/stage.js';
import { Land, fbm, ridge, noise } from '../engine/world.js';
import { fighter, M, FX, run, track } from '../engine/fight.js';
import { Spray } from '../engine/spray.js';
import { Ruin } from '../engine/ruin.js';
import { Beam } from '../engine/beam.js';
import { C } from '../engine/cine.js';
import { CAST } from './cast.js';
const { PI, abs, hypot, max, min, round, floor } = Math, G = 16, X = 4, Z0 = -8, Z1 = 3, HI = 5; // the room inside: x -X..X, z Z0..Z1, HI blocks high; the wall to the outside stands at Z1 + 1
const FUSE = 1.6, BANG = 4; // seconds from the start of the film: lit in the first shot, and four seconds later, as in the game, it goes off
Object.assign(ENV, {
  cell: { ...ENV.dawn, top: '#4f8fe0', hor: '#ffe0b4', fog: .003, sun: '#ffdc9c', si: 5.2, dir: [-.16, .15, .95], sky: '#8f8fa8', gnd: '#6b5646', hi: .5, stars: 0, cloud: .9, sat: 1.25 },
  free: { ...ENV.dawn, top: '#4f8fe0', hor: '#ffe0b4', fog: .003, sun: '#ffdc9c', si: 3.3, dir: [-.16, .15, .95], sky: '#bcd0ff', gnd: '#93825f', hi: 1.25, stars: 0, cloud: .9, sat: 1.25 },
});
const inside = (x, z) => abs(x) <= X + 1 && z >= Z0 - 1 && z <= Z1 + 1, HC = new Map();
const H = (x, z) => { const k = x * 5000 + z; let v = HC.get(k); if (v === undefined) HC.set(k, v = height(x, z)); return v; };
function height(x, z) { const R = hypot(x, z - 6); let h = 12 + fbm(x / 80, z / 80) * 8 + ss(110, 300, R) * fbm(x / 120 + 9, z / 120) * 24 + ss(240, 620, R) * ridge(x / 300, z / 300) ** 2.2 * 130; h = lerp(h, G, ss(40, 18, R)); return R < 18 ? G : round(h); }
const forest = (x, z) => hypot(x, z) < 17 || abs(x - z * .14) < 11 && z > 0 && z < 90 || fbm(x / 40 + 5, z / 40, 3) < .47 ? 0 : noise(x / 23 + 40, z / 23) > .62 ? 'cherry' : 'oak';
/** A closed cell of old stone, with a low wall to hide behind. */
function cell() {
  const v = new Voxels(), r = (x, y, z) => noise(x * 1.7 + 3, y * 2.3 + z * 1.9) > .68 ? 'cobble' : 'brick';
  for (let x = -X - 1; x <= X + 1; x++) for (let y = 0; y <= HI + 1; y++) for (let z = Z0 - 1; z <= Z1 + 1; z++) if (abs(x) > X || y >= HI || z < Z0 || z > Z1) v.set(x, G + y, z, r(x, y, z));
  // outside: an old prison tower with pillars at the corners, a ledge under the roof and battlements
  const L = X + 2, A = Z0 - 2, B = Z1 + 2, edge = (x, z) => abs(x) === L || z === A || z === B; for (const x of [-L, L]) for (const z of [A, B]) for (const [i, j] of [[0, 0], [-Math.sign(x), 0], [0, z === A ? 1 : -1]]) for (let y = 0; y < HI + 1; y++) v.set(x + i, G + y, z + j, y ? r(x + i, y, z + j) : 'cobble');
  for (let x = -L; x <= L; x++) for (let z = A; z <= B; z++) if (edge(x, z)) { v.set(x, G + HI + 1, z, 'brick'); v.set(x, G + HI + 2, z, r(x, 7, z)); if ((x + z + 40) % 3 !== 0 || abs(x) === L && (z === A || z === B)) v.set(x, G + HI + 3, z, 'brick'); }
  for (let x = -2; x <= 0; x++) for (let y = 0; y < 2; y++) if (y < 1 || x < 0) v.set(x, G + y, -3, r(x, y, 9)); return v;
}
function setup(S) {
  const W = { f: {} }, add = (n, o) => { (o.g || o.m || o).name = n; return S.add(o); }; W.land = new Land(S, { H, top: (x, z) => inside(x, z) ? 'stone' : 'grass' }); W.land.plant(forest); W.land.meadow([[0, 14, 22]], (x, z) => !inside(x, z) && z > 7);
  W.f.hero = add('hero', fighter({ ...CAST.hero, trail: 0 })); W.tnt = S.add(new Voxels().set(0, 0, 0, 'tnt').mesh()); W.torch = add('torch', torch()); W.steel = add('steel', item('item/flint_and_steel', .54, 0)); W.flint = add('flint', item('item/flint_and_steel', .54, 1)); W.spray = new Spray(S, 24000); W.fx = new FX(S);
  W.ruin = new Ruin(S, { house: cell(), ground: G, blasts: [{ p: [.5, G + .85, Z1 + .5], t: FUSE + BANG, power: 4.3, push: .58, jet: [0, .12, 1] }], spray: W.spray, seed: 11, firm: 1 });
  W.beam = new Beam(S, { room: [-X, G, Z0, X + 1, G + HI, Z1 + 1], wall: [Z1 + 1, Z1 + 2], open: (x, y) => !W.ruin.solid.has(`${x},${y},${Z1 + 1}`) }); return W;
}
const shots = []; let T = 0; const sh = (id, d, say, sfx, run_, o = {}) => { const t0 = T; T += d; shots.push({ id, d, say, sfx, amb: { wind: o.wind ?? .1 }, ...o, run: (t, d_, W, S) => {
  const q = t0 + t, a = q - FUSE - BANG; S.e = env('cell', 'free', o.free ? o.free(t) : 0); S.focus = V(.5, G + 1, o.at ?? -1); S.ext = o.ext ?? 13; S.waterOn = false; W.land.show('spring'); W.fx.begin(); W.spray.begin(); W.fx.rings?.forEach(r => r.visible = false); S.late = () => { W.fx.end(S.cam); W.spray.end(S.cam); };
  W.tnt.visible = a < 0; const lit = q > FUSE, k = lit ? 1 + .14 * ss(-.25, 0, a) : 1; W.tnt.position.set(.5 - k / 2, G, Z1 + .5 - k / 2); W.tnt.scale.setScalar(k); W.tnt.traverse(m => { if (m.material) { m.material.emissive?.set('#fff'); m.material.emissiveIntensity = lit && floor((q - FUSE) * 4 + .02) % 2 ? .5 : 0; } });
  if (lit && a < 0) W.spray.embers?.(V(.5, G + 1.05, Z1 + .5), (q - FUSE) % .5, { n: 5, seed: floor((q - FUSE) * 2), sp: 1.2, up: 1.6, life: .5, size: .6, spread: .1 });
  W.torch.wall(-X - 1, G + 2, -1, 1, 0); const fl = 1 + .06 * Math.sin(q * 11) + .05 * Math.sin(q * 23.7); S.light(V(-X + .7, G + 3, -.5), '#ff9a4a', 13 * fl * (o.dark ? .5 : 1), 11);
  W.ruin.frame(q, W.fx); S.shake = W.ruin.shake(q) * .7; W.beam.frame(q, a > 0 ? (.25 + .75 * ss(.5, 2, a)) * lerp(1.25, .8, ss(2, 12, a)) * (o.beam ?? 1) : 0); return run_(t, t / d, W, S, a);
} }); };
const pose = (W, t, fn) => W.f.hero.play(q => ({ ...fn(q), y: G }), t, { tr: 0, wind: .35 }), at = (n, x, z, ry, o = {}) => M(n, { p: [x, z], ry, ...o }), STAND = { hip: [.25, 12, 0], fl: [2.1, 0, 1.2], fr: [-2.3, 0, -1] };
const KNEEL = { hip: [0, 8, 0], fr: [-2.6, 2.05, -5.9] }, HIDE = { hip: [0, 2.2, 0], t: [.5, 0, 0], h: [.35, 0, 0], fl: [2.3, 0, 7], fr: [-2.3, 0, 6.6], al: [-1.6, 2.6, 3.6], ar: [1.6, 2.6, 3.6] };

// she kneels at the charge, the steel in her right hand, the flint in her left: one glancing stroke down over the stone that only sparks, a second one that lights it; then she drops both and runs
const K_ = (o, f = 'neutral') => at('kneel', .5, 2, 0, { ...KNEEL, t: [.16, 0, 0], h: [.3, 0, 0], face: f, ...o }), STONE = [-2.2, -2.6, 8.2];
const SET = [[0, K_({ al: STONE, ar: [.4, .6, 7.6] })], [.5, K_({ t: [.12, 0, 0], al: STONE, ar: [-.4, 3.4, 7] }), 'io'], [.7, K_({ al: STONE, ar: [1.8, -3.7, 7.8] }), 'io'],
  [1.25, K_({ t: [.1, 0, 0], al: STONE, ar: [-.8, 4.6, 6.4] }), 'io'], [1.49, K_({ t: [.2, 0, 0], al: STONE, ar: [1.8, -3.9, 7.8] }), 'io'], [1.64, K_({ t: [.18, 0, 0], al: STONE, ar: [1.6, -3.9, 7.6] }), 'io'], [1.95, K_({ t: [.1, 0, 0], h: [.2, 0, 0], al: [4, -6, 5], ar: [-2.4, -6, 5] }, 'shock'), 'io'],
  [2.22, at('duck', .55, 1.85, 1.2, { hip: [0, 7.4, 0], t: [.3, 0, 0], h: [-.1, .4, 0], fl: [2.6, 0, 3], fr: [-2.6, 0, -3], al: [3, -7, 4], ar: [-3, -7, 3], face: 'shock' }), 'io'], [2.6, at('duck', .8, 1.45, 2.94, { hip: [0, 9.4, 1], t: [.5, 0, 0], h: [-.35, 0, 0], fl: [2, 0, 5], fr: [-2, 1.5, -7], al: [2, -6, -5], ar: [-2, -5, 6], face: 'worry' }), 'io']];
const DROP = 1.95, HELD = [['steel', 'R', [.05, .06, .06], [.107, .767, 2.374], [.12, 2.72], .5], ['flint', 'L', [-.03, .11, .07], [1.027, 0.807, 2.364], [1.08, 2.28], -.7]]; // piece, hand, how it sits in it, where it is let go, where it comes to rest, turned how far
/** Flint and steel: in her hands, falling, one small hop, then lying flat on the floor until the blast. */
function flint(W, t) {
  for (const [n, side, o, from, to, turn] of HELD) { if (t < DROP) { W[n].set(W.f.hero.hand(side).add(V(...o)), 0, -1, 0); continue; }
    const q = t - DROP, land = .24, k = min(1, q / land), h = clamp((q - land) / .16), y = q < land ? lerp(from[1], .02, k * k) : .02 + .24 * h * (1 - h), m = ss(0, 1, k); W[n].set(V(lerp(from[0], to[0], m), G + y, lerp(from[2], to[1], m)), lerp(0, -PI / 2, m), lerp(-1, 0, m), turn * m); }
}
sh('set', 2.6, 'Locked in. One block of TNT against the wall. Flint and steel: a spark, and once more. It is lit.', [[.68, 'item.flintandsteel.use', .8], [1.48, 'item.flintandsteel.use', 1], [FUSE, 'entity.tnt.primed', 1], [2.19, 'block.stone.hit', .6], [2.35, 'block.stone.hit', .3], [2.35, 'block.stone.step', .7]], (t, u, W, S) => { pose(W, t, q => track(SET, q)); flint(W, t); S.light(V(-.9, G + 1.9, 3.5), '#ffe2c4', 2.2, 3.2); /* a little light on her hand */
  for (const [s, n] of [[.68, 7], [1.48, 14]]) if (t > s) W.spray.embers(V(.42, G + 1.14, Z1 - .18), t - s, { n, seed: n, sp: 1.5, up: 1.3, life: .3, size: .5, spread: .05 }); return C(u, [[-1.5, G + 1.85, 3.75], [-1.4, G + 1.8, 3.65]], [[.4, G + .95, 2.5], [.4, G + 1, 2.4]], 54.4); });
const hide = (W, t, S, a, keys) => { const j = a > 0 ? Math.exp(-a * 3) : 0, r = ss(3.8, 4.6, a); pose(W, t, keys ? q => track(keys, q) : () => at('sit', -.1, -3.62, PI, { ...HIDE, t: [.5 + .22 * j, 0, 0], h: [.35 + .2 * j - .45 * r, .45 * r, 0], al: [lerp(-1.6, 2.1, r), lerp(2.6, -3.8, r), lerp(3.6, 7.6, r)], ar: [lerp(1.6, -2.1, r), lerp(2.6, -3.8, r), lerp(3.6, 7.6, r)], face: a < 3.7 ? 'pain' : 'shock' })); S.light(V(-1.2, G + 2, -6.6), '#ffb47a', 3, 6); };
const DOWN = o => at('sit', -.1, -3.62, PI, { ...HIDE, ...o });
// one shot, no cut: past the end of the low wall, round it on a braced foot, and down with the back against it
const RUSH = [[0, run(0, 1.1, [.9, 1.2], [1.7, -3.6], { k: 1.1, stow: 1, face: 'worry' })], [1.34, at('duck', 1.4, -4.3, 3.9, { hip: [0, 8.2, 1], t: [.55, 0, 0], h: [-.35, 0, 0], fl: [2.4, 0, 5], fr: [-2.4, 0, -5], al: [2.9, -4.2, 7], ar: [-2.9, -4.4, 5], face: 'worry' }), 'lin'], [1.56, at('duck', .55, -4.05, 3.7, { hip: [0, 5, 0], t: [.5, 0, 0], h: [-.1, 0, 0], fl: [2.6, 0, 6], fr: [-2.6, 0, 2], al: [2.4, -5.4, 6], ar: [-2.4, -5.4, 5.6], face: 'worry' }), 'lin'],
  [1.8, DOWN({ t: [.4, 0, 0], h: [.1, 0, 0], al: [1.6, -4, 6], ar: [-1.6, -4, 6], face: 'worry' }), 'out'], [2.02, DOWN({ face: 'pain' }), 'io'], [2.3, DOWN({ face: 'pain' })]];
sh('run', 2.3, 'Four seconds! A sprint, round the low wall, and down behind it.', [...Array.from({ length: 6 }, (_, i) => [.08 + i * .19, 'block.stone.step', .9]), [1.34, 'block.stone.step', 1], [1.72, 'cloth', .7]], (t, u, W, S, a) => { hide(W, t, S, a, RUSH); flint(W, 9); const k = ss(.75, 1.8, t); return C(k, [[2.7, G + 1.35, -7.75], [.9, G + 1.6, -7.85]], [[1.15, G + 1.25, 0], [-.55, G + 1.5, 0]], 54.4); });
const B = FUSE + BANG - 4.9; // the blast, counted from the start of this shot
sh('blast', 4.2, 'Outside, a quiet meadow. Then the wall bursts.', [[B, 'entity.generic.explode', 1.3], [B + .35, 'block.stone.break', .9, .2, .6], [B + .8, 'block.stone.break', .8, -.2, .7], [B + 1.3, 'block.stone.break', .6, 0, .8]], (t, u, W) => C(u, [[-5.6, G + 1.8, 18], [-4.9, G + 1.85, 17.4]], [[.3, G + 3.2, 4], [.3, G + 2.9, 4]], 54.4), { free: () => 1, at: 6, ext: 18, wind: .3, beam: 0 });
sh('dust', 1.8, 'Silence. A look round the corner.', [[.3, 'block.stone.break', .4, .3, .7]], (t, u, W, S, a) => { hide(W, t, S, a); return C(u, [[.9, G + 1.6, -7.85], [.8, G + 1.55, -7.6]], [[-.55, G + 1.5, 0], [-.45, G + 1.55, 0]], 54.4); });
const UP = { ...STAND, h: [-.06, 0, 0], face: 'shock' }, RISE = [[0, at('duck', .4, -4.1, .25, { hip: [0, 7.4, 0], t: [.35, 0, 0], h: [-.2, 0, 0], fl: [2.6, 0, 2.6], fr: [-2.6, 0, -2.6], al: [1.5, -5, 6], ar: [-1.5, -5, 6], face: 'shock' })], [.9, at('rest', .4, -4.1, .25, UP), 'io'], [1.2, at('rest', .4, -4.1, .3, UP), 'io'], [1.65, run(1.65, 3.1, [.4, -4.1], [1.6, -3.3], { k: .5, stroll: 1, human: 1, face: 'shock' }), 'io'], [3.5, at('rest', 1.6, -3.3, 0, UP), 'io']];
/** One hand up against the light, after so long in the dark; k: 0 hanging, 1 over the brow. The hand comes up in front of the body, not through it. */
const shade = (p, k) => { const m = Math.sin(PI * k), to = [2.2, 6, 7.6]; return { ...p, ar: p.ar.map((v, i) => lerp(v, to[i], k) + [-2.6, -.4, 3.4][i] * m), pole: [[-.95, -.35, .2], ss(0, .12, k)], h: [p.h[0] + .12 * k, p.h[1] - .1 * k, p.h[2]] }; };
sh('beam', 3.8, 'The dust hangs in the air, and through it falls sunlight.', [[.6, 'cloth', .3], [1.7, 'block.stone.step', .4], [2.2, 'block.stone.step', .4], [2.8, 'block.stone.step', .4]], (t, u, W) => { pose(W, t, q => shade({ ...track(RISE, q), ...(q > 1.8 ? { face: ['shock', 'tender', ss(1.8, 2.3, q)] } : {}) }, ss(1.9, 2.7, q))); return C(u, [[3.6, G + 2.3, -7.7], [3.5, G + 2.0, -7.3]], [[-.8, G + 1.5, 0], [.2, G + 1.55, 0]], 56); });
sh('face', 3.6, 'It is warm.', [], (t, u, W, S) => { S.e = { ...S.e, si: 2.1 }; pose(W, t, q => shade(at('rest', 1.6, -3.3, 0, { ...STAND, h: [-.1, .05, 0], face: q < 2.1 ? ['tender', 'blink', .5 * (1 - ss(1, 2, q))] : ['tender', 'smile', ss(2.2, 3.1, q)] }), 1 - ss(1.3, 2.5, q))); return C(u, [[2.45, G + 1.12, -.9], [2.3, G + 1.2, -1.15]], [[1.55, G + 1.56, -3.3], [1.58, G + 1.56, -3.3]], 42, { ap: .01, f: [1.6, G + 1.6, -3.3] }); }, { beam: .3 });
sh('out', 3.6, 'The way out.', Array.from({ length: 8 }, (_, i) => [.3 + i * .55, 'block.stone.step', .5]), (t, u, W) => { pose(W, t, run(0, 3.6, [1.6, -2.3], [1.3, 2.2], { k: .5, stroll: 1, human: 1, face: 'smile' })); return C(u, [[2.6, G + 1.5, -7.6], [2.5, G + 2.1, -7.1]], [[.9, G + 1.55, 3], [.7, G + 1.6, 4]], 54.4); }, { free: t => .35 * ss(.6, 3.6, t), at: 0 });
sh('free', 3, 'Outside.', [[.3, 'block.grass.step', .5], [.9, 'block.grass.step', .5], [1.5, 'block.grass.step', .5]], (t, u, W) => { pose(W, t, run(0, 3.1, [1.35, 4.4], [2.1, 7.7], { k: .5, stroll: 1, human: 1, face: 'smile' })); return C(u, [[3.6, G + 2.75, 13.4], [3.0, G + 2.5, 12.4]], [[.6, G + 1.75, 5], [1.25, G + 1.35, 6]], 54.4); }, { free: () => 1, at: 6, ext: 18, wind: .3, beam: 0 });
export default { title: 'The Way Out', setup, captions: false, textures: ['particle/note', 'block/snow', 'block/farmland_moist', 'block/cherry_leaves', 'block/cherry_log', 'block/cherry_log_top', 'block/birch_log', 'block/birch_log_top', 'block/tnt_side', 'block/tnt_top', 'block/tnt_bottom', 'item/flint_and_steel', CAST.hero.skin], shots };
