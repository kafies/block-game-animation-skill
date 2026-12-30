// Test bench, not a film: Endermen, chorus plants and the game's own screen.
import { V, Voxels, tex } from '../engine/core.js';
import { env } from '../engine/stage.js';
import { fighter, M } from '../engine/fight.js';
import { Endermen, Motes, Snow, chorus, enderRun, enderTrack, ENDER, ran } from '../engine/ender.js';
import { screen, SCREEN } from '../engine/hud.js';
const STEVE = { skin: 'entity/player/wide/steve', male: 1, neat: 1 };
const C = (p, l, fov = 42) => ({ p, l, fov }), shots = [], sh = (id, d, run, o = {}) => shots.push({ id, d, run: (t, u, W, S) => { S.e = env('night'); S.waterOn = false; S.focus = V(0, 1, 0); S.ext = 12; W.floor.visible = true; W.men.begin(); W.motes.begin(); W.snow.show(t, 0); W.plant.visible = false; S.late = () => { W.motes.end(S.cam); W.snow.end(S.cam); }; return run(t, u, W, S); }, ...o });
const stand = (x, z, ry, o = {}) => M('rest', { p: [x, z], ry, ...o });
sh('men', 3, (t, u, W, S) => { W.snow.show(t, .4); W.plant.visible = true; S.light(V(0, 2.6, 3), '#c9b4ff', 14, 12); W.men.put(-1.1, 0, 0, .3, t, { look: [.1, .2] }); W.men.pose(.9, 0, 0, -.3, enderTrack([[0, ENDER.stand], [.5, ENDER.scream], [1, ENDER.crouch], [1.2, ENDER.hit, 'out'], [1.9, ENDER.knees, 'in'], [2.6, ENDER.down, 'in'], [9, ENDER.down]], t)); W.motes.cloud(V(1.2, 1.4, 0), t, { n: 40, r: [.6, 1.3, .6] }); return C([0, 1.5, 7.5], [0, 2.6, 0], 54); });
sh('chase', 1.2, (t, u, W, S) => { const d = ran(t + .3); W.men.pose(0, 0, -5 + d, 0, enderRun(d)); S.light(V(3, 2.6, -5 + d), '#c9b4ff', 14, 12); return C([6, 1.6, -4.4 + d], [0, 1.4, -5 + d], 50); });
sh('screen', 3, (t, u, W, S) => { S.e = env('day'); W.f.sword.play(() => stand(0, -3, 0), t); S.hud = screen({ hearts: 7.5, room: 10, food: 8, slots: ['item/diamond_sword', 'block/torch'], pick: 0, xp: .4, hurt: t - 1 }); return C([0, 1.62, 1.4], [0, 1.4, -3], 60); });
function setup(S) { const W = { f: {} }, add = (n, o) => { (o.g || o.m || o).name = n; return S.add(o); };
  W.f.sword = add('sword', fighter({ ...STEVE, weapon: 'iron_sword' }));
  W.floor = add('floor', new Voxels().box(-30, -1, -30, 30, -1, 30, 'end_stone').mesh()); W.plant = add('plant', chorus([[-4, 0, -3], [-4, 1, -3], [-4, 2, -3], [-5, 2, -3], [-5, 3, -3, 1], [-4, 3, -3], [-4, 4, -3, 1]], tex)); W.men = new Endermen(S, 4); W.motes = new Motes(S); W.snow = new Snow(S); return W; }
export default { title: 'End lab', shots, setup, captions: false, textures: ['entity/player/wide/steve', 'entity/enderman/enderman', 'entity/enderman/enderman_eyes', 'block/end_stone', 'block/chorus_plant', 'block/chorus_flower', ...SCREEN, 'item/diamond_sword', 'item/iron_sword'] };
