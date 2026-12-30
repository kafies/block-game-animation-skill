# Craft notes

What makes these films work, and the mistakes that cost the most time. Read it before writing a story and again before showing a storyboard. `techniques.md` explains the harder things; look up only the section you need.

## Story
- One bond, shown by a small act that repeats. Then the act happens with nobody there. Then somebody gives it back.
- Hook in the first 1.5 seconds: something wrong that is understood at once.
- Teach the viewer a rule, then break it. Every joke in the first act should mean something else later.
- If a picture does not say it alone, change the picture, not the text.
- Follow every big moment with a face, and let the face change during the shot.
- End on a warm answer, then perhaps one last sting.

## Pace and camera
- 3 to 7 seconds a shot, one slow camera move each. Cut faster only for comedy and fights.
- Return to the same framing while the people in it change. The viewer notices what is missing.
- Near, subject, far: put something in all three. `ap` .005 is a wide view, .012 to .02 a close-up.
- The screen is upright. Show two people in depth (over a shoulder), not side by side.
- Looking along +z, **-x is on the right of the screen**.
- Stay on one side of the fighters across a cut.

## Continuity: compare the last frame of a shot with the first of the next
- Swords, armour and clothes never appear or vanish. A thing that falls stays where it fell.
- People stand where the last shot left them.
- Light changes slowly over several shots, never at one cut.
- `still <name> t1 t2` with the two moments around a cut shows it at once.

## Characters
- No necks: the head sits on the collar (`neat: 1`). Men and boys use `male: 1`.
- Feet touch the ground, shadows touch the feet. `feet` and `floats` find what the eye misses.
- Children: `kid`, a smaller scale, a bigger head, and childlike action.
- Held things are gripped: the handle runs through the fist, the blade crosses the forearm. Zoom into every hand.
- Whoever stands still only breathes. Trembling is a fault; check with `shakes`.
- A mouth in pain has its corners down. Teeth on a rising line read as a smile.

## Fights
- Real speed. A swing takes .15 to .3 s, a wind-up .25 to .5 s. Add time only where the bodies are nearly still (`tempo`), never by slowing a blow.
- The end of each move starts the next. Set `smooth: 1` so a passing pose is passed and not stopped at.
- Somebody who is knocked down slides a little. Name that moment in the bout, `skid: { hero: [[5.5, 6]] }`, or the feet stay where they touched the floor and hurry after the body: it looks like a twitch in the leg. Start it after the blow has landed, or the sword arm shifts at the hit; end it when the body has stopped.
- Fighters stand 1.7 to 2.3 blocks apart with the blades between the faces. A head is a quarter to a third of the picture height.
- `clips` prints MISS when blades do not touch. Move the keys closer until it is quiet.
- One idea per shot. If the viewer cannot follow who does what, there are too many cuts.
- No move without a reason, no staring at a fallen enemy, no long stalemates.
- A thrown body flies straight, in the direction of the blow, on one path (`flight`), and lands with weight.
- After a big hit show the reaction.

## Light
- Two colours: warm on the faces, cold behind and in the shadows.
- Faces need their own small warm light at night. Light them from the camera's side.
- Glowing eyes and lamps wash out faces above strength 2. Pale lamps keep clothes their colour; orange lamps do not.
- Rain is a mood, not a curtain: `rain` .45, `wet` .1, rain sound .17 to .19.

## Explosions and debris
- When a scene is there to show an effect, the effect is the main thing: give it the longest shot, from outside, and keep the others short.
- Order: quiet, flash, fire, flying stones, dust, thinner dust, the damage clearly visible. Too much dust hides the hole.
- Match the damage to the charge. A creeper opens a corner; it neither scratches the house nor flattens it.
- Debris must lie on something. Look for pieces that hang in the air after what carried them has moved.
- Wood and stone break loose as whole blocks and never vanish while a building falls. Only what is right beside the charge is destroyed. Stone is tougher than wood.
- Glass breaks into small bits that are gone at once. Nothing stays on the floor. Walls beside a window need their side faces, or one sees through them.
- Keep the game's numbers: a creeper walks about 2.7 blocks a second, stops, then hisses for 1.5 seconds; lit TNT takes 4.

## Sunbeams
- A soft, warm, hazy beam looks more like cinema than an exact one, which burns out. Take from real light what helps: parallel rays, a beam in the shape of the hole, a dark shaft behind whoever stands in it.
- Whoever comes out of the dark holds a hand up against the light. The hand sits at the brow and never cuts into the face; look at it coming down picture by picture.
- A squint is not pain: blend `tender` with `blink`. `pain` and `grit` pull brows and mouth down and look angry.

## World
- Never show an edge. Use `Land` and a fog between .0019 and .004 outdoors; mountains 250 to 620 blocks away.
- Look under buildings and bridges in every wide shot. Piers must reach the ground.
- Keep plants out of the way of cameras and feet with the rule given to `meadow`.
- A key object must not stand among copies of itself.
- A building must show from outside what it is: battlements, a roof, windows, pillars. A plain stone box says nothing.

## Sound
- Music carries a wordless film. End on the song's own ending or fade over 2 to 3 seconds; never cut inside a phrase.
- Rain and wind stay under everything. Every blow, step and door has its sound.
- For fights put hits on loud notes: `node audio/beat.mjs <song> <from> <seconds>` lists them (Minecraft songs only). `node audio/loud.mjs <song> <song>` shows how loud each song is over time and where it lifts, to pick one.

## Technique
- Every frame depends only on its time, or parallel rendering shows jumps.
- Clamp the base of every `pow()` in a shader; one NaN pixel turns a frame black.
- Judge motion by a clip or a sheet with `--per 6`, never by one still.

- **Walking on the spot.** Two causes, both missed once. (1) The pose at the end of a walk was built from the standing pose and kept its fixed place, so the legs walked and the body did not move: when poses are mixed, always carry the place (`p: a.p`) over from the walk. (2) A walk straight along a low lens looks the same although she moves: let the way cross the picture, or raise the camera so the ground passes under the feet. `guard` finds both. Never answer its lines, or those of `shakes`, with "that is only the walk" before the numbers prove it (steps per second against reversals per second).
- **Animals are the game's own model with its own poses, never guessed.** A cat's head is a separate part that hangs at the front of the body: it stays level when the cat sits, turns at most 75 degrees, nods at most 40 and never tilts to the side. Use `cat()` in `engine/core.js` (`sit`, `lie`, `paws`) and give it `ph` from the way walked, so its feet do not slide. Every animal blinks by itself; `shut: 1` in `set()` keeps the eyes closed (asleep, or happy in a hug; well liked), `shut: 0` keeps them wide open. Every new mob gets this too: its eye pixels as a line in `EYES` (`engine/core.js`), then `mobEyes()` and `blinker()` in its function and `shut` in its `set()`, exactly as in `creeper()`. Look at it with `shut: 1` once. Leave it out only for glowing eyes or a mob without eyes. Only the shape and the resting poses are the game's: the walk is our own, timed so the feet do not slide, and other animals are not matched to the game unless asked. Check a new animal from the side, standing, sitting and walking.
- **No darker pixel right under an eye.** On skins with low eyes the smile lines sat there and read as eyebags. Beside the mouth they read as dirty spots. Such a face gets the mouth alone.
- **Single wrong pictures.** Nobody sees them in stills, everybody feels them. Three causes so far: two surfaces in one plane (the chicken's flat feet on the grass: lift one by a third of a pixel); a choice made anew for every picture right at its limit (the side the light comes from: decide once per shot); a rule in the leg solver that switched off at an exact height (fade it out). `glitch` finds them after every render.
