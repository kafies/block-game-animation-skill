# Under the hood, and all commands

[Back to the README](../README.md)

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

## Commands

You never have to type these: your agent runs them for you. By hand, run them in the skill folder (`skills/block-game-animation-skill`). `first-light` is the name of the story; put your own story's name there.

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

## What a shot looks like in code

```js
shot('face', 3, 'Almost home.', steps(5), (t, u, W, S) => {
  stage(W, S, .18);
  pose(W.f.hero, t, run(0, 3, [0, -8], [0, -4.4], { human: 1, face: ['neutral', 'smile', ss(.8, 1.8, t)] }));
  return C(u, [[.9, 17.5, -5.5], [.7, 17.55, -4.6]], [[0, 17.5, -8], [0, 17.5, -6.8]], 40, { ap: .012 });
});
```

A shot gets the time and returns a camera. Everything else is in [`first-light.js`](../skills/block-game-animation-skill/stories/first-light.js), which has comments throughout, and in the [craft notes](../skills/block-game-animation-skill/docs/craft.md).
