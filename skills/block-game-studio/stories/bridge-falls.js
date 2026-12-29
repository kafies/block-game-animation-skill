// The shortest example of a bridge that breaks: once over the sea, once over dry land. Copy it when a story needs something big to come down.
import { V, Voxels } from '../engine/core.js';
import { env } from '../engine/stage.js';
import { FX } from '../engine/fight.js';
import { Spray } from '../engine/spray.js';
import { Storm } from '../engine/storm.js';
import { Crumble } from '../engine/crumble.js';
const Y = 14, AT = 1.1, Z = [-16, 17]; // height of the road, second of the break, both ends of the road
function setup(S) {
  const W = { f: {} }, road = () => new Voxels().box(-5, -1, Z[0], 5, -1, Z[1] - 1, 'stone').box(-4, -3, Z[0], 4, -2, Z[1] - 1, 'cobble').box(-5, 0, Z[0], -5, 0, Z[1] - 1, 'brick').box(5, 0, Z[0], 5, 0, Z[1] - 1, 'brick');
  const cliffs = () => new Voxels().box(-9, -8, -40, 9, Y - 1, Z[0] - 1, 'stone').box(-9, -8, Z[1], 9, Y - 1, 40, 'stone');
  W.spray = new Spray(S); W.fx = new FX(S); W.storm = new Storm(S, { y: Y, box: [-5, 6, ...Z] });
  const fires = [[5, Y + 1, -2, 1.3], [-5, Y + 1, 3, 1.3], [5, Y + 1, 9, 1.3], [-5, Y + 1, -10, 1.3]], same = { y: Y, spray: W.spray, storm: W.storm };
  W.sea = { land: S.add(cliffs().mesh()), fall: new Crumble(S, { ...same, parts: [[road(), 0]], water: 1, flames: fires, slabs: Crumble.slabs(...Z, { at: AT }) }) };
  const land = cliffs().box(-60, -2, -60, 60, -1, 60, 'dirt').box(-60, 0, -60, 60, 0, 60, 'grass'); // the ground itself, so that the stones can dig into it
  W.dry = { fall: new Crumble(S, { ...same, parts: [[road(), 0]], ground: 1, land, flames: fires.slice(0, 3), slabs: Crumble.slabs(...Z, { at: AT, from: 'start' }) }), land: S.add(land.mesh()) };
  return W;
}
const shot = (id, note, light, cam) => ({ id, d: 5, note, sfx: Crumble.sfx(-AT, 5, id === 'sea' ? 1 : 0), run: (t, d, W, S) => {
  const Q = W[id]; for (const q of [W.sea, W.dry]) { q.land.visible = q === Q; if (q !== Q) q.fall.hide(); } W.storm.rain.visible = W.storm.drops.visible = W.storm.wet.visible = false;
  S.e = env(light); S.waterOn = id === 'sea'; S.focus = V(0, Y, 0); S.ext = 26; W.fx.begin(); W.spray.begin(); S.late = () => { W.fx.end(S.cam); W.spray.end(S.cam); };
  Q.fall.frame(t, W.fx); return cam(t);
} });
export default { title: 'The Bridge Falls', setup, captions: false, textures: ['particle/note', 'block/fire_0'], shots: [
  shot('sea', 'Over the sea: it breaks in the middle, the ends bend down and tear off, the stones sink.', 'dusk', t => ({ p: [33 - t * .6, Y + 5 - t * .4, 12], l: [0, Y - 4.5 - t * .4, 0], fov: 46 })),
  shot('dry', 'Over land: the break runs from one end to the other, and the stones stay lying in a heap.', 'day', t => ({ p: [31 - t * .6, Y + 3 - t * .5, 14], l: [0, Y - 6 - t * .4, 0], fov: 46 })),
] };
