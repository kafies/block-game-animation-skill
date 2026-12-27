// Our own sounds and music, made of noise and sine waves, for people without Minecraft. Nothing is sampled.
// sound('block.wood.step', 1) -> Float32Array, mono, 44100 Hz. song(name, from, seconds) -> stereo Float32Array.
const SR = 44100, TAU = Math.PI * 2, { sin, exp, min, max, floor, abs, tanh } = Math;
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const make = (d, fn) => { const o = new Float32Array(d * SR | 0); for (let i = 0; i < o.length; i++) o[i] = fn(i / SR, i); return o; };
const add = (a, b, at = 0, g = 1) => { const n = at * SR | 0, o = a.length >= n + b.length ? a : (() => { const q = new Float32Array(n + b.length); q.set(a); return q; })(); for (let i = 0; i < b.length; i++) o[n + i] += b[i] * g; return o; };
const env = (t, a, d) => min(1, t / a) * exp(-t / d);
/** Noise between two frequencies; f may move with time. */
const noise = (r, d, lo, hi, amp) => { let a = 0, b = 0, c = 0; return make(d, t => { const h = typeof hi === 'function' ? hi(t) : hi, k = 1 - exp(-TAU * h / SR), l = 1 - exp(-TAU * lo / SR); a += k * (r() * 2 - 1 - a); b += k * (a - b); c += l * (b - c); return (b - c) * amp(t); }); };
const tone = (d, f, amp, parts = [[1, 1]]) => { const ph = parts.map(() => 0); return make(d, t => { const q = typeof f === 'function' ? f(t) : f; let s = 0; parts.forEach(([m, g], i) => { ph[i] += q * m / SR; s += sin(ph[i] * TAU) * g; }); return s * amp(t); }); };
const voice = (r, d, f, lo, amp, rough = 0) => { let ph = 0, y = 0, z = 0; return make(d, t => { ph += f(t) * (1 + rough * (r() - .5)) / SR; const s = (ph % 1) * 2 - 1, k = 1 - exp(-TAU * lo(t) / SR); y += k * (s - y); z += k * (y - z); return z * amp(t); }); };
const KEY = { harp: 66, iron_xylophone: 66, bass: 42, bell: 90, guitar: 54, flute: 78, didgeridoo: 42 }, hz = m => 440 * 2 ** ((m - 69) / 12);

