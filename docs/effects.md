# Fights, explosions and collapses

[Back to the README](../README.md)

These need [full mode](options.md#4-full-or-lite). Each one comes from a small example story you can change.

## One against many, and a blow that breaks the ground

| [Three on the Wall](../skills/block-game-animation-skill/stories/wall-walk.js) | [The Ground Slam](../skills/block-game-animation-skill/stories/ground-slam.js) |
|:---:|:---:|
| <a href="media/wall-walk.mp4"><img src="media/wall-walk.gif" alt="A fighter meets three armoured skeletons one after another on a castle wall and ends in a battle stance" width="240"></a> | <a href="media/ground-slam.mp4"><img src="media/ground-slam.gif" alt="An armoured enemy drives a sword into the ground, obsidian spikes shoot up, and the fighter leaps off one of them and strikes" width="240"></a> |
| Three enemies, one long movement, 10 s | Charge, crack, spikes, answer, 4 s |

- **Several enemies** come one after another. Every answer carries the fighter on to the next one, with real contact, planted feet and few cuts.
- **A blow into the ground** opens one big crack and drives up crooked spikes of obsidian and crying obsidian.

Full mode only. Both are small examples you can change.

## Explosions that blow buildings apart

<a href="media/house-falls.mp4"><img src="media/house-falls.gif" alt="A creeper walks up to a wooden house and blows its front away, then two charges bring down a stone tower that leaves a jagged ruin" width="480"></a>

Ask for TNT or a creeper next to a building. Blocks fly, the ground gets a crater, and what lost its support comes down.

- **The blast** gets weaker with distance and with every block in its way. Stone holds out longer than wood, glass shatters.
- **The building** stands on its own blocks. Where too little is left to carry the weight, the next part breaks and falls.
- **The pieces** are solid. They hit each other, pile up and stay there. Every heavy blow throws up dust, and broken wood can go on burning.
- **Without a blast** it works too: say which wall gives way.

Full mode only. People and mobs are not thrown by the blast yet, and small splinters are only for show. A big building takes some seconds to work out before the first picture. This video comes from a small example story you can change: [house-falls.js](../skills/block-game-animation-skill/stories/house-falls.js).

> [!WARNING]
> **Explosions on a computer with 8 GB of RAM are untested.** Close other programs, start with a small house and use `--jobs 1`. 16 GB of RAM should be enough: our example took 2.5 GB of RAM for a clip and 2.7 GB for the checks. Finishing in Blender needs much more, about 7 GB of RAM for our largest film, so leave it out on 8 GB.

## A hole in the wall, and sunlight behind it

<a href="media/way-out.mp4"><img src="media/way-out.gif" alt="A traveller lights TNT in a dark stone room, takes cover, and sunlight falls in through the hole" width="240"></a>

One block of TNT opens a hole and the rest of the wall stays up. Light then falls in as a beam with dust in it, and only where the hole lets it through. This video comes from a small example story you can change: [way-out.js](../skills/block-game-animation-skill/stories/way-out.js). Full mode only.

<img src="media/sunbeam.jpg" alt="A traveller steps into a beam of sunlight with a hand up against it, drawn by the normal renderer and by Blender" width="480">

*The same moment. Left: the normal renderer. Right: Blender.*

## Bridges that collapse with real weight

<a href="media/bridge-falls.mp4"><img src="media/bridge-falls.gif" alt="A burning stone bridge breaks over the sea and sinks, then another crashes onto a meadow, digs holes and stays lying in a heap" width="480"></a>

Ask for a bridge collapse and say where it breaks. The road cracks, bends down, tears off in heavy slabs and falls.

- **Over water** the stones throw up high splashes and sink.
- **Over land** every stone is solid and has weight. The stones hit each other, slide, pile up and stay there. They hardly bounce: they dig holes in the ground and throw up earth.
- Fires on the bridge fall with it, and dust and embers trail behind.

A small physics engine works out the fall once, before the first picture is drawn, so the film comes out the same every time. This video comes from a small example story you can change: [bridge-falls.js](../skills/block-game-animation-skill/stories/bridge-falls.js). Full mode only.
