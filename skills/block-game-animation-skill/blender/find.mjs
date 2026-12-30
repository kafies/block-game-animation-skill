// Finds Blender on this computer. BLENDER=<path to the program> wins over everything.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawnSync } from 'node:child_process';
const HOME = os.homedir(), ls = d => { try { return fs.readdirSync(d).map(f => path.join(d, f)); } catch { return []; } };
function steam() { // every Steam library, wherever it was put
  const roots = ['C:/Program Files (x86)/Steam', HOME + '/.steam/steam', HOME + '/.local/share/Steam', HOME + '/Library/Application Support/Steam'], libs = [...roots];
  for (const r of roots) try { for (const m of fs.readFileSync(path.join(r, 'steamapps/libraryfolders.vdf'), 'utf8').matchAll(/"path"\s+"([^"]+)"/g)) libs.push(m[1].replaceAll('\\\\', '/')); } catch { /* no Steam there */ }
  return libs.flatMap(r => ['blender.exe', 'blender', 'Blender.app/Contents/MacOS/Blender'].map(f => path.join(r, 'steamapps/common/Blender', f)));
}
const isFile = p => { try { return fs.statSync(p).isFile(); } catch { return false; } };
const version = exe => { const r = spawnSync(exe, ['--version'], { encoding: 'utf8', timeout: 60000 }), m = /Blender (\d+)\.(\d+)/.exec(r.stdout || ''); return m ? [+m[1], +m[2]] : null; };
/** Tested with 4.2 and 4.5 LTS. Blender 5 changed the parts that render.py uses. */
const fits = v => v[0] === 4 && v[1] >= 2;
/** { exe, version, ok }: the newest Blender that fits, else one that does not, else null. */
export function findBlender() {
  const own = process.env.BLENDER, all = own ? [own] : [
    ...ls('C:/Program Files/Blender Foundation').map(d => path.join(d, 'blender.exe')), ...steam(),
    '/Applications/Blender.app/Contents/MacOS/Blender', HOME + '/Applications/Blender.app/Contents/MacOS/Blender', '/usr/bin/blender', '/usr/local/bin/blender', '/snap/bin/blender',
    ...(process.env.PATH || '').split(path.delimiter).filter(Boolean).flatMap(d => ['blender.exe', 'blender'].map(f => path.join(d, f)))];
  const found = [...new Set(all.filter(isFile).map(p => path.resolve(p)))].map(exe => ({ exe, v: version(exe) })).filter(b => b.v).sort((a, b) => fits(b.v) - fits(a.v) || b.v[0] - a.v[0] || b.v[1] - a.v[1])[0];
  return found ? { exe: found.exe, version: found.v.join('.'), ok: fits(found.v) } : null;
}
