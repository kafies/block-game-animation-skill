// Reads files straight out of the user's own installed Minecraft client jar. Nothing from the game is stored in this repo.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import zlib from 'node:zlib'; import { decode, encode } from '../textures/png.mjs';
const HOME = os.homedir(), DATA = process.env.APPDATA || (process.platform === 'darwin' ? HOME + '/Library/Application Support' : HOME);
/** File name -> [26, 3, 0] or [1, 21, 11]; null for snapshots, mod loaders and other files. */
const ver = f => { const m = path.basename(f).match(/^(?:minecraft-)?(\d+)\.(\d+)(?:\.(\d+))?(?:-client)?\.jar$/); return m && [+m[1], +m[2], +m[3] || 0]; };
const newer = (a, b) => { const x = ver(a), y = ver(b); return y[0] - x[0] || y[1] - x[1] || y[2] - x[2]; };
export const VERSIONS = 'Minecraft Java 1.8 or newer';
const has = (f, names) => { try { return names.every(gameTextures(openJar(f))); } catch { return false; } };
/** Does this jar have every picture the engine asks for (1.20 and newer)? If not, see nearest(). */
export const complete = f => has(f, KEY);
const readable = f => has(f, ['block/dirt', 'entity/creeper/creeper']);
export function findJar() {
  const own = process.env.MC_JAR; if (own) { if (!fs.existsSync(own) || !fs.statSync(own).isFile()) throw Error('MC_JAR names a file that is not there: ' + own); if (!readable(own)) throw Error(`MC_JAR is not the client .jar of ${VERSIONS}: ${own}`); return own; } const out = [];
  for (const d of [path.join(DATA, process.platform === 'darwin' ? 'minecraft' : '.minecraft', 'versions'), path.join(HOME, '.minecraft/versions'), path.join(DATA, 'PrismLauncher/libraries/com/mojang/minecraft'), path.join(HOME, '.local/share/PrismLauncher/libraries/com/mojang/minecraft')])
    if (fs.existsSync(d)) for (const v of fs.readdirSync(d)) { const p = path.join(d, v); if (fs.statSync(p).isDirectory()) for (const f of fs.readdirSync(p)) if (ver(f)) out.push(path.join(p, f)); }
  const ok = out.filter(f => { const v = ver(f); return v[0] > 1 || v[1] >= 8; }).sort(newer), best = ok.find(complete) || ok.find(readable); // the newest one with every picture, or else the newest
  if (!best) throw Error(`${VERSIONS} not found. Launch it once in the Minecraft launcher, set MC_JAR to its client .jar, or choose the generated textures: node make.mjs setup --textures generated`);
  return best;
}
export function openJar(file) {
  const b = fs.readFileSync(file); let e = b.length - 22; while (b.readUInt32LE(e) !== 0x06054b50) e--; let p = b.readUInt32LE(e + 16); const n = b.readUInt16LE(e + 10), idx = new Map();
  for (let i = 0; i < n; i++) { const l = b.readUInt16LE(p + 28); idx.set(b.toString('utf8', p + 46, p + 46 + l), [b.readUInt16LE(p + 10), b.readUInt32LE(p + 20), b.readUInt32LE(p + 42)]); p += 46 + l + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32); }
  return name => { const q = idx.get(name); if (!q) return null; const s = q[2] + 30 + b.readUInt16LE(q[2] + 26) + b.readUInt16LE(q[2] + 28), d = b.subarray(s, s + q[1]); return q[0] ? zlib.inflateRawSync(d) : d; };
}

