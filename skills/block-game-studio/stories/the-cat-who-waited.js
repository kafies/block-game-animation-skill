import * as THREE from 'three';
import { film } from '../engine/kit.js';
import { tex } from '../engine/core.js';

// The path: worn earth laid on the ground cells from the hilltop down into the valley.
const bend = z => Math.sin(z / 9) * 1.6 * Math.min(1, z / 10), CELLS = [], seen = new Set();
const put = (x, z) => { const c = [Math.floor(x), Math.floor(z)], k = c + ''; if (!seen.has(k)) { seen.add(k); CELLS.push(c); } }, rag = (a, b) => (Math.abs(Math.sin(a * 12.99 + b * 78.23)) * 43758.5) % 1;
for (let z = 2; z < 74; z += 1) { const x = Math.floor(bend(z)); put(x, z); if (z > 2) put(x + 1, z); if (z > 4 && rag(x, z) < .25) put(x - 1, z); if (z > 4 && rag(z, x) < .25) put(x + 2, z); }
const onPath = z => ['top', bend(z), z];
const path = winter => (t, d, W, S) => {
  if (!W.path) {
    const skin = n => new THREE.MeshStandardMaterial({ map: tex(n), roughness: 1 }), m = W.path = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .02, 1), skin('dirt_path_top'), CELLS.length), M = new THREE.Matrix4();
    CELLS.forEach(([x, z], i) => m.setMatrixAt(i, M.makeTranslation(x + .5, W.H(x, z) + .012, z + .5)));
    m.receiveShadow = true; m.frustumCulled = false; m.name = 'path'; S.add(m);
    W.pathSkins = [m.material, skin('snow')]; W.pathSkins[1].color.set('#b9c6da');
  }
  W.path.visible = true; W.path.material = W.pathSkins[+winter];
};
const day = path(false), cold = path(true);
const seasonsCam = (a, b) => [{ on: 'cat', a: 146, r: a, h: .5, up: 1, x: .3, fov: 46 }, { r: b }];
const waits = { p: ['top', .55, 0], ry: 0, sit: 1, lie: 0, hx: 0 };

