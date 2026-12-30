<div align="center">

# Block Game Animation Skill

**A Claude Code skill for Minecraft-style animation. Tell it your idea, get a cinematic short film.**

<img src="docs/media/banner.gif" alt="Four films side by side: one fighter against three on a castle wall, a fight on a burning bridge, a golem waiting through the seasons, and a creeper at the door" width="816">

[![License: GPL v3](https://img.shields.io/badge/license-GPLv3-2ea44f)](LICENSE)
![Agent skill](https://img.shields.io/badge/agent-skill-8a63d2)
![Node 20+](https://img.shields.io/badge/node-20%2B-339933?logo=node.js&logoColor=white)
![Minecraft optional](https://img.shields.io/badge/Minecraft-optional-e8a33d)

[Install](#install) · [Examples](#what-you-can-make) · [How it works](#how-it-works) · [Full or lite](#full-or-lite-mode) · [Limits](#limits) · [Guides](#guides) · [FAQ](#faq)

</div>

A Claude skill for making Minecraft-style animations: it writes the story, draws a storyboard, animates it, adds sound and renders a vertical short film. Every frame is drawn by code on your own computer: no AI video model, no game recording, no editing program. It is made for Claude Code and also works with Codex, Cursor and other agents.

**You don't need Minecraft.** Everything you see here uses textures, characters and sounds that this repository generates itself. If you own the game, your films can use its textures and songs, and your own skin.

## Install

In [Claude Code](https://code.claude.com):

```
/plugin marketplace add kafies/block-game-animation-skill
/plugin install block-game-animation-skill@block-game-animation-skill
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
cd block-game-animation-skill/skills/block-game-animation-skill
npm install
node make.mjs setup --textures generated --hero alex
node make.mjs clip first-light 1-8
```

The last line draws all 8 shots of First Light, our 23 second starter film, and saves them as `out/first-light/clip.mp4`. For a lite film: `node go.mjs film moon-chicken`.

</details>

**Needs:** Node 20 or newer, Chrome or Edge, a graphics card, and up to 400 MB of storage. 16 GB of RAM is a good start; 8 GB of RAM is untested. Made and tested on Windows 11; macOS and Linux are untested. [Measured numbers for storage, RAM and graphics card](docs/requirements.md)

## What you can make

Click a picture to watch. These videos are silent, and the longer films are shown in part. Films you render have sound.

| [First Light](skills/block-game-animation-skill/stories/first-light.js) | [The Last Bridge](skills/block-game-animation-skill/stories/herobrine.js) | [A Poppy Every Spring](skills/block-game-animation-skill/stories/a-poppy-every-spring.js) | [The Creeper Who Knocked](skills/block-game-animation-skill/stories/the-creeper-who-knocked.js) |
|:---:|:---:|:---:|:---:|
| <a href="docs/media/first-light.mp4"><img src="docs/media/first-light.gif" alt="A traveller duels a skeleton knight on a hill at sunrise" width="200"></a> | <a href="docs/media/last-bridge.mp4"><img src="docs/media/last-bridge.gif" alt="Two fighters trade blows on a burning bridge in the rain" width="200"></a> | <a href="docs/media/poppy.mp4"><img src="docs/media/poppy.gif" alt="An iron golem sits beside a grave while the seasons pass" width="200"></a> | <a href="docs/media/creeper.mp4"><img src="docs/media/creeper.gif" alt="A creeper brings a flower to a frightened girl's door" width="200"></a> |
| The starter film, 23 s | Fight in a storm, 99 s | A whole life, 3 min | Comedy with a twist, 2:14 |
| Easiest one to start from | Rain, fire, collapse | Seasons, wide valleys | House, props, quick cuts |

**Fights, explosions and collapses:**

| [Three on the Wall](docs/effects.md#one-against-many-and-a-blow-that-breaks-the-ground) | [The Ground Slam](docs/effects.md#one-against-many-and-a-blow-that-breaks-the-ground) | [A hole in the wall](docs/effects.md#a-hole-in-the-wall-and-sunlight-behind-it) |
|:---:|:---:|:---:|
| <a href="docs/media/wall-walk.mp4"><img src="docs/media/wall-walk.gif" alt="A fighter meets three armoured skeletons one after another on a castle wall and ends in a battle stance" width="200"></a> | <a href="docs/media/ground-slam.mp4"><img src="docs/media/ground-slam.gif" alt="An armoured enemy drives a sword into the ground, obsidian spikes shoot up, and the fighter leaps off one of them and strikes" width="200"></a> | <a href="docs/media/way-out.mp4"><img src="docs/media/way-out.gif" alt="A traveller lights TNT in a dark stone room, takes cover, and sunlight falls in through the hole" width="200"></a> |

| [Buildings that blow apart](docs/effects.md#explosions-that-blow-buildings-apart) | [Bridges that collapse](docs/effects.md#bridges-that-collapse-with-real-weight) |
|:---:|:---:|
| <a href="docs/media/house-falls.mp4"><img src="docs/media/house-falls.gif" alt="A creeper walks up to a wooden house and blows its front away, then two charges bring down a stone tower that leaves a jagged ruin" width="320"></a> | <a href="docs/media/bridge-falls.mp4"><img src="docs/media/bridge-falls.gif" alt="A burning stone bridge breaks over the sea and sinks, then another crashes onto a meadow, digs holes and stays lying in a heap" width="320"></a> |

The stories behind all of them are in [`stories`](skills/block-game-animation-skill/stories) as plain text files, ready to change.

## How it works

You stay the director. The agent stops and waits for you.

**Words used here:** a **story** is the plan, a text file that says who does what and when. A **shot** is one camera view, up to the next cut. A **clip** is a short video of a few shots, made for checking. A **film** is the whole finished video.

1. **Pick a title.** It offers a few, each with a hook.
2. **Check the storyboard.** Numbered panels, one per shot. Say "panel 4 is too dark" or "she should look angry".
3. **Watch a clip**, a short video of the hardest part, so you see it move. Don't want clips? [Turn them off](docs/options.md#no-preview-clips).
4. **Say "render".** Only then is the film made: 1080x1920, 60 fps, with sound.

<img src="docs/media/storyboard.jpg" alt="Storyboard page of First Light with eight numbered panels" width="820">

Before the first film it asks a few short questions: Minecraft or generated textures, which hero, which eyes and expressions, and full or lite mode. [See all options with pictures](docs/options.md)

## Full or lite mode

| | Full | Lite |
|---|---|---|
| Good for | anything, above all fights and storms | short, quiet stories |
| Look | richest acting, light and detail | same engine and textures, plainer staging |
| Tokens for a 45 to 50 second film | about 480,000 to 635,000 | about 150,000 to 250,000 |

You choose for each film. Not sure? Start with lite, and go full when a story deserves it. [Lite films, a comparison and all numbers](docs/lite-mode.md)

## Blender (experimental)

> [!WARNING]
> **Blender is experimental.** It is slow: a film of three minutes can take many hours. Its pictures can also still have faults, such as grain or missing details. The normal renderer is the recommended one.

You never need Blender. If you have version 4.2 to 4.5, the skill can draw the same film with ray-traced light. It can also save the whole film as one Blender file for you to change by hand. [Blender guide](docs/blender.md)

<img src="docs/media/sunbeam.jpg" alt="A traveller steps into a beam of sunlight that falls through a hole in the wall, drawn by the normal renderer on the left and by Blender on the right" width="480">

*The hole in the wall, the same moment twice. Left: the normal renderer. Right: Blender.*

## Limits

**Lite mode**

- **Ready-made sword fights are not perfect.** A sword can still flick or swing oddly, brush a body or tremble for a moment. The check lists where. A fight that has to look great needs hands-on fixing, spot by spot, or full mode.
- Fights are one against one, from nine moves: charge, strike, duck, push, throw, rise, and the endings helmet, beat and finish.
- No storms, magic, explosions, collapses, ground slams or fights against several enemies. Those need full mode.

**Full mode**

- Fights are designed by hand for your story. Expect a few rounds of corrections before a big fight looks right.
- Explosions do not throw people and mobs yet, and small splinters are only for show.
- A big building takes some seconds to work out before the first picture.

**Both modes**

- Made and tested on Windows 11 with an NVIDIA card and 32 GB of RAM. macOS and Linux are untested, and so is a computer with 8 GB of RAM.
- Films are made to be vertical, 1080x1920. Other shapes are untested.
- The agent cannot hear. Listen to the sound yourself once.
- The checks find a lot, but not everything. Watch the short clip before the full render, if you have not turned it off.
- Films are wordless: no speech and no lip-sync. Only the title is written on screen.
- Four mobs are ready to use: chicken, cat, golem and creeper. Any other mob has to be built first, which costs extra tokens.
- If you use your own Minecraft, it has to be the Java edition, 1.8 or newer. Bedrock does not work. Tested with 1.8.9, 1.9.4, 1.12.1, 1.13.2, 1.16.5, 1.19.2 and from 1.20.1 to 26.4.1.
- Versions before 1.20 use only what they have: small extras that did not exist yet, like a cornflower, are left out, and the rest is swapped for the closest thing, like diamond for netherite armor. A few sounds stay silent. The agent is told what your version lacks and plans without it; newer things only go in if you ask for them.

**Blender (experimental)**

- Works with Blender 4.2 to 4.5 LTS. Blender 5 is not supported yet.
- Slow, and it needs a lot of storage: 200 to 350 MB for every shot.
- Water splashes, glowing rings, the moon and the shafts of a low sun are not drawn. Sunlight through a hole in a wall is.
- The fast mode has slightly simpler light. Shots under a roof are always drawn the slow way.

## Guides

| Guide | What is in it |
|---|---|
| [Options](docs/options.md) | textures, heroes, eyes, expressions, clips, camera jolts, sound |
| [Fights, explosions and collapses](docs/effects.md) | what each effect does, with its example story |
| [Lite mode](docs/lite-mode.md) | what it saves, how that was counted, what it cannot do |
| [Storage, RAM and graphics card](docs/requirements.md) | measured numbers for every step |
| [Under the hood, and all commands](docs/how-it-works.md) | how a film is drawn, every command, a shot in code |
| [Blender](docs/blender.md) | the Blender finish and the Blender file |
| [Craft notes](skills/block-game-animation-skill/docs/craft.md) and [techniques](skills/block-game-animation-skill/docs/techniques.md) | written for the agent, useful when you write stories by hand |

## FAQ

**Can I start in lite mode and switch to full?** Yes. You keep the title, the story and the storyboard as a guide. The story file itself is written again, and that part costs as many tokens as in full mode.

**How long does a render take?** On a laptop with an RTX 4060, the 23 second starter film took 48 seconds at 540x960 and 30 fps. A 10 second film at full size, 1080x1920 and 60 fps, took 40 seconds.

**Do I need Blender?** No. It is an extra, still experimental, and much slower: about 3 seconds a frame, or about half that in its fast mode. A 10 second film takes about half an hour, or about 15 minutes in fast mode. [Blender guide](docs/blender.md)

**Is 8 GB of RAM enough?** That is untested. Close other programs and use `--jobs 1`. For explosions start with a small house, and leave Blender out. 16 GB of RAM is a good start. [Measured numbers](docs/requirements.md)

**Does it send my files anywhere?** The renderer runs on your computer. Your agent works as it always does.

<a id="can-i-publish-my-films"></a>
**Can I publish my films?** Films made with the generated textures and sounds contain nothing from Minecraft. For films that use the game's textures, follow [Minecraft's usage guidelines](https://www.minecraft.net/usage-guidelines). If you use Minecraft's songs, video platforms may claim or mute your video.

**Can I use a skin from the internet?** Use your own, or one whose maker allows it.

**It says no browser was found.** Set `CHROME_PATH` to your Chrome or Edge program. For Minecraft in an unusual place, set `MC_JAR` and `MC_ASSETS`.

**Something else?** [Open an issue](https://github.com/kafies/block-game-animation-skill/issues) and say what you asked for, what happened, and which system you use.

## Contributing

New texture painters and sounds are welcome. Please don't add files from Minecraft or skins you didn't make.

## License

Copyright (C) 2026 kafies. [GNU General Public License](LICENSE), version 3 or later: you may use, change and share this skill, also for money. If you pass on a version, changed or not, it has to come with its source code under the same license.

**Your films are yours.** As an additional permission under section 7 of the license, you may use the films, pictures and sound you make with this skill under any terms you like, including the generated textures, sounds and music in them.

The sword-drawing motion comes from the [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu), which was created with funding from NSF EIA-0196217.

NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.
