// The soundtrack: sounds and songs from the user's own Minecraft, or our generated ones (audio/synth.mjs). Same names, same story file.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { spawn } from 'node:child_process';
import ff from '@ffmpeg-installer/ffmpeg';
import * as synth from './synth.mjs';
const SR = 44100, TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = x => (x = clamp(x, 0, 1)) * x * (3 - 2 * x);
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** Short names -> [game event, volume, pitch]. Any raw event name such as 'entity.cat.hiss' also works. */
export const NAMES = {
  knock: ['entity.zombie.attack_wooden_door', 1, 1.15], softknock: ['block.wood.hit', 1.1, .8], door: ['block.wooden_door.open', .9], shut: ['block.wooden_door.close', 1],
  step: ['block.wood.step', .5], grass: ['block.grass.step', .5], gravel: ['block.gravel.step', .5], wood: ['block.wood.place', .7], stone: ['block.stone.place', .7], pop: ['entity.item.pickup', .6],
  cloth: ['block.wool.step', .5], hurt: ['entity.player.hurt', .8], sweep: ['entity.player.attack.sweep', .7], ignite: ['item.flintandsteel.use', .9], lampon: ['block.beacon.activate', .55, 1.2], fizzle: ['block.fire.extinguish', .5],
  thunder: ['entity.lightning_bolt.thunder', 1.2], rubble: ['entity.generic.explode', 1.1], boom: ['entity.generic.explode', 1.3, .9], splash: ['entity.generic.splash', .6], swim: ['entity.player.swim', .6],
  cluck: ['entity.chicken.ambient', .7], meow: ['entity.cat.ambient', .7], hiss: ['entity.cat.hiss', .8], purr: ['entity.cat.purr', .8], fuse: ['entity.creeper.primed', 1], creeper: ['entity.creeper.hurt', .6, .9],
  clink: ['block.glass.break', .25, 1.7], thud: ['block.stone.place', 1, .6], horn: ['item.goat_horn.sound.0', .5], whoosh: ['entity.phantom.flap', .45, .8], gull: ['entity.parrot.ambient', .3], fish: ['entity.cod.flop', .7], cake: ['block.cake.add_candle', .9],
  stare: ['entity.enderman.stare', .45], teleport: ['entity.enderman.teleport', .5, .6], heart: ['entity.warden.heartbeat', 1], cave: ['ambient.cave', .8], curse: ['entity.elder_guardian.curse', .5], bell: ['block.note_block.bell', .5], place: ['block.grass.place', .7], eat: ['entity.generic.eat', .6],
};
const AMB = { sea: ['block.water.ambient', .8], water: ['block.water.ambient', 1], rain: ['weather.rain', 1], wind: ['item.elytra.flying', .35], fire: ['block.fire.ambient', .7], cave: ['ambient.underwater.loop', .6], heart: ['entity.warden.heartbeat', 1] };
const INST = { box: ['iron_xylophone', 66, .55], piano: ['harp', 66, .6], harp: ['harp', 66, .6], bass: ['bass', 42, .7], drum: ['basedrum', 40, .7], bell: ['bell', 90, .4], guitar: ['guitar', 54, .6], flute: ['flute', 78, .4], snare: ['snare', 60, .4], hat: ['hat', 60, .3], didge: ['didgeridoo', 42, .6] };