const step = (r, hi, d = .05, lo = 120) => noise(r, .22, lo, hi * (.85 + r() * .3), t => env(t, .002, d) * 3);
const metal = (r, base, d, g = 1) => { let o = tone(d * 3, base, t => env(t, .001, d) * .5 * g, [1, 2.32, 3.87, 5.13, 6.71].map((m, i) => [m * (1 + (r() - .5) * .02), 1 / (1 + i * .7)])); return add(o, noise(r, .08, 2500, 9000, t => env(t, .001, .012) * 2)); };
const boom = (r, d, hi) => add(noise(r, d * 3.2, 25, t => 90 + hi * exp(-t / (d * .35)), t => env(t, .004, d) * 5), tone(d, t => 34 + 50 * exp(-t * 9), t => env(t, .003, d * .4) * .9));
const loop = (r, d, lo, hi, wob) => noise(r, d, lo, hi, t => 1.4 * (1 + wob * sin(t * TAU / d * 2)));
const KIND = [ // first match wins
  [/note_block\.(\w+)/, (r, m) => { const n = m[1], b = KEY[n]; if (!b) return n === 'basedrum' ? boom(r, .09, 500) : noise(r, .3, n === 'hat' ? 6000 : 900, n === 'hat' ? 14000 : 7000, t => env(t, .001, n === 'hat' ? .02 : .06) * 3); const f = hz(b); if (n === 'flute') return tone(1.1, t => f * (1 + .004 * sin(t * 32)), t => min(1, t / .05) * max(0, 1 - t / 1.1) * .6, [[1, 1], [2, .25], [3, .08]]); const d = { harp: .45, iron_xylophone: .5, bass: .35, bell: .8, guitar: .4 }[n] || .5; return tone(d * 4, f, t => env(t, .003, d) * .7, n === 'bell' || n === 'iron_xylophone' ? [[1, 1], [2.76, .4], [5.4, .18]] : [[1, 1], [2, .45], [3, .2], [4, .1]]); }],
  [/heartbeat/, r => { const b = tone(.5, t => 42 + 30 * exp(-t * 30), t => env(t, .008, .09)); return add(add(new Float32Array(SR * .8), b), b, .24, .7); }],
  [/thunder/, r => { let o = boom(r, 1.3, 900); for (let i = 0; i < 6; i++) o = add(o, boom(r, .3 + r() * .4, 500), .15 + r() * 1.4, .5); return o; }], [/explode|smash_ground|anvil\.land/, r => boom(r, .45, 2200)],
  [/weather\.rain/, r => loop(r, 6, 900, 6500, .06)], [/elytra|wind/, r => loop(r, 7, 60, 480, .5)], [/fire\.ambient|campfire/, r => { let o = loop(r, 5, 60, 500, .25); for (let i = 0; i < 46; i++) o = add(o, noise(r, .03, 900, 5000, t => env(t, .0005, .004) * 5), r() * 4.9, .3 + r() * .7); return o; }],
  [/water\.ambient|underwater/, r => { let o = loop(r, 6, 120, 700, .35); for (let i = 0; i < 26; i++) { const f = 300 + r() * 600; o = add(o, tone(.12, t => f * (1 + t * 5), t => env(t, .01, .03) * .16), r() * 5.8); } return o; }], [/splash|swim/, r => noise(r, 1, 200, t => 600 + 4200 * exp(-t * 7), t => env(t, .012, .2) * 3)],
  [/fire\.extinguish|creeper\.primed/, r => noise(r, 1.3, 1800, 9000, t => min(1, t / .06) * max(0, 1 - t / 1.3) ** 1.4 * 2)], [/flintandsteel/, r => add(metal(r, 2600, .03, .5), noise(r, .5, 300, 3000, t => env(t, .05, .12) * 2), .05)],
  [/teleport/, r => tone(.7, t => 900 * exp(-t * 3.2) + 120 + 60 * sin(t * 90), t => env(t, .01, .18) * .8, [[1, 1], [1.51, .5]])], [/stare|curse|ambient\.cave|beacon/, r => tone(3.2, t => 82 + 5 * sin(t * 3), t => min(1, t / .8) * max(0, 1 - t / 3.2), [[1, .8], [1.06, .6], [2.02, .3], [3.17, .2]])],
  [/amethyst|bell\.use|experience/, r => tone(2.2, 1180 * (1 + r() * .2), t => env(t, .002, .5) * .5, [[1, 1], [2.41, .5], [4.1, .25]])], [/horn/, r => voice(r, 2.4, t => 146 * (1 + .01 * sin(t * 30)), t => 900 * min(1, t * 2), t => min(1, t / .25) * max(0, 1 - t / 2.4) * 1.5)],
  [/glass\.break/, r => { let o = new Float32Array(SR * .7); for (let i = 0; i < 14; i++) o = add(o, tone(.25, 2200 + r() * 5200, t => env(t, .001, .04) * .3), r() * .22); return add(o, noise(r, .1, 3000, 12000, t => env(t, .001, .02) * 2)); }],
  [/anvil|shield|trident|equip_(iron|diamond|netherite|chain)|mace|iron_golem\.repair|sword/, r => metal(r, 620 + r() * 260, .16)], [/iron_golem/, r => add(boom(r, .07, 700), metal(r, 240, .06, .35))], [/attack\.(sweep|weak|nodamage)|phantom\.flap|arrow\.shoot/, r => noise(r, .4, 250, t => 500 + 3600 * sin(min(1, t / .3) * Math.PI), t => sin(min(1, t / .34) * Math.PI) ** 2 * 2.4)],
  [/door\.(open|close)/, r => add(voice(r, .28, t => 90 + 260 * t, () => 1400, t => sin(min(1, t / .26) * Math.PI) * .35, .5), step(r, 900, .06), .24, 1.2)], [/attack_wooden_door|wood\.(hit|place|break)/, r => add(step(r, 700, .06, 60), tone(.2, t => 170 * exp(-t * 6), t => env(t, .002, .04) * .7))],
  [/cat\.(ambient|purreow)|meow/, r => voice(r, .7, t => 520 + 260 * sin(min(1, t / .6) * Math.PI), t => 900 + 1700 * sin(min(1, t / .5) * Math.PI), t => sin(min(1, t / .68) * Math.PI) * .9)], [/purr/, r => noise(r, 2.4, 40, 260, t => (.5 + .5 * sin(t * TAU * 25)) * sin(min(1, t / 2.4) * Math.PI) * 3)], [/hiss/, r => noise(r, .8, 2500, 9000, t => env(t, .04, .25) * 2)],
  [/chicken|parrot/, r => { let o = new Float32Array(SR * .5); for (let i = 0; i < 2; i++) o = add(o, voice(r, .13, t => (700 + r() * 6) * (1 - t * 2), () => 2400, t => env(t, .008, .04)), i * .17); return o; }], [/growl|warden|wither|dragon|vindicator|piglin/, r => voice(r, 1.8, t => 52 + 14 * sin(t * 5), t => 380 + 200 * sin(t * 4), t => sin(min(1, t / 1.8) * Math.PI) * 1.6, 1.2)],
  [/scream|screech|enderman/, r => voice(r, .9, t => 380 + 240 * exp(-t * 3) + 30 * sin(t * 80), t => 1800, t => env(t, .03, .3) * 1.2, .6)], [/hurt|knockback|crit|trident\.hit/, r => add(step(r, 1100, .05, 70), tone(.2, t => 140 * exp(-t * 8), t => env(t, .002, .05)))],
  [/pickup|flop|eat|add_candle/, r => tone(.12, t => 420 + 2600 * t, t => env(t, .004, .03))], [/wool|leather|cloth/, r => step(r, 900, .05, 60)], [/grass|snow|leaves/, r => { let o = new Float32Array(SR * .25); for (let i = 0; i < 5; i++) o = add(o, noise(r, .06, 700, 5200, t => env(t, .004, .012) * 2), r() * .09, .5 + r() * .5); return o; }], [/gravel|sand|break/, r => { let o = step(r, 1500, .06); for (let i = 0; i < 7; i++) o = add(o, step(r, 2600, .012, 300), r() * .18, .5); return o; }], [/stone|deepslate|step/, r => step(r, 1900, .03, 200)],
];
export const VARIANTS = 3;
export function sound(ev, i = 0) { for (const [re, fn] of KIND) { const m = ev.match(re); if (m) return fn(rng(hash(ev) + i * 7919), m); } return tone(.15, 500, t => env(t, .003, .03) * .5); }

