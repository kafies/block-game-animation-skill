// Voxel film engine: everything is a pure function of time, so any frame can be rendered on its own.
import * as THREE from 'three';
export { THREE };
export const PX = 1 / 16; const PI2 = Math.PI / 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// ---------- textures: from the user's own Minecraft or the generated set, see engine/assets.mjs ----------
const IMG = {};
const NEED = ['grass_block_top', 'grass_block_side', 'grass_block_side_overlay', 'dirt', 'coarse_dirt', 'sand', 'stone', 'stone_bricks', 'oak_planks', 'spruce_planks', 'oak_log', 'oak_log_top', 'white_concrete', 'calcite', 'red_wool', 'deepslate_tiles', 'deepslate_bricks', 'oak_leaves', 'lantern', 'redstone_lamp', 'redstone_lamp_on', 'short_grass', 'poppy', 'dandelion', 'cornflower', 'oxeye_daisy', 'water_still', 'copper_block', 'spruce_log', 'spruce_log_top', 'spruce_leaves', 'dirt_path_top', 'dirt_path_side', 'coarse_dirt', 'soul_soil', 'cobblestone', 'glass', 'torch', 'cake_top', 'cake_side', 'bookshelf', 'crafting_table_front', 'crafting_table_top', 'furnace_front', 'furnace_side', 'furnace_top', 'oak_door_bottom', 'oak_door_top', 'flower_pot', 'fern', 'dark_oak_planks'].map(n => 'block/' + n)
  .concat(['alex', 'ari', 'efe', 'kai', 'makena', 'noor', 'steve', 'sunny', 'zuri'].map(n => 'entity/player/wide/' + n), 'entity/chicken/temperate_chicken', 'entity/creeper/creeper', 'entity/cat/red', 'entity/bed/red', 'item/cod', 'item/iron_sword', 'font/ascii', 'environment/celestial/moon/full_moon');
export async function loadMC(extra = []) {
  await Promise.all([...NEED, ...extra].map(async n => { const r = await fetch('/mc/' + n + '.png'); if (!r.ok) throw Error('missing Minecraft texture ' + n); const im = await createImageBitmap(await r.blob()), c = new OffscreenCanvas(im.width, im.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); IMG[n] = g.getImageData(0, 0, im.width, im.height); }));
}
export const mcImage = n => { if (!IMG[n]) throw Error(`texture not loaded: ${n}. Add it to textures: [...] of the story`); return IMG[n]; };
/** A picture of our own under a new name, to be used like one of the game's. fn(x, y) -> [r, g, b, a] */
export const putImage = (n, w, h, fn) => { const d = new ImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.data.set(fn(x, y), (y * w + x) * 4); return IMG[n] = d; };
const px = (n, x, y) => { const d = IMG[n], i = (y * d.width + x) * 4; return [d.data[i], d.data[i + 1], d.data[i + 2], d.data[i + 3]]; };
export function pixTex(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = fn(x, y), i = (y * w + x) * 4; im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = p[3] ?? 255; }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const shade = (c, k) => c.map(v => clamp(v * k, 0, 255));
const GRASS = [140, 212, 100], LEAF = [98, 168, 62]; // biome tints: the game ships these textures in grey
const tint = (n, c) => (x, y) => { const p = px(n, x, y); return [p[0] * c[0] / 255, p[1] * c[1] / 255, p[2] * c[2] / 255, p[3]]; };
const TEX = {
  grassTop: () => tint('block/grass_block_top', GRASS), leaf: () => tint('block/oak_leaves', LEAF), short_grass: () => tint('block/short_grass', GRASS),
  sleaf: () => tint('block/spruce_leaves', [97, 153, 97]), fern: () => tint('block/fern', GRASS),
  dirt_path_side: () => (x, y) => { const p = px('block/dirt_path_side', x, y); return p[3] > 10 ? p : px('block/dirt_path_side', x, 1); },
  grassSide: () => { const o = tint('block/grass_block_side_overlay', GRASS); return (x, y) => { const q = o(x, y); return q[3] > 10 ? q : px('block/grass_block_side', x, y); }; },
};
/** A 16x16 game texture multiplied by a colour, optionally laid over another one. */
export const tintTex = (n, c, under) => { const o = tint('block/' + n, c); return pixTex(16, 16, (x, y) => { const q = o(x, y); return under && q[3] < 10 ? px('block/' + under, x, y) : q; }); };
const MCN = { brick: 'stone_bricks', plank: 'oak_planks', dplank: 'spruce_planks', log: 'oak_log', logTop: 'oak_log_top', white: 'calcite', red: 'red_wool', roof: 'deepslate_tiles', iron: 'deepslate_bricks', cobble: 'cobblestone', slog: 'spruce_log', slogTop: 'spruce_log_top', craftF: 'crafting_table_front', craftT: 'crafting_table_top', furnF: 'furnace_front', furnT: 'furnace_top' };
const texCache = {}; export const tex = n => { if (!texCache[n]) { texCache[n] = pixTex(16, 16, TEX[n]?.() || ((x, y) => px('block/' + (MCN[n] || n), x, y))); texCache[n].name = MCN[n] || n; } return texCache[n]; };
const CUT = ['leaf', 'sleaf', 'fern', 'glass', 'torch', 'short_grass', 'poppy', 'dandelion', 'cornflower', 'oxeye_daisy', 'cherry_leaves'];
const matCache = {}; export const blockMat = n => { if (matCache[n]) return matCache[n]; const m = matCache[n] = newBlock(n); if (LEAVES.includes(n)) Object.assign(m.defines, { LEAFY: 1, LEAF_FILL: 1 }); return m; }, newBlock = n => new THREE.MeshStandardMaterial({ map: tex(n), vertexColors: true, roughness: .95, ...(CUT.includes(n) ? { alphaTest: .4, side: THREE.DoubleSide } : {}) }), LEAVES = ['leaf', 'sleaf', 'cherry_leaves'];
const FACES = { grass: ['grassSide', 'grassTop', 'dirt'], log: ['log', 'logTop', 'logTop'], birch_log: ['birch_log', 'birch_log_top', 'birch_log_top'], cherry_log: ['cherry_log', 'cherry_log_top', 'cherry_log_top'], hay: ['hay_block_side', 'hay_block_top', 'hay_block_top'], slog: ['slog', 'slogTop', 'slogTop'], path: ['dirt_path_side', 'dirt_path_top', 'dirt'], shelf: ['bookshelf', 'plank', 'plank'], craft: ['craftF', 'craftT', 'plank'], furnace: ['furnF', 'furnT', 'furnT'], tnt: ['tnt_side', 'tnt_top', 'tnt_bottom'] };
/** The texture a block breaks into. */
export const chipTex = t => t === 'grass' || t === 'path' ? 'dirt' : FACES[t]?.[0] || t;
/** Two crossed planes, like every small plant in the game. */
export function plantGeo() { const g = new THREE.BufferGeometry(), p = [], n = [], u = [], i = []; for (const [a, b] of [[-.45, -.45], [-.45, .45]]) { const s = p.length / 3; p.push(a, 0, b, -a, 0, -b, -a, .9, -b, a, .9, b); for (let k = 0; k < 4; k++) n.push(0, 1, 0); u.push(0, 0, 1, 0, 1, 1, 0, 1); i.push(s, s + 1, s + 2, s, s + 2, s + 3, s + 2, s + 1, s, s + 3, s + 2, s); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i); return g; }
export const plantMat = n => { const m = new THREE.MeshStandardMaterial({ map: tex(n), alphaTest: .4, roughness: 1 }); m.defines.LEAFY = 1; return m; };

