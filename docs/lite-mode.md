# Lite mode

[Back to the README](../README.md)

**Lite mode saves tokens: about 60 to 70% of what the same film costs in full mode.** Tokens are what your agent reads and writes, so a film uses up less of your plan or budget. In our tests a 45 to 50 second film took 153,000 to 248,000 tokens instead of 482,000 to 635,000 ([all numbers](#what-lite-mode-saves)).

It does not save render time: your computer draws the film the same way. What you give up is finer acting, richer scenes and polished fights ([limits](../README.md#limits)).

Say "use lite mode" when you ask for a film. These three were made that way:

| [The Chicken Who Wanted the Moon](../skills/block-game-animation-skill/stories/moon-chicken.js) | [The Cat Who Waited](../skills/block-game-animation-skill/stories/the-cat-who-waited.js) | [The Knight on the Hill](../skills/block-game-animation-skill/stories/the-knight-on-the-hill.js) |
|:---:|:---:|:---:|
| <a href="media/lite-chicken.mp4"><img src="media/lite-chicken.gif" alt="A small hen looks up at a big moon and finds it again in a lake" width="200"></a> | <a href="media/lite-cat.mp4"><img src="media/lite-cat.gif" alt="A cat waits under a tree through the seasons until its girl comes back" width="200"></a> | <a href="media/lite-knight.mp4"><img src="media/lite-knight.gif" alt="A girl fights a dark knight beside a lantern at night" width="200"></a> |
| Quiet and funny, 29 s | Four seasons, 45 s | With a sword fight, 51 s |

## The same film in both modes

<img src="media/lite-compared.jpg" alt="Five moments of The Knight on the Hill, full mode in the top row and lite mode below" width="820">

*"The Knight on the Hill", written twice from the same brief. Top: full. Bottom: lite.*

## What lite mode saves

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

## Why it is cheaper

- **One short guide.** [`LITE.md`](../skills/block-game-animation-skill/LITE.md) is 8 KB and enough for a normal story.
- **A story is a list.** Ground, walking, footsteps, camera moves, light and music are done by the [kit](../skills/block-game-animation-skill/engine/kit.js). A story says only who does what:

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

## Limits of lite mode

- **Ready-made sword fights are not perfect.** A sword can still flick or swing oddly, brush a body or tremble for a moment. The check lists where. A fight that has to look great needs hands-on fixing, spot by spot, or full mode.
- Fights are one against one, from nine moves: charge, strike, duck, push, throw, rise, and the endings helmet, beat and finish.
- No storms, magic, explosions, collapses or big battles. Those need full mode.
