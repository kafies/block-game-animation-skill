// Where textures and skins come from. The user's answers are kept in studio.json (never committed): their own Minecraft, or our generated set.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { findJar, openJar, launcherSkins } from './minecraft.mjs'; import { paint } from '../textures/paint.mjs'; import { encode, decode } from '../textures/png.mjs';
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), CONFIG = path.join(ROOT, 'studio.json'), SKINS = path.join(ROOT, 'skins');
export const studio = () => fs.existsSync(CONFIG) ? JSON.parse(fs.readFileSync(CONFIG, 'utf8')) : null;
/** -> { label, texture(name) -> PNG file or null } */
export function openAssets(cfg) {
  const own = n => { const f = path.join(SKINS, path.basename(n) + '.png'); return fs.existsSync(f) ? fs.readFileSync(f) : null; }, done = new Map();
  if (cfg.textures === 'minecraft') { const file = findJar(), jar = openJar(file); return { label: 'your own Minecraft (' + path.basename(file) + ')', texture: n => n.startsWith('skin/') ? own(n.slice(5)) : jar(`assets/minecraft/textures/${n}.png`) }; }
  return { label: 'the generated set', texture: n => { if (n.startsWith('skin/')) return own(n.slice(5)); if (!done.has(n)) done.set(n, encode(paint(n))); return done.get(n); } };
}
const mean = l => l.length ? [0, 1, 2].map(k => Math.round(l.reduce((a, c) => a + c[k], 0) / l.length)) : null, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Copies a skin into skins/ and reads the colours from it that the living face needs. from: a PNG file, or launcher:<name in the Minecraft launcher>. */
export function addSkin(from) {
  const saved = from.startsWith('launcher:') && launcherSkins().find(s => s.name === from.slice(9)); if (from.startsWith('launcher:') && !saved) throw Error('no skin of that name in the launcher; it has: ' + (launcherSkins().map(s => s.name).join(', ') || 'none'));
  if (!saved && !fs.existsSync(from)) throw Error('skin file not found: ' + from);
  let p = decode(saved ? saved.png : fs.readFileSync(from)); const name = (saved ? saved.name : path.basename(from).replace(/\.png$/i, '')).replace(/[^\w-]+/g, '-').toLowerCase() || 'hero';
  if (p.width !== 64 || ![32, 64].includes(p.height)) throw Error(`a skin must be 64x64 (or the old 64x32), this picture is ${p.width}x${p.height}`);
  if (p.height === 32) { const d = new Uint8Array(64 * 64 * 4); d.set(p.data); for (const [x, y, X, Y] of [[0, 16, 16, 48], [40, 16, 32, 48]]) for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) d.set(p.data.subarray(((y + j) * 64 + x + i) * 4, ((y + j) * 64 + x + i) * 4 + 4), ((Y + j) * 64 + X + i) * 4); p = { width: 64, height: 64, data: d }; } // old skins have one arm and one leg for both sides
  const at = (x, y) => [...p.data.subarray((y * 64 + x) * 4, (y * 64 + x) * 4 + 4)], area = (x, y, w, h) => Array.from({ length: w * h }, (_, i) => at(x + i % w, y + (i / w | 0))).filter(c => c[3] > 200);
  const cheeks = area(9, 13, 6, 2).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]), skin = mean(cheeks.slice(cheeks.length >> 1)) || [220, 180, 150], hair = mean(area(40, 0, 8, 8).length > 40 ? area(40, 0, 8, 8) : area(8, 0, 8, 8)) || [80, 60, 45];
  const vivid = c => { const m = Math.max(...c.slice(0, 3)), n = Math.min(...c.slice(0, 3)); return (m - n) * (dist(c, skin) > 60 ? 1 : 0) * (dist(c, hair) > 45 ? 1 : .3); }, eye = area(9, 11, 6, 3).sort((a, b) => vivid(b) - vivid(a))[0]?.slice(0, 3) || [70, 100, 160];
  fs.mkdirSync(SKINS, { recursive: true }); fs.writeFileSync(path.join(SKINS, name + '.png'), encode(p));
  return { name, slim: at(54, 24)[3] < 100 ? 1 : 0, skin, hair, eye, brow: hair.map(v => Math.round(v * .5)) };
}