// ---------- voxel world: hidden faces culled, ambient occlusion baked per vertex ----------
const DIR = [ // normal, corner order, uv
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] }, { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] }, { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] }, { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] }];
export class Voxels {
  constructor() { this.m = new Map(); }
  set(x, y, z, t) { const k = `${x},${y},${z}`; t ? this.m.set(k, t) : this.m.delete(k); return this; }
  has(x, y, z) { return this.m.has(`${x},${y},${z}`); }
  box(x0, y0, z0, x1, y1, z1, t) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, t); return this; }
  mesh() {
    const B = {};
    for (const [k, t] of this.m) {
      const [x, y, z] = k.split(',').map(Number);
      DIR.forEach((d, di) => {
        const [nx, ny, nz] = d.n; const by = this.m.get(`${x + nx},${y + ny},${z + nz}`); if (by && (!/glass/.test(by) || /glass/.test(t))) return; // behind a window the side of the wall is seen
        const f = FACES[t], name = f ? (di === 2 ? f[1] : di === 3 ? f[2] : f[0]) : t;
        const b = B[name] ??= { p: [], n: [], u: [], c: [], i: [] }, s = b.p.length / 3, ao = [];
        d.c.forEach((c, ci) => {
          b.p.push(x + c[0], y + c[1], z + c[2]); b.n.push(nx, ny, nz); b.u.push(ci === 1 || ci === 2 ? 1 : 0, ci > 1 ? 1 : 0);
          const o = c.map(v => v * 2 - 1), ax = [0, 1, 2].filter(i => !d.n[i]);
          const at = (i, j) => { const q = [x + nx, y + ny, z + nz]; if (i) q[ax[0]] += o[ax[0]]; if (j) q[ax[1]] += o[ax[1]]; return this.has(...q) ? 1 : 0; };
          const a = at(1, 0), e = at(0, 1), v = a && e ? 0 : 3 - a - e - at(1, 1); ao.push(v);
          const l = [.42, .62, .82, 1][v]; b.c.push(l, l, l);
        });
        ao[0] + ao[2] > ao[1] + ao[3] ? b.i.push(s, s + 1, s + 2, s, s + 2, s + 3) : b.i.push(s + 1, s + 2, s + 3, s + 1, s + 3, s);
      });
    }
    const g = new THREE.Group(); g.userData.vox = this;
    for (const n in B) {
      const b = B[n], e = new THREE.BufferGeometry();
      e.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      e.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); e.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); e.setIndex(b.i);
      const m = new THREE.Mesh(e, blockMat(n)); m.castShadow = m.receiveShadow = true; g.add(m);
    }
    return g;
  }
}

// ---------- box parts ----------
let seed = 100;
const plain = (w, h, col, fn) => { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); const r = rng(seed++), b = hex(col); return pixTex(w, h, (x, y) => { const p = fn?.(x, y); return shade(p ? hex(p) : b, 1 + (r() - .5) * .1); }); };
const std = map => new THREE.MeshStandardMaterial({ map, roughness: .9 });
/** Box measured in pixels. faces: {front,back,side,top} paint functions returning a hex colour or undefined. */
export function part(w, h, d, col, faces = {}) {
  const side = std(plain(d, h, col, faces.side)), top = std(plain(w, d, faces.topCol || col, faces.top));
  const m = new THREE.Mesh(new THREE.BoxGeometry(w * PX, h * PX, d * PX), [side, side, top, top, std(plain(w, h, col, faces.front)), std(plain(w, h, col, faces.back))]);
  m.userData.box = [w * PX / 2, h * PX / 2, d * PX / 2]; m.castShadow = m.receiveShadow = true; return m;
}
export const glow = (col, k = 3) => { const c = new THREE.Color(col).multiplyScalar(k); return new THREE.MeshBasicMaterial({ color: c, fog: false }); };
export const at = (o, x, y, z) => (o.position.set(x * PX, y * PX, z * PX), o);
const joint = (parent, x, y, z) => { const g = at(new THREE.Group(), x, y, z); parent.add(g); return g; };

/** Box whose faces show a block texture at the game's pixel density. */
export function wood(w, h, d, n = 'plank') {
  const g = new THREE.BoxGeometry(w * PX, h * PX, d * PX), uv = g.attributes.uv, dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) uv.setXY(f * 4 + k, uv.getX(f * 4 + k) * dim[f][0] / 16, uv.getY(f * 4 + k) * dim[f][1] / 16);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex(n), roughness: .9 })); m.userData.box = [w * PX / 2, h * PX / 2, d * PX / 2]; m.castShadow = m.receiveShadow = true; return m;
}
/** Minecraft entity box: size in pixels, (u,v) = texture offset as in the game's model files. grow inflates overlay layers. */
function mcBox(w, h, d, u, v, mat, tw = 64, th = 64, grow = 0) {
  const g = new THREE.BoxGeometry((w + grow * 2) * PX, (h + grow * 2) * PX, (d + grow * 2) * PX), uv = g.attributes.uv;
  // three.js order: +x -x +y -y +z -z. The model faces +z, so +x is its left side.
  const R = [[u + d + w, v + d, d, h], [u, v + d, d, h], [u + d, v, w, d], [u + d + w, v, w, d], [u + d, v + d, w, h], [u + d * 2 + w, v + d, w, h]];
  R.forEach(([x, y, a, b], f) => { const i = .03, X = [x + i, x + a - i, x + i, x + a - i], Y = f === 3 ? [y + b - i, y + b - i, y + i, y + i] : [y + i, y + i, y + b - i, y + b - i]; for (let k = 0; k < 4; k++) uv.setXY(f * 4 + k, X[k] / tw, 1 - Y[k] / th); });
  const m = new THREE.Mesh(g, mat); if (!grow) m.userData.box = [w * PX / 2, h * PX / 2, d * PX / 2]; m.castShadow = m.receiveShadow = true; return m;
}

