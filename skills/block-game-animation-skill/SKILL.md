---
name: block-game-animation-skill
description: Makes cinematic vertical short films (MP4) in a Minecraft-like block world, entirely from code, with characters that act, sword fights, landscapes, sound and music. Works with the user's own Minecraft textures and skin, or with a generated set when they have neither. Use when somebody wants a Minecraft-style story, short, trailer, animation or fight scene, or wants to change one made here. Has a lite mode for making a film with far fewer tokens.
---

# Block Game Animation Skill

One story file in, one 1080x1920 60 fps MP4 out. three.js draws every frame in headless Chrome, the sound is mixed in Node, ffmpeg encodes. No AI video model and no game recording.

## Two modes

- **Full** (this page): every shot and every fight is made by hand. Richest acting, storms, collapses, polished fights.
- **Lite** (`LITE.md`): a story is a short list of who does what, fights are ready-made moves. About 2.5 to 3 times fewer tokens, plainer pictures, and sword fights that can still have odd swings.

**Lite chosen? Do section 1 below, then read `LITE.md` and stop reading this page.** Do not mix the two guides.

## 1. Set up: ask four questions first

Do this once per project, before talking about the story.

**Make a working copy.** Skill folders are replaced by updates, so copy this folder (without `node_modules`, `out`) to `./block-game-animation-skill` in the user's project and work there from now on. Then:

```
npm install
node make.mjs doctor
```

`doctor` says whether Node, a browser, Minecraft and Blender are there. Blender is optional: never ask anybody to install it. It changes nothing. It also counts skins in the Minecraft launcher; do not list or use them unless the user asks.

**Then ask, in one message, and wait for the answers** (use the question tool if there is one):

1. **Do you have Minecraft Java on this computer?**
   - *Yes* → textures, sounds and songs are read live from their own game (Java 1.8 or newer; on an older version `setup` and `doctor` name what it lacks: plan only with blocks, items and sounds that version really has, a torch and not a lantern. Something newer only if the user asks for it by name: say what it will look like and add it to the story as `wanted: ['lantern']`. `node make.mjs gaps <story>` lists what slipped through, and so does the storyboard). Nothing is copied into the project except their own skin.
   - *No* → every texture, sound and song is generated. If `doctor` found no Minecraft but they say yes, ask where it is and set `MC_JAR` (client .jar) and `MC_ASSETS` (assets folder).
2. **Who is the hero?**
   - *My own skin* → ask for the PNG file (64x64 or 64x32), or the name it has in the Minecraft launcher. Also ask whether to draw the face as a boy or a girl.
   - *Steve or Alex* → with Minecraft these are the real ones from their game; without it, our own default boy and girl, drawn by `textures/paint.mjs`.
3. **Which eyes?** Show `docs/media/eyes.jpg` from the repository if you can.
   - *Custom* → drawn eyes and brows that look around and show feelings.
   - *Minecraft* → the eyes exactly as they are painted on the skin. They blink; the mouth still moves.
   - Ask in the same question about the **expressions** (`docs/media/expressions.jpg`): *custom* is a drawn mouth and brows, best for emotional close-ups; *Minecraft* changes a few pixels of the skin's face, good for light, quick, funny stories.
4. **Full or lite?** Say it in one line: lite uses about 2.5 to 3 times fewer tokens and is good for quiet stories; full looks richer and is the one for a fight that must look great. It is a choice for each film: ask again for the next one unless they said "always". It is not stored by `setup`.

Save the first three answers, and never guess them:

```
node make.mjs setup --textures minecraft|generated --hero steve|alex --eyes custom|minecraft --expressions custom|minecraft
node make.mjs setup --textures minecraft|generated --hero "C:/path/skin.png" --face boy|girl --eyes custom|minecraft --expressions custom|minecraft
node make.mjs setup --textures minecraft|generated --hero "launcher:My skin" --face boy|girl --eyes custom|minecraft --expressions custom|minecraft
```

They are kept in `studio.json`. Run `setup` again to change them; every story follows. If a skin is refused, pass on the reason it prints.

Offer the 23 second starter story as a first look (not when previews are off): `node make.mjs clip first-light 1-8 --w 540 --h 960 --fps 30`.

## 2. Make the film: two stops where the user decides