function openSounds() {
  const H = os.homedir(), D = process.env.APPDATA || (process.platform === 'darwin' ? H + '/Library/Application Support' : H), found = [];
  for (const d of [process.env.MC_ASSETS, path.join(D, 'PrismLauncher/assets'), path.join(D, process.platform === 'darwin' ? 'minecraft/assets' : '.minecraft/assets'), path.join(H, '.minecraft/assets'), path.join(H, '.local/share/PrismLauncher/assets')]) {
    const x = d && path.join(d, 'indexes'); if (x && fs.existsSync(x)) for (const f of fs.readdirSync(x)) { const m = f.match(/^(?:(\d+)|1\.(\d+)(?:\.\d+)?)\.json$/); if (m && (m[1] || +m[2] >= 8)) found.push([m[1] ? +m[1] : m[2] - 100, d, path.join(x, f)]); } // 1.8.json to 1.19.json, then 1.json, 2.json and so on
  }
  for (const [, dir, f] of found.sort((a, b) => b[0] - a[0])) {
    const o = JSON.parse(fs.readFileSync(f)).objects, file = k => o[k] && path.join(dir, 'objects', o[k].hash.slice(0, 2), o[k].hash), s = file('minecraft/sounds.json');
    if (s && fs.existsSync(s)) return { file, ev: JSON.parse(fs.readFileSync(s)) };
  }
  throw Error('Minecraft sounds not found. Launch Minecraft Java 1.8 or newer once, or set MC_ASSETS to its assets folder.');
}
/** What these songs were called until 1.20.1. */
const OLD_SONGS = { minecraft: 'calm1', clark: 'calm2', sweden: 'calm3', subwoofer_lullaby: 'hal1', living_mice: 'hal2', haggstrom: 'hal3', danny: 'hal4', dry_hands: 'piano1', wet_hands: 'piano2', mice_on_venus: 'piano3', key: 'nuance1', oxygene: 'nuance2' };
/** Song or disc from the installed game, such as 'records/pigstep' or 'music/game/sweden'. */
export const songFile = n => { const S = openSounds(), at = k => S.file(`minecraft/sounds/${k}.ogg`), p = at(n) || (OLD_SONGS[n.slice(11)] && at('music/game/' + OLD_SONGS[n.slice(11)])); if (!p || !fs.existsSync(p)) throw Error('song not in this Minecraft install: ' + n); return p; };
export const decodeRaw = (f, sr, ch, from = 0, len = 0) => new Promise((ok, no) => { const p = spawn(ff.path, ['-loglevel', 'error', '-ss', from, '-i', f.replaceAll('\\', '/'), ...(len ? ['-t', len] : []), '-f', 'f32le', '-ac', ch, '-ar', sr, '-']), b = []; p.stdout.on('data', d => b.push(d)); p.on('error', no); p.on('close', c => { if (c) return no(Error('cannot decode ' + f)); const d = Buffer.concat(b); ok(new Float32Array(d.buffer.slice(d.byteOffset, d.byteOffset + (d.length >> 2 << 2)))); }); });
const decode = f => new Promise((ok, no) => { const p = spawn(ff.path, ['-loglevel', 'error', '-i', f.replaceAll('\\', '/'), '-f', 'f32le', '-ac', '1', '-ar', SR, '-']), b = []; p.stdout.on('data', d => b.push(d)); p.on('error', no); p.on('close', c => { if (c) return no(Error('cannot decode ' + f)); const d = Buffer.concat(b); ok(new Float32Array(d.buffer.slice(d.byteOffset, d.byteOffset + (d.length >> 2 << 2)))); }); });

