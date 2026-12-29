# Techniques

A reference to look things up in. `craft.md` holds the short rules for every film; here is how to do the harder things. Read only the section you need.

Contents: Wordless storytelling · Camera in an upright picture · Cuts · Standing, walking, running · Falling and lying · Hands, held things, letting go · Drawing a sword · Staging a fight · Contact · Powers and teleports · Bosses and fast enemies · Hugs, carrying, children · Eyes and faces · Hair and capes · Light, floors, rain · Water, fire, dust · Collapses · Music · Finding faults · Blender

## Wordless storytelling
- Read the shot list with the sentences covered. If a picture does not say it alone, change the picture.
- Give each feeling an object: it is given, thrown back, stood up again, and is the last thing left. It must be readable in one second; small flat things are not.
- A character that cannot understand the loss is stronger than one that cries.
- Let the viewer see the threat in the background before the hero notices it.
- Show the place first, then the face, and let the next shot answer it. Never cut to somebody staring without a reason.
- Time passes on screen: dusk turns to night over the same door. A reused shot is recognised as a memory.
- Hold emotional shots 5 to 8 seconds and let nothing else happen in them.
- Whoever comes back into the story is seen in between, and a hiding place really hides.
- Whatever changes needs a before: show the healthy arm before the cursed one.
- Do not repeat a device unchanged. The second time it carries something new.
- An ending needs an answer from the hero, not only a threat. The title shows the world as the story left it.
- A series needs one rule with a price, a hook in ten seconds, and a last picture that changes what came before.

## Camera in an upright picture
- At a lens of 54 degrees the picture is only about .58 of the distance wide. Two people side by side need six blocks of distance. Views at 35 to 55 or 125 to 145 degrees to the line between them are better.
- Work out the angle of each person from the camera before placing it. When two move apart, aim at the middle of the angle between them, worked out for every frame.
- One lens for action (`prime`), and a camera with mass (`rig`). Move the camera, do not zoom.
- Aim a circling camera at the middle of the two, and check that its path crosses no prop, pillar or flame.
- A flat item seen from its edge is a line. Turn it towards the camera.
- To follow a fall in one take, move the camera on a sphere round the head; it never cuts through the body.
- When two fly apart and the camera cannot back off, follow one of them and end in the first view of the next shot. Never leave an empty frame.

## Cuts
- Best is one key list on one clock running through several shots, or the next list starts with the last key of the one before. Then they cannot differ.
- A change of pose never hides inside a cut. Whoever sits in one shot and stands in the next is shown getting up. Whoever runs is shown arriving.
- Nearly the same angle on both sides of a cut looks like skipped frames. Use one take, or change the side.
- A shot does not replay the action of the last one.
- When a pose changes, change it in every shot that begins or ends with it.
- People out of frame keep acting: the boy gets up and runs while the camera is on the villain.
- To come to a new place: from behind with only a glow over the hill, then the face from the front, then what it sees.
- Hair and capes must not swing at a cut. `flicks` prints how fast they turn at the start of each shot.
- Running for cover is one shot: past the corner, a braced foot, down with the back to the wall, the camera pans along. A cut to somebody already sitting there looks like a jump.

## Standing, walking, running
- `guard` is for fighting only. Standing, waiting and watching use `MOVE.stand`, hips at 12, feet close. One pixel of lower hips bends the knees by almost fifty degrees.
- Walking is `run(t0, t1, from, to, { human: 1 })` at 1.3 to 1.5 blocks a second. A foot is on the ground 60 % of the time and moves back exactly as fast as the body moves on; the body is highest over the standing foot; the arms hang and swing a little.
- Running covers 4 to 6 blocks a second with 3 to 5 long steps, chest forward, head level. Show the whole figure from the side. Under one block in .7 s it is hopping on the spot. Arms straight back look silly.
- An empty hand swings. An arm beside a sword on the back swings forwards from the hip, or it covers the blade.
- Nobody walks sideways: the body turns where it goes, the head turns back to whoever matters.
- Nobody slides. A body changes its place only with steps, and turns on the spot with lifted feet.
- Stopping is part of the walk: the last step slows down with the feet planted, then the back foot closes up lifted.
- Turning round: eyes first, then head, then shoulders, then feet. A turn in one piece looks like a robot.
- Floating is about soles, not the lowest point. In a deep crouch only an edge of the shoe touches: hips near 9.7, `plant: 1`, and a foot leaves only when the other has landed.
- Kneeling: hips at 8, back foot at height 2, thigh upright, shin flat.
- Never set `f.g.position` by hand, it stays shifted in every later shot. Give the pose its `y`.

