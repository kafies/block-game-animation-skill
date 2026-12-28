// Reads files straight out of the user's own installed Minecraft client jar. Nothing from the game is stored in this repo.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import zlib from 'node:zlib';
const HOME = os.homedir(), DATA = process.env.APPDATA || (process.platform === 'darwin' ? HOME + '/Library/Application Support' : HOME);
const ver = f => (path.basename(f).match(/^(?:minecraft-)?1\.(\d+)(?:\.(\d+))?(?:-client)?\.jar$/) || []).slice(1).map(n => +n || 0);
export function findJar() {
  const own = process.env.MC_JAR; if (own) { if (!fs.existsSync(own) || !fs.statSync(own).isFile()) throw Error('MC_JAR names a file that is not there: ' + own); return own; } const out = [];
  for (const d of [path.join(DATA, process.platform === 'darwin' ? 'minecraft' : '.minecraft', 'versions'), path.join(HOME, '.minecraft/versions'), path.join(DATA, 'PrismLauncher/libraries/com/mojang/minecraft'), path.join(HOME, '.local/share/PrismLauncher/libraries/com/mojang/minecraft')])
    if (fs.existsSync(d)) for (const v of fs.readdirSync(d)) { const p = path.join(d, v); if (fs.statSync(p).isDirectory()) for (const f of fs.readdirSync(p)) if (ver(f).length) out.push(path.join(p, f)); }
  const ok = out.filter(f => { const v = ver(f); return v[0] === 21 && v[1] >= 5; }).sort((a, b) => ver(b)[1] - ver(a)[1]); // 1.21.5+ has this file layout
  if (!ok.length) throw Error('Minecraft Java 1.21.5 to 1.21.x not found. Launch that version once in the Minecraft launcher, set MC_JAR to its client .jar, or choose the generated textures: node make.mjs setup --textures generated');
  return ok[0];
}
export function openJar(file) {
  const b = fs.readFileSync(file); let e = b.length - 22; while (b.readUInt32LE(e) !== 0x06054b50) e--; let p = b.readUInt32LE(e + 16); const n = b.readUInt16LE(e + 10), idx = new Map();
  for (let i = 0; i < n; i++) { const l = b.readUInt16LE(p + 28); idx.set(b.toString('utf8', p + 46, p + 46 + l), [b.readUInt16LE(p + 10), b.readUInt32LE(p + 20), b.readUInt32LE(p + 42)]); p += 46 + l + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32); }
  return name => { const q = idx.get(name); if (!q) return null; const s = q[2] + 30 + b.readUInt16LE(q[2] + 26) + b.readUInt16LE(q[2] + 28), d = b.subarray(s, s + q[1]); return q[0] ? zlib.inflateRawSync(d) : d; };
}

/** Skins saved in the user's own launcher: [{ name, png }]. Only read when the user asks for one of them. */
export function launcherSkins() {
  const f = path.join(DATA, process.platform === 'darwin' ? 'minecraft' : '.minecraft', 'launcher_custom_skins.json'); if (!fs.existsSync(f)) return [];
  return Object.values(JSON.parse(fs.readFileSync(f, 'utf8')).customSkins || {}).filter(q => q.skinImage && q.name).map(q => ({ name: q.name, png: Buffer.from(q.skinImage.split(',').pop(), 'base64') }));
}