export default film({
  title: 'The Cat Who Waited', time: 'day', season: 'spring', music: 'music/game/sweden',
  textures: ['block/dirt_path_top'],
  world: { hill: [0, 0, 26, 46], trees: .5, tree: ['top', 3, -1, 'cherry'], clear: [[-.5, -4], [-.5, -7], [-1, -10], [-1, -13], ...CELLS.filter((c, i) => i % 3 === 0).map(([x, z]) => [x + .5, z + .5])] },
  cast: { cat: 'cat', girl: { skin: 'alex', size: .68, headSize: 1.28, scarf: '#d8473f' }, woman: { skin: 'alex', size: .95, headSize: 1.1, scarf: '#d8473f' } },
  shots: [
    { id: 'alone', d: 4.5, note: 'Winter. A cat sits alone under a bare tree and looks at the path below. Why?', time: 'grey', season: 'winter', parts: ['snow'], run: cold, cat: [[0, { ...waits, hy: 0, up: 0 }], [2.6, { hy: 0 }], [3.6, { hy: .3 }]], cam: [{ a: 24, r: 17, h: 7.5, lead: 6, up: 1.2 }, { r: 9, h: 3, up: .6 }] },
    { id: 'spring', d: 3.5, note: 'Spring, long ago. A little girl and the cat, side by side under the blossom.', season: 'spring', parts: ['petals'], run: day, girl: { p: ['top', -.4, 0], ry: 0, pose: 'sit', mood: 'smile' }, cat: [[0, { ...waits, hy: 0 }], [1.4, { hy: 0 }], [2.4, { hy: -.5 }]], cam: [{ on: 'girl', also: 'cat', a: 8, r: 10, h: 2.4, lead: 4, up: 1.5, fov: 48 }, { r: 7.4, h: 1.8, up: .9 }] },
    { id: 'smile', d: 3.5, note: 'She smiles at it. It looks up at her.', parts: ['petals'], sfx: [[1.8, 'purr', .4]], run: day, girl: [[0, { hy: 0, hx: 0, mood: 'smile' }], [.5, { hy: 0, hx: 0 }], [1.4, { hy: .6, hx: .22, mood: 'happy' }]], cat: [[0, { hy: -.5, hx: 0 }], [1.6, { hy: -.5, hx: 0 }], [2.4, { hy: -.6, hx: -.25 }]], cam: [{ on: 'girl', also: 'cat', a: 202, r: 5.2, h: .1, fov: 40 }, { r: 4.5 }] },
    { id: 'goodbye', d: 4.75, note: 'Evening. She walks away down the path, turns once and waves.', time: 'dusk', parts: ['petals'], run: day, girl: [[0, { p: onPath(3), ry: .15, pose: 'idle', mood: 'smile', hx: 0, hy: 0, aL: 0, oL: 0 }], [.25, { aL: -.4 }], [.75, { aL: .4 }], [1.25, { aL: -.4 }], [1.75, { aL: .3 }], [2.2, { p: onPath(6.3), ry: .15, aL: 0 }], [2.7, { p: onPath(6.3), ry: 3.14, aL: 0, oL: 0 }], [3.1, { aL: -2.7, oL: .1, mood: 'happy' }], [3.4, { oL: .55 }], [3.7, { oL: .05 }], [4, { oL: .55 }], [4.3, { oL: .05 }], [4.6, { oL: .5 }], [4.8, { aL: -2.7 }]], cat: { ...waits, hy: 0 }, cam: [{ on: 'cat', also: 'girl', a: 26, r: 11, h: 4.4 }, { r: 9.8, h: 3.7 }] },
    { id: 'follows', d: 3.5, note: 'The cat follows a few steps, then stops.', time: 'dusk', parts: ['petals'], sfx: [[2.6, 'meow', .4]], run: day, cat: [[0, { p: ['top', .4, 1], sit: 0, hx: 0, hy: 0, up: .4 }], [1.7, { p: onPath(3.6), up: .3 }], [2.4, { hx: 0, up: .2 }], [3.1, { hx: .22 }]], cam: [{ on: 'cat', a: 200, r: 4.6, h: .3 }, { r: 3.6 }] },
    { id: 'summer', d: 2.5, note: 'It waits. Summer.', season: 'summer', run: day, cat: { ...waits, hy: 0, up: 0 }, cam: seasonsCam(6.6, 6.2) },
    { id: 'autumn', d: 2.5, note: 'Autumn.', season: 'autumn', parts: ['leaves'], run: day, cat: { ...waits, hx: .05 }, cam: seasonsCam(6.2, 5.8) },
    { id: 'winter', d: 2.75, note: 'Winter.', time: 'grey', season: 'winter', parts: ['snow'], run: cold, cat: [[0, { hx: .05 }], [1, { hx: .05 }], [2.2, { hx: .3 }]], cam: seasonsCam(5.8, 5.3) },
    { id: 'steps', d: 3.5, note: 'Spring again. It lies there. Steps. It lifts its head.', time: 'dusk', season: 'spring', parts: ['petals'], quiet: 1, sfx: [[.9, 'block.grass.step', .4, 0, .9], [1.45, 'block.grass.step', .5, 0, 1], [2, 'block.grass.step', .6, 0, .9]], run: day, cat: [[0, { p: ['top', .4, 0], ry: 0, sit: 0, lie: 1, shut: 1, hx: .4, hy: 0 }], [1.5, { hx: .4, shut: 1 }], [1.7, { shut: 0 }], [2.1, { hx: -.15 }]], cam: [{ a: 206, r: 3.6, h: .1 }, { r: 2.9 }] },
    { id: 'back', d: 4.25, note: 'A young woman on the path, with the same red scarf. The cat runs.', time: 'dusk', parts: ['petals'], sfx: [[.9, 'meow', .5]], run: day, woman: [[0, { p: onPath(9), ry: 3.14, mood: 'smile', pose: 'idle', hx: 0 }], [1.6, { hx: 0 }], [2.2, { mood: 'happy' }], [3.2, { hx: .3 }]], cat: [[0, { p: ['top', .4, .3], lie: 0, hx: 0, up: .2 }], [.8, { p: ['top', .4, .3], up: .8 }], [3.4, { p: onPath(7.3), up: .9 }]], cam: [{ on: 'woman', also: 'cat', a: 24, r: 9.5, h: 1.8 }, { r: 6.8, h: 1.2 }] },
    { id: 'together', d: 4, note: 'She sits down with it. Home.', time: 'dusk', parts: ['petals'], sfx: [[1.4, 'purr', .5], [2.2, 'heart', .2]], run: day, woman: [[0, { p: ['top', -.55, 0], ry: 0, pose: 'idle', y: 0, lL: 0, lR: 0, mood: 'smile', hy: .4, hx: .2 }], [.3, { y: 0, lL: 0, lR: 0 }], [1, { y: -1.4, lL: -.95, lR: -.9 }], [1.7, { y: -5, lL: -1.5, lR: -1.42, mood: 'happy', hy: .5, hx: .2 }]], cat: [[0, { ...waits, hy: -.5, hx: -.2, up: .3 }]], cam: [{ on: 'woman', also: 'cat', a: 204, r: 6.2, h: .1, fov: 40 }, { r: 5.4 }] },
    { id: 'title', d: 5.75, note: 'Side by side under the blossom, as before.', title: 1, time: 'dusk', parts: ['petals'], sfx: [[1.2, 'purr', .35]], run: day, woman: { pose: 'sit', hy: 0, hx: 0, mood: 'smile' }, cat: { hy: 0, hx: 0 }, cam: [{ on: 'woman', also: 'cat', a: 8, r: 7.5, h: 1.3, lead: 4, up: 1.1, fov: 48 }, { r: 14, h: 2.4, up: 2.2 }] },
  ] });