## Falling and lying
- A thrown body uses `flight`: one path with four to six poses keyed inside it (plant, drive, open, hang, fold, land, absorb). The take-off is never slower than the run-up.
- It flies in the direction of the blow and keeps facing one way. Cut to a view down the line, so the wall is seen coming.
- Hitting a wall: flat on it, limbs arrive late, the head whips, peel off, fall, lie still for most of a second, then lift only the head. Blocks sink in where the body hit and stay sunk in later shots.
- To land flat use `flip` with a lower `y`, not a bent waist. Press chest and chin .02 to .05 into the ground. A bright strip between a body and its shadow means it floats.
- Hanging from an edge: fix one hand on the stone and place the body from that hand.
- Damage is sunken half blocks, never drawn crack lines. Wounds stay small.
- Falling into water needs a splash in a shot of its own near the surface.

## Hands, held things, letting go
- The handle runs through the end of the arm and crosses the forearm at 70 to 110 degrees. In line with the arm it looks like a stick on a stump. No fingers.
- A blade that points straight away from the lens hides behind the arm and seems to vanish. In a held pose show its flat side across the picture. An axe has its blade on the other side: look at every weapon once.
- A flower comes out of the end of the hand and leans up. A flat thing lies against one face of the hand.
- Something that changes hands follows one hand, passes while the two meet, then follows the other. Halfway between them it floats.
- Letting go: take the exact place, turn and speed it had in the hand one frame before, and let the tumble grow from zero.
- A thing that falls needs a place it was in and a reason to leave it.
- An arm must be able to reach. A hand target inside the body, or a path across the head, makes the hand flick. An elbow must never point along the arm itself; `pole: [direction, weight]` leads it.
- Flint and steel are two pieces, one in each hand: `item('item/flint_and_steel', .54, 0)` is the steel, `1` the flint. The steel strikes down over the flint; the first stroke only sparks, the second lights. Film it from the front. What is dropped lands flat, hops once and stays in view (`stories/way-out.js`).

## Drawing a sword
- Unused, it lies flat on the back with the hilt over the right shoulder (`stow: 1`). A gap of two pixels already looks like floating.
- Show the draw before a fight: `pulls` in `engine/draw.js`, 2.7 seconds. The elbow rises in front, the hand passes the ear and closes on the handle, a short stop, a pull along the blade, and only then does it swing over the shoulder.
- Nobody walks or runs far with the sword out. Afterwards it goes back the same way.
- At rest in the hand it hangs low at the side, point forward, the same in every shot. Raised, it stays in front of the body with both eyes free, never upright beside the head.
- When winding up, the blade lies in front of the body and the free arm goes back out of its way.
- `draws` in the same file follows a motion capture recording (mocap.cs.cmu.edu, NSF EIA-0196217).