// ---------- people: the game's player model (8x8x8 head, 8x12x4 body, 4x12x4 limbs) with 64x64 skins ----------
const MOODS = ['neutral', 'smile', 'happy', 'sad', 'shock', 'blink'];
export function faceEdit(mood, get) { // small pixel edits on the 8x8 face; eyes sit at x 1-2 and 5-6 on row 4, on skins with 2x2 eyes also on row 3
  const skin = get(3, 5), dark = shade(skin.slice(0, 3), .42), W = [245, 245, 245], K = [38, 30, 60], o = {}, LIP = [skin[0] * .72, skin[1] * .5, skin[2] * .5], clear = () => set([[2, 6], [3, 6], [4, 6], [5, 6], [2, 7], [3, 7], [4, 7], [5, 7]], skin), set = (l, c) => l.forEach(([x, y]) => o[x + ',' + y] = c), eyes = [[1, 4], [2, 4], [5, 4], [6, 4]];
  if (['blink', 'happy'].includes(mood) && Math.min(...get(1, 3).slice(0, 3)) > 225) set([[1, 3], [2, 3], [5, 3], [6, 3]], skin);
  if (mood === 'blink') { set(eyes, shade(skin.slice(0, 3), .72)); }
  if (['happy', 'smile', 'sad'].includes(mood)) clear();
  if (mood === 'happy') { set(eyes, dark); set([[2, 6], [3, 6], [4, 6], [5, 6]], LIP); }
  if (mood === 'smile') { set([[3, 6], [4, 6]], LIP); } // the mouth only: a darker pixel under an eye reads as an eyebag, one beside the mouth as a dirty spot
  if (mood === 'sad') { set([[2, 3], [5, 3]], shade(skin.slice(0, 3), .6)); set([[1, 3], [6, 3]], shade(skin.slice(0, 3), .8)); set([[3, 6], [4, 6]], LIP); }
  if (mood === 'angry') { set([[2, 3], [5, 3]], dark); set([[1, 3], [6, 3]], shade(skin.slice(0, 3), .62)); set([[3, 6], [4, 6]], shade(LIP, .75)); }
  if (mood === 'shock') { set([[1, 3], [6, 3], [2, 3], [5, 3], [1, 4], [6, 4]], W); set([[2, 4], [5, 4]], K); set([[3, 6], [4, 6], [3, 7], [4, 7]], dark); }
  return (x, y) => o[x + ',' + y];
}
/** dye: new colour for the orange shirt of 'ari'. grey: 0..1 whitens the hair. size/headSize: child proportions. */
export function person({ skin = 'steve', coat, trim, scarf, hat, eyes, dye, grey = 0, size = 1, headSize = 1 } = {}) {
  const g = new THREE.Group(), src = skin.includes('/') ? skin : 'entity/player/wide/' + skin, dc = dye && hex(dye), hair = p => p[0] < 215 && p[1] < p[0] * .6 && p[2] < p[0] * .5, hairy = (x, y, p) => y < 16 && (hair(p) || y >= 8 && (x < 8 || x >= 16) && p[1] < p[0] * .72) && !(x >= 8 && x < 16 && (y >= 14 || y === 12 && [9, 10, 13, 14].includes(x))), hang = hair,
    SC = .9375, cc = coat && hex(coat), torsoOrArm = (x, y) => (y >= 16 && y < 32 && x >= 16 && x < 56) || (y >= 48 && x >= 32 && x < 48);
  const skinTex = {}, base = (x, y) => { let p = px(src, x, y); if (grey && p[3] && (hairy(x, y, p) || y >= 16 && y < 48 && (y % 16 < 11 && x >= 16 && x < 40 || y % 16 < 8 && x >= 40 && x < 56) && hang(p))) { const l = 120 + p[0] * .7; p = [lerp(p[0], l, grey), lerp(p[1], l, grey), lerp(p[2], l + 6, grey), p[3]]; } else if (dc && p[3] && y >= 16 && torsoOrArm(x, y) && p[0] > 175 && p[1] > p[0] * .5 && p[2] < p[0] * .46) { const l = p[0] / 250; p = [dc[0] * l, dc[1] * l, dc[2] * l, p[3]]; } if (cc && p[3] && torsoOrArm(x, y)) { // paint a coat over torso and sleeves, keeping the skin's own shading
      const arm = x >= 40 || y >= 48, row = y % 32 - 20, hand = arm && (row > 9 || (y % 16 < 4 && x % 16 >= 8 && x % 16 < 12)); if (hand) return px('entity/player/wide/steve', x >= 40 ? 44 : 36, y < 32 ? 29 : 61);
      const l = (p[0] + p[1] + p[2]) / 330, k = .86 + clamp(l, 0, 1) * .2 - ((x * 7 + y * 13) % 5) * .018; if (!arm && x === 24 && y >= 20) return [...hex(trim), 255]; if (row === 9 || (!arm && row === 11)) return [...hex(trim), 255]; return [...shade(cc, k), 255]; } return p; };
  for (const m of MOODS) { const f = faceEdit(m, (x, y) => px(src, 8 + x, 8 + y)); skinTex[m] = pixTex(64, 64, (x, y) => x >= 8 && x < 16 && y >= 8 && y < 16 && f(x - 8, y - 8) || base(x, y)); skinTex[m].generateMipmaps = false; skinTex[m].minFilter = THREE.NearestFilter; }
  const mat = new THREE.MeshStandardMaterial({ map: skinTex.neutral, roughness: .9 }), hmat = mat.clone(), over = new THREE.MeshStandardMaterial({ map: skinTex.neutral, roughness: .9, alphaTest: .5, side: THREE.DoubleSide });
  const root = new THREE.Group(); root.scale.setScalar(SC); g.add(root);
  const body = joint(root, 0, 12, 0); body.rotation.order = 'YXZ'; body.add(at(mcBox(8, 12, 4, 16, 16, mat), 0, 6, 0)); if (!coat) body.add(at(mcBox(8, 12, 4, 16, 32, over, 64, 64, .25), 0, 6, 0));
  const head = joint(body, 0, 12, 0); head.rotation.order = 'YXZ'; head.add(at(mcBox(8, 8, 8, 0, 0, hmat), 0, 4, 0), at(mcBox(8, 8, 8, 32, 0, over, 64, 64, .5), 0, 4, 0));
  if (eyes) for (const x of [-2, 2]) head.add(at(new THREE.Mesh(new THREE.BoxGeometry(2 * PX, 1 * PX, .4 * PX), glow(eyes, 1.9)), x, 3.5, 4.1));
  if (hat) head.add(at(part(9.4, 3, 9.4, coat), 0, 7.7, 0), at(part(11.6, 1, 12.4, trim), 0, 6.3, -.2));
  if (scarf) body.add(at(part(8.3, 2, 4.9, scarf), 0, 11.1, 0), at(part(2, 5, .8, scarf), 2, 8, 2.4));
  body.add(at(mcBox(5, 7, 3, 20, 16, mat), 0, 12.5, 0)); body.children.at(-1).userData.neck = 1; head.children[0].userData.head = 1;
  const limb = (p, x, y, py, u, v, ou, ov, ol) => { const j = joint(p, x, y, 0); j.add(at(mcBox(4, 12, 4, u, v, mat), 0, py, 0)); if (ol) j.add(at(mcBox(4, 12, 4, ou, ov, over, 64, 64, .25), 0, py, 0)); return j; };
  const aL = limb(body, 6, 10, -4, 32, 48, 48, 48, !coat), aR = limb(body, -6, 10, -4, 40, 16, 40, 32, !coat), lL = limb(root, 2, 12, -6, 16, 48, 0, 48, 1), lR = limb(root, -2, 12, -6, 0, 16, 0, 32, 1); lL.userData.foot = lR.userData.foot = 12; for (const a of [aL, aR]) a.traverse(o => { o.userData.arm = 1; });
  g.scale.setScalar(size); head.scale.setScalar(headSize); g.userData.mob = 1; const p = { g, size, body, head, aL, aR, lL, lR, hand: { L: joint(aL, 0, -10, 1), R: joint(aR, 0, -10, 1) } };
  p.face = n => { hmat.map = skinTex[n]; };
  p.set = (x, y, z, ry, pose, face = 'neutral', t = 0) => {
    g.visible = true; const q = { ...ZERO, ...pose }, bent = clamp(-(q.lL + q.lR) / 2 / 1.4); // sitting lowers the longer Minecraft legs further
    g.position.set(x, y + (q.y - bent * 3.6) * PX * size, z); g.rotation.set(0, ry, 0);
    body.rotation.set(q.bx, q.by, q.bz); head.rotation.set(q.hx, q.hy, q.hz); head.position.y = (12 + Math.min(3.6, 2.2 * Math.abs(Math.tan(clamp(q.hx, -1, 1))) + 3.6 * headSize * Math.abs(Math.sin(q.hz)) + (headSize > 1.05 ? 1 * Math.max(Math.abs(Math.sin(q.aL)), Math.abs(Math.sin(q.aR))) : 0))) * PX; // lift the chin clear of the chest and shoulders
   
    aL.rotation.set(q.aL, 0, q.oL); aR.rotation.set(q.aR, 0, -q.oR); aL.position.x = (6.25 + Math.max(0, -q.oL) * 5) * PX; aR.position.x = -(6.25 + Math.max(0, -q.oR) * 5) * PX; lL.rotation.x = q.lL; lR.rotation.x = q.lR; lL.position.x = 2.06 * PX; lR.position.x = -2.06 * PX;
    const b = (t + p.off) % 3.1; p.face(b < .12 && !['happy', 'shock'].includes(face) ? 'blink' : face); g.updateMatrixWorld(true); settle(g, y); return p;
  };
  p.off = rng(seed += 7)() * 3; return p;
}
const ZERO = { y: 0, bx: 0, by: 0, bz: 0, hx: 0, hy: 0, hz: 0, aL: 0, aR: 0, oL: .06, oR: .06, lL: 0, lR: 0 };
export const POSE = {
  idle: t => ({ y: 0, bx: Math.sin(t * 2) * .012, aL: Math.sin(t * 2) * .04, aR: -Math.sin(t * 2) * .04, hx: Math.sin(t * 2 - .6) * .02 }),
  walk: (t, f = 7, k = 1) => ({ y: Math.abs(Math.sin(t * f)) * .8 * k, bx: .06 * k, bz: Math.sin(t * f) * .04 * k, lL: Math.sin(t * f) * .75 * k, lR: -Math.sin(t * f) * .75 * k, aL: -Math.sin(t * f) * .6 * k, aR: Math.sin(t * f) * .6 * k }),
  sit: t => ({ y: -5, lL: -1.5, lR: -1.42, bx: Math.sin(t * 1.8) * .015 }),
  slump: t => ({ y: -5, lL: -1.4, lR: -1.5, bx: .3 + Math.sin(t * 1.6) * .02, hx: .38, aL: -.7, aR: -.75, oL: -.1, oR: -.1 }),
  lift: t => ({ aR: -2.7, oR: .42, aL: .12, hx: -.2, bx: -.07 + Math.sin(t * 1.5) * .01 }),
  offer: t => ({ aR: -1.35, aL: -.1, bx: .06, hx: .08 }),
  hammer: t => { const k = Math.abs(Math.sin(t * 5.5)); return { aR: -2.5 + k * 1.7, aL: -.6, bx: .1 + .15 * k, hx: .12 }; },
  wave: t => ({ aL: -2.7, oL: .25 + Math.sin(t * 9) * .3, y: Math.abs(Math.sin(t * 5)) * .8 }),
  cheer: t => ({ aL: -2.8, aR: -2.8, oL: .3, oR: .3, y: Math.abs(Math.sin(t * 6)) * 3, hx: -.15 }),
};
export const mix = (a, b, k) => { const o = {}; for (const n in ZERO) o[n] = lerp(a[n] ?? ZERO[n], b[n] ?? ZERO[n], k); return o; };


