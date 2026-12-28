// Reads files straight out of the user's own installed Minecraft client jar. Nothing from the game is stored in this repo.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import zlib from 'node:zlib'; import { decode, encode } from '../textures/png.mjs';
const HOME = os.homedir(), DATA = process.env.APPDATA || (process.platform === 'darwin' ? HOME + '/Library/Application Support' : HOME);
/** File name -> [26, 3, 0] or [1, 21, 11]; null for snapshots, mod loaders and other files. */
const ver = f => { const m = path.basename(f).match(/^(?:minecraft-)?(\d+)\.(\d+)(?:\.(\d+))?(?:-client)?\.jar$/); return m && [+m[1], +m[2], +m[3] || 0]; };
const newer = (a, b) => { const x = ver(a), y = ver(b); return y[0] - x[0] || y[1] - x[1] || y[2] - x[2]; };
export const VERSIONS = 'Minecraft Java 1.20 or newer';
/** Can the engine read this jar? Asks for the pictures that moved between versions. */
const readable = f => { try { const t = gameTextures(openJar(f)); return MOVED.every(t); } catch { return false; } };
export function findJar() {
  const own = process.env.MC_JAR; if (own) { if (!fs.existsSync(own) || !fs.statSync(own).isFile()) throw Error('MC_JAR names a file that is not there: ' + own); if (!readable(own)) throw Error(`MC_JAR is not the client .jar of ${VERSIONS}: ${own}`); return own; } const out = [];
  for (const d of [path.join(DATA, process.platform === 'darwin' ? 'minecraft' : '.minecraft', 'versions'), path.join(HOME, '.minecraft/versions'), path.join(DATA, 'PrismLauncher/libraries/com/mojang/minecraft'), path.join(HOME, '.local/share/PrismLauncher/libraries/com/mojang/minecraft')])
    if (fs.existsSync(d)) for (const v of fs.readdirSync(d)) { const p = path.join(d, v); if (fs.statSync(p).isDirectory()) for (const f of fs.readdirSync(p)) if (ver(f)) out.push(path.join(p, f)); }
  const ok = out.filter(f => { const v = ver(f); return v[0] > 1 || v[1] >= 20; }).sort(newer).find(readable); // the newest one that has every picture
  if (!ok) throw Error(`${VERSIONS} not found. Launch it once in the Minecraft launcher, set MC_JAR to its client .jar, or choose the generated textures: node make.mjs setup --textures generated`);
  return ok;
}
export function openJar(file) {
  const b = fs.readFileSync(file); let e = b.length - 22; while (b.readUInt32LE(e) !== 0x06054b50) e--; let p = b.readUInt32LE(e + 16); const n = b.readUInt16LE(e + 10), idx = new Map();
  for (let i = 0; i < n; i++) { const l = b.readUInt16LE(p + 28); idx.set(b.toString('utf8', p + 46, p + 46 + l), [b.readUInt16LE(p + 10), b.readUInt32LE(p + 20), b.readUInt32LE(p + 42)]); p += 46 + l + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32); }
  return name => { const q = idx.get(name); if (!q) return null; const s = q[2] + 30 + b.readUInt16LE(q[2] + 26) + b.readUInt16LE(q[2] + 28), d = b.subarray(s, s + q[1]); return q[0] ? zlib.inflateRawSync(d) : d; };
}

// ---------- the same pictures under every version's names ----------
const MOVED = ['block/short_grass', 'entity/chicken/temperate_chicken', 'entity/cat/red', 'entity/bed/red', 'environment/celestial/moon/full_moon'];
const OLD = { 'block/short_grass': 'block/grass', 'entity/chicken/temperate_chicken': 'entity/chicken' };
/** Copies a w x h piece of one picture into another; to(x, y) says where each pixel goes. */
const put = (from, sx, sy, w, h, into, dx, dy, to = (x, y) => [x, y]) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [a, b] = to(x, y), i = ((sy + y) * from.width + sx + x) * 4; into.data.set(from.data.subarray(i, i + 4), ((dy + b) * into.width + dx + a) * 4); } };
const blank = (width, height) => ({ width, height, data: new Uint8Array(width * height * 4) });
/** 26.2 cut the bed into one picture per side. This puts them back on the sheet the bed model uses. */
function bedSheet(get, colour) {
  const out = blank(64, 64), pic = n => { const b = get('block/' + n); return b && decode(b); }, down = pic('bed_down'), north = pic('bed_head_north'), south = pic(colour + '_bed_foot_south'); if (!down || !north || !south) return null;
  for (const [end, v] of [['head', 0], ['foot', 22]]) {
    const [up, west, east] = ['up', 'west', 'east'].map(k => pic(`${colour}_bed_${end}_${k}`)); if (!up || !west || !east) return null;
    put(up, 0, 0, 16, 16, out, 6, v + 6); put(down, 0, 0, 16, 16, out, 28, v + 6, (x, y) => [15 - x, 15 - y]);
    put(west, 0, 7, 16, 6, out, 0, v + 6, (x, y) => [5 - y, x]); put(east, 0, 7, 16, 6, out, 22, v + 6, (x, y) => [y, 15 - x]);
  }
  put(north, 0, 7, 16, 6, out, 6, 0, (x, y) => [15 - x, 5 - y]); put(south, 0, 7, 16, 6, out, 22, 22, (x, y) => [x, 5 - y]); return encode(out);
}
/** jar -> texture(name) -> PNG or null. Stories use the 1.21.11 names; older and newer games keep the same pictures elsewhere. */
export function gameTextures(jar) {
  const get = n => jar(`assets/minecraft/textures/${n}.png`);
  return n => {
    const now = get(n); if (now) return now; if (OLD[n]) { const old = get(OLD[n]); if (old) return old; }
    let m; if (n === 'environment/celestial/moon/full_moon') { const b = get('environment/moon_phases'); if (!b) return null; const out = blank(32, 32); put(decode(b), 0, 0, 32, 32, out, 0, 0); return encode(out); } // until 1.21.10: eight moons on one sheet, the full one first
    if (m = n.match(/^entity\/equipment\/humanoid(_leggings)?\/(\w+)$/)) return get(`models/armor/${m[2]}_layer_${m[1] ? 2 : 1}`); // until 1.21.1
    if (m = n.match(/^entity\/bed\/(\w+)$/)) return bedSheet(get, m[1]);
    if (m = n.match(/^entity\/(\w+)\/(\w+)$/)) return get(`entity/${m[1]}/${m[1]}_${m[2]}`) || get(`entity/${m[1]}/${m[1]}_${m[2].replace('_' + m[1], '')}`); // 26.1: cat/red became cat/cat_red, chicken/temperate_chicken became chicken/chicken_temperate
    return null;
  };
}

/** Skins saved in the user's own launcher: [{ name, png }]. Only read when the user asks for one of them. */
export function launcherSkins() {
  const f = path.join(DATA, process.platform === 'darwin' ? 'minecraft' : '.minecraft', 'launcher_custom_skins.json'); if (!fs.existsSync(f)) return [];
  return Object.values(JSON.parse(fs.readFileSync(f, 'utf8')).customSkins || {}).filter(q => q.skinImage && q.name).map(q => ({ name: q.name, png: Buffer.from(q.skinImage.split(',').pop(), 'base64') }));
}