## Staging a fight
- One idea a shot, two to six seconds; cut when the idea changes. Both fighters are in the picture, and the camera stays on one side: whoever is left stays left.
- Close range: heads a quarter to a third of the picture height, a blow every .3 to .45 s. `round()` looks over one shoulder at the other face, `close()` is the face; always give `at`, or the camera whirls when they turn.
- Vary the kind of view with every phrase: over the shoulder, side track, low lens on the ground, face, one wide view of the place.
- Something large and close at the edge of the frame gives depth: a shoulder, feet, a pillar.
- Blows alternate sides and attackers. Whoever is hit gives ground by .6 to .8 blocks. Fighters change places inside a shot, where everybody sees it.
- Every blow touches or is clearly dodged, and changes something. An attack is aimed at somebody.
- Same attack twice: first it wins, then she turns it away. That shows skill without words.
- Wrestling and swinging somebody round do not read with block bodies. Use a power, a throw or a kick, on the camera's side.
- When one is down, the other moves in at once, or show what stops them.
- Put a warm light on one side and a cold one on the other, low ambient, thick coloured haze behind. A lamp close to the path of a blade makes a glaring burst.
- To look at the speed, compare pictures at 24 a second: long stretches without change look frozen. Fill the frame with the fighters; empty grass looks slow.

## One against many
The example is `stories/wall-walk.js`: three enemies on a castle wall, one after another, in two shots.
- They come one at a time. The next one enters at the edge of the picture, weapon already raised, while the last one is still falling. Nobody stands waiting in view.
- A different answer for each: turn the blade aside and cut in passing, duck and cut upwards, kick and go over his back. The same blow twice looks like a machine.
- Every beaten enemy is the way to the next one. The hero uses him, climbs over him or steps past him, and never goes back.
- The blow takes .1 to .3 s. Then the hero holds the end pose for .3 to .5 s while the enemy folds, flies or falls. That hold gives the weight, without slow motion or a flash.
- One line, one side: the hero always goes the same way through the picture and the camera glides along, wider for a throw, closer for a hold. One big jump per fight, seen from far away, with a low, close landing. The fallen stay where they fell.
- A low sun behind the fighters makes dark shapes on a bright sky, readable even when small.
- **Legs.** A standing fighter has nearly straight legs. Hips keyed too low fold both knees and tip the boots on edge. Put the hips as high as the feet allow (`sqrt(11.88² - z²)`, z = how far the foot is in front of or behind the hip), keep the feet close (z about ±1.8) and set `firm: 1`; `tallLegs()` in the example does it for a whole track. Knees bend only to take a blow, duck, land or kick.
- Any way longer than one step between two enemies is a real walk or run inside the track, with the arms blended on top. Sliding from pose to pose drags the feet behind.
- A blow from above must come from above: the body leans into it and takes the blade down, so aim the blade higher (`b: [-.1, .86, .5]`) with little lean (`t: .2`).
- The blow lands before the hero covers the enemy, or nobody sees it. After a parry the enemy's blade goes low and outwards, on his own side.
- A sword that changes sides needs a pose in between: first the blade comes up, then the hand crosses, and the free arm hangs low until it has passed.
- One blow is one swing. The blade turned about 800 degrees in one second here and looked mad; a clean cut with its way back into the guard stays under about 400. `node make.mjs spins <story>` measures it; `WHO=her TRACE=1` also prints the direction of the blade, the gap between blade and enemy, and the gap between kicking foot and enemy, 30 times a second.
- The wrist only bends so far, so the engine never lets the blade lie in line with the forearm. A cut that sweeps the blade through that line makes it jump to the other side. The arm leads and the blade follows, always on the same side of the forearm: across, the hand goes from one side to the other and the blade still points back to where it came from; upwards, the blade stays above the forearm all the way.
- The automatic aim (`aim`) and the collision step push the blade away from the body and then let go: another flip. For a cut that lands, set `aim: 0` on the hit, take both fighters out of the collision step around it (`solid.free`), and place them so that the blade really skims the body (a gap under .1 blocks in the trace).
- A kick that stops short is worse than none. The gap between foot and belly at the hit must be under .1 blocks. Knee up first, then the leg goes out, held for .08 s; the enemy stands upright with his feet under him until it lands, and only then folds and flies back.
- Block legs have no feet, so a kick is one straight bar from hip to sole. Bend the knee only for the windup; from the moment the leg goes out until it comes back it stays straight. Set the foot target farther away than the leg can reach and it stretches by itself. The trace prints the bend of the knee: under 10 degrees at the hit.
- A jump onto an enemy must land on him. Knees up over his head, legs out, both feet side by side on his back, and he goes down under the weight at that very moment while the jumper rides him to the floor, knees folding; hold it for a moment, then leave. Falling only after the jumper has gone looks like a miss. Key the height of the feet to the top of his back, bent and flat (foot gap in the trace under .05), and take both out of the collision step (`gone`), or it pushes the jumper off to the side. Keep the dust thin, or it hides the landing.
- A battle stance is not standing with a sword. One foot far in front with the knee bent, the back leg long and straight, body leaning in and turned a little, point of the blade at the enemy, free arm back for balance. The last picture too: blade across the front with its flat side to the lens, face free.
- The collision step knows two fighters at a time. For three, say with `gone` who takes part when, and clear `gone` after `spots()`.
- `Land` needs `W.land.meadow()` once, also when no meadow is wanted.