// ---------- music: chords, a melody that repeats itself, and for the discs drums and a bass ----------
const CHORDS = { calm: [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62], [57, 60, 64], [50, 57, 65], [52, 55, 59], [55, 59, 62]], fight: [[45, 52, 57], [45, 52, 57], [41, 48, 53], [43, 50, 55], [45, 52, 57], [48, 55, 60], [41, 48, 53], [40, 47, 56]] }, SCALE = [57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76];
const pluck = (f, d) => tone(d * 4, f, t => env(t, .004, d) * .5, [[1, 1], [2, .4], [3, .16], [4.01, .07]]);
export function song(name, from, len) {
  const fight = /^records\/|boss|rubedo/.test(name), beat = 60 / (fight ? 132 : 72), bar = beat * 4, L = new Float32Array(len * SR | 0), R = new Float32Array(L.length), S = hash(name), cache = {};
  const put = (key, mk, t, g, pan = 0) => { const b = cache[key] ||= mk(), o = Math.round((t - from) * SR); for (let i = max(0, -o); i < b.length && o + i < L.length; i++) { L[o + i] += b[i] * g * (1 - pan); R[o + i] += b[i] * g * (1 + pan); } };
  const kick = () => boom(rng(1), .07, 300), snare = () => noise(rng(2), .3, 500, 6000, t => env(t, .001, .06) * 2), hat = () => noise(rng(3), .1, 7000, 14000, t => env(t, .001, .015) * 2);
  for (let b = max(0, floor(from / bar) - 2); b * bar < from + len; b++) {
    const c = CHORDS[fight ? 'fight' : 'calm'][b % 8], t0 = b * bar, theme = rng(S + (b % 4) * 31 + (floor(b / 8) % 2) * 5), grow = min(1, .5 + (b % 16) / 16);
    if (fight) { for (let i = 0; i < 8; i++) { put('b' + c[0], () => tone(.5, hz(c[0] - 12), t => env(t, .004, .12) * .8, [[1, 1], [2, .5], [3, .3]]), t0 + i * beat / 2, i % 4 ? .5 : .7); if (b % 16 > 1) put('hat', hat, t0 + i * beat / 2, .16, .3); } for (const i of [0, 2, 2.5]) put('kick', kick, t0 + i * beat, .6); for (const i of [1, 3]) put('snare', snare, t0 + i * beat, .35, -.1); }
    c.forEach((m, i) => put('p' + m, () => tone(bar * 1.3, hz(m), t => min(1, t / .7) * max(0, 1 - t / (bar * 1.3)) * .2, [[1, 1], [1.004, .8], [2, .2]]), t0, fight ? .5 : .8, (i - 1) * .4));
    const n = fight ? 8 : 4; for (let i = 0; i < n; i++) { if (theme() < (fight ? .3 : .28)) { theme(); continue; } const near = SCALE.filter(q => c.some(m => (q - m) % 12 === 0)), m = (i % 2 ? SCALE : near)[floor(theme() * (i % 2 ? SCALE : near).length)] + (fight ? 0 : 12 * (b % 8 > 5)); put('m' + m, () => pluck(hz(m), fight ? .25 : .7), t0 + i * bar / n, (fight ? .42 : .5) * grow, ((i % 3) - 1) * .25); }
  }
  const o = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[i * 2] = tanh(L[i] * .8); o[i * 2 + 1] = tanh(R[i] * .8); } return o;
}
