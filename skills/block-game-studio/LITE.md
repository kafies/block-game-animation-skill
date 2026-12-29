# Lite mode
A whole film from one small story file, for far fewer tokens. This page is enough for a normal story: **do not open `engine/`, other stories or `docs/`** unless a line here sends you there.

1. First time only: set up as in section 1 of `SKILL.md` (working copy, `npm install`, the questions, `setup`). Keep to the answers: whoever chose Minecraft gets Steve, Alex, the blocks, sounds and songs of their own installed game (`skin: 'steve'`, `music: 'music/game/sweden'`), never home-made replacements. On a Minecraft before 1.20 use only things that version has (`setup` names what is missing, `check` says "not in ..."); something newer only if the user asks for it by name, then add `wanted: ['lantern']` to the film.
2. Agree on a title and one line per shot with the user.
3. Write `stories/<name>.js` in one go.
4. `node go.mjs check <name>`: watches every moment of the film (lens in the ground or in plants, characters hidden, cut off or never seen, snaps, jolts, walking on the spot, sliding feet, impossible heads, clipping, shaking, sound) and draws one small sheet (2 pictures a shot). Every reported line is a real fault: fix it, never explain it away; only a deliberate one is silenced with `ok: ['hidden']` in that shot. Then look at `out/<name>/look.jpg` once. Fix everything in one edit, then `check <name> 3,5` with only the changed shots. `look <name> 3` shows a shot bigger, only if in doubt.
5. Show the user the storyboard (`node make.mjs board <name>`, no need to look at it yourself). Wait for their OK. Then `node go.mjs film <name>` writes `out/<name>/clip.mp4`, 60 fps with sound.

## Story file
```js
import { film } from '../engine/kit.js';
export default film({
  title: 'The Red Scarf', time: 'dusk', season: 'winter', music: 'sad', parts: ['snow'],
  world: { hill: [0, 0, 12, 24], trees: .6 },
  cast: { girl: { skin: 'alex', size: .6, headSize: 1.28 }, iron: 'golem' }, props: { rose: 'block/poppy' },
  shots: [
    { id: 'wait', d: 4, note: 'She waits alone.', girl: { p: 'top', ry: 0, mood: 'sad' }, cam: [{ a: 20, r: 9, h: 1 }, { r: 6 }] },
    { id: 'comes', d: 4, note: 'It brings a rose.', sfx: [[2.5, 'heart', .2]], girl: [[0, {}], [2, { hy: .6, mood: 'happy' }]], iron: [[0, { p: ['top', 6, 0] }], [3, { p: ['top', 2, 0], aR: -.95 }]], rose: { in: 'iron.R' }, cam: { on: 'girl', also: 'iron', a: 180, r: 8 } },
  ] });
```
- **film:** `time` night dawn day dusk grey (also per shot) · `season` spring summer autumn winter (also per shot) · `moon` .24 = height of a full moon in +z · `music` lullaby sad bright tense, or a game song like `music/game/sweden` · `parts` fireflies petals leaves snow (also per shot, `[]` for none).
- **world:** `hill [x, z, height, radius]`, `rock` 1-3 stone steps on its top, `lake [x, z, radius]` (put it in +z of the hill), `trees` 0-1, `peaks`, `tree ['top', dx, dz, 'cherry' or 'oak']` one big tree that changes with the seasons (bare in winter). Named places: `'top'`, `'shore'` (at the water, towards +z).
- **cast:** `chicken cat golem creeper`, or a person: skin name or `{ skin: steve alex ari efe kai makena noor sunny zuri, size, headSize, grey, dye, scarf, hat }`.
- **Actor in a shot:** one object or keys `[[time, {...}], ...]`; numbers glide between keys and rest at equal ones. `p` = place, `[place, dx, dz]`, `[x, z]` (stands on the ground) or with a height in the middle for flying: `['top', dx, y, dz]`. `ry` faces 0 = +z, PI/2 = +x; without it they face where they walk. `hx` head down (+) or up (-), `hy` head to +x (+), `bx` lean, `sit` 0-1, cat also `lie` 0-1, animals blink by themselves and `shut` 1 keeps their eyes closed, 0 wide open, `flap`, people and golem `aL aR` arms (-1 forward, -2.8 up); cat `up` tail, `sit`, `lie`; people `mood` neutral smile happy sad shock, `pose` idle sit slump lift offer wave cheer. `jump: [[start, length, height]]`.
- What a shot leaves out carries on from the last shot (`girl: 1` = still there, same pose). Not named = not in the shot.
- Automatic: walk cycle, footsteps, jump sounds, ground height, wind and water, light on faces, focus, music on the cuts. The camera keeps clear of hills and of plants, and rises when a slope would hide the character.
- **cam:** one view, or `[start, end]` for one slow move. `on` whom (default: the first in the shot), `also` a second one, or `at` a place. `a` angle: 0 behind (looks to +z), 90 sees them from their -x side, 180 the face. `r` distance (close-up: chicken 2.8, person 3.5; whole person 7), `h` camera height above the eyes, `x` moves the frame sideways, `up` looks higher, `lead` looks past them. `fov` 42.
- **Shot:** `quiet: 1` thins the music · `ripple: [[t, place, .1]]` rings on water · `title: 1` on the last shot shows the title and fades out · `sfx: [[t, name, gain, pan, pitch]]`: cluck meow purr hiss heart cloth whoosh splash swim gull knock door bell place fizzle ignite cave, or any Minecraft sound event · `run(t, d, W, S)` for anything special.