**Moves worth using.** Films often show these in slow motion. Play them at normal speed: the move itself .1 to .3 s, then a held pose of .25 to .4 s.
- A long leap seen small from far away, sword overhead; the camera is already close and low when it lands with the blow.
- A lunge straight through: back leg stretched, body low, the arm one line with the blade; the enemy hangs on it for a moment.
- Lift the beaten enemy overhead with the same turn, and throw him down behind onto the next one.
- A low dash off a step, body almost flat, ending in the stab.
- A forward roll through the air over the last enemy's head; land with the back to him and stab backwards without looking.
- Walk on without turning round; he only falls when the hero is already a few steps away.

## A blow into the ground
The example is `stories/ground-slam.js`, the pieces are in `engine/slam.js` (`spike`, `rise`, `bigCrack`, and `CRACKS` for the texture list).
- **The charge.** Both hands, blade straight up over the head, flat side to the camera (`broad: 1`), held while the blade glows. Sparks stay thin enough to see the blade. Then one smash of about .1 s, from the shoulders down into a kneel.
- **It has to reach the ground.** The collision step pushes a sword off its owner's own knees and head and can hold it up in the air. `solid: { free, off }` lets it follow its keys during the smash; check those moments with `touch`. The blade slants into the floor with only its point sunk. Straight down, it vanishes.
- **The floor.** One big crack from a single block breaking picture, plus bits of the same block that hop up low. Not many small cracks, no glowing lines, no floating slabs. Stop at the seventh of the ten steps: the last ones are so full that they look like a patch.
- **The hit itself** needs a small burst where the blade goes in, or the crack seems to start by itself: a ring of floor bits popping up round it, low enough to leave the face free. `bigCrack` does it at `from`.
- **Spikes stand in the ground.** They taper to a point, go four blocks down and lean only a little. A thick block tilted on its corner looks as if it floats. Smoke in front cuts them into odd shapes, so it rises beside them.
- **Nothing may look placed for the hero.** A flat pillar right under the feet looks like a platform. Scatter the row, give every spike its own lean, and let the hero catch the broken edge of a crooked one with one foot, give in for .07 s, and kick off.
- **From the knee into a jump.** Both feet stay on one spot in the world until they leave the ground, in one push. An extra crouch with other feet in between makes the back leg jolt. Compare the places of the feet as numbers, not only by eye.
- **An action has a cost.** Somebody who was frantic a moment ago blocks only at the last instant and is thrown onto a knee. The enemy uses that time for the long charge, so the fight keeps its length.
- An enemy who teleports is gone for the hero too: quick looks left, right, behind, then up. The eyes do not follow somebody they cannot see (the engine does this for everybody in `blink`).