export const hasSounds = () => { try { openSounds(); return true; } catch { return false; } };
/** Older names and the closest older sound, for the sounds the engine uses by name. */
const OLD_EVENTS = { 'entity.zombie.attack_wooden_door': 'entity.zombie.attack_door_wood mob.zombie.wood', 'block.wood.hit': 'step.wood', 'block.wooden_door.open': 'random.door_open', 'block.wooden_door.close': 'random.door_close', 'block.wool.step': 'block.cloth.step step.cloth', 'entity.item.pickup': 'random.pop', 'entity.player.hurt': 'game.player.hurt', 'item.flintandsteel.use': 'fire.ignite', 'block.fire.extinguish': 'random.fizz', 'entity.lightning_bolt.thunder': 'entity.lightning.thunder ambient.weather.thunder', 'entity.generic.explode': 'random.explode', 'entity.generic.splash': 'game.player.swim.splash', 'entity.player.splash': 'game.player.swim.splash', 'entity.player.swim': 'game.player.swim', 'entity.generic.eat': 'random.eat', 'entity.cat.ambient': 'mob.cat.meow', 'entity.creeper.primed': 'creeper.primed', 'entity.creeper.hurt': 'mob.creeper.say', 'entity.enderman.teleport': 'entity.endermen.teleport mob.endermen.portal', 'entity.iron_golem.attack': 'entity.irongolem.attack mob.irongolem.throw', 'entity.iron_golem.step': 'entity.irongolem.step mob.irongolem.walk', 'entity.elder_guardian.curse': 'mob.guardian.curse', 'entity.arrow.shoot': 'random.bow', 'entity.arrow.hit': 'random.bowhit', 'ambient.cave': 'ambient.cave.cave', 'block.water.ambient': 'liquid.water', 'weather.rain': 'ambient.weather.rain', 'block.fire.ambient': 'fire.fire', 'block.note_block.basedrum': 'block.note.basedrum note.bd', 'block.glass.break': 'dig.glass', 'block.anvil.land': 'random.anvil_land', 'block.chest.open': 'random.chestopen', 'block.chest.close': 'random.chestclosed', 'entity.player.attack.sweep': 'random.bow', 'entity.phantom.flap': 'entity.enderdragon.flap mob.enderdragon.wings', 'entity.cod.flop': 'entity.guardian.flop mob.guardian.flop', 'block.beacon.activate': 'entity.experience_orb.pickup random.orb', 'ambient.underwater.loop': 'block.water.ambient liquid.water', 'entity.player.attack.crit': 'random.successful_hit', 'entity.player.attack.knockback': 'random.successful_hit', 'entity.player.attack.strong': 'random.successful_hit', 'item.shield.block': 'mob.zombie.wood', 'item.shield.break': 'random.break', 'item.mace.smash_ground': 'entity.generic.explode random.explode', 'item.mace.smash_ground_heavy': 'entity.generic.explode random.explode', 'item.trident.hit': 'entity.arrow.hit random.bowhit', 'item.trident.thunder': 'entity.lightning.thunder ambient.weather.thunder', 'entity.player.splash.high_speed': 'entity.player.splash game.player.swim.splash', 'entity.generic.big_fall': 'game.player.hurt.fall.big', 'block.anvil.place': 'random.anvil_land', 'block.deepslate_bricks.break': 'block.stone.break dig.stone' };
const MOBS = { iron_golem: 'irongolem', enderman: 'endermen', ender_dragon: 'enderdragon', magma_cube: 'magmacube' };
function oldEvents(ev) {
  const out = (OLD_EVENTS[ev] || '').split(' ').filter(Boolean); let m;
  if (m = ev.match(/^block\.(\w+)\.(step|hit|fall|place|break)$/)) out.push(({ place: 'dig', break: 'dig' }[m[2]] || 'step') + '.' + (m[1] === 'wool' ? 'cloth' : m[1]));
  if (/^item\.armor\.equip/.test(ev)) out.push('item.armor.equip_diamond', 'block.cloth.step', 'step.cloth');
  if (m = ev.match(/^block\.note_block\.(\w+)$/)) out.push('block.note.' + m[1], 'note.' + m[1]);
  if (m = ev.match(/^entity\.(\w+)\.(\w+)$/)) { const n = MOBS[m[1]] || m[1]; out.push(`entity.${n}.${m[2]}`, ...({ ambient: ['say', 'idle'], hurt: ['hurt', 'hit'] }[m[2]] || [m[2]]).map(k => `mob.${n}.${k}`)); }
  return out;
}
/** One interface for both sources: list(event) -> ids, pcm(id) -> mono samples, song(name, from, seconds) -> stereo samples. */
function source() {
  if (globalThis.STUDIO?.sounds !== 'minecraft') return { label: 'generated', list: ev => Array.from({ length: synth.VARIANTS }, (_, i) => ev + '#' + i), pcm: async id => { const [ev, i] = id.split('#'); return synth.sound(ev, +i); }, song: async (n, from, d) => synth.song(n, from, d) };
  const S = openSounds(), old = !S.ev['music_disc.tears'], // before 1.21.6 some sounds are missing: they stay silent
    list = ev => { const e = S.ev[ev] || oldEvents(ev).map(k => S.ev[k]).find(Boolean); if (!e && old) return []; if (!e) throw Error('unknown Minecraft sound: ' + ev); return e.sounds.flatMap(x => x.type === 'event' ? list(x.name.replace('minecraft:', '')) : [(x.name || x).replace('minecraft:', '')]); };
  return { label: 'Minecraft', list, pcm: async id => { const p = S.file(`minecraft/sounds/${id}.ogg`); if (!p || !fs.existsSync(p)) throw Error('sound file missing: ' + id); return decode(p); }, song: async (n, from, d) => { let f; try { f = songFile(n); } catch (e) { if (!old) throw e; const m = n.startsWith('records/') ? 'music/game/end/boss' : 'music/game/sweden'; console.log(`${n} is not in this Minecraft, so ${m} plays instead`); f = songFile(m); } return decodeRaw(f, SR, 2, from, d); } };
}
/** Sounds and songs of a story that this Minecraft does not have. */
export function soundGaps(story, code) {
  if (globalThis.STUDIO?.sounds !== 'minecraft') return []; const S = source(), out = new Set();
  for (const s of story.shots) for (const [, n] of s.sfx || []) { const [ev] = NAMES[n] || [n]; if (!S.list(ev).length) out.add(`not in this Minecraft: the sound ${n}, stays silent`); }
  for (const [n] of code.matchAll(/\b(?:records|music)\/[a-z0-9_]+(?:\/[a-z0-9_]+)*/g)) try { songFile(n); } catch { out.add(`not in this Minecraft: the song ${n}, another one plays`); }
  return [...out];
}
export async function mixdown(story, out) {
  const S = source(), at = {}; let a = 0;
  const shots = story.shots.map(s => { at[s.id] = a; if (s.key) at[s.key] = a; const o = { ...s, a }; a += s.d; return o; }), N = Math.ceil(a * SR);
  const files = S.list;
  const todo = [], notes = [];
  shots.forEach(s => (s.sfx || []).forEach(([t, n, g = 1, pan = 0, p = 1], i) => { const [ev, v = 1, q = 1] = NAMES[n] || [n]; const f = files(ev), pick = f[Math.floor(rng((s.a * 97 + t * 31 + i * 7) * 13 | 0)() * f.length)]; if (pick) todo.push({ f: pick, t: s.a + t, g: g * v, pan, rate: n === 'bell' ? (p === 1 ? 1 : 2 ** ((p - 90) / 12)) : p * q, wet: .16 }); }));
  story.score?.({ at, total: a, note: (inst, t, m, d = 1, g = 1, pan = 0) => { if (inst === 'pad') return notes.push([t, m, d, g, pan]); let [ev, base, v] = INST[inst], f = files('block.note_block.' + ev)[0]; if (!f) { [ev, base] = base < 50 ? ['bass', 42] : ['harp', 66]; f = files('block.note_block.' + ev)[0]; } if (f) todo.push({ f, t, g: g * v, pan, rate: inst === 'drum' || inst === 'snare' || inst === 'hat' ? 1 : 2 ** ((m - base) / 12), wet: .3 }); } });
  const amb = Object.keys(AMB).filter(k => shots.some(s => s.amb?.[k]) && files(AMB[k][0]).length), buf = {}, need = [...new Set([...todo.map(x => x.f), ...amb.map(k => files(AMB[k][0])[0])])];
  for (let i = 0; i < need.length; i += 12) await Promise.all(need.slice(i, i + 12).map(async f => { const b = await S.pcm(f); let pk = 1e-6; for (const v of b) pk = Math.max(pk, Math.abs(v)); for (let j = 0; j < b.length; j++) b[j] *= .8 / pk; buf[f] = b; }));
  const L = new Float32Array(N), R = new Float32Array(N), send = new Float32Array(N);
  for (const { f, t, g, pan, rate, wet } of todo) { const b = buf[f], o = Math.round(t * SR), gl = g * Math.sqrt(.5 - pan / 2), gr = g * Math.sqrt(.5 + pan / 2), n = Math.floor((b.length - 1) / rate); for (let i = Math.max(0, -o); i < n && o + i < N; i++) { const x = i * rate, j = x | 0, v = b[j] + (b[j + 1] - b[j]) * (x - j); L[o + i] += v * gl; R[o + i] += v * gr; send[o + i] += v * g * wet; } }
  for (const [t, m, d, g, pan] of notes) { // soft string bed under the note blocks (the game has no sustained instrument)
    const f = 440 * 2 ** ((m - 69) / 12), o = Math.round(t * SR), n = Math.round((d + 1.2) * SR), ph = [0, .3, .6], de = [.997, 1, 1.004]; let y = 0; const k = 1 - Math.exp(-TAU * 750 / SR);
    for (let i = 0; i < n && o + i < N; i++) { let s = 0; for (let j = 0; j < 3; j++) { ph[j] += f * de[j] / SR; s += (ph[j] % 1) * 2 - 1; } y += k * (s - y); const q = i / SR, v = y * .06 * g * Math.min(1, q / .8) * clamp((d + 1.2 - q) / 1.2, 0, 1); if (o + i >= 0) { L[o + i] += v * (1 - pan * .5); R[o + i] += v * (1 + pan * .5); send[o + i] += v * .5; } } }
  for (const k of amb) { // loops with a crossfaded seam
    const b = buf[files(AMB[k][0])[0]], v = AMB[k][1], x = Math.min(SR / 4 | 0, b.length >> 2), T = b.length - x, at2 = i => { const j = i % T; return j < x && i >= T ? b[j] * j / x + b[T + j] * (1 - j / x) : b[j]; }; let g = shots[0].amb?.[k] || 0, si = 0;
    for (let i = 0; i < N; i++) { while (si < shots.length - 1 && i / SR >= shots[si + 1].a) si++; g += ((shots[si].amb?.[k] || 0) - g) * 1e-4; if (g > 1e-4) { const q = T >> 2, two = k === 'rain'; L[i] += (two ? (at2(i) + at2(i + q * 2)) * .71 : at2(i)) * g * v; R[i] += (two ? (at2(i + q) + at2(i + q * 3)) * .71 : at2(i + (T >> 1))) * g * v; } } }
  const songs = story.music?.({ at, total: a }) || []; // [{ song, t, from, d, gain, in, out, muffle, join, close, ring }]
  for (const s of songs) { let x = await S.song(s.song, s.from || 0, s.d);
    if (s.join) { // [x, y]: at x seconds in the song go straight to y, on the same beat, so that its own ending arrives in time
      const [p, q] = s.join, k = Math.round((p - (s.from || 0)) * SR), c = SR * .07 | 0, y = await S.song(s.song, q, s.d - k / SR), z = new Float32Array(k * 2 + y.length); z.set(x.subarray(0, k * 2)); for (let i = 0; i < y.length; i++) { const w = Math.min(1, (i >> 1) / c); z[k * 2 + i] = y[i] * w + ((i >> 1) < c ? x[k * 2 + i] * (1 - w) : 0); } x = z; }
    const n = x.length >> 1, o = Math.round(s.t * SR); let e = 0; for (const v of x) e += v * v; const g = (s.gain ?? 1) * .115 / Math.sqrt(e / x.length + 1e-9); let yl = 0, yr = 0; const tail = s.ring ? new Float32Array(n + Math.round(s.ring * 1.6 * SR)) : null; let k = s.muffle ? 1 - Math.exp(-TAU * s.muffle / SR) : 1;
    for (let i = 0; i < n && o + i < N; i++) { const q = i / SR, c = s.close, m = c ? smooth((q - c.at) / c.over) : 0, v = g * clamp(q / (s.in || .02), 0, 1) * smooth((s.d - q) / (s.out || .05)) * (1 - m * (1 - (c?.gain ?? 1))); if (c) k = m > 0 ? 1 - Math.exp(-TAU * 16000 * (c.hz / 16000) ** m / SR) : 1; // close: the song sinks away behind a wall
      if (tail) { const w = g * smooth((q - s.d + 1.4) / 1.2) * clamp((s.d - q) / .03, 0, 1); tail[i] = (x[i * 2] + x[i * 2 + 1]) * .5 * w * (1 - m * (1 - (c?.gain ?? 1))); } yl += k * (x[i * 2] - yl); yr += k * (x[i * 2 + 1] - yr); if (o + i >= 0) { L[o + i] += yl * v; R[o + i] += yr * v; } }
    if (tail) for (const [ch, sp] of [[L, 0], [R, 37]]) { // ring: the last notes die away in a big hall for that many seconds instead of stopping
      const w = new Float32Array(tail.length); for (const N0 of [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116]) { const D = N0 * 2 + sp, b = new Float32Array(D), fb = 10 ** (-3 * D / SR / s.ring); let j = 0, z = 0; for (let i = 0; i < w.length; i++) { const y = b[j]; z = y * .72 + z * .28; b[j] = tail[i] + z * fb; w[i] += y * .11; if (++j === D) j = 0; } }
      for (const D of [556, 441, 341]) { const b = new Float32Array(D + sp); let j = 0; for (let i = 0; i < w.length; i++) { const y = b[j], v = w[i] + y * .5; b[j] = v; w[i] = y - v * .5; if (++j === b.length) j = 0; } }
      for (let i = 0; i < w.length && o + i < N; i++) if (o + i >= 0) ch[o + i] += w[i]; } }
  for (const [o, sp] of [[L, 0], [R, 41]]) { // small room
    const w = new Float32Array(N); for (const n of [1187, 1531, 1753, 2051]) { const b = new Float32Array(n + sp); let j = 0, z = 0; for (let i = 0; i < N; i++) { const y = b[j]; z = y * .65 + z * .35; b[j] = send[i] + z * .78; w[i] += y * .25; if (++j === b.length) j = 0; } }
    for (let i = 0; i < N; i++) o[i] += w[i]; }
  let pk = 0, sq = 0; for (let i = 0; i < N; i++) { const t = i / SR, f = Math.min(1, t * 8, (a - t) * 1.2); L[i] = Math.tanh(L[i]) * f; R[i] = Math.tanh(R[i]) * f; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
  const g = .72 / pk, b = Buffer.alloc(44 + N * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) { sq += (L[i] * g) ** 2; b.writeInt16LE(L[i] * g * 32767 | 0, 44 + i * 4); b.writeInt16LE(R[i] * g * 32767 | 0, 46 + i * 4); }
  fs.writeFileSync(out, b); return `${a.toFixed(1)}s, ${need.length} ${S.label} sounds, ${songs.length} songs, rms ${(10 * Math.log10(sq / N)).toFixed(1)} dBFS`;
}