1. **Titles. STOP.** Offer about four, each with a one-line hook. The user picks; you write the story.
2. **Script.** One short sentence per shot. It is a planning note: films are wordless (`captions: false`), only the title card is written on screen. Read `docs/craft.md` before writing. For a fight, a fall, a hug, a boss or music, look up that section in `docs/techniques.md` (search for its `##` heading, do not read the whole file).
3. **Story file.** Create `stories/<name>.js`. Copy the closest example:
   - `first-light.js`: the shortest, with comments. Landscape, a walk, a small fight, a title.
   - `a-poppy-every-spring.js`: slow and emotional, seasons, a whole life.
   - `the-creeper-who-knocked.js`: quick and funny, a house, props, many short shots.
   - `herobrine.js`: a long fight on a burning bridge in the rain.
   - `wall-walk.js`: a short fight, one against three who come one after another.
   - `bridge-falls.js`: two shots of a bridge that breaks, over water and over land.
   - `house-falls.js`: TNT, a creeper, a wall that gives way, a stone tower that comes down.
   - `way-out.js`: one TNT block, a hole in a dungeon wall, and sunlight that falls in through it.
4. **Checks.** `node make.mjs clips <name>` finds bodies inside each other, cameras in walls, floating feet, detached heads and blows that miss. `HEAD sunk` up to about 3 px is normal. Then `guard <name>`, `audio <name>`, `shakes <name>`, and look closely with `sheet` and `still`.
   `node make.mjs guard <name>` watches 20 moments a second as a viewer would: a lens in the ground, water or plants; a character hidden, cut off or never seen (when the shot has `watch: { on: 'her', also: 'cat', cast: ['her', 'cat'] }`); snaps and camera jolts; **legs that walk while the body stays in place**, in the world or only in the picture (straight along the lens); feet that slide; mob heads turned or tilted further than in the game. A line is a fault until you have looked at that moment. Silence only what is meant: `ok: ['head']` or `ok: ['hidden']` in the shot.
5. **Storyboard. STOP.** `node make.mjs board <name>` draws numbered pages. Look at every panel yourself and fix weak ones first. Show the pages and ask what to change.
6. **Short clip of the hardest part**, unless previews are off (`doctor` says so). `node make.mjs clip <name> 4-6` (shot numbers). Motion shows faults that stills hide.
   **Preview off:** the user said they want no clips. Turn it off with `node make.mjs preview off` (`on` brings it back), make and show no clip, and go from the approved storyboard to the question whether to render. Run all checks as always, and look at a few more `still` moments of the fast shots yourself. Not a setup question; mention it once when you show the first clip.
7. **Render only after the user says so:** `node make.mjs render <name> --approved`. Never pass `--approved` on your own judgement.
8. **Blender, only if `doctor` found it** (see below): offer it once, as experimental, when the user has seen the clip or the film. Not a setup question.
   After `render` and `clip` every single picture of the finished video is compared with its neighbours (`node make.mjs glitch <name or file.mp4>` does it alone, about half a minute): flicker, one-picture flashes, wrong light in the first picture of a shot, jumps, missing, frozen and black pictures. Look at `glitch.png` (one row per moment, the third picture is the moment); `glitch-slow.mp4` shows the same at half speed. Titles that pop in, closing eyes, hits and snow close to the lens are fine; fix the rest before showing the film.
9. Look at frames of the finished MP4. You cannot hear it: say so, and ask the user to listen once.

## Commands

| Command | What it does |
|---|---|
| `doctor`, `setup` | what is installed; store the answers |
| `sheet <name> [shot ids] --per 3 --cols 6 --scale .4` | contact sheet |
| `still <name> 12.5 14` | single moments in full size |
| `board <name>` | storyboard pages |
| `clip <name> 3-6 9` | those shots with sound |
| `preview on` or `preview off` | with or without a short clip between storyboard and render |
| `shake on` or `shake off`, `sound on` or `sound off` | camera jolts and sound in every film. When the user wants none, use these; for one film only, add `--shake off` or `--sound off` to its commands |
| `clips`, `touch`, `shakes`, `jumps`, `flicks`, `floats`, `feet` | automatic checks: clipping, blades in bodies, trembling, skipped frames, hair, hovering, sliding feet. For a long list from `feet`: save it to a file, then `python tools/slide.py <file>` names only the faults |
| `swings <name>` | swords that are whipped to and fro, as no heavy blade moves |
| `guard <name>` | watches the picture: lens in the ground, hidden characters, walking on the spot, impossible heads |
| `glitch <name or file.mp4>` | every picture of a finished video: flicker, flashes, jumps, missing pictures (runs by itself after `render` and `clip`) |
| `audio <name>` | sound only |
| `render <name> --approved` | the film |
| `blender <name> 4-6` | experimental: those shots ray-traced in Blender, with sound |
| `blender <name> file` | experimental: one Blender file with the whole film, to change and render by hand |

Options: `--w --h --fps --jobs`, and `--eyes custom|minecraft` and `--expressions custom|minecraft` to try the other faces for one run. Everything lands in `out/<name>/`. `CHROME_PATH` picks another browser. Fewer `--jobs` helps a small graphics card.

