# Options

[Back to the README](../README.md)

The skill asks four things before it starts. It remembers the first three, so you answer them only once; full or lite is a new choice for every film.

## 1. Do you have Minecraft?

<img src="media/textures-compared.jpg" alt="The same two moments with generated textures on the left and Minecraft textures on the right" width="820">

*The same shots. Left: generated. Right: read from an installed game.*

| | Without Minecraft | With Minecraft Java 1.8 or newer |
|---|---|---|
| Textures | drawn by [`paint.mjs`](../skills/block-game-animation-skill/textures/paint.mjs) | your own game's |
| Sounds and music | made by [`synth.mjs`](../skills/block-game-animation-skill/audio/synth.mjs) | your own game's |
| Free to publish | yes, nothing in it belongs to anybody else | see [the FAQ](../README.md#can-i-publish-my-films) |

<details>
<summary>Some of the generated textures</summary>
<br>
<img src="media/textures.png" alt="Thirty-two generated textures: blocks, flowers, swords and tools" width="820">
</details>

## 2. Who is the hero?

<img src="media/heroes.jpg" alt="Three heroes in the same shot: the default boy, the default girl and a custom skin" width="620">

*The default boy, the default girl, and a skin loaded from a PNG.*

Give it any 64x64 skin and the character gets a living face in the skin's own colours. Or take the defaults: with Minecraft these are the real Steve and Alex from your game, without it a boy and a girl drawn for this project.

## 3. Which eyes?

<img src="media/eyes.jpg" alt="The default girl and boy, each with custom eyes on the left and Minecraft eyes on the right" width="820">

*Left of each pair: custom eyes. Right: Minecraft eyes.*

- **Custom**: drawn eyes and brows that look around and show feelings.
- **Minecraft**: the eyes exactly as they are painted on the skin. They blink, and the mouth still moves.

The expressions are a choice of their own:

<img src="media/expressions.jpg" alt="The default girl neutral, happy, sad and shocked: drawn expressions in the top row, Minecraft expressions below" width="820">

*Neutral, happy, sad, shocked. Top: custom expressions. Bottom: Minecraft expressions.*

- **Custom**: a drawn mouth and brows, best for emotional close-ups.
- **Minecraft**: a few pixels of the face change, good for light and funny stories.

You can mix everything, even per character, and try the other kind at any time with `--eyes` and `--expressions` (`custom` or `minecraft`).

## 4. Full or lite?

| | Full | Lite |
|---|---|---|
| Good for | anything, above all fights and storms | short, quiet stories |
| Look | richest acting, light and detail | same engine and textures, plainer staging |
| Sword fights | every hit designed for your story | a list of ready-made moves |
| Tokens for a 45 to 50 second film | about 480,000 to 635,000 | about 150,000 to 250,000 |

You choose for each film. Not sure? Start with lite, and go full when a story deserves it.

## Clips, camera and sound

<a id="no-preview-clips"></a>
**No preview clips.** In full mode the agent shows a short clip between the storyboard and the render. To skip it, say "no clips" or run `node make.mjs preview off`. It then goes straight from the storyboard to the render, which is quicker and saves tokens, but you see the movement for the first time in the finished film. `preview on` brings the clips back. Lite mode has no preview clip.

**No camera jolts, no sound.** Hits and explosions jolt the camera for a moment. Say "no camera shake" or run `node make.mjs shake off`, and the camera only drifts slowly. Say "no sound" or run `node make.mjs sound off`, and films are made without a sound track. Both work in full mode, lite mode and Blender, and stay as you set them.
