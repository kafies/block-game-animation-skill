import { film } from '../engine/kit.js';
export default film({
  title: 'Fight Moves', time: 'night', music: 'music/game/sweden', moon: .24,
  world: { hill: [0, 0, 18, 40], trees: .5 },
  cast: { her: { skin: 'alex', sword: 'diamond_sword' }, him: { skin: 'steve', sword: 'iron_sword', armor: 'netherite', closed: 1 } },
  shots: [
    { id: 'comes', d: 3, note: 'He walks up.', her: { p: ['top', 0, 0], ry: 0 }, him: [[0, { p: ['top', -3, 9], sword: 'hand' }], [3, { p: ['top', 0, 6] }]], cam: { on: 'him', a: 215, r: 7 } },
    { id: 'draws', d: 3.2, note: 'She draws.', her: { p: ['top', 0, 0], ry: 0, mood: 'angry', draw: .3, look: 'him' }, him: { p: ['top', 0, 6], ry: 3.14159 }, cam: { on: 'her', a: 200, r: 3.6 } },
    { id: 'duel', fight: ['her', 'him'], place: 'top', dir: 0, moves: ['him charge', 'her strike', 'him strike', 'her duck', 'her push', 'him throw', 'her rise', 'her strike', 'her strike', 'him strike', 'her helmet'] },
    { id: 'after', d: 3.6, note: 'She lowers the sword and kneels.', her: [[0, { mood: 'shock', look: 'him' }], [1.2, { pose: 'kneel', mood: 'worry' }]], him: [[0, {}], [1.6, { pose: 'kneel', mood: 'sad', look: 'her' }]], cam: { on: 'her', also: 'him', a: 95, r: 8.5 } },
    { id: 'end', d: 3, title: 1, time: 'dawn', note: 'They sit.', her: { p: ['top', .6, 0], ry: 0, pose: 'sit', mood: 'smile', sword: 'back' }, him: { p: ['top', -.6, 0], ry: 0, pose: 'sit', mood: 'smile', sword: 'back' }, cam: [{ on: 'her', also: 'him', a: 175, r: 5 }, { r: 7 }] },
  ] });
