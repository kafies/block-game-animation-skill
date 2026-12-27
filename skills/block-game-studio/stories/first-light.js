// FIRST LIGHT - the starter story: twenty seconds, wordless, one small fight. Copy this file to begin your own.
// A story is a list of shots. Every shot is a function of time that poses the actors and returns a camera.
import { V, lerp, ss } from '../engine/core.js';
import { env, ENV } from '../engine/stage.js';
import { Land, fbm, ridge, noise } from '../engine/world.js';
import { fighter, M, FX, Bout, run } from '../engine/fight.js';
import { C, cuts, round as over, close } from '../engine/cine.js';
import { CAST } from './cast.js';
const { sin, abs, hypot, max, round, PI } = Math, G = 16; // G: height of the hilltop

// ---------- light: copy a palette and change it. Thin fog keeps far mountains visible ----------
Object.assign(ENV, {
  before: { ...ENV.dusk, top: '#1d2b5e', hor: '#c9788a', fog: .0024, sun: '#ff9f86', si: 1.7, dir: [-.25, .13, 1], sky: '#7f8fdc', gnd: '#4b4668', hi: 1.45, stars: .5, cloud: .5 },
  sunrise: { ...ENV.dawn, top: '#4f86d8', hor: '#ffc88e', fog: .0021, sun: '#ffd2a0', si: 3.6, dir: [-.25, .24, 1], hi: 1.7 },
});

// ---------- the land: one height function, two kilometres wide, so no view ever shows its edge ----------
const river = (x, z) => abs(x - 34 - 14 * sin(z / 41)), HC = new Map();
const H = (x, z) => { const k = x * 5000 + z; let v = HC.get(k); if (v === undefined) HC.set(k, v = height(x, z)); return v; };
function height(x, z) {
  const R = hypot(x, z); let h = 4 + fbm(x / 90, z / 90) * 9; h += ss(120, 320, R) * fbm(x / 130 + 9, z / 130) * 26 + ss(250, 620, R) * ridge(x / 300, z / 300) ** 2.2 * 150; // plains, hills, mountains
  h = lerp(h, G, ss(44, 13, R)); if (R < 13) return G; return max(-3, round(lerp(-1.5, h, ss(6, 22, river(x, z)))));
}
const path = (x, z) => abs(x + .5 - sin(z / 8) * 1.2) < 1.4 && abs(z) < 60 && noise(x * 3.1, z * 2.7) > .2;
const top = (x, z, h) => h > 92 + noise(x / 9, z / 9) * 24 ? 'snow' : h > 52 + noise(x / 14, z / 14) * 26 ? 'stone' : h <= 2 ? 'sand' : path(x, z) ? 'path' : 'grass';
const forest = (x, z, h) => h < 4 || h > 78 || hypot(x, z) < 26 || abs(x) < 8 && abs(z) < 60 || river(x, z) < 10 || fbm(x / 42 + 5, z / 42, 3) < .5 ? 0 : h > 34 ? 'pine' : noise(x / 23 + 40, z / 23) > .6 ? 'cherry' : 'oak';

// ---------- the set and the actors, built once ----------
function setup(S) {
  const W = { f: {} }, add = (n, o) => { (o.g || o.m || o).name = n; return S.add(o); }; S.waterY = 1.8; S.waveScale = 1.6; S.clarity = .7;
  W.land = new Land(S, { H, top }); W.land.plant(forest); W.land.meadow([[0, 0, 34]], (x, z) => H(x, z) > 2 && !path(x, z) && !(abs(x) < 3 && abs(z) < 12));
  W.f.hero = add('hero', fighter({ ...CAST.hero, weapon: 'diamond_sword', wlen: 1.1, trail: 0 }));
  W.f.foe = add('foe', fighter({ type: 'skeleton', skin: 'entity/skeleton/wither_skeleton', weapon: 'iron_sword', wlen: 1.1, scale: 1.05, cape: '#2a1f3a', trail: 0 }));
  W.fx = new FX(S); return W;
}
/** Everything that is the same in all shots. mix: 0 before sunrise, 1 in full sun. */
function stage(W, S, mix) { S.e = env('before', 'sunrise', mix); S.focus = V(0, G, 0); S.ext = 16; S.waterOn = true; W.land.show('spring'); W.fx.begin(); W.fx.rings.forEach(r => r.visible = false); S.late = () => W.fx.end(S.cam); }
const pose = (f, t, fn) => f.play(q => ({ ...fn(q), y: G }), t, { tr: 0, wind: .8 }), steps = n => Array.from({ length: n }, (_, i) => [.25 + i * .52, 'step', .5]);

