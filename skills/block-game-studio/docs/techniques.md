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
- Do not brighten every blade the same way: dark metal turns grey.