// ---------- the same pictures under every version's names ----------
const KEY = ['block/short_grass', 'block/dirt_path_top', 'block/deepslate_tiles', 'block/cherry_leaves', 'entity/player/wide/steve', 'entity/chicken/temperate_chicken', 'entity/cat/red', 'entity/bed/red', 'environment/celestial/moon/full_moon'];
/** Names before 1.13 (folders blocks/ and items/), and a few that lasted longer. */
const BLOCKS = { short_grass: 'grass tallgrass', dirt_path_top: 'grass_path_top', dirt_path_side: 'grass_path_side', grass_block_top: 'grass_top', grass_block_side: 'grass_side', grass_block_side_overlay: 'grass_side_overlay', grass_block_snow: 'grass_side_snowed', stone_bricks: 'stonebrick', mossy_stone_bricks: 'stonebrick_mossy', cracked_stone_bricks: 'stonebrick_cracked', chiseled_stone_bricks: 'stonebrick_carved', mossy_cobblestone: 'cobblestone_mossy', bricks: 'brick', nether_bricks: 'nether_brick', redstone_lamp: 'redstone_lamp_off', torch: 'torch_on', poppy: 'flower_rose', dandelion: 'flower_dandelion', oxeye_daisy: 'flower_oxeye_daisy', blue_orchid: 'flower_blue_orchid', allium: 'flower_allium', farmland: 'farmland_dry', farmland_moist: 'farmland_wet', furnace_front: 'furnace_front_off', fire_0: 'fire_layer_0', fire_1: 'fire_layer_1', cobweb: 'web', dead_bush: 'deadbush', note_block: 'noteblock', packed_ice: 'ice_packed', terracotta: 'hardened_clay' };
const ITEMS = { cod: 'fish_cod_raw', bow: 'bow_standby', chicken: 'chicken_raw', beef: 'beef_raw', porkchop: 'porkchop_raw', book: 'book_normal', redstone: 'redstone_dust', bucket: 'bucket_empty', water_bucket: 'bucket_water', lava_bucket: 'bucket_lava', fishing_rod: 'fishing_rod_uncast', glass_bottle: 'potion_bottle_empty', oak_door: 'door_wood', nether_brick: 'netherbrick' };
const own = (o, k) => Object.hasOwn(o, k) ? o[k] : undefined;
const wood = w => w === 'dark_oak' ? 'big_oak' : w, dye = c => c === 'light_gray' ? 'silver' : c;
function oldNames(n) {
  const [, dir, k] = n.match(/^(block|item)\/(.*)$/) || []; if (!dir) return []; let m; const out = own(dir === 'block' ? BLOCKS : ITEMS, k)?.split(' ') || [];
  if (m = k.match(/^(\w+)_(planks|leaves|log|log_top)$/)) out.push(m[2] === 'log_top' ? `log_${wood(m[1])}_top` : `${m[2]}_${wood(m[1])}`);
  if (m = k.match(/^(\w+)_sapling$/)) out.push('sapling_' + (m[1] === 'dark_oak' ? 'roofed_oak' : m[1]));
  if (m = k.match(/^(\w+)_door_(top|bottom)$/)) out.push(`door_${m[1] === 'oak' ? 'wood' : m[1]}_${m[2] === 'top' ? 'upper' : 'lower'}`);
  if (m = k.match(/^(\w+)_(wool|concrete|terracotta|stained_glass|tulip)$/)) out.push({ wool: 'wool_colored_', concrete: 'concrete_', terracotta: 'hardened_clay_stained_', stained_glass: 'glass_', tulip: 'flower_tulip_' }[m[2]] + dye(m[1]));
  if (m = k.match(/^(golden|wooden)_(\w+)$/)) out.push(m[1].slice(0, 4) + '_' + m[2]); if (m = k.match(/^music_disc_(\w+)$/)) out.push('record_' + m[1]); // golden -> gold, wooden -> wood
  return [...out.map(x => `${dir}/${x}`), ...[k, ...out].map(x => `${dir}s/${x}`)];
}
/** What an older game does not have yet: the closest thing it does have, or an empty picture for small extras such as a flower. */
const NEAREST = { 'block/deepslate': 'block/cobblestone', 'block/deepslate_tiles': 'block/stone_bricks', 'block/deepslate_bricks': 'block/stone_bricks', 'block/cracked_deepslate_bricks': 'block/cracked_stone_bricks', 'block/cracked_deepslate_tiles': 'block/cracked_stone_bricks', 'block/cobbled_deepslate': 'block/cobblestone', 'block/polished_deepslate': 'block/stone', 'block/blackstone': 'block/coal_block', 'block/calcite': 'block/quartz_block_side', 'block/copper_block': 'block/orange_terracotta', 'block/lantern': 'block/glowstone', 'block/soul_lantern': 'block/glowstone', 'block/soul_torch': 'block/torch', 'block/soul_fire_0': 'block/fire_0', 'block/soul_soil': 'block/soul_sand', 'block/dirt_path_top': 'block/coarse_dirt', 'block/dirt_path_side': 'block/dirt', 'item/crossbow': 'item/bow', 'item/trident': 'item/iron_sword', 'item/mace': 'item/iron_axe', 'entity/equipment/humanoid/netherite': 'models/armor/diamond_layer_1', 'entity/equipment/humanoid_leggings/netherite': 'models/armor/diamond_layer_2', 'entity/illager/vindicator': 'entity/villager/villager' };
const EXTRA = /^block\/(cornflower|lily_of_the_valley|wither_rose|torchflower|pink_petals|wildflowers|leaf_litter|firefly_bush|bush|sweet_berry_bush.*|.*_roots|.*_sprouts|.*azalea.*)$|^item\/(lantern|soul_lantern|bell|campfire|spyglass|goat_horn|amethyst_shard|honey_bottle|sweet_berries|glow_berries|music_disc_\w+)$|^entity\/iron_golem\/iron_golem_crackiness_/;
/** What stands in for a name on an older game: another name, '' for left out, undefined if we do not know it. */
function standIn(n) {
  let m; if (own(NEAREST, n)) return NEAREST[n]; if (EXTRA.test(n)) return '';
  if (m = n.match(/^item\/netherite_(\w+)$/)) return 'item/diamond_' + m[1];
  if (m = n.match(/^block\/(\w+)_concrete$/)) return `block/${m[1]}_wool`;
  if (n === 'block/cherry_leaves') return 'block/oak_leaves';
  if (m = n.match(/^block\/(?:cherry|mangrove|crimson|warped|pale_oak|bamboo)_(planks|log|log_top|door_top|door_bottom|leaves|sapling)$/)) return 'block/spruce_' + m[1];
  if (m = n.match(/^entity\/player\/wide\/(\w+)$/)) return 'entity/player/wide/' + (/^(ari|makena|noor|zuri)$/.test(m[1]) ? 'alex' : 'steve'); // the other seven people came with 1.19.3
}
function nearest(n, find) {
  const to = standIn(n); if (to === undefined) return null; if (!to) return encode(/crackiness/.test(n) ? blank(128, 128) : blank(16, 16));
  const b = find(to); if (!b || n !== 'block/cherry_leaves') return b;
  const p = decode(b); for (let i = 0; i < p.data.length; i += 4) for (const [k, c] of [255, 190, 222].entries()) p.data[i + k] = Math.min(255, p.data[i + k] * 1.6) * c / 255; return encode(p); // leaves are grey in the game's files
}
/** Pieces of the big sheets that were cut up later: the note among the particles, hearts, food and the bars among the icons. */
const PIECES = { 'particle/note': ['particle/particles', 0, 32, 8, 8, 128], 'gui/sprites/hud/heart/container': ['gui/icons', 16, 0, 9, 9, 256], 'gui/sprites/hud/heart/full': ['gui/icons', 52, 0, 9, 9, 256], 'gui/sprites/hud/heart/half': ['gui/icons', 61, 0, 9, 9, 256], 'gui/sprites/hud/crosshair': ['gui/icons', 0, 0, 15, 15, 256],
  'gui/sprites/hud/heart/container_blinking': ['gui/icons', 25, 0, 9, 9, 256], 'gui/sprites/hud/heart/full_blinking': ['gui/icons', 70, 0, 9, 9, 256], 'gui/sprites/hud/heart/half_blinking': ['gui/icons', 79, 0, 9, 9, 256], 'gui/sprites/hud/food_empty': ['gui/icons', 16, 27, 9, 9, 256], 'gui/sprites/hud/food_full': ['gui/icons', 52, 27, 9, 9, 256], 'gui/sprites/hud/food_half': ['gui/icons', 61, 27, 9, 9, 256],
  'gui/sprites/hud/experience_bar_background': ['gui/icons', 0, 64, 182, 5, 256], 'gui/sprites/hud/experience_bar_progress': ['gui/icons', 0, 69, 182, 5, 256], 'gui/sprites/hud/hotbar': ['gui/widgets', 0, 0, 182, 22, 256], 'gui/sprites/hud/hotbar_selection': ['gui/widgets', 0, 22, 24, 23, 256] };