// ---------- shots: id, seconds, the sentence it tells (for the storyboard only), sounds, and what happens ----------
const shots = [], shot = (id, d, say, sfx, run, o = {}) => shots.push({ id, d, say, sfx, amb: { wind: .25 }, run: (t, d, W, S) => run(t, t / d, W, S), ...o });
const READY = { hip: [0, 8, 1], t: [.45, -.5, 0], h: [-.35, .4, 0], fl: [3.6, 0, 6], fr: [-3.4, 1, -6.5], face: 'angry' }, STAND = { hip: [0, 11.4, 0], ar: [-4.6, -8, .6], b: [-.3, -.5, .8], w: [0, -1, 0] };

shot('open', 4.2, 'A traveller crosses the last hill before sunrise.', steps(7), (t, u, W, S) => {
  stage(W, S, .15 * u); pose(W.f.hero, t, run(0, 4.2, [0, -9], [0, -3.8], { human: 1, face: 'neutral' }));
  return C(u, [[3.4, G + 4.6, -17], [2.2, G + 2.6, -13.5]], [[-.5, G + 2.6, 2], [-.2, G + 2, 2]], 54.4, { ap: .002, f: [0, G + 1, -5] });
});
shot('face', 3, 'Almost home.', steps(5), (t, u, W, S) => {
  stage(W, S, .18); pose(W.f.hero, t, run(0, 3, [0, -8], [0, -4.4], { human: 1, face: ['neutral', 'smile', ss(.8, 1.8, t)] })); const z = -8 + 1.2 * t;
  S.light(V(1.4, G + 2.2, z + 2.4), '#ffd9b8', 3, 7); return C(u, [[.9, G + 1.5, z + 2.5], [.7, G + 1.55, z + 2.2]], [[0, G + 1.48, z], [0, G + 1.5, z]], 40, { ap: .012, f: [0, G + 1.5, z] });
});
shot('foe', 2.4, 'Somebody is waiting on the hilltop.', [[.2, 'cave', .5], [1.3, 'item.armor.equip_iron', .5, 0, .8]], (t, u, W, S) => {
  stage(W, S, .2); pose(W.f.foe, t, () => M('carry', { p: [0, 2], ry: PI })); S.light(V(-1.3, G + 2.4, .2), '#ffc7b0', 5, 7); pose(W.f.hero, t, () => M('guard', { p: [0, -4.6], ry: 0, ...READY, face: 'angry' }));
  return C(u, [[-.95, G + 1.5, -7], [-.8, G + 1.6, -6.6]], [[.1, G + 1.55, 2], [.1, G + 1.5, 2]], 46, { ap: .004, f: [0, G + 1.4, 2] });
});

// ---------- the fight: keyed poses for both, a list of hits, then cameras cut out of it ----------
const h = (m, z, o) => M(m, { p: [0, z], ry: 0, ...o }), e = (m, z, o) => M(m, { p: [0, z], ry: PI, ...o });
const duel = new Bout({ o: [0, G, 0], floor: 'grassTop', smooth: 1, tracks: {
  hero: [[0, h('low', -4.6, READY)], [.25, h('low', -4.6, { ...READY, hip: [0, 6.6, 0] }), 'io'], [.3, run(.3, .95, [0, -4.5], [0, -.5], { k: 1.1, face: 'angry' })], [1.12, h('windR', -.1, { face: 'angry' }), 'io'], [1.26, h('cutL', .3, { face: 'shout' }), 'snap'], [1.5, h('low', .4, { face: 'grit' }), 'io'], [1.7, h('up', .55, { face: 'shout' }), 'snap'], [2.0, h('blockR', .2, { face: 'grit' }), 'io'], [2.16, h('blockR', 0, { hip: [0, 7.6, -3], face: 'grit' }), 'out'], [2.5, h('windR', 0, { hip: [0, 8, -1], face: 'angry' }), 'io'], [2.66, h('cutL', .65, { hip: [0, 8, 4], face: 'shout' }), 'snap'], [3.1, h('cutL', .75, { hip: [0, 7.6, 3], face: 'angry' }), 'out'], [4.2, h('guard', .75, { face: 'angry' }), 'io']],
  foe: [[0, e('rest', 2, {})], [.7, e('guard', 1.98, {}), 'io'], [1.12, e('blockR', 1.95, {}), 'io'], [1.26, e('blockR', 2.0, {}), 'snap'], [1.55, e('block', 2.1, {}), 'io'], [1.7, e('block', 2.2, { hip: [0, 9, -3] }), 'snap'], [1.88, e('windR', 2.1, {}), 'io'], [2.0, e('cutL', 1.95, {}), 'snap'], [2.4, e('cutL', 2.0, { t: [.3, 1, 0] }), 'out'], [2.66, e('hurt', 2.2, {}), 'snap'], [2.95, e('gut', 2.7, {}), 'out'], [3.5, e('kneel', 2.8, {}), 'io'], [4, e('kneel', 2.8, { t: [.7, 0, 0] }), 'io']],
}, gone: { foe: [[3.55, 99]] }, hits: [{ t: 1.26, k: 'clash', a: 'hero', b: 'foe' }, { t: 1.7, k: 'clash', a: 'hero', b: 'foe' }, { t: 2.0, k: 'clash', a: 'foe', b: 'hero' }, { t: 2.66, k: 'cut', a: 'hero', b: 'foe', zoom: .1 }],
  tempo: { k: 1.12, from: 0, gap: .36, notes: [], marks: [[0], [.26, .25], [1.26], [1.72, .1], [2.04, .1], [2.5, .2], [2.68], [3.5, .1], [4.2, .3]] } });