## Contact
- `solid: {}` in a `Bout` keeps blades out of bodies, blades, arms and the floor. `touch` lists what is left, with depth and time. What no engine solves is a pose: pull the blade in where a person would.
- `keep` on a hit holds blade on blade for that long. An X between the faces, seen from the side, reads best. `lean: 1 | -1` picks the side it leans to.
- Two bodies in a lock need about 1.7 blocks, or the blades flick from side to side.
- `cutR` meets a guard badly; use `up` or `chop` against `block`, `cutL` against `blockR`.
- Weight comes from bodies: the chest follows the hips, the arm comes late, arm and blade go on past the hit while the hips stop. Key those moments too, not only the start and the hit.
- Two people who turn round each other move on a true circle: work out both places from one angle. Straight lines between keys press the bodies together.
- One soft push of the camera a blow. A few small embers sell steel better than flashes and rings.
- A kill has weight: the enemy folds over the blade, staggers, sways, drops to the knees, falls, and only then dissolves.

## Powers and teleports
- Cause, warning, answer: a raised hand, a glow that gathers for half a second, then the attack, then what is done against it.
- Every projectile gets another answer: dodge, jump over, cut in two, strike back.
- A teleport gathers motes where somebody will appear, and both ends are in the same shot. Eyes must not follow somebody who is invisible.
- Hovering is one pose at one height. Only arms and chest move.
- A fireball has a dark ember in the middle, fire wrapped round it and a long tail. It lights the thrower.

## Bosses and fast enemies
- A boss does not walk like others: `loom`, about .8 s a step, the body slows as the weight lands, head level, eyes on the prey, weapon low and still. If the way is too long, cut some of it out, never speed up.
- Let it walk up in one long shot, seen from low behind whoever lies on the ground.
- A villain wins by being faster or cleverer, not by standing over somebody with a raised sword.
- Fast enemies stand dead still, then sprint, body thrown forward, and strike the spot where the hero stood. Never let one stroll.
- An arena holds wreckage that belongs to the story, with the middle left free for the cameras.

## Hugs, carrying, children
- A hug is acted: see each other, open the arms, run, contact, close the arms, heads settle, then breathe and rock together. One clock for both bodies.
- The near arm goes round the waist, not across the face. The child's face stays towards the camera. Eyes stay on the other person until the end; when `look` fades out they wander to the lens.
- Carrying: across both arms, head in the crook of one, knees over the other, slow long steps, filmed from the side of the feet.
- A child hugging its knees: feet far out, hands in front of the shins.
- Children tiptoe, skip, climb on stools. Head about 1.4, short body.

## Eyes and faces
- Eyes follow the moving head of the other person, never a fixed point. Set `look` in every shot. Upward or far sideways the pupil must travel further to be seen.
- The feeling fits the next action: whoever is about to draw looks wary, then fierce, not sad. Searching for an enemy is fierce, not worried. `dread` darkens the face and is for fright only.
- `worry`: inner brows up, eyes open, small mouth turned down.
- The whole eye is visible: hair beside it stays flat, brows sit close to the face. Look from below too.
- A skin may have a second eye painted on its outer layer; it shows as a black square. `face0.hair` turns those pixels into hair.
- To copy a face from a picture, zoom in and measure at the same head size and angle, side by side. Trace odd shapes point by point.
- Draw a new look rather than reuse one that nearly fits, and check it in close-up.
- Both pupils always move together, and in a close-up the head points where the eyes look. Eyes that slide to the side look cross-eyed.

## Hair and capes
- `neat` hair casts no shadow, or a fringe leaves a ragged one on the forehead. Colours follow strands; single bright pixels look like holes.
- Blonde to blue goes muddy halfway; blonde to rose to lilac does not. In violet light keep blonde yellow.
- A cape lifts in the wind but bends to a limit, and lies closer when somebody leans forward. A sword lies on top of the hair.