## Sword fights
```js
cast: { her: { skin: 'alex', sword: 'diamond_sword' }, him: { skin: 'steve', sword: 'iron_sword', armor: 'netherite', closed: 1 } },
{ id: 'draw', d: 3.2, note: '...', her: { p: 'top', ry: 0, mood: 'angry', draw: .3, look: 'him' }, him: { p: ['top', 0, 6], ry: 3.14 }, cam: { on: 'her', a: 200, r: 3.6 } },
{ id: 'duel', fight: ['her', 'him'], place: 'top', dir: 0, moves: ['him charge', 'her strike', 'him strike', 'her duck', 'her push', 'him throw', 'her rise', 'him strike', 'her helmet'] },
```
- `sword` in the cast gives real elbows and knees and a drawn face; for swordless people of the same film nothing changes. `armor: 'netherite'`, `closed: 1` hides who it is. In quiet shots: `sword` back hand ready · `draw: t` pulls it from the back (2.5 s) · `look` at whom or a place · `pose` idle sit kneel beaten ready · moods also angry worry pain tender.
- A fight shot is `fight: [a, b]`, `place` (level ground is made there), `dir` where a looks. No `d`, no `cam`: moves become 2-6 s shots with contact, reactions, steps, sounds and cameras. Their ids are `duel1`, `duel2`, ... Everybody goes on from where the fight left them.
- **Moves**, each `'<who> <move>'`: `charge` runs in with a blow (only first) · `strike` one blow, blocked; the three kinds take turns · `duck` under a wide blow of the other one and cuts back · `push` blade on blade, faces close · `throw` out of a push to the ground · `rise` gets up under the next blow · endings, only last: `helmet` knocks it off, he falls to one knee · `beat` the same with a kick · `finish` one stroke in passing.
- 6-10 moves are a good fight (12-20 s). Alternate who strikes, use `throw` and `rise` once, before the ending. Music changes by itself for the fight: `fightMusic: 'records/creator'` (or `null`).
- Swords are heavy. `check` lists "flicks the sword" when a blade shoots one way and is whipped back at once; a hint only. The ready moves are approved as they are: do not change them for it.
- **Known limitation:** ready-made sword fights are not perfect. A sword can still flick or swing oddly in places. No automatic repair: do not rewrite the engine for it. Tell the user this, with the seconds `check` lists; a really polished fight needs hands-on fixing, spot by spot, where the user points.

Example: `stories/fight-moves.js`.

## Taste
Wordless. Hook in the first seconds, one wish or one bond, a turn, a warm last picture. 3-5 s a shot, one slow camera move each; big wide first and last, faces in between. Do not cut between two similar angles. Looking to +z, **-x is on the right**. In an upright picture two people side by side need `r` 6 or more.

## Only when needed
- Blender finish (experimental): the Blender part of `SKILL.md`.
- Storms, explosions, collapses, magic, more than two fighters at once: the kit does not do them. Say so and offer full mode (`SKILL.md`), which costs more tokens. One film can mix both only by being written in full mode.

**New mob:** Every new mob gets this too: its eye pixels as a line in `EYES` (`engine/core.js`), then `mobEyes()` and `blinker()` in its function and `shut` in its `set()`, exactly as in `creeper()`. Look at it with `shut: 1` once. Leave it out only for glowing eyes or a mob without eyes.

**Picture check:** `film` ends with a list of moments where single pictures do not fit (flicker, flash, jump, missing pictures). Look at `out/<name>/glitch.png` once: one row per moment, the third picture is the moment. Popping titles, closing eyes and snow close to the lens are fine; fix the rest. Alone: `node go.mjs glitch <name>`.
