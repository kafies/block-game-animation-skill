# Storage, RAM and graphics card

[Back to the README](../README.md)

**Needs:** Node 20 or newer, Chrome or Edge, and a graphics card. Made and tested on Windows 11; macOS and Linux paths are included but untested.

<a id="disk-space"></a>

## Storage: space on your drive

| What | Storage it takes |
|---|---|
| The skill itself | about 1 MB (the whole repository with its pictures and clips: about 230 MB) |
| After `npm install` | about 145 MB more |
| A finished film, 1080x1920 at 60 fps | about 30 to 60 MB a minute |
| Blender finish (experimental) | **200 to 350 MB for every shot**, plus about 0.9 GB of pictures for every minute of film |

Only Blender needs a lot of storage: about 2 GB for the 8 shots of First Light, and about 16 GB for a film of nearly 3 minutes with 40 shots. These files stay in `out/<story>/cycles/` so a stopped render can go on. When your film is finished you can delete that folder.

<a id="memory"></a>

## RAM and graphics card: used only while it runs

Measured on a laptop with 32 GB of RAM and an RTX 4060 graphics card, which has 8 GB of its own memory:

| What runs | RAM | Graphics card memory |
|---|---|---|
| Checking a story | 3 to 4 GB in 3 hidden browsers, also for a long fight film | about 0.7 GB. Without a card it is far too slow: a check of one minute was not done after 20 |
| Rendering a film | 2 to 3 GB for each hidden browser, up to 3 at once: 6.5 to 8.5 GB in all | about 1 GB for each hidden browser |
| Blender finish (experimental) | about 3 GB for First Light, 4 to 7 GB for our largest film | 2 to 3 GB |
| Blender file (experimental) | making it: up to 4.5 GB. Rendering a three-minute film from it: about 8 GB | 2.5 GB while rendering |

The skill looks at your free RAM when it starts and runs fewer things at once if there is little, which takes longer. `--jobs 1` makes a render use a single browser. A computer with 16 GB of RAM is a good start; 8 GB of RAM is untested. Close games and other heavy programs while a film renders.