/** Copies a w x h piece of one picture into another; to(x, y) says where each pixel goes. */
const put = (from, sx, sy, w, h, into, dx, dy, to = (x, y) => [x, y]) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [a, b] = to(x, y), i = ((sy + y) * from.width + sx + x) * 4; into.data.set(from.data.subarray(i, i + 4), ((dy + b) * into.width + dx + a) * 4); } };
const blank = (width, height) => ({ width, height, data: new Uint8Array(width * height * 4) });
const turned = (p, w, h, to) => { const out = blank(w, h); put(p, 0, 0, p.width, p.height, out, 0, 0, to); return out; };
/** Before 1.12 the bed was a block that lay sideways, always red. */
function oldBed(get) {
  const p = n => { const b = get('blocks/' + n); return b && decode(b); }, [ht, hs, he, ft, fs, fe, down] = ['bed_head_top', 'bed_head_side', 'bed_head_end', 'bed_feet_top', 'bed_feet_side', 'bed_feet_end', 'planks_oak'].map(p); if (!ht || !hs || !he || !ft || !fs || !fe || !down) return null;
  const up = q => turned(q, 16, 16, (x, y) => [y, 15 - x]), west = q => turned(q, 16, 16, (x, y) => [15 - x, y]);
  return { bed_down: down, bed_head_north: he, red_bed_foot_south: fe, red_bed_head_up: up(ht), red_bed_head_east: hs, red_bed_head_west: west(hs), red_bed_foot_up: up(ft), red_bed_foot_east: fs, red_bed_foot_west: west(fs) };
}
/** 26.2 cut the bed into one picture per side. This puts them back on the sheet the bed model uses. */
function bedSheet(get, colour) {
  const old = oldBed(get); if (old) colour = 'red';
  const out = blank(64, 64), pic = n => { if (old) return old[n]; const b = get('block/' + n); return b && decode(b); }, down = pic('bed_down'), north = pic('bed_head_north'), south = pic(colour + '_bed_foot_south'); if (!down || !north || !south) return null;
  for (const [end, v] of [['head', 0], ['foot', 22]]) {
    const [up, west, east] = ['up', 'west', 'east'].map(k => pic(`${colour}_bed_${end}_${k}`)); if (!up || !west || !east) return null;
    put(up, 0, 0, 16, 16, out, 6, v + 6); put(down, 0, 0, 16, 16, out, 28, v + 6, (x, y) => [15 - x, 15 - y]);
    put(west, 0, 7, 16, 6, out, 0, v + 6, (x, y) => [5 - y, x]); put(east, 0, 7, 16, 6, out, 22, v + 6, (x, y) => [y, 15 - x]);
  }
  put(north, 0, 7, 16, 6, out, 6, 0, (x, y) => [15 - x, 5 - y]); put(south, 0, 7, 16, 6, out, 22, 22, (x, y) => [x, 5 - y]); return encode(out);
}
/** Alex had arms 3 pixels wide before 1.19.3; the film model has 4, so the middle column is used twice. */
function wideArms(b) {
  const p = decode(b); if (p.width !== 64 || p.height !== 64) return b; const out = { ...p, data: Uint8Array.from(p.data) }, from3 = x => x < 2 ? x : x - 1;
  for (const [u, v] of [[40, 16], [40, 32], [32, 48], [48, 48]]) { // columns of the slim sheet: side 4, front 3, side 4, back 3; on top: top 3, bottom 3
    const row = (y, from, to) => { for (let x = 0; x < 4; x++) put(p, u + from + from3(x), y, 1, 1, out, u + to + x, y); };
    for (let y = v; y < v + 4; y++) { row(y, 4, 4); row(y, 7, 8); } for (let y = v + 4; y < v + 16; y++) { row(y, 4, 4); for (let x = 0; x < 4; x++) put(p, u + 7 + x, y, 1, 1, out, u + 8 + x, y); row(y, 11, 12); }
  }
  return encode(out);
}
/** Water was painted blue before 1.13; now it is grey and gets its colour from the engine. */
function greyWater(b) {
  const p = decode(b); let sum = 0, n = 0; for (let i = 0; i < p.data.length; i += 4) { const v = p.data[i] * .3 + p.data[i + 1] * .59 + p.data[i + 2] * .11; sum += v; n++; }
  for (let i = 0; i < p.data.length; i += 4) { const v = Math.min(255, (p.data[i] * .3 + p.data[i + 1] * .59 + p.data[i + 2] * .11) * 177 / (sum / n)); p.data.set([v, v, v], i); } return encode(p);
}
/** jar -> texture(name) -> PNG or null. Stories use the 1.21.11 names; older and newer games keep the same pictures elsewhere. */
export function gameTextures(jar) {
  const get = n => jar(`assets/minecraft/textures/${n}.png`);
  const old = !get('block/cherry_leaves'), find = n => {
    const now = get(n); if (now) return now; let m;
    for (const o of oldNames(n)) { const old = get(o); if (old) return o === 'blocks/water_still' ? greyWater(old) : old; }
    if (m = n.match(/^entity\/player\/(wide|slim)\/(steve|alex)$/)) { const old = get('entity/' + m[2]); return old && m[2] === 'alex' && m[1] === 'wide' ? wideArms(old) : old; } // until 1.19.2
    if (m = n.match(/^entity\/(chicken|iron_golem)\/\w+$/)) { const old = get('entity/' + m[1]); if (old) return old; } // one picture, no folder
 if (n === 'environment/celestial/moon/full_moon') { const b = get('environment/moon_phases'); if (!b) return null; const out = blank(32, 32); put(decode(b), 0, 0, 32, 32, out, 0, 0); return encode(out); } // until 1.21.10: eight moons on one sheet, the full one first
    if (m = n.match(/^entity\/equipment\/humanoid(_leggings)?\/(\w+)$/)) return get(`models/armor/${m[2]}_layer_${m[1] ? 2 : 1}`); // until 1.21.1
    if (m = n.match(/^entity\/bed\/(\w+)$/)) return bedSheet(get, m[1]);
    if (m = n.match(/^entity\/(\w+)\/(\w+)$/)) return get(`entity/${m[1]}/${m[1]}_${m[2]}`) || get(`entity/${m[1]}/${m[1]}_${m[2].replace('_' + m[1], '')}`); // 26.1: cat/red became cat/cat_red, chicken/temperate_chicken became chicken/chicken_temperate
    if (own(PIECES, n)) { const [f, x, y, w, h, size] = PIECES[n], b = get(f), p = b && decode(b); if (p?.width === size || (f === 'particle/particles' && p?.width === 256)) { // 1.13 has the same sheet with more room around it
      const out = blank(w, h); put(p, x, y, w, h, out, 0, 0); return encode(out); } }
    return null;
  };
  const texture = n => find(n) || (old ? nearest(n, find) : null);
  /** Not in this game? -> { name, now }: now is what is drawn instead, '' if it is left out. For a full name or just "lantern". */
  texture.gap = word => { if (!old) return null; for (const n of word.includes('/') ? [word] : ['block/' + word, 'item/' + word]) { if (find(n)) return null; const to = standIn(n); if (to !== undefined) return { name: word.split('/').pop(), now: to.split('/').pop() }; } return null; };
  return texture;
}
const NEW_THINGS = ['lantern', 'soul_lantern', 'soul_torch', 'campfire', 'cornflower', 'lily_of_the_valley', 'wither_rose', 'torchflower', 'pink_petals', 'wildflowers', 'leaf_litter', 'sweet_berry_bush', 'deepslate', 'blackstone', 'calcite', 'copper_block', 'soul_soil', 'dirt_path_top', 'white_concrete', 'cherry_planks', 'mangrove_planks', 'crimson_planks', 'warped_planks', 'bamboo_planks', 'pale_oak_planks', 'netherite_sword', 'crossbow', 'trident', 'mace', 'spyglass', 'goat_horn'];
/** For planning: well-known things this Minecraft does not have. Empty from 1.20 on. */
export function lacks(file) { const t = gameTextures(openJar(file)); return NEW_THINGS.filter(t.gap); }
/** What a story names that this Minecraft does not have. The story may say wanted: ['lantern'] for what the user asked for by name. */
export function gaps(file, code, wanted = []) {
  const t = gameTextures(openJar(file)), out = new Map(), text = code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').replace(/\bnote:\s*(['"`])(?:\\.|(?!\1).)*\1/g, '');
  const words = [...[...text.matchAll(/(['"`])([a-z0-9_]+(?:\/[a-z0-9_]+)*)\1/g)].map(m => m[2]), ...(/\blantern\(/.test(text) ? ['lantern'] : [])]; // lantern(): the engine's ready-made one
  for (const word of words) { if (['bell', 'bush'].includes(word)) continue; const g = word === 'netherite' ? t.gap('entity/equipment/humanoid/netherite') && { name: 'netherite armor', now: 'diamond armor' } : t.gap(word); if (g && !wanted.includes(g.name)) out.set(g.name, g.now); }
  return [...out].map(([n, now]) => `not in ${path.basename(file, '.jar')}: ${n}` + (now ? `, drawn with ${now}` : ', left out'));
}

/** Skins saved in the user's own launcher: [{ name, png }]. Only read when the user asks for one of them. */
export function launcherSkins() {
  const f = path.join(DATA, process.platform === 'darwin' ? 'minecraft' : '.minecraft', 'launcher_custom_skins.json'); if (!fs.existsSync(f)) return [];
  return Object.values(JSON.parse(fs.readFileSync(f, 'utf8')).customSkins || {}).filter(q => q.skinImage && q.name).map(q => ({ name: q.name, png: Buffer.from(q.skinImage.split(',').pop(), 'base64') }));
}