## Light, floors, rain
- Pale lamps (`#fff0e2`) and pale firelight keep clothes their colour. If skin turns orange, make the lamp paler, not weaker.
- `rim` and `ri` are the coloured edge light behind the actors, `rs` its side, `sat` the saturation (about 1.2 at night).
- Only the first lamp of a shot throws shadows. Keep it the same one through the shot.
- Lightning never turns the picture white while somebody moves: .35 to .4 near the lens.
- Floors are matte stone: `wet` about .1. If a reflection is the story, use one real puddle: `pool: [x, z, radius]`.
- Clouds in a red sky look like red blocks. Keep them few. By day haze is light and bluish; brown haze looks dirty.
- Keep glowing things low, .06 to .3 indoors and up to .7 in the rain. Bloom turns red to white.
- White eyes that matter later must not appear by accident in bright light.
- Potted plants are shaded like the rest of the room, torches sit exactly on their wall (`torch.wall`).

## Water, fire, dust
- Splash: a crown of torn fingers, a column from the middle, drops falling back, mist, foam, ring waves. Drops are thin streaks; round ones look like soap bubbles.
- Water seen from straight above hardly mirrors; strong firelight on it looks like gravel.
- Fire is volume: yellow-white heart, orange lobes, red rims, dark smoke. Never a flat flash.
- Embers are streaks that slow down, fall and cool from yellow to red.
- Dust near the ground needs `spray.U.wy.value` at the floor plus .07, or it ends in a hard line.

## Collapses
- Cause, warning, fall, somebody in danger: stones sink half a block, then a wide view of the whole.
- It needs size. Slabs as wide as the road stay whole, bend down like a drawbridge, tear off, turn slowly and break late. A cloud of equal cubes looks like gravel.
- Thin dust. Thick dust hides the big shapes, and those make it heavy.
- Stones that sink before a break go down slowly and never spring back.
- Show it from several places: over a shoulder, from below, a wide side view.
- Plants and other blocks that are not full cubes need the game's own shape.

## Music
- Choose a fight song by its hole: a second of silence, then the drop. Put the silence on the worst moment and the drop on the answer. `loud.mjs` finds it, `beat.mjs` gives the exact hit.
- Let the quiet beginning run without a cut into the first strong beat. Start the song earlier rather than jump inside it.
- End on the song's own last bars, joined on a bar line (`join`). `close` lets it sink away.
- To judge music, render one unbroken range.
- Footsteps follow the floor under the foot, one sound a step. A quiet moment needs no extra sounds.

## Finding faults
- Look at small things in full size: hands, feet, bent knees, eyes, the back of the head.
- When a check says clean and the picture does not, ask what the check leaves out. When a check lists something, it is a fault until close pictures at 10 a second prove otherwise.
- `TRACE="steve hand"` with `shakes`, and `LOG=1` with `touch`, print the numbers. `WHO=<name>` with `feet` and `floats` picks the character. `FLOOR=<height>` is the floor for `touch`.
- Trembling comes from a leg that cannot reach, a weapon sliding in the fist, an arm changing sides round the head, or idle motion faster than breathing.
- A pose that changes in one frame, or `abs(sin())` in a swing, makes a twitch.
- When several quick real moves are reported as trembling, print the angles before changing anything.
- A complaint about one shot is about that shot. Ask which one before rebuilding everything, and leave approved framing alone.
- When a song or pose is turned down, offer two or three to choose from.

## Blender
- It shows what is in the animation. Fix clipping and pops first.
- Compare test pictures of every shot with the normal version: brightness of faces, dust close to the lens, black pictures, missing effects.
- Faces that touch exactly vanish or flicker; lift one a hair.
- Do not measure the speed while something else uses the computer.
- What should light its surroundings needs a real lamp (`S.pts`): glowing faces shine, but Cycles does not aim at them (`emission_sampling = 'NONE'`). With that list switched on every picture took twice as long and looked the same.
- Large see-through dust sheets close to the lens are the slowest thing to draw, two to four times a normal picture. Test one such picture before you promise a time.
- Do not brighten every blade the same way: dark metal turns grey.