const dress = (W, S) => { stage(W, S, .25); S.focus = V(0, G, 1); S.light(V(1.6, G + 2.4, -1.2), '#ffd2ac', 3, 8); }, two = { one: 'hero', two: 'foe' };
cuts(duel, o => shots.push(o), dress, {}, { wind: .2 }, [
  ['charge', 0, 1.0, 'There is no way around.', T => over(duel, T, { a: 28, D: 4.4, y: 1.0, ly: 1.2, k: .4, dutch: 5, at: 0, ...two })],
  ['trade', 1.0, 2.3, 'Steel on steel.', T => over(duel, T, { a: 52, D: 3.5, y: 1.5, k: .5, dutch: -8, at: 1, ...two })],
  ['last', 2.3, 4.2, 'One breath, one blow.', T => over(duel, T, { a: 140, D: 3.7, y: 1.35, k: .5, dutch: 6, at: 2, ...two })],
]);

shot('sun', 3.4, 'The sun comes up.', [[.4, 'block.amethyst_block.chime', .6, 0, .8]], (t, u, W, S) => {
  stage(W, S, .3 + .6 * ss(0, 1, u)); pose(W.f.hero, t, () => M('rest', { p: [0, 3], ry: .1, ...STAND, h: [lerp(.2, -.12, ss(.3, 1.8, t)), 0, 0], face: ['neutral', 'smile', ss(1.2, 2.4, t)] }));
  S.light(V(-.8, G + 2, 5.4), '#ffdcb4', 1 * ss(.2, 2, t), 8); return C(u, [[1.0, G + 1.35, 5.8], [.8, G + 1.45, 5.4]], [[0, G + 1.45, 3], [0, G + 1.5, 3]], 40, { ap: .012, f: [0, G + 1.5, 3] });
}, { still: .85 });
shot('title', 4.4, 'First light.', [[.3, 'block.amethyst_block.chime', .5, .2, 1.1]], (t, u, W, S) => {
  stage(W, S, .9 + .1 * u); pose(W.f.hero, t, () => M('rest', { p: [0, 3], ry: .1, ...STAND, face: 'smile' })); S.shaft = .4; S.title = t > 1.2 ? ['First Light'] : null;
  return C(u, [[1.6, G + 2.4, -4], [2.2, G + 5.2, -9]], [[-.4, G + 2.6, 6], [-.4, G + 3.4, 6]], 54.4, { ap: .002, f: [0, G + 1, 3] });
}, { still: .9 });

/** One calm song over everything. With the generated set it is played by audio/synth.mjs. */
const music = ({ total }) => [{ song: 'music/game/sweden', t: 0, from: 0, d: total, gain: .5, in: 1, out: 3 }];
export default { title: 'First Light', shots, setup, music, captions: false, bouts: { duel }, textures: ['entity/skeleton/wither_skeleton', 'item/diamond_sword', 'item/iron_sword', 'particle/note', 'block/snow', 'block/farmland_moist', 'block/cherry_leaves', 'block/cherry_log', 'block/cherry_log_top', 'block/birch_log', 'block/birch_log_top', CAST.hero.skin] };