## Blender finish (experimental)

**Experimental:** slow, and its pictures can still have faults. Say so when you offer it, and recommend the normal renderer.

The same animation with ray-traced light, soft shadows and reflections. It needs Blender 4.2 to 4.5 LTS; Blender 5 does not work yet. `BLENDER` names the program if `doctor` misses it.

1. **Test first.** `node make.mjs blender <name> 4 --frames 30,90` draws two pictures to `out/<name>/cycles/<shot>/test/`. Compare them with `still` at the same moment and show the user both.
2. **Say how long it will take before you start**: seconds a frame from the test, times 60 frames for every second of film. Offer `--fps 30`, `--pct 50` or a few chosen shots when it is long.
3. **A few shots:** `node make.mjs blender <name> 4-6` makes `out/<name>/blender.mp4`. **The whole film** only after a yes: `node make.mjs blender <name> all --approved`. Before it, run `node make.mjs blender <name> all --frames ends`: the first, middle and last picture of every shot. Compare them with the storyboard and look for black pictures and missing fire, dust or glow; the checks of the normal version do not see faults of the Blender version. A line `LOOK:` names black pictures.

**Faster:** add `quick` after the shots (`node make.mjs blender <name> 4-6 quick`). It uses Blender's own fast renderer (EEVEE), about twice as fast, with slightly simpler light. Shots under a roof are ray traced all the same. Test the same picture both ways before you choose.

Options: `--pct 75` picture size while rendering, `--samples 32`, `--fps 60`. It can be stopped and started again; finished frames are kept until the shot or the options change. Every exported shot takes 200 to 350 MB in `out/<name>/cycles/`, plus about 0.9 GB of pictures for each minute of film. Tell the user the total before you start, and when they are happy with the finished film ask whether to delete that folder. Run long renders in the background.

**A file to edit** (only when the user asks for one): `node make.mjs blender <name> file` (or `4-6 file`) makes `out/<name>/blender-file/film.blend`. It takes minutes, not hours. All shots are on one timeline in the scene *World*, with a marker for each; camera and lights have keys, and every character has a skeleton (`nobones` leaves them out). The film's movement is the locked track *Film movement*; the user's keys go on top. The property *IK* on the hand and foot handles switches pulling on. Drawn faces also have expression sliders: object *<name> face sliders*, shape keys, *Use my face* at 1; use one full expression at a time. Minecraft eyes have a smaller set (Blink, Half closed, mouths, Show brows; no looking around). Herobrine and mobs have none. *World* renders pictures into `render/`; the scene *Film* puts them together with titles and sound. Pictures you ray-traced before are in `render/` already, so only changed shots need drawing again. Tell the user to keep the folder together, and with Minecraft textures not to share it.

- It shows what is in the animation: clipping and pops stay. Fix them first with the checks above.
- Rain, fire, dust, embers, faces, titles and captions come along. Not drawn: water splashes, glowing rings, the moon, light shafts.
- The graphics card is found by itself (NVIDIA, AMD, Apple, Intel), else the processor is used, which is slow. `CYCLES_DEVICE=CUDA` forces one kind.

## Story file

`export default { title, shots, setup(S), music?, score?, textures?, captions: false }`