/** The game's chicken model. */
/** Living eyes for every animal. EYES: its painted eye pixels ([x, y] on the texture) and the colour of the closed lid; two pixels high: the upper row takes the skin between the eyes. A new mob needs one line here, and mobEyes(), blinker() and `shut` in its function: copy creeper().
 * Given to set() as `shut`: 1 closed (asleep, happy), 0 wide open, left out: it blinks by itself every four seconds or so. */
const EYES = { cat: [[[5, 6], [6, 6], [8, 6], [9, 6]], [112, 62, 26]], chicken: [[[3, 4], [6, 4]], [112, 104, 98]],
  creeper: [[[9, 11], [10, 11], [13, 11], [14, 11]], [28, 74, 24], [[9, 10], [10, 10], [13, 10], [14, 10]]], golem: [[[9, 14], [10, 14], [13, 14], [14, 14]], [104, 72, 58], [[9, 13], [10, 13], [13, 13], [14, 13]]] };
let blinkers = 0;
function mobEyes(kind, w, h, get) { // get(x, y): the pixel with open eyes
  const [low, lash, up = []] = EYES[kind], on = (l, x, y) => l.some(q => q[0] === x && q[1] === y), shut = pixTex(w, h, (x, y) => on(low, x, y) ? [...lash, 255] : on(up, x, y) ? get(11, y) : get(x, y)); shut.generateMipmaps = false; shut.minFilter = THREE.NearestFilter; shut.name = 'entity/' + kind; return shut;
}
const blinker = () => { const off = (blinkers++ * 1.37) % 3; return (t, shut) => shut === undefined ? (t + off) % 4.3 > 4.16 : shut > .5; };
export function chicken() {
  const wink = blinker(), closed = mobEyes('chicken', 64, 32, (x, y) => px('entity/chicken/temperate_chicken', x, y)), g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ map: pixTex(64, 32, (x, y) => px('entity/chicken/temperate_chicken', x, y)), roughness: .9, alphaTest: .3, side: THREE.DoubleSide }), B = (w, h, d, u, v) => mcBox(w, h, d, u, v, mat, 64, 32); mat.map.name = 'entity/chicken';
  const open = mat.map, b = joint(g, 0, 5, 0), torso = at(B(6, 8, 6, 0, 9), 0, 3, 0); torso.rotation.x = PI2; b.add(torso);
  const wing = [-1, 1].map(s => { const j = joint(b, s * 3, 6, 0); j.add(at(B(1, 4, 6, 24, 13), s * .5, -2, 0)); return j; });
  const h = joint(b, 0, 4, 4); h.add(at(B(4, 6, 3, 0, 0), 0, 3, .5), at(B(4, 2, 2, 14, 0), 0, 3, 3), at(B(2, 2, 2, 14, 4), 0, 1, 2));
  const legs = [-1, 1].map(s => { const j = joint(g, s * 1.5, 5, 0); j.add(at(B(3, 5, 3, 26, 0), 0, -2.5, 1)); j.userData.foot = 5; return j; });
  h.rotation.order = 'YXZ'; /* turn first, then nod: a mob never tilts its head to the side */ const beak = joint(h, 0, 3, 4.4);
  return { g, h, b, beak, set(x, y, z, ry, { walk = 0, t = 0, ph = t * 11, hx = 0, hy = 0, flap = 0, sit = 0, shut } = {}) {
    mat.map = wink(t, shut) ? closed : open;
    g.visible = true; const s = Math.sin(ph) * walk; g.position.set(x, y - sit * 4 * PX + .3 * PX, z); /* the flat feet lie just above the ground: in the same plane both flicker */ g.rotation.set(0, ry, 0);
    legs.forEach(l => { l.scale.y = 1 - sit * .8; l.position.y = 5 * PX; }); legs[0].rotation.x = s * .9; legs[1].rotation.x = -s * .9; h.rotation.set(hx, hy, 0); wing.forEach((j, i) => j.rotation.z = (i ? 1 : -1) * flap * (1 + Math.sin(t * 26)) * .8);
    g.updateMatrixWorld(true); return this; } };
}
/** The game's lantern block model, lit or dark. */
export function lantern(col = '#ffb347') {
  const g = new THREE.Group(), map = pixTex(16, 16, (x, y) => px('block/lantern', x, y)), glass = new THREE.MeshBasicMaterial({ map, fog: false }), lid = new THREE.MeshStandardMaterial({ map, roughness: .7 });
  const box = (w, h, d, side, top) => { const e = new THREE.BoxGeometry(w * PX, h * PX, d * PX), uv = e.attributes.uv; for (let f = 0; f < 6; f++) { const [x, y, a, b] = f === 2 || f === 3 ? top : side; for (let k = 0; k < 4; k++) uv.setXY(f * 4 + k, (x + uv.getX(f * 4 + k) * a) / 16, 1 - (y + (1 - uv.getY(f * 4 + k)) * b) / 16); } return e; };
  const m = new THREE.Mesh(box(6, 7, 6, [0, 2, 6, 7], [0, 9, 6, 6]), glass), l = new THREE.Mesh(box(4, 2, 4, [1, 0, 4, 2], [1, 10, 4, 4]), lid); g.add(at(m, 0, -7, 0), at(l, 0, -2.5, 0), at(part(1, 2, 1, '#4a5269'), 0, -.6, 0));
  return { g, col, power: 0, set(pos, on = 1, s = 1) { g.visible = true; g.position.copy(pos); g.scale.setScalar(s); glass.color.setScalar(.10 + on * 1.55); this.power = on; return this; } };
}

