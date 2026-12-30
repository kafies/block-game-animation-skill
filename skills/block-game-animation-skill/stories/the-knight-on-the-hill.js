import { film } from '../engine/kit.js';
import { V, PX, lantern } from '../engine/core.js';
const PI = Math.PI;
const LAMP = [-1.8, -3.6], lamp = (t, d, W, S) => { const [x, z] = W.at.top, X = x + LAMP[0], Z = z + LAMP[1], y = W.H(X, Z); W.lamp.set(V(X, y + 9.5 * PX, Z), 1, 1); S.light(V(X, y + .75, Z), '#ffb25c', 8 + Math.sin(S.t * 5) * .3, 13); };
const soft = (t, d, W, S) => { S.e = { ...S.e, si: S.e.si * .6, hi: S.e.hi * .72, fog: S.e.fog * .55 }; };

const story = film({
  title: 'The Knight on the Hill', time: 'night', season: 'summer', moon: .24, music: 'music/game/sweden', parts: ['fireflies'],
  world: { hill: [0, 0, 30, 46], trees: .55 },
  cast: { her: { skin: 'alex', sword: 'diamond_sword' }, him: { skin: 'steve', sword: 'iron_sword', armor: 'netherite', closed: 1 } },
  setup(W, S) { W.lamp = S.add(lantern()); }, run: lamp,
  shots: [
    { id: 'wait', d: 3.8, note: 'Night. She guards a small light on a hill, and waits.', her: [[0, { p: ['top', -.7, -3.6], ry: 0, pose: 'sit', mood: 'sad', sword: 'back', hy: 0 }], [1.4, { hy: 0 }], [2.8, { hy: -.4 }]], cam: [{ a: 20, r: 15, h: 4.2, up: .6 }, { r: 8, h: 1.8, up: .5 }] },
    { id: 'comes', d: 3.6, note: 'A knight comes slowly up the hill, his face hidden.', quiet: 1, him: [[0, { p: ['top', 0, 14], sword: 'hand' }], [3.8, { p: ['top', 0, 9.4], sword: 'hand' }]], cam: [{ a: 50, r: 9, h: 0, up: .7 }, { a: 40, r: 5.6, up: .2 }], run: (t, d, W, S) => { const p = W.him.g.position, y = W.H(p.x, p.z); S.e = { ...S.e, si: S.e.si * 1.9, hi: S.e.hi * 1.7, dir: V(-.75, .6, -.5).normalize() }; S.light(V(p.x - 3, y + 3, p.z - 2), '#a9c0ff', 30, 14); } },
    { id: 'stands', d: 3.4, note: 'She stands up between him and the light.', her: [[0, { p: ['top', -.7, -3.6], ry: 0, pose: 'sit', mood: 'worry', look: 'him' }], [.5, { pose: 'idle' }], [1.4, { p: ['top', -.7, -3.6], mood: 'angry' }], [3.4, { p: ['top', 0, -.4] }]], him: { p: ['top', 0, 7], ry: PI, sword: 'hand' }, cam: [{ on: 'her', also: 'him', at: ['top', 0, -.4], a: 27, r: 12.5, h: 3, up: .4 }, { r: 11, h: 2.6 }], run: (t, d, W, S) => { S.moonDir = [.5, 1.1, .6]; } },
    { id: 'draw', d: 3.2, note: 'Slowly she draws her sword.', her: { p: ['top', 0, 0], ry: 0, mood: 'angry', draw: .3 }, cam: [{ on: 'her', a: 200, r: 4 }, { r: 3.6 }] },
    { id: 'duel', fight: ['her', 'him'], place: 'top', dir: 0, moves: ['him charge', 'her strike', 'him strike', 'her strike', 'him strike', 'her push', 'him throw', 'her rise', 'her strike', 'him strike', 'her helmet'] },
    { id: 'reveal', d: 3, note: 'Under the helmet: the friend she waited for.', quiet: 1, him: [[0, { mood: 'pain', hx: .1 }], [.7, { hx: .1 }], [1.9, { hx: -.45, mood: 'sad' }]], cam: [{ on: 'him', a: -26, r: 4.4, h: -.1 }, { r: 3.5 }] },
    { id: 'freeze', d: 2.4, parts: [], note: 'She freezes. Her anger turns into shock.', quiet: 1, sfx: [[.8, 'heart', .25], [1.7, 'heart', .2]], her: [[0, { mood: 'angry', hx: .15, hy: .5 }], [.6, { mood: 'shock' }]], cam: [{ on: 'her', a: 204, r: 4, h: .1 }, { r: 3.3 }] },
    { id: 'kneel', d: 3.8, note: 'Her sword sinks. She kneels down in front of him.', her: [[0, { mood: 'shock', look: 'him' }], [1, { pose: 'kneel', mood: 'worry' }]], him: { mood: 'sad', look: 'her' }, sfx: [[1.4, 'cloth', .3]], cam: [{ on: 'her', also: 'him', a: 80, r: 8.8, x: .2 }, { r: 8 }] },
    { id: 'soft', d: 3.6, note: 'He looks at the light, then at her, and his face softens.', him: [[0, { pose: 'kneel', mood: 'sad', hy: 0, hx: -.1 }], [.3, { hy: 0 }], [1, { hy: .5, hx: .1 }], [1.9, { hy: .5, hx: .1 }], [2.6, { hy: 0, hx: -.1, mood: 'tender' }]], sfx: [[2.3, 'heart', .16]], cam: [{ on: 'him', a: 24, r: 4 }, { r: 3.4 }] },
    { id: 'dawn', d: 2.4, time: 'dawn', parts: [], note: 'Dawn. Side by side.', her: { p: ['top', -.6, -3.3], ry: 0, pose: 'sit', mood: 'smile', sword: 'back', hy: .3 }, him: { p: ['top', .6, -3.3], ry: 0, pose: 'sit', mood: 'smile', sword: 'back', hy: -.3 }, cam: [{ on: 'her', also: 'him', a: 172, r: 8.6, h: .3, x: .5 }, { r: 7.8 }], run: (t, d, W, S) => { soft(t, d, W, S); W.him.lost.visible = false; } },
    { id: 'end', d: 4.2, title: 1, time: 'dawn', parts: [], note: 'The light on the hill.', her: { p: ['top', -.6, -3.3], ry: 0, pose: 'sit', mood: 'smile', hy: 0 }, him: { p: ['top', .6, -3.3], ry: 0, pose: 'sit', mood: 'smile', hy: 0 }, cam: [{ on: 'her', also: 'him', a: 10, r: 7.5, h: 1.4, up: .7, x: -.4 }, { r: 13, h: 3.4, up: 1.2 }], run: (t, d, W, S) => { soft(t, d, W, S); S.e.dir = V(-.8, .34, .5).normalize(); } },
  ],
});
// The push: closer, so that both faces can be read.
const near = story.shots.find(q => q.id === 'duel2'), wide = near.run; near.run = (...a) => { const v = wide(...a); return { ...v, p: v.p.map((c, i) => c + (v.l[i] - c) * .3) }; };
export default story;
