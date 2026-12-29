<div align="center">

# Block Game Animation Skill

**A Claude Code skill for Minecraft-style animation. Tell it your idea, get a cinematic short film.**

<img src="docs/media/banner.gif" alt="Four films side by side: one fighter against three on a castle wall, a fight on a burning bridge, a golem waiting through the seasons, and a creeper at the door" width="816">

[![License: GPL v3](https://img.shields.io/badge/license-GPLv3-2ea44f)](LICENSE)
![Agent skill](https://img.shields.io/badge/agent-skill-8a63d2)
![Node 20+](https://img.shields.io/badge/node-20%2B-339933?logo=node.js&logoColor=white)
![Minecraft optional](https://img.shields.io/badge/Minecraft-optional-e8a33d)

[Install](#install) · [What you can make](#what-you-can-make) · [How it works](#how-it-works) · [Options](#four-questions-then-action) · [Lite mode](#lite-mode) · [Limits](#limits) · [Blender (experimental)](#experimental-finish-it-in-blender) · [FAQ](#faq)

</div>

A Claude skill for making Minecraft-style animations: it writes, storyboards, animates, scores and renders vertical short films. It also works with Codex, Cursor and other agents. Every frame is drawn by code: no AI video model, no game recording, no editing program. Have Blender? It can ray-trace the same film (experimental).

**Two modes.** *Full* designs every shot for your story and looks best. [*Lite*](#lite-mode) saves about 60 to 70% of the tokens.

**You don't need Minecraft.** Everything you see above was made with textures, characters and sounds that this repository generates itself. If you do own the game, the films can use your real textures, songs and skin instead.

## Install

In [Claude Code](https://code.claude.com):

```
/plugin marketplace add kafies/block-game-animation-skill
/plugin install block-game-studio@block-game-studio-skills
```

Then ask for a film:

```
Make me a short film about a golem who guards an empty village.
```

<details>
<summary><b>Other agents, or by hand</b></summary>

With the [skills](https://github.com/vercel-labs/skills) command, for Cursor, Codex and others:

```
npx skills add kafies/block-game-animation-skill
```

Without an agent:

```
git clone https://github.com/kafies/block-game-animation-skill
cd block-game-animation-skill/skills/block-game-studio
npm install
node make.mjs setup --textures generated --hero alex
node make.mjs clip first-light 1-8
```

The last line draws all 8 shots of First Light, our 23 second starter film, and saves them as `out/first-light/clip.mp4`. For a lite film: `node go.mjs film moon-chicken`.

</details>

**Needs:** Node 20 or newer, Chrome or Edge, and a graphics card. Made and tested on Windows 11; macOS and Linux paths are included but untested.

<a id="disk-space"></a>

### Storage: space on your drive

| What | Storage it takes |
|---|---|
| The skill itself | about 1 MB (the whole repository with its pictures and clips: about 230 MB) |
| After `npm install` | about 145 MB more |
| A finished film, 1080x1920 at 60 fps | about 30 to 60 MB a minute |
| Blender finish (experimental) | **200 to 350 MB for every shot**, plus about 0.9 GB of pictures for every minute of film |

Only Blender needs a lot of storage: about 2 GB for the 8 shots of First Light, and about 16 GB for a film of nearly 3 minutes with 40 shots. These files stay in `out/<story>/cycles/` so a stopped render can go on. When your film is finished you can delete that folder.

<a id="memory"></a>

### RAM and graphics card: used only while it runs

Measured on a laptop with 32 GB of RAM and an RTX 4060 graphics card, which has 8 GB of its own memory:

| What runs | RAM | Graphics card memory |
|---|---|---|
| Checking a story | 3 to 4 GB in 3 hidden browsers, also for a long fight film | about 0.7 GB. Without a card it is far too slow: a check of one minute was not done after 20 |
| Rendering a film | 2 to 3 GB for each hidden browser, up to 3 at once: 6.5 to 8.5 GB in all | about 1 GB for each hidden browser |
| Blender finish (experimental) | about 3 GB for First Light, 4 to 7 GB for our largest film | 2 to 3 GB |
| Blender file (experimental) | making it: up to 4.5 GB. Rendering a three-minute film from it: about 8 GB | 2.5 GB while rendering |

The skill looks at your free RAM when it starts and runs fewer things at once if there is little, which takes longer. `--jobs 1` makes a render use a single browser. A computer with 16 GB of RAM is a good start; 8 GB of RAM is untested. Close games and other heavy programs while a film renders.

## What you can make

**Words used here:** a **story** is the plan, a text file that says who does what and when. A **shot** is one camera view, up to the next cut. A **clip** is a short video of a few shots, made for checking. A **film** is the whole finished video.

Click a picture to watch. These videos are silent, and the longer films are shown in part. Films you render have sound.

| [First Light](skills/block-game-studio/stories/first-light.js) | [The Last Bridge](skills/block-game-studio/stories/herobrine.js) | [A Poppy Every Spring](skills/block-game-studio/stories/a-poppy-every-spring.js) | [The Creeper Who Knocked](skills/block-game-studio/stories/the-creeper-who-knocked.js) |
|:---:|:---:|:---:|:---:|
| <a href="docs/media/first-light.mp4"><img src="docs/media/first-light.gif" alt="A traveller duels a skeleton knight on a hill at sunrise" width="200"></a> | <a href="docs/media/last-bridge.mp4"><img src="docs/media/last-bridge.gif" alt="Two fighters trade blows on a burning bridge in the rain" width="200"></a> | <a href="docs/media/poppy.mp4"><img src="docs/media/poppy.gif" alt="An iron golem sits beside a grave while the seasons pass" width="200"></a> | <a href="docs/media/creeper.mp4"><img src="docs/media/creeper.gif" alt="A creeper brings a flower to a frightened girl's door" width="200"></a> |
| The starter film, 23 s | Fight in a storm, 99 s | A whole life, 3 min | Comedy with a twist, 2:14 |
| Easiest one to start from | Rain, fire, collapse | Seasons, wide valleys | House, props, quick cuts |

All four films were made in full mode. Their stories are in this repository as plain text files, ready to change. [Three lite films](#lite-mode) are further down.

### New: one against many, and a blow that breaks the ground

| [Three on the Wall](skills/block-game-studio/stories/wall-walk.js) | [The Ground Slam](skills/block-game-studio/stories/ground-slam.js) |
|:---:|:---:|
| <a href="docs/media/wall-walk.mp4"><img src="docs/media/wall-walk.gif" alt="A fighter meets three armoured skeletons one after another on a castle wall and ends in a battle stance" width="240"></a> | <a href="docs/media/ground-slam.mp4"><img src="docs/media/ground-slam.gif" alt="An armoured enemy drives a sword into the ground, obsidian spikes shoot up, and the fighter leaps off one of them and strikes" width="240"></a> |
| Three enemies, one long movement, 10 s | Charge, crack, spikes, answer, 4 s |

- **Several enemies** come one after another. Every answer carries the fighter on to the next one, with real contact, planted feet and few cuts.
- **A blow into the ground** opens one big crack and drives up crooked spikes of obsidian and crying obsidian.

Full mode only. Both are small examples you can change.

### Explosions that blow buildings apart

<a href="docs/media/house-falls.mp4"><img src="docs/media/house-falls.gif" alt="A creeper walks up to a wooden house and blows its front away, then two charges bring down a stone tower that leaves a jagged ruin" width="480"></a>

Ask for TNT or a creeper next to a building. Blocks fly, the ground gets a crater, and what lost its support comes down.

- **The blast** gets weaker with distance and with every block in its way. Stone holds out longer than wood, glass shatters.
- **The building** stands on its own blocks. Where too little is left to carry the weight, the next part breaks and falls.
- **The pieces** are solid. They hit each other, pile up and stay there. Every heavy blow throws up dust, and broken wood can go on burning.
- **Without a blast** it works too: say which wall gives way.

Full mode only. People and mobs are not thrown by the blast yet, and small splinters are only for show. A big building takes some seconds to work out before the first picture. This video comes from a small example story you can change: [house-falls.js](skills/block-game-studio/stories/house-falls.js).

> [!WARNING]
> **Explosions on a computer with 8 GB of RAM are untested.** Close other programs, start with a small house and use `--jobs 1`. 16 GB of RAM should be enough: our example took 2.5 GB of RAM for a clip and 2.7 GB for the checks. Finishing in Blender needs much more, about 7 GB of RAM for our largest film, so leave it out on 8 GB.

### A hole in the wall, and sunlight behind it

<a href="docs/media/way-out.mp4"><img src="docs/media/way-out.gif" alt="A traveller lights TNT in a dark stone room, takes cover, and sunlight falls in through the hole" width="240"></a>

One block of TNT opens a hole and the rest of the wall stays up. Light then falls in as a beam with dust in it, and only where the hole lets it through. This video comes from a small example story you can change: [way-out.js](skills/block-game-studio/stories/way-out.js). Full mode only.

<img src="docs/media/sunbeam.jpg" alt="A traveller steps into a beam of sunlight with a hand up against it, drawn by the normal renderer and by Blender" width="480">

*The same moment. Left: the normal renderer. Right: Blender.*

### Bridges that collapse with real weight

<a href="docs/media/bridge-falls.mp4"><img src="docs/media/bridge-falls.gif" alt="A burning stone bridge breaks over the sea and sinks, then another crashes onto a meadow, digs holes and stays lying in a heap" width="480"></a>

Ask for a bridge collapse and say where it breaks. The road cracks, bends down, tears off in heavy slabs and falls.

- **Over water** the stones throw up high splashes and sink.
- **Over land** every stone is solid and has weight. The stones hit each other, slide, pile up and stay there. They hardly bounce: they dig holes in the ground and throw up earth.
- Fires on the bridge fall with it, and dust and embers trail behind.

A small physics engine works out the fall once, before the first picture is drawn, so the film comes out the same every time. This video comes from a small example story you can change: [bridge-falls.js](skills/block-game-studio/stories/bridge-falls.js). Full mode only.

## Four questions, then action

The skill asks four things before it starts. It remembers the first three, so you answer them only once; full or lite is a new choice for every film.

### 1. Do you have Minecraft?

<img src="docs/media/textures-compared.jpg" alt="The same two moments with generated textures on the left and Minecraft textures on the right" width="820">

*The same shots. Left: generated. Right: read from an installed game.*

| | Without Minecraft | With Minecraft Java 1.8 or newer |
|---|---|---|
| Textures | drawn by [`paint.mjs`](skills/block-game-studio/textures/paint.mjs) | your own game's |
| Sounds and music | made by [`synth.mjs`](skills/block-game-studio/audio/synth.mjs) | your own game's |
| Free to publish | yes, nothing in it belongs to anybody else | see [the FAQ](#can-i-publish-my-films) |

<details>
<summary>Some of the generated textures</summary>
<br>
<img src="docs/media/textures.png" alt="Thirty-two generated textures: blocks, flowers, swords and tools" width="820">
</details>

### 2. Who is the hero?

<img src="docs/media/heroes.jpg" alt="Three heroes in the same shot: the default boy, the default girl and a custom skin" width="620">

*The default boy, the default girl, and a skin loaded from a PNG.*

Give it any 64x64 skin and the character gets a living face in the skin's own colours. Or take the defaults: with Minecraft these are the real Steve and Alex from your game, without it a boy and a girl drawn for this project.

### 3. Which eyes?

<img src="docs/media/eyes.jpg" alt="The default girl and boy, each with custom eyes on the left and Minecraft eyes on the right" width="820">

*Left of each pair: custom eyes. Right: Minecraft eyes.*

- **Custom**: drawn eyes and brows that look around and show feelings.
- **Minecraft**: the eyes exactly as they are painted on the skin. They blink, and the mouth still moves.

The expressions are a choice of their own:

<img src="docs/media/expressions.jpg" alt="The default girl neutral, happy, sad and shocked: drawn expressions in the top row, Minecraft expressions below" width="820">

*Neutral, happy, sad, shocked. Top: custom expressions. Bottom: Minecraft expressions.*

- **Custom**: a drawn mouth and brows, best for emotional close-ups.
- **Minecraft**: a few pixels of the face change, good for light and funny stories.

You can mix everything, even per character, and try the other kind at any time with `--eyes` and `--expressions` (`custom` or `minecraft`).

### 4. Full or lite?

| | Full | Lite |
|---|---|---|
| Good for | anything, above all fights and storms | short, quiet stories |
| Look | richest acting, light and detail | same engine and textures, plainer staging |
| Sword fights | every hit designed for your story | a list of ready-made moves |
| Tokens for a 45 to 50 second film | about 480,000 to 635,000 | about 150,000 to 250,000 |

You choose for each film. Not sure? Start with lite, and go full when a story deserves it.

## Lite mode

**Lite mode saves tokens: about 60 to 70% of what the same film costs in full mode.** Tokens are what your agent reads and writes, so a film uses up less of your plan or budget. In our tests a 45 to 50 second film took 153,000 to 248,000 tokens instead of 482,000 to 635,000 ([all numbers](#what-lite-mode-saves)).

It does not save render time: your computer draws the film the same way. What you give up is finer acting, richer scenes and polished fights ([limits](#limits)).

Say "use lite mode" when you ask for a film. These three were made that way:

| [The Chicken Who Wanted the Moon](skills/block-game-studio/stories/moon-chicken.js) | [The Cat Who Waited](skills/block-game-studio/stories/the-cat-who-waited.js) | [The Knight on the Hill](skills/block-game-studio/stories/the-knight-on-the-hill.js) |
|:---:|:---:|:---:|
| <a href="docs/media/lite-chicken.mp4"><img src="docs/media/lite-chicken.gif" alt="A small hen looks up at a big moon and finds it again in a lake" width="200"></a> | <a href="docs/media/lite-cat.mp4"><img src="docs/media/lite-cat.gif" alt="A cat waits under a tree through the seasons until its girl comes back" width="200"></a> | <a href="docs/media/lite-knight.mp4"><img src="docs/media/lite-knight.gif" alt="A girl fights a dark knight beside a lantern at night" width="200"></a> |
| Quiet and funny, 29 s | Four seasons, 45 s | With a sword fight, 51 s |

### The same film in both modes

<img src="docs/media/lite-compared.jpg" alt="Five moments of The Knight on the Hill, full mode in the top row and lite mode below" width="820">

*"The Knight on the Hill", written twice from the same brief. Top: full. Bottom: lite.*

### What lite mode saves

Each film was made twice from the same written brief, by two fresh agents that did not know the story (Claude Opus 5.6).

| Film | Tokens in full mode | Tokens in lite mode | Saved |
|---|---:|---:|---:|
| The Cat Who Waited, quiet, 45 s | 482,000 | 153,000 | **329,000 tokens (68%)** |
| A Light for the Creeper, quiet | 507,000 | 206,000 | **301,000 tokens (59%)** |
| The Knight on the Hill, 17 s sword fight | 635,000 | 248,000 | **387,000 tokens (61%)** |

<details>
<summary><b>How this was counted</b></summary>

- Counted is everything the agent read for the first time plus everything it wrote, from the first message to the first finished video. Changes you ask for afterwards come on top.
- Agents also read their earlier conversation again at every step, from a cache and at a lower price. The table leaves this out. If you count it too, lite mode saved 39 to 64%.
- The two modes were tested separately, before lite mode was part of this skill. Here a lite film also needs the main guide to be read first, which adds about 5,000 tokens to the numbers above.
- It is one try per film and mode. Take it as a rough size, not a promise.
- Rendering and running the checks happen on your computer and cost no tokens. Only pictures and results the agent looks at do.

</details>

### Why it is cheaper

- **One short guide.** [`LITE.md`](skills/block-game-studio/LITE.md) is 8 KB and enough for a normal story.
- **A story is a list.** Ground, walking, footsteps, camera moves, light and music are done by the [kit](skills/block-game-studio/engine/kit.js). A story says only who does what:

```js
{ id: 'comes', d: 4, note: 'It brings a rose.',
  iron: [[0, { p: ['top', 6, 0] }], [3, { p: ['top', 2, 0], aR: -.95 }]], rose: { in: 'iron.R' },
  cam: { on: 'girl', also: 'iron', a: 180, r: 8 } },
```

- **A fight is a list of moves**, with contact, reactions, sounds and cameras built in:

```js
{ id: 'duel', fight: ['her', 'him'], place: 'top',
  moves: ['him charge', 'her strike', 'him strike', 'her duck', 'her push', 'him throw', 'her rise', 'him strike', 'her helmet'] },
```

- **Short answers.** One command runs all checks and prints a few lines and one small picture.

## Limits

**Lite mode**

- **Ready-made sword fights are not perfect.** A sword can still flick or swing oddly, brush a body or tremble for a moment. The check lists where. A fight that has to look great needs hands-on fixing, spot by spot, or full mode.
- Fights are one against one, from nine moves: charge, strike, duck, push, throw, rise, and the endings helmet, beat and finish.
- No storms, magic, explosions, collapses or big battles. Those need full mode.

**Both modes**

- The agent cannot hear. Listen to the sound yourself once.
- The checks find a lot, but not everything. Watch the short clip before the full render, if you have not turned it off.
- Films are wordless: no speech and no lip-sync. Only the title is written on screen.
- Four mobs are ready to use: chicken, cat, golem and creeper. Any other mob has to be built first, which costs extra tokens.
- If you use your own Minecraft, it has to be the Java edition, 1.8 or newer. Bedrock does not work. Tested with 1.8.9, 1.9.4, 1.12.1, 1.13.2, 1.16.5, 1.19.2 and from 1.20.1 to 26.4.1.
- Versions before 1.20 use only what they have: small extras that did not exist yet, like a cornflower, are left out, and the rest is swapped for the closest thing, like diamond for netherite armor. A few sounds stay silent. The agent is told what your version lacks and plans without it; newer things only go in if you ask for them.

## How it works

You stay the director. The agent stops and waits for you.

1. **Pick a title.** It offers a few, each with a hook.
2. **Check the storyboard.** Numbered panels, one per shot. Say "panel 4 is too dark" or "she should look angry".
3. **Watch a short clip** of the hardest part, so you see it move. Don't want clips? [Turn them off](#no-preview-clips).
4. **Say "render".** Only then is the film made: 1080x1920, 60 fps, with sound.

<img src="docs/media/storyboard.jpg" alt="Storyboard page of First Light with eight numbered panels" width="820">

<a id="no-preview-clips"></a>
**No preview clips.** In full mode the agent shows a short clip between the storyboard and the render. To skip it, say "no clips" or run `node make.mjs preview off`. It then goes straight from the storyboard to the render, which is quicker and saves tokens, but you see the movement for the first time in the finished film. `preview on` brings the clips back. Lite mode has no preview clip.

**No camera jolts, no sound.** Hits and explosions jolt the camera for a moment. Say "no camera shake" or run `node make.mjs shake off`, and the camera only drifts slowly. Say "no sound" or run `node make.mjs sound off`, and films are made without a sound track. Both work in full mode, lite mode and Blender, and stay as you set them.

Under the hood:

```
story file ──► three.js scene ──► headless Chrome ──► ffmpeg ──► film.mp4
 (one .js)      actors, land,       draws frames         ▲
                light, weather      in parallel          │
                                    sounds and music ────┘
```

- **Characters that act**: jointed bodies, planted feet, faces that blink, glance and change.
- **Fights with weight**: blades that meet, bodies that react, hits that can land on the beat of the music.
- **Things that break**: houses and towers that blow apart or cave in, bridges that tear into heavy slabs and crash into water or onto land.
- **Big landscapes**: two kilometres of hills, forests and rivers, with no visible edge.
- **Weather and light**: rain, fire, lightning, dusk, seasons, depth of field.
- **Checks before you look**: the engine reports clipping, sliding feet, walking on the spot, trembling, hidden characters and blows that miss. A finished video is compared picture by picture for flicker and jumps.

<details>
<summary><b>Commands</b></summary>

You never have to type these: your agent runs them for you. By hand, run them in the skill folder (`skills/block-game-studio`). `first-light` is the name of the story; put your own story's name there.

| Command | What it does |
|---|---|
| `node make.mjs doctor` | checks that Node, a browser, Minecraft and Blender are found |
| `node make.mjs setup --textures generated --hero alex --eyes custom --expressions custom` | saves your setup: textures, main character, eyes and expressions. Needed once, before the first story |
| `node make.mjs sheet first-light --per 3` | draws three small pictures of every shot on one page |
| `node make.mjs board first-light` | draws the storyboard: one numbered picture for each shot |
| `node make.mjs clip first-light 4-6` | makes a short video of shots 4 to 6, with sound |
| `node make.mjs preview off` | skips the short clip before the render (`on` brings it back) |
| `node make.mjs shake off` | no camera jolts at hits and explosions (`on` brings them back) |
| `node make.mjs sound off` | films without sound (`on` brings it back) |
| `node make.mjs clips first-light` | looks for things stuck inside each other and sword hits that miss |
| `node make.mjs guard first-light` | looks for a camera in the ground, hidden characters and walking on the spot |
| `node make.mjs swings first-light` | looks for swords that move too wildly for their weight |
| `node make.mjs glitch first-light` | checks every picture of the finished video for flicker and jumps |
| `node make.mjs render first-light --approved` | makes the finished film. `--approved` means you have seen the storyboard and said "render" |
| `node make.mjs blender first-light 2-3` | experimental: makes shots 2 and 3 again in Blender, with finer light |
| `node make.mjs blender first-light file` | experimental: saves the whole film as one Blender file that you can change yourself |

Short commands, made for lite stories (`check` works on full ones too; `my-story` is the name you give your story):

| Command | What it does |
|---|---|
| `node go.mjs new my-story` | creates a small story file to start from |
| `node go.mjs check my-story` | runs all checks and draws one small overview picture |
| `node go.mjs look my-story 3` | draws shot 3 bigger |
| `node go.mjs film my-story` | makes the film, with sound |

In `setup`, `--hero` is `alex`, `steve` or your own skin: `--hero path/to/skin.png --face boy` (`--face` picks a boy's or a girl's face). Without Minecraft, `alex` is the default girl and `steve` the default boy.

</details>

<details>
<summary><b>What a shot looks like in code</b></summary>

```js
shot('face', 3, 'Almost home.', steps(5), (t, u, W, S) => {
  stage(W, S, .18);
  pose(W.f.hero, t, run(0, 3, [0, -8], [0, -4.4], { human: 1, face: ['neutral', 'smile', ss(.8, 1.8, t)] }));
  return C(u, [[.9, 17.5, -5.5], [.7, 17.55, -4.6]], [[0, 17.5, -8], [0, 17.5, -6.8]], 40, { ap: .012 });
});
```

A shot gets the time and returns a camera. Everything else is in [`first-light.js`](skills/block-game-studio/stories/first-light.js), which has comments throughout, and in the [craft notes](skills/block-game-studio/docs/craft.md).

</details>

## Experimental: finish it in Blender

> **Experimental.** Blender is slow: a film of three minutes can take many hours. Its pictures can also still have faults, such as grain or missing details. The normal renderer is the recommended one.

<img src="docs/media/blender-compared.jpg" alt="Three moments, each drawn by the normal renderer on the left and by Blender on the right" width="820">

*The same frames. Left of each pair: the normal renderer. Right: Blender.*

Every video on this page uses the normal renderer, and you never need Blender. If you have it, the skill can hand it the same animation for ray-traced light, softer shadows and reflections:

```
node make.mjs blender first-light 2 --frames 90    # one test picture
node make.mjs blender first-light 2-3              # two shots, with sound
node make.mjs blender first-light 2-3 quick        # the same, about twice as fast, light a little simpler
node make.mjs blender first-light all --frames ends   # three pictures of every shot, to look at before a long render
```

**How it works**

- **It asks once.** The skill checks for Blender by itself and offers it after you have seen your clip or film. No Blender, no question.
- **You see a test first**: a picture or two and a time estimate. The whole film needs a separate yes.
- **Nothing to install or open.** There is no add-on. The shot is exported to files, and Blender renders them in the background without touching your own projects.
- **Blender in an unusual place?** Set `BLENDER` to the full path of the program.

### The whole film as one Blender file

Want to change things by hand? Ask for "a Blender file", or run:

```
node make.mjs blender first-light file             # the whole film
node make.mjs blender first-light 2-3 file         # only shots 2 and 3
```

You get `out/<story>/blender-file/film.blend`. It has two scenes:

- **World** holds every shot with all its movement on one timeline, with a marker for each shot. Camera, lights and characters have normal keys you can move.
- **Film** puts the finished pictures, titles and sound together into a video.

Change a shot in *World*, render its frames, then render *Film*. If you rendered the film in Blender before, those pictures are already inside, so only the shots you changed need rendering.

- **It is quick to make**: about half a minute for two shots, and a few minutes for a whole film. Nothing is ray-traced until you press render.
- **It is small**: things that stay the same are stored once. Two shots of First Light became a 43 MB file, and a film of nearly three minutes with 100 characters 144 MB. The faces, words and sound lie next to it, so keep the folder together.
- **Tokens: about 1,000 to 2,000, an estimate from the text involved.** Your computer does the work; the agent only runs one command.
- **Characters have real bones.** Click a skeleton, press Ctrl+Tab for Pose Mode, turn a bone and press I to set a key. Knees close by themselves, and a sword follows the hand that holds it.
- **Your keys lie on top of the film.** The original movement is a locked track called *Film movement*. Delete your keys and it is back.
- **Pull a hand or foot:** fighters have *Hand IK* and *Foot IK* bones. Set the property *IK* to 1 and move them; the arm or leg follows.
- **Expressions are sliders.** Click *hero face sliders*, open *Shape Keys* in the green Data tab and set *Use my face* to 1. Then pull up one expression (Smile, Angry, Shock ...) and add Blink, Look or Brows on top. Press I over a value to set a key. At 0 the film's own face is back.
- **Which faces have sliders:** the default boy and girl, and your own skin. With Minecraft eyes the set is smaller: *Blink*, *Half closed*, the drawn mouths, and eyebrows once *Show brows* is up; the eyes cannot look around. Herobrine and mobs keep the film's face.
- Hair, tails and small parts are in the hidden bone group *Details*.
- **Blender does not stop a sword from going through a head.** Look at your pose from two sides.
- **No bones wanted?** Add `nobones` to the command.
- **Changes stay in the Blender file.** The story file does not change with it.
- **Made with your own Minecraft textures? Then keep the file to yourself**, because the textures are inside.

**Good to know**

- Works with **Blender 4.2 to 4.5 LTS**. Blender 5 is not supported yet.
- **It is much slower**: about 3 seconds a frame on a laptop with an RTX 4060, so roughly 3 minutes for one second of film at 60 fps and a bit over an hour for the whole starter film. Scenes with a lot of dust and light take 6 to 8 seconds a frame. Pick your best shots, or let it run overnight; it carries on where it stopped.
- **Not drawn in Blender**: water splashes, glowing rings, the moon and light shafts.
- **It fills your drive**: 200 to 350 MB of storage a shot. See [storage](#disk-space), and delete `out/<story>/cycles/` when you are done.
- Tested on Windows with an NVIDIA card, and without a graphics card (on the processor, which is slower). AMD, Intel and Apple cards should be found too, but are untested.

## FAQ

**Can I start in lite mode and switch to full?** Yes. You keep the title, the story and the storyboard as a guide. The story file itself is written again, and that part costs as many tokens as in full mode.

**How long does a render take?** On a laptop with an RTX 4060, the 23 second starter film took 48 seconds at 540x960 and 30 fps. Full size at 60 fps takes several times longer.

**Does it send my files anywhere?** The renderer runs on your computer. Your agent works as it always does.

<a id="can-i-publish-my-films"></a>
**Can I publish my films?** Films made with the generated textures and sounds contain nothing from Minecraft. For films that use the game's textures, follow [Minecraft's usage guidelines](https://www.minecraft.net/usage-guidelines). If you use Minecraft's songs, video platforms may claim or mute your video.

**Can I use a skin from the internet?** Use your own, or one whose maker allows it.

**It says no browser was found.** Set `CHROME_PATH` to your Chrome or Edge program. For Minecraft in an unusual place, set `MC_JAR` and `MC_ASSETS`.

## Contributing

New stories, texture painters and sounds are welcome. Please don't add files from Minecraft or skins you didn't make.

## License

Copyright (C) 2026 kafies. [GNU General Public License](LICENSE), version 3 or later: you may use, change and share this skill, also for money. If you pass on a version, changed or not, it has to come with its source code under the same license.

**Your films are yours.** As an additional permission under section 7 of the license, you may use the films, pictures and sound you make with this skill under any terms you like, including the generated textures, sounds and music in them.

The sword-drawing motion comes from the [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu), which was created with funding from NSF EIA-0196217.

NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.