// ---------- more mobs and props, all with the game's own model sizes ----------
const mobMat = (n, w, h) => { const t = pixTex(w, h, (x, y) => px(n, x, y)); t.generateMipmaps = false; t.minFilter = THREE.NearestFilter; t.name = n; return new THREE.MeshStandardMaterial({ map: t, roughness: .9, alphaTest: .3 }); };
export function creeper() {
  const g = new THREE.Group(), mat = mobMat('entity/creeper/creeper', 64, 32), open = mat.map, wink = blinker(), closed = mobEyes('creeper', 64, 32, (x, y) => px('entity/creeper/creeper', x, y)), B = (w, h, d, u, v) => mcBox(w, h, d, u, v, mat, 64, 32), root = new THREE.Group(); g.add(root);
  const body = joint(root, 0, 6, 0); body.add(at(B(8, 12, 4, 16, 16), 0, 6, 0)); body.children[0].scale.x = .985; /* a hair narrower than the head: with a bowed head the sides would lie in one plane and shimmer */ const head = joint(body, 0, 12, 0); head.rotation.order = 'YXZ'; head.add(at(B(8, 8, 8, 0, 0), 0, 4, 0));
  const legs = [[-2, 4], [2, 4], [-2, -4], [2, -4]].map(([x, z]) => { const j = joint(root, x, 6, z); j.add(at(B(4, 6, 4, 0, 16), 0, -3, 0)); j.userData.foot = 6; return j; });
  return { g, head, mouth: joint(head, 0, 2.2, 4.6), top: joint(head, 0, 8, 0), set(x, y, z, ry, { t = 0, walk = 0, ph = t * 9, hx = 0, hy = 0, hz = 0, lean = 0, swell = 0, flash = 0, shiver = 0, s = 1, shut } = {}) {
    mat.map = wink(t, shut) ? closed : open;
    g.visible = true; const k = Math.sin(ph) * walk, q = shiver * Math.sin(t * 70) * .022; g.position.set(x + q, y, z); g.rotation.set(0, ry + q, 0); g.scale.setScalar(s); root.scale.set(1 + swell * .25, 1 + swell * .08, 1 + swell * .25);
    legs.forEach((l, i) => l.rotation.x = (i === 0 || i === 3 ? k : -k) * .8); body.rotation.x = lean; head.rotation.set(hx, hy, hz); mat.emissive.setRGB(flash, flash, flash); mat.emissiveIntensity = 1.2; g.updateMatrixWorld(true); return this; } };
}
/** Healed wounds as a thin see-through layer over a w x h pixel face. cuts: [x0,y0,x1,y1,width] in pixels from the top left; burns: [x,y,radius]. */
export function scars(w, h, cuts, burns = [], fade = .62) {
  const R = 3, n = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return v - Math.floor(v); };
  const map = pixTex(w * R, h * R, (i, j) => { const x = (i + .5) / R, y = (j + .5) / R; let c = [0, 0, 0, 0];
    for (const [bx, by, r] of burns) { const d = Math.hypot(x - bx, y - by) / r + (n(i, j) - .5) * .45; if (d < 1) c = d < .62 ? (n(j, i) > .6 ? [136, 116, 88] : [98, 84, 60]) : [58, 78, 38]; }
    for (const [x0, y0, x1, y1, wd] of cuts) { const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy, k = clamp(((x - x0) * dx + (y - y0) * dy) / L), side = ((x - x0) * dy - (y - y0) * dx) / Math.sqrt(L), bow = Math.sin(k * Math.PI) * .35, d = Math.hypot(x - x0 - dx * k, y - y0 - dy * k), t = wd * .72 * (.3 + .7 * Math.sin(Math.min(1, k * 1.1 + .06) * Math.PI)), e = Math.abs(side - bow) + (d - Math.abs(side)) + (n(i >> 1, j) - .5) * .12;
      if (e < t * .42) c = side - bow < 0 ? [206, 200, 164] : [168, 156, 122]; else if (e < t * .68 && !(c[0] > 180)) c = [62, 92, 42]; }
    return [c[0], c[1], c[2], c.length > 3 ? 0 : 255 * fade * (c[0] > 150 ? 1 : .75)]; });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * PX, h * PX), new THREE.MeshStandardMaterial({ map, roughness: .85, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; return m;
}
/** The cat, built and posed with the measurements of the game itself. The head hangs on the neck, not on the body: it stays level when the cat sits, turns at most 75 degrees and nods at most 40, and never tilts to the side. */
const CAT = { // height, place along the body (+ is the front), turn round the side axis
  stand: { body: [12, 10, PI2], head: [9, 9], tail: [9, -8, .9], tip: 1.728, hind: [6, -5, 0], fore: [9.9, 5, 0] }, sit: { body: [16, 5, PI2 / 2], head: [12.3, 8], tail: [1, -6, 1.728], tip: 2.67, hind: [3, -1, -PI2], fore: [7.9, 7, -.157] },
  lie: { body: [8.2, 10, PI2], head: [5.6, 8.9], tail: [3.4, -8, 1.36], tip: 1.6, hind: [3.05, -3, -PI2], fore: [2.05, 5, -PI2] }, paws: { body: [19.06, 5.64, PI2 - .5], head: [15.9, 6.2], tail: [7.8, -8.7, .5], tip: 1.9, hind: [6, -5, 0], fore: [14.8, 2.3, -.95] } }; // sitting, lying down, front paws up on somebody
export function cat() {
  const g = new THREE.Group(), mat = mobMat('entity/cat/red', 64, 32), eyesOpen = mat.map, wink = blinker(), eyesShut = mobEyes('cat', 64, 32, (x, y) => px('entity/cat/red', x, y)), B = (w, h, d, u, v) => mcBox(w, h, d, u, v, mat, 64, 32), root = new THREE.Group(), SC = .8; g.add(root); root.scale.setScalar(SC); g.userData.mob = 1;
  const body = joint(root, 0, 12, 10); body.add(at(B(4, 16, 6, 20, 0), 0, -11, 5)); body.children[0].userData.sunk = 2.6 * PX; /* a sitting cat dips this far into the ground in the game too */ const head = joint(root, 0, 9, 9); head.rotation.order = 'YXZ'; head.add(at(B(5, 4, 5, 0, 0), 0, 0, .5), at(B(3, 2, 2, 0, 24), 0, -1, 3), at(B(1, 1, 2, 0, 10), 1.5, 2.5, -1), at(B(1, 1, 2, 6, 10), -1.5, 2.5, -1));
  const tail = joint(root, 0, 9, -8); tail.add(at(B(1, 8, 1, 0, 15), 0, -4, -.5)); const tip = joint(root, 0, 4, -14); tip.add(at(B(1, 8, 1, 4, 15), 0, -4, -.5));
  const leg = (s, x, w, h, u, v, z) => { const j = joint(root, s * x, h, 0); j.add(at(B(w, h, w, u, v), 0, -h / 2, z)); j.userData.foot = h; return j; }, hind = [-1, 1].map(s => leg(s, 1.1, 2, 6, 8, 13, -2)), fore = [-1, 1].map(s => leg(s, 1.2, 2, 10, 40, 0, -1));
  return { g, head, body, set(x, y, z, ry, { t = 0, walk = 0, ph = t * 10, run = 0, hx = 0, hy = 0, arch = 0, up = 0, sit = 0, lie = 0, paws = 0, shut } = {}) {
    mat.map = wink(t, shut) ? eyesShut : eyesOpen;
    const w = { sit, lie, paws, stand: Math.max(0, 1 - sit - lie - paws) }, sum = sit + lie + paws + w.stand, mix = (k, i) => ['stand', 'sit', 'lie', 'paws'].reduce((a, n) => a + (i === undefined ? CAT[n][k] : CAT[n][k][i]) * w[n], 0) / sum, put = (j, k) => { j.position.y = mix(k, 0) * PX; j.position.z = mix(k, 1) * PX; j.rotation.x = mix(k, 2); };
    g.visible = true; g.position.set(x, y, z); g.rotation.set(0, ry, 0); put(body, 'body'); put(tail, 'tail'); hind.forEach(j => put(j, 'hind')); fore.forEach(j => put(j, 'fore'));
    head.position.y = mix('head', 0) * PX; head.position.z = mix('head', 1) * PX; head.rotation.set(clamp(hx, -.7, .7), clamp(hy, -1.3, 1.3), 0);
    const c = o => Math.cos(ph + o) * walk * .62; hind[1].rotation.x += c(0); hind[0].rotation.x += c(run ? .3 : Math.PI); fore[1].rotation.x += c(Math.PI + (run ? .3 : 0)); fore[0].rotation.x += c(run ? Math.PI : 0); fore.forEach(j => { j.scale.y = 1 - .2 * sit / sum; });
    tail.rotation.x += up * 1.9 + Math.sin(t * 2.2) * .05; tip.position.set(Math.sin(t * 1.3) * 0, tail.position.y - Math.cos(tail.rotation.x) * 8 * PX, tail.position.z - Math.sin(tail.rotation.x) * 8 * PX); tip.rotation.x = Math.max(mix('tip'), tail.rotation.x - .2) + Math.cos(ph) * walk * .3 + Math.sin(t * 2.2 + 1) * .1;
    root.scale.set(SC, SC * (1 + arch * .16), SC * (1 - arch * .1)); g.updateMatrixWorld(true); return this; } };
}
/** Two-block door, hinged on its left edge at the group origin. open 0..1 swings it inwards (towards -z). */
/** The game's iron golem. crack 0..3 picks the damage texture. Sits, bows, holds things. */
export function golem() {
  const g = new THREE.Group(), src = n => n ? 'entity/iron_golem/iron_golem_crackiness_' + n : null, skin = n => (x, y) => { const c = n && px(src(n), x, y); return c && c[3] > 40 ? c : px('entity/iron_golem/iron_golem', x, y); }, wink = blinker(), CL = [null, 'low', 'medium', 'high'].map(n => mobEyes('golem', 128, 128, skin(n))), T = [null, 'low', 'medium', 'high'].map(n => { const t = pixTex(128, 128, skin(n)); t.generateMipmaps = false; t.minFilter = THREE.NearestFilter; t.name = 'entity/golem'; return t; });
  const mat = new THREE.MeshStandardMaterial({ map: T[0], roughness: .72, metalness: .12, alphaTest: .3 }), B = (w, h, d, u, v, gr = 0) => { const m = mcBox(w, h, d, u, v, mat, 128, 128, gr); m.userData.box ??= [(w / 2 + gr) * PX, (h / 2 + gr) * PX, (d / 2 + gr) * PX]; return m; }, root = new THREE.Group(); g.add(root); g.userData.mob = 1;
  const torso = joint(root, 0, 13, 0); torso.add(at(B(18, 12, 11, 0, 40), 0, 14, .5), at(B(9, 5, 6, 0, 70, .5), 0, 5.5, 0), at(B(8, 4, 5, 0, 71), 0, 1.4, 0));
  const head = joint(torso, 0, 18, 2); head.rotation.order = 'YXZ'; head.add(at(B(8, 10, 8, 0, 0), 0, 7, 1.5), at(B(2, 4, 2, 24, 0), 0, 3, 6.5));
  const arm = (s, v) => { const j = joint(torso, s * 11, 18, 0); j.add(at(B(4, 30, 6, 60, v), 0, -12.5, 0)); return j; }, aR = arm(-1, 21), aL = arm(1, 58), lR = joint(root, -4, 13, 0), lL = joint(root, 5, 13, 0); lR.userData.foot = lL.userData.foot = 13; for (const a of [aL, aR]) a.traverse(o => { o.userData.arm = 1; }); lR.add(at(B(6, 16, 5, 37, 0), -.5, -5, .5)); lL.add(at(B(6, 16, 5, 60, 0), -.5, -5, .5));
  const scarf = new THREE.Group(), sc = [part(10.4, 3.4, 10.4, '#c22b2b'), part(3.6, 11, 1, '#b52626'), part(3.4, 8, 1, '#a82222')]; scarf.add(at(sc[0], 0, 19.6, 3.2), at(sc[1], 3.2, 13.6, 6.9), at(sc[2], -.8, 15, 7)); torso.add(scarf); for (const m of sc) m.userData.soft = 1;
  const wool = tex('red_wool'); sc.forEach(m => { m.material = [0, 0, 0, 0, 0, 0].map(() => new THREE.MeshStandardMaterial({ map: wool, roughness: 1 })); });
  return { g, head, torso, scarf, hand: { R: joint(aR, 0, -27, 1), L: joint(aL, 0, -27, 1) }, lap: joint(torso, 0, 4, 8), shoulder: joint(torso, 8, 18.2, .5), set(x, y, z, ry, { t = 0, walk = 0, f = 3.4, ph = t * f, hx = 0, hy = 0, hz = 0, bx = 0, aR: a = 0, aL: b = 0, oR = 0, oL = 0, sit = 0, crack = 0, scarf: w = 0, fade = 0, shut } = {}) {
    g.visible = true; const k = Math.sin(ph) * walk; g.position.set(x, y, z); g.rotation.set(0, ry, 0); root.position.y = -10.4 * (1 - Math.cos(1.5 * sit)) / (1 - Math.cos(1.5)) * PX + Math.abs(Math.cos(ph)) * walk * .3 * PX; torso.rotation.set(bx, 0, Math.sin(ph) * walk * .025); lL.rotation.x = k * .55 - sit * 1.5; lR.rotation.x = -k * .55 - sit * 1.5;
    aL.rotation.set(b - k * .28, 0, oL); aR.rotation.set(a + k * .28, 0, -oR); head.rotation.set(hx, hy, hz); mat.map = (wink(t, shut) ? CL : T)[crack]; scarf.visible = !!w; sc.forEach(m => m.material.forEach(q => q.color.setRGB(1 - fade * .25, 1 - fade * .02, 1 - fade * .02).lerp(new THREE.Color('#9a8f88'), fade * .45))); g.updateMatrixWorld(true); settle(g, y); return this; } };
}
export function door() {
  const g = new THREE.Group(), mk = n => { const m = wood(16, 16, 3, n); m.material.alphaTest = .4; return m; }; g.add(at(mk('oak_door_bottom'), 8, 8, -1.5), at(mk('oak_door_top'), 8, 24, -1.5));
  return { g, set(x, y, z, open = 0, rattle = 0) { g.visible = true; g.position.set(x + open * 3.05 * PX, y, z + rattle); g.rotation.set(0, open * PI2, 0); g.updateMatrixWorld(true); return this; } };
}
/** Bed: head end at -z. The sleeper's surface is 9 pixels up. */
export function bed() {
  const g = new THREE.Group(), mat = mobMat('entity/bed/red', 64, 64), h = mcBox(16, 16, 6, 0, 0, mat), f = mcBox(16, 16, 6, 0, 22, mat); for (const m of [h, f]) { m.rotation.x = -PI2; } g.add(at(h, 0, 6, -8), at(f, 0, 6, 8));
  for (const [x, z] of [[-6.5, -14.5], [6.5, -14.5], [-6.5, 14.5], [6.5, 14.5]]) g.add(at(wood(3, 3, 3, 'plank'), x, 1.5, z)); return g;
}
export function torch() {
  const g = new THREE.Group(), geo = new THREE.BoxGeometry(2 * PX, 10 * PX, 2 * PX), uv = geo.attributes.uv; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const top = f === 2 || f === 3; uv.setXY(f * 4 + k, (7 + uv.getX(f * 4 + k) * 2) / 16, top ? (8 + uv.getY(f * 4 + k) * 2) / 16 : uv.getY(f * 4 + k) * 10 / 16); }
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex('torch') })), fl = new THREE.Mesh(new THREE.BoxGeometry(.14, .16, .14), glow('#ffb347', 4)); g.add(at(m, 0, 5, 0), at(fl, 0, 10.6, 0));
  const api = { g, /** On a wall, exactly like the game: centred on block (bx,by,bz), foot on the face that looks towards (fx,fz), leaning out 22.5 degrees. */
    wall(bx, by, bz, fx, fz, lit = 1) { api.set(bx + .5 + fx * .5, by + 3.5 * PX, bz + .5 + fz * .5, lit); g.quaternion.setFromAxisAngle(V(fz, 0, -fx), Math.PI / 8); g.userData.anchor = V(-fx * .06, .02, -fz * .06); return api; },
    set(x, y, z, lit = 1, tz = 0, tx = 0) { g.visible = true; g.position.set(x, y, z); g.rotation.set(tz, 0, tx); fl.visible = lit > 0; m.material.color.setScalar(lit ? 1.1 : .22); return api; } }; return api;
}
/** A flat item sprite with thickness, like items held in the game. part: only one of its separate pieces, counted from the left (flint and steel: 0 the steel, 1 the flint), so that each can lie in its own hand. */
export function item(n, size = .6, part) {
  const d = IMG[n], g = new THREE.Group(), s = size / 16, cells = [], op = (x, y) => x >= 0 && y >= 0 && x < 16 && y < 16 && px(n, x, y)[3] > 100; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (op(x, y)) cells.push([x, y, px(n, x, y)]);
  let cx = 7.5, cy = 7.5; if (part !== undefined) { const id = new Map(), all = cells.splice(0), K = (x, y) => y * 16 + x; let n_ = 0; for (const [x, y] of [...all].sort((a, b) => a[0] - b[0])) if (!id.has(K(x, y))) { const go = [[x, y]]; while (go.length) { const [a, b] = go.pop(); if (id.has(K(a, b)) || !op(a, b)) continue; id.set(K(a, b), n_); go.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } n_++; }
    cells.push(...all.filter(([x, y]) => id.get(K(x, y)) === Math.min(part, n_ - 1))); const mid = i => (Math.min(...cells.map(c => c[i])) + Math.max(...cells.map(c => c[i]))) / 2; cx = mid(0); cy = mid(1); }
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshStandardMaterial({ roughness: .8 }), cells.length), o = new THREE.Object3D(), c = new THREE.Color(); cells.forEach(([x, y, p], i) => { o.position.set((x - cx) * s, (cy - y) * s, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setRGB(p[0] / 255, p[1] / 255, p[2] / 255, THREE.SRGBColorSpace)); });
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return { g, set(p, rx = 0, ry = 0, rz = 0, k = 1) { g.visible = true; g.position.copy(p); g.rotation.set(rx, ry, rz); g.scale.setScalar(k); return this; } };
}
export function cakeBlock() {
  const g = new THREE.Group(), geo = new THREE.BoxGeometry(14 * PX, 8 * PX, 14 * PX), uv = geo.attributes.uv, M = n => new THREE.MeshStandardMaterial({ map: tex(n), roughness: .9 });
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) uv.setXY(f * 4 + k, (1 + uv.getX(f * 4 + k) * 14) / 16, f === 2 || f === 3 ? (1 + uv.getY(f * 4 + k) * 14) / 16 : uv.getY(f * 4 + k) * .5); const m = new THREE.Mesh(geo, [M('cake_side'), M('cake_side'), M('cake_top'), M('cake_top'), M('cake_side'), M('cake_side')]); m.castShadow = m.receiveShadow = true; m.position.y = .25; m.userData.box = [7 * PX, 4 * PX, 7 * PX]; g.add(m); return g;
}
export function flowerPot() { const g = new THREE.Group(), p = new THREE.Mesh(plantGeo(), plantMat('poppy')), pot = wood(6, 6, 6, 'flower_pot'), dirt = wood(4, .4, 4, 'dirt'); p.position.y = .25; p.castShadow = p.receiveShadow = true; pot.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2 === 0) a[i] = v + 5 / 16; }); g.add(at(pot, 0, 3, 0), at(dirt, 0, 5.9, 0), p); return g; }

