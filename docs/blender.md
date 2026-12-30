# Blender finish (experimental)

[Back to the README](../README.md)

> **Experimental.** Blender is slow: a film of three minutes can take many hours. Its pictures can also still have faults, such as grain or missing details. The normal renderer is the recommended one.

<img src="media/blender-compared.jpg" alt="Three moments, each drawn by the normal renderer on the left and by Blender on the right" width="820">

*The same frames. Left of each pair: the normal renderer. Right: Blender.*

Every video in the README and the guides uses the normal renderer, and you never need Blender. If you have it, the skill can hand it the same animation for ray-traced light, softer shadows and reflections:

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

## The whole film as one Blender file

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
- **It fills your drive**: 200 to 350 MB of storage a shot. See [storage](requirements.md#disk-space), and delete `out/<story>/cycles/` when you are done.
- Tested on Windows with an NVIDIA card, and without a graphics card (on the processor, which is slower). AMD, Intel and Apple cards should be found too, but are untested.