- `setup(S)` builds the set and actors once; register everything with `S.add()` and give it a `.name`. All registered objects are hidden at the start of a frame, so each shot shows what it needs.
- A shot is `{ id, d, say, amb, sfx, run(t, d, W, S), still? }`. `run` sets `S.e = env('dusk', 'night', .3)`, poses the cast and returns `{ p, l, fov, ap, f, roll }`: camera place, target, lens, aperture, focus.
- **Everything is a pure function of `t`.** No `Math.random`, nothing carried over; use `rng(seed)`. Rendering runs in parallel and depends on it.
- **Cast** (`stories/cast.js`): `CAST.hero` is whoever the user chose; `CAST.steve` and `CAST.alex` are always there. `fighter({ ...CAST.hero, weapon: 'iron_sword', cape: '#a5202a', trail: 0 })`. More types: `piglin`, `illager`, `skeleton`. Simple figures: `person({ skin: 'zuri' })` with steve alex ari efe kai makena noor sunny zuri, `golem()`, `creeper()`, `cat()`, `chicken()`.
- **Poses** are in `MOVE` (`engine/fight.js`); see them all with `sheet fight-lab`. `f.play(q => ({ ...M('guard'), p: [x, z], ry, y }), t)`. Walk: `run(t0, t1, from, to, { human: 1 })`; sprint: `{ k: 1.1 }`.
- **Faces**: `neutral smile smirk happy joy sad plead worry wary angry grit shout shock pain blink`; blend with `face: ['sad', 'smile', k]`. `f.look(point)` after `play`.
- **Eyes**: the choice from the setup counts for all characters. For one of them: `fighter({ ...CAST.hero, eyes: 'minecraft' })` or `'custom'`. Minecraft eyes do not look around and have no brows, so show feelings with the mouth, the head and the pose. A skin needs white eye pixels on the front of the head to blink.
- **Expressions**: `expressions: 'minecraft'` or `'custom'` on one `fighter`, in any mix with the eyes. The same `face` looks work for both. Pain and closed eyes are always drawn.
- **Fights** are a `Bout`: keyed poses for each fighter, a list of hits, a `tempo`; `cuts()` takes shots out of it. See `first-light.js`.
- **Land**: `new Land(S, { H, top })` from a height function, 2 km wide; `plant`, `meadow`, `poppies`, `show('winter')`.
- **Endermen, game screen** (`stories/end-lab.js` shows all): `W.men = new Endermen(S, n)` from `engine/ender.js`; in the shot `W.men.begin()`, then `.put(x, y, z, ry, t, { look, tilt, open, walk })` or `.pose(x, y, z, ry, enderRun(ran(t)))`, and `enderTrack([[0, ENDER.stand], [.5, ENDER.scream], [1.4, ENDER.hit, 'out'], [2, ENDER.knees, 'in']], t)` between poses. `Motes` are the purple sparks of a teleport, `Snow` falls round the lens, `chorus(blocks, tex)` builds plants. Through somebody's own eyes: `S.hud = screen({ hearts: 7.5, food: 8, slots: ['item/diamond_sword'], hurt: t - 1 })` from `engine/hud.js`, with `...SCREEN` in the story's `textures`.
- **Weather and effects**: `engine/storm.js` rain, fire, lightning; `engine/spray.js` dust, embers, splashes; `engine/crumble.js` collapsing bridges: `new Crumble(S, { parts: [[voxels, 0]], y, water | ground, spray, storm, slabs: Crumble.slabs(z0, z1, { at, from: 'start'|'middle'|'end' }) })`, then `.frame(t, W.fx)` in the shot. Over `water` the stones sink, on `ground` they are solid boxes (`engine/boxes.js`) that pile up; give it the ground's Voxels as `land` before calling `mesh()` and they dig holes in it. The road runs along z. Copy `stories/bridge-falls.js`. `engine/ruin.js` explosions and falling buildings: `new Ruin(S, { house: voxels, ground, land, spray, blasts: [{ p, t, power }], cuts: [{ t, box }], fires })`, then `.frame(t, W.fx)` and `S.shake = ruin.shake(t)`. Power 4 is TNT, 3 a creeper; `cuts` let blocks give way without a blast; `fires` is how many broken wooden pieces go on burning. With 8 GB of memory or less, warn the user first (untested), keep the building small and use `--jobs 1`. It works out by itself what flies, breaks and falls. Roofs need two layers, so that every row rests on the next. Figures are not thrown: move them yourself. For a hole in a wall instead of a collapse add `firm: 1`: only what the blast breaks comes down. A blast also takes `push` (how hard blocks fly, 1), `crush` (how far blocks are destroyed, as a part of the power, .32), `jet: [x, y, z]` (dust and fire shoot out that way) and `lift: 1` (inside a closed room, throws the roof up). `engine/beam.js` sunlight through such a hole: `new Beam(S, { room, wall, open })`, then `.frame(t, strength)`. Copy `stories/house-falls.js` for a building, `stories/way-out.js` for a hole and a sunbeam. Read "Explosions and debris" and "Sunbeams" in `docs/craft.md` first.
- **Sound**: `sfx: [[time, name, gain, pan, pitch]]`, short names in `audio/mix.mjs` or any Minecraft sound event name. `music` returns `[{ song, t, from, d, gain, in, out }]`. Both work with the generated set too: `audio/synth.mjs` plays something of the same kind.
- **Textures**: name them like Minecraft (`block/oak_planks`). In generated mode `textures/paint.mjs` draws them; a name it does not know becomes noise in a colour of its own. Add a painter there if it matters.

## Rules
- Never copy Minecraft textures, sounds or songs into the project, a repository or a message. They are read from the user's own game.
- Use only skins the user gave you. Not other players' skins.
- When Minecraft songs are in the film, tell the user that platforms may claim or mute them. The generated music is free to use.
- If the film uses Minecraft's look, suggest adding "Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft." to its description.
- Invent the plot and cast. Do not retell somebody else's story.