// ---------- captions in the game's own font ----------
/** Width of a line in font pixels. */
const lineWidth = l => [...l].reduce((n, ch) => { const c = ch.charCodeAt(0); let w = ch === ' ' ? 3 : 0; if (!w) for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if (px('font/ascii', c % 16 * 8 + x, (c >> 4) * 8 + y)[3] > 60) w = x + 1; return n + w + 1; }, -1);
/** A title too long for the picture gets smaller letters instead of breaking its lines a second time. */
export function drawTitle(g, W, H, lines) { const long = Math.max(...lines.map(lineWidth)), k = Math.min(12, Math.floor(1080 * .92 / long)) / 8; lines.forEach((l, i) => drawCaption(g, W, H, l, k, .34 + i * .075)); }
export function drawCaption(g, W, H, text, k = 1, yk = .765) {
  if (!text) return; const s = W < 700 ? W / 135 * k : Math.round(W / 1080 * 8 * k), glyph = ch => { const c = ch.charCodeAt(0), gx = c % 16 * 8, gy = (c >> 4) * 8; let w = 0; for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if (px('font/ascii', gx + x, gy + y)[3] > 60) w = x + 1; return { gx, gy, w: ch === ' ' ? 3 : w }; }, len = l => [...l].reduce((a, c) => a + glyph(c).w + 1, -1);
  const z = W < 700 ? s : Math.max(2, s), max = Math.floor(W * .92 / z), lines = ['']; for (const w of text.split(' ')) { const t = lines.at(-1) ? lines.at(-1) + ' ' + w : w; len(t) > max ? lines.push(w) : lines[lines.length - 1] = t; }
  const y0 = H * yk - lines.length * 11 * z / 2; for (const [off, col] of [[z, 'rgba(20,20,24,.9)'], [0, '#fff']]) lines.forEach((l, i) => { let x = Math.round(W / 2 - len(l) * z / 2); g.fillStyle = col; for (const ch of l) { const q = glyph(ch); if (ch !== ' ') for (let b = 0; b < 8; b++) for (let a = 0; a < q.w; a++) if (px('font/ascii', q.gx + a, q.gy + b)[3] > 60) g.fillRect(x + a * z + off, Math.round(y0 + (i * 11 + b) * z + off), z, z); x += (q.w + 1) * z; } });
}

/** Shift a character so its legs or seat touch height y exactly; without this, bent knees and walking leave gaps under the shadow. */
function settle(g, y) { if (!g.userData.grounded) return; const m = lowest(g); if (m) { g.position.y += y - m.y; g.updateMatrixWorld(true); } }
/** Lowest point of a character's legs and body (arms do not count): {x,y,z}. */
export function lowest(g) {
  let b = null; g.updateMatrixWorld(true); g.traverse(o => { if (!o.userData.box || o.userData.soft || o.userData.arm) return; const e = o.matrixWorld.elements, h = o.userData.box, y = e[13] - [0, 1, 2].reduce((s, k) => s + Math.abs(e[k * 4 + 1]) * h[k], 0); if (!b || y < b.y) b = { x: e[12], y, z: e[14] }; }); return b;
}
// ---------- clipping checker: overlap depth between boxes of different actors, and boxes sunk into blocks ----------
export function findClips(actors, min = .1, cam) {
  const out = [], list = [], vox = []; actors.forEach((a, i) => { if (!a.visible) return; a.updateMatrixWorld(true); a.traverseVisible(o => { if (o.userData.vox) vox.push(o); if (!o.userData.box || o.userData.soft) return; const e = o.matrixWorld.elements, ax = [0, 1, 2].map(k => V(e[k * 4], e[k * 4 + 1], e[k * 4 + 2])), h = ax.map((v, k) => v.length() * o.userData.box[k]); ax.forEach(v => v.normalize()); list.push({ sunk: o.userData.sunk || 0, leg: o.userData.leg, arm: o.userData.arm, head: o.userData.head, neck: o.userData.neck, i, n: a.name || 'actor' + i, c: V(e[12], e[13], e[14]), ax, h, r: Math.hypot(...h) }); }); });
  const seen = {}, note = (k, d) => { if (d > min && d > (seen[k] || 0)) seen[k] = d; };
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const A = list[i], B = list[j]; if (A.i === B.i || A.c.distanceTo(B.c) > A.r + B.r) continue; const T = B.c.clone().sub(A.c), axes = [...A.ax, ...B.ax]; A.ax.forEach(p => B.ax.forEach(q => { const c = p.clone().cross(q); if (c.lengthSq() > 1e-4) axes.push(c.normalize()); })); let d = 9; for (const l of axes) { const e = A.ax.reduce((s, v, k) => s + Math.abs(v.dot(l)) * A.h[k], 0) + B.ax.reduce((s, v, k) => s + Math.abs(v.dot(l)) * B.h[k], 0) - Math.abs(T.dot(l)); if (e <= 0) { d = 0; break; } d = Math.min(d, e); } note([A.n, B.n].sort().join(' x '), d); }
  for (const b of list) for (const v of vox) { const inv = v.matrixWorld.clone().invert(); let best = 0; for (const s of [.99, .75, .5, 0]) { let hit = false; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) { const p = b.c.clone().addScaledVector(b.ax[0], x * b.h[0] * s).addScaledVector(b.ax[1], y * b.h[1] * s).addScaledVector(b.ax[2], z * b.h[2] * s).applyMatrix4(inv); if (v.userData.vox.has(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) { const f = [p.x, p.y, p.z].map(q => { const u = q - Math.floor(q); return Math.min(u, 1 - u); }); hit = true; best = Math.max(best, Math.min(...f)); } } if (!hit) break; } if (best > b.sunk) note(b.n + ' in blocks of ' + (v.name || 'world'), best); }
  // detached parts: every box of a mob must touch the rest of it
  const near = (A, B, gap) => { const T = B.c.clone().sub(A.c), axes = [...A.ax, ...B.ax]; for (const l of axes) if (Math.abs(T.dot(l)) - A.ax.reduce((s, v, k) => s + Math.abs(v.dot(l)) * A.h[k], 0) - B.ax.reduce((s, v, k) => s + Math.abs(v.dot(l)) * B.h[k], 0) > gap) return false; return true; };
  actors.forEach((a, i) => { if (!a.visible || !a.userData.mob) return; const P = list.filter(b => b.i === i); if (!P.length) return; const sc = a.scale.x, todo = [P[0]], ok = new Set(todo); while (todo.length) { const A = todo.pop(); for (const B of P) if (!ok.has(B) && near(A, B, .35 * PX * sc)) { ok.add(B); todo.push(B); } } if (ok.size < P.length) seen['DETACHED part of ' + (a.name || 'mob')] = 1; });
  // lighting faults: anything solid that ignores shadows glows indoors
  actors.forEach(a => { if (a.visible && a.name !== 'fx') a.traverseVisible(o => { if (o.isMesh && !o.isInstancedMesh && o.material.isMeshStandardMaterial && !o.material.transparent && !o.receiveShadow) seen['IGNORES SHADOWS ' + (a.name || 'actor')] = 1; }); });
  // legs through each other, arms through the own legs
  actors.forEach((a, i) => { if (!a.visible) return; const P = list.filter(b => b.i === i), G = P.filter(b => b.leg); for (const h of G) for (const b of P) { const arm = b.arm && !b.leg; if (!arm && !(b.leg > h.leg)) continue; let d = 9; const T = b.c.clone().sub(h.c), axes = [...h.ax, ...b.ax]; h.ax.forEach(p => b.ax.forEach(q => { const c = p.clone().cross(q); if (c.lengthSq() > 1e-4) axes.push(c.normalize()); })); for (const l of axes) d = Math.min(d, h.ax.reduce((s, v, k) => s + Math.abs(v.dot(l)) * h.h[k], 0) + b.ax.reduce((s, v, k) => s + Math.abs(v.dot(l)) * b.h[k], 0) - Math.abs(T.dot(l))); if (d > .9 * PX * (a.scale.x || 1)) { const k = (arm ? 'ARM through leg of ' : 'LEGS through each other: ') + (a.name || 'mob'); seen[k] = Math.max(seen[k] || 0, d); } } });
  // heads sunk into their own body
  actors.forEach((a, i) => { if (!a.visible) return; const P = list.filter(b => b.i === i), H = P.filter(b => b.head); for (const h of H) for (const b of P) { if (b.head || b.neck) continue; const T = b.c.clone().sub(h.c); let d = 9; for (const l of [...h.ax, ...b.ax]) { const e = h.ax.reduce((s, v, k) => s + Math.abs(v.dot(l)) * h.h[k], 0) + b.ax.reduce((s, v, k) => s + Math.abs(v.dot(l)) * b.h[k], 0) - Math.abs(T.dot(l)); d = Math.min(d, e); } if (d > (a.userData.nod ? 2.8 /* a fighter's chin goes to the chest in a heavy blow */ : 1.6) * PX * (a.scale.x || 1)) { const k = 'HEAD sunk into body of ' + (a.name || 'mob'); seen[k] = Math.max(seen[k] || 0, d); } } });
  // hovering characters: the lowest point of legs and body must rest on a block (only for actors marked `grounded`)
  actors.forEach(a => { if (!a.visible || !a.userData.grounded) return; const m = lowest(a); if (!m) return; const d = [.012, .05, .1, .2, .35, .6].find(k => vox.some(v => { const q = v.worldToLocal(V(m.x, m.y - k, m.z)); return v.userData.vox.has(Math.floor(q.x), Math.floor(q.y), Math.floor(q.z)); })); if (d !== .012) seen['HOVERING ' + (a.name || 'mob')] = d ?? 1; });
  // floating props: an anchor point has to rest on or in a block
  actors.forEach(a => { if (!a.visible || !a.userData.anchor) return; const p = a.localToWorld(a.userData.anchor.clone()); if (!vox.some(v => { const q = v.worldToLocal(p.clone()); return v.userData.vox.has(Math.floor(q.x), Math.floor(q.y), Math.floor(q.z)); })) seen['FLOATING ' + (a.name || 'prop')] = 1; });
  if (cam) for (const v of vox) { const inv = v.matrixWorld.clone().invert(); for (const d of [[0, 0, 0], [.12, 0, 0], [-.12, 0, 0], [0, .12, 0], [0, -.12, 0], [0, 0, .12], [0, 0, -.12]]) { const p = cam.position.clone().add(V(...d)).applyMatrix4(inv); if (v.userData.vox.has(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) seen['CAMERA in blocks of ' + (v.name || 'world')] = 1; } }
  return seen;
}

// ---------- instanced boxes for rain, debris, sparks, flocks ----------
export class Swarm {
  constructor(n, mat, size = [1, 1, 1]) { this.m = new THREE.InstancedMesh(Array.isArray(size) ? new THREE.BoxGeometry(...size) : size, mat, n); this.m.frustumCulled = false; this.n = n; this.o = new THREE.Object3D(); }
  each(fn) { this.m.visible = true; for (let i = 0; i < this.n; i++) { const o = this.o; o.position.set(0, -999, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); fn(o, i); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); } this.m.instanceMatrix.needsUpdate = true; }
}
