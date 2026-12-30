// Looks at EVERY picture of a finished video and compares it with the ones before and after it. A viewer at full speed only feels that "something flickered"; this names the moment and the place.
//   flash    something is there for one to three pictures and gone again       flicker  the same spot keeps switching back and forth (two surfaces in one place)
//   start    the first picture of a shot does not fit the second: light or a pose left over from the shot before
//   skip     pictures are missing: everything moves on by several pictures at once
//   jump     something changes from one picture to the next and stays so       frozen   the picture stands still for a moment            black   an empty picture
// Works on any mp4. Makes a sheet (before, during, after) and a half-speed clip of everything it found.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const W = 216, H = 384, T = 12, X = W / T, Y = H / T, N = X * Y, FPS = 60, { max, min, abs, round } = Math;

/** Lowest or highest value among a pixel and its eight neighbours: whatever moves by one pixel (5 in the full picture) stays inside. */
function wide(f, up) {
  const a = new Uint8Array(f.length), b = new Uint8Array(f.length), R = W * 3, n = f.length;
  if (up) { for (let i = 0; i < n; i++) { let v = f[i], q = i >= 3 ? f[i - 3] : v; if (q > v) v = q; q = i + 3 < n ? f[i + 3] : v; a[i] = q > v ? q : v; } for (let i = 0; i < n; i++) { let v = a[i], q = i >= R ? a[i - R] : v; if (q > v) v = q; q = i + R < n ? a[i + R] : v; b[i] = q > v ? q : v; } }
  else { for (let i = 0; i < n; i++) { let v = f[i], q = i >= 3 ? f[i - 3] : v; if (q < v) v = q; q = i + 3 < n ? f[i + 3] : v; a[i] = q < v ? q : v; } for (let i = 0; i < n; i++) { let v = a[i], q = i >= R ? a[i - R] : v; if (q < v) v = q; q = i + R < n ? a[i + R] : v; b[i] = q < v ? q : v; } }
  return b;
}
/** Numbers of every picture, 576 tiles each: change to the one before, how far it falls outside its two neighbours, and how far outside the pictures around a short event of 2 or 3 pictures. */
function read(ffmpeg, file) {
  return new Promise((ok, no) => {
    const p = spawn(ffmpeg, ['-loglevel', 'error', '-i', file, '-vf', `scale=${W}:${H}:flags=area,fps=${FPS}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { stdio: ['ignore', 'pipe', 'inherit'] }), size = W * H * 3, F = [], Lo = [], Hi = [], D = [], E = [], lum = [], coarse = []; let last; let buf = Buffer.alloc(size), have = 0;
    const tile = new Uint16Array(size); for (let i = 0; i < size; i++) { const q = i / 3 | 0; tile[i] = (q / W / T | 0) * X + (q % W / T | 0); } const M = T * T * 3;
    const frame = f => {
      F.push(f); Lo.push(wide(f, 0)); Hi.push(wide(f, 1)); if (F.length > 6) { F.shift(); Lo.shift(); Hi.shift(); } const n = F.length, d = new Float32Array(N), a = F[n - 2]; let l = 0;
      if (a) for (let i = 0; i < size; i++) { d[tile[i]] += abs(f[i] - a[i]); l += f[i]; } for (let k = 0; k < N; k++) d[k] /= M; D.push(d); lum.push(l / size); { const m = new Float32Array(N); for (let i = 0; i < size; i++) m[tile[i]] += f[i]; let q = 0; if (last) for (let k = 0; k < N; k++) q += abs(m[k] - last[k]) / M; last = m; coarse.push(q / N); } // how much the picture changes when seen as 576 coloured tiles: a lot at a cut, little when it only moves on
      for (const w of [1, 2, 3]) { const e = new Float32Array(N), z = n - 2 - w; if (z >= 0) { const l0 = Lo[z], h0 = Hi[z], l1 = Lo[n - 1], h1 = Hi[n - 1], c1 = F[n - 2], c2 = F[n - 1 - w]; for (let i = 0; i < size; i++) { const lo = l0[i] < l1[i] ? l0[i] : l1[i], hi = h0[i] > h1[i] ? h0[i] : h1[i], a = c1[i], b = c2[i]; if (a > hi && b > hi) e[tile[i]] += (a < b ? a : b) - hi; else if (a < lo && b < lo) e[tile[i]] += lo - (a > b ? a : b); } for (let k = 0; k < N; k++) e[k] /= M; } (E[w] ||= []).push(e); } // E[w][n]: the w pictures before n, outside everything seen just before and just after
    };
    p.stdout.on('data', c => { let o = 0; while (o < c.length) { const k = min(size - have, c.length - o); c.copy(buf, have, o, o + k); have += k; o += k; if (have === size) { frame(buf); buf = Buffer.alloc(size); have = 0; } } });
    p.on('close', c => c ? no(new Error('cannot read ' + file)) : ok({ D, E, lum, coarse }));
  });
}
const med = a => { a = [...a].sort((x, y) => x - y); return a[a.length >> 1] || 0; };

export async function glitches(ffmpeg, file) {
  const { D, E, lum, coarse } = await read(ffmpeg, file), n = D.length, out = [], all = D.map(d => d.reduce((a, b) => a + b, 0) / N), cut = all.map((v, i) => i > 1 && v > 9 && v > 4 * all[i - 1] && all[i - 1] < 9 && coarse[i] > .4 * v);
  const near = (i, k = 4) => { for (let j = i - k; j <= i + k; j++) if (cut[j]) return true; return false; }, add = (kind, i, k, v) => out.push({ kind, i, x: k % X, y: k / X | 0, v });
  for (let i = 1; i < n - 3; i++) if (cut[i] && all[i + 1] > 1.2 && all[i + 1] > 3 * max(all[i + 2], all[i + 3])) { let k = 0; D[i + 1].forEach((v, q) => { if (v > D[i + 1][k]) k = q; }); if (lum[i] > 2) add('start', i, k, all[i + 1] * 10); }
  for (let i = 5; i < n - 5; i++) { if (near(i, 4) || all[i] < 2) continue; /* below that it is the video format itself: every 250th picture is stored afresh and shifts by about 1.5 */ const S = [1, 2, 3, 4].flatMap(j => [i - j, i + j]), side = max(...S.map(j => all[j])); if (all[i] < 1.7 * side) continue; let more = 0, live = 0; for (let k = 0; k < N; k++) { const q = max(...S.map(j => D[j][k])); if (q < .15 && D[i][k] < .3) continue; live++; if (D[i][k] > 1.4 * q) more++; } if (live > N * .4 && more > live * .7) add('skip', i, N / 2, all[i] / side); }
  for (let i = 1; i < n; i++) if (lum[i] < 2 && lum[i - 1] >= 2 && i > 30 && lum.slice(i, i + 90).some(v => v > 6)) add('black', i, N / 2, 99);
  for (let i = 2; i < n - 2; i++) if (all[i] < .004 && lum[i] > 4 && !(all[i - 1] < .004)) { let k = i; while (all[k] < .004) k++; if (k - i >= 3 && k < n - 20 && med(all.slice(max(0, i - 12), i)) > .06) add('frozen', i, N / 2, k - i); }
  for (let k = 0; k < N; k++) {
    const d = D.map(f => f[k]);
    for (const w of [1, 2, 3]) { const e = E[w].map(f => f[k]); for (let i = w + 1; i < n - 1; i++) { if (e[i] < 7 || near(i, 5)) continue; const base = med([...e.slice(max(0, i - 24), i - 3), ...e.slice(i + 4, i + 25)]); if (e[i] > 5 * base + 5) add('flash', i - w, k, e[i]); } }
    const e = E[1].map(f => f[k]); for (let i = 20; i < n - 20; i += 10) { if (near(i, 20)) continue; const s = e.slice(i - 20, i + 20), hits = s.filter(v => v > 1.6).length; if (hits > 10) add('flicker', i, k, med(s) + hits / 20); }
    for (let i = 4; i < n - 4; i++) { if (d[i] < 14 || near(i)) continue; const side = max(d[i - 1], d[i - 2], d[i - 3], d[i + 1], d[i + 2], d[i + 3]); if (d[i] > 5 * side + 4) add('jump', i, k, d[i]); }
  }
  return { out, n, D, E, coarse, cuts: cut.flatMap((c, i) => c ? [i] : []) };
}

const RANK = { start: 0, black: 1, skip: 1.5, flicker: 2, flash: 3, jump: 4, frozen: 5 }, SAY = { start: 'this one picture does not fit the next one (wrong light or pose)', black: 'black picture', flicker: 'keeps flickering', flash: 'flashes for a moment', jump: 'jumps from one picture to the next', frozen: 'the picture stands still', skip: 'pictures are missing here, everything jumps ahead' };
/** One line per finding, a sheet (six pictures in a row, the third is the moment itself) and a half-speed clip. opt: { skip: [[from, to]] seconds not to report, shots: [{ id, a, b }], out: folder } */
export async function glitch(ffmpeg, file, { skip = [], shots = [], out } = {}) {
  const r = await glitches(ffmpeg, file), G = [];
  const ev = r.out.filter(o => !skip.some(([a, b]) => o.i / FPS >= a && o.i / FPS <= b)).filter(o => { if (o.kind !== 'jump') return true; const k = o.y * X + o.x; for (let j = o.i + 4; j < o.i + 24; j++) if (r.D[j]?.[k] > o.v * .6) return false; for (let j = o.i - 4; j > o.i - 24; j--) if (r.D[j]?.[k] > o.v * .6) return false; return true; }); // away and back within a third of a second, but longer than a flash: a blink
  for (const o of ev.sort((a, b) => RANK[a.kind] - RANK[b.kind] || b.v - a.v)) { const g = G.find(g => abs(g.i - o.i) < 50 && Math.hypot(g.x - o.x, g.y - o.y) < 7); if (g) { g.n++; g.a = min(g.a, o.i); g.b = max(g.b, o.i); } else G.push({ ...o, n: 1, a: o.i, b: o.i }); }
  const L = G.filter(g => RANK[g.kind] < 2 || g.kind === 'frozen' || g.n > 2 || g.v > (g.kind === 'flicker' ? 2 : g.kind === 'flash' ? 11 : 30)).slice(0, 20), run = a => new Promise((ok, no) => spawn(ffmpeg, ['-y', '-loglevel', 'error', ...a], { stdio: ['ignore', 'ignore', 'inherit'] }).on('close', c => c ? no(new Error('ffmpeg ' + c)) : ok()));
  const lines = L.map((g, i) => { const t = g.i / FPS, s = shots.find(s => t >= s.a && t < s.b); return `${String(i + 1).padStart(2)}. ${t.toFixed(2)}s ${s ? `(${s.id} +${(t - s.a).toFixed(1)}s) ` : ''}${['left', 'middle', 'right'][min(2, g.x / X * 3 | 0)]} ${['top', 'centre', 'bottom'][min(2, g.y / Y * 3 | 0)]}: ${SAY[g.kind]}${g.b - g.a > 20 ? `, from ${(g.a / FPS).toFixed(1)} to ${(g.b / FPS).toFixed(1)}s` : ''}`; });
  if (!L.length || !out) return { lines };
  fs.mkdirSync(out, { recursive: true }); const tmp = L.map((_, i) => path.join(out, `glitch-${i}.png`)), whole = g => ['start', 'black', 'frozen', 'skip'].includes(g.kind);
  await Promise.all(L.map((g, i) => { const c = whole(g) ? 'crop=iw:iw' : `crop=iw/3:iw/3:${`min(max((${g.x}+.5)/${X}*iw-iw/6\\,0)\\,iw*2/3)`}:${`min(max((${g.y}+.5)/${Y}*ih-iw/6\\,0)\\,ih-iw/3)`}`; return run(['-ss', max(0, (g.i - 2.5) / FPS).toFixed(4), '-i', file, '-vf', `${c},scale=250:250:flags=neighbor,tile=6x1:padding=3`, '-frames:v', '1', tmp[i]]); }));
  const sheet = path.join(out, 'glitch.png'), clip = path.join(out, 'glitch-slow.mp4'); await run([...tmp.flatMap(f => ['-i', f]), ...(L.length > 1 ? ['-filter_complex', `vstack=${L.length}`] : []), sheet]); tmp.forEach(f => fs.unlinkSync(f));
  const S = L.map(g => [max(0, g.i / FPS - .5), g.i / FPS + .6]).sort((a, b) => a[0] - b[0]).reduce((q, s) => { const l = q.at(-1); if (l && s[0] <= l[1]) l[1] = max(l[1], s[1]); else q.push([...s]); return q; }, []);
  await run(['-i', file, '-an', '-vf', `select='${S.map(([a, b]) => `between(t,${a.toFixed(3)},${b.toFixed(3)})`).join('+')}',setpts=N/30/TB,scale=720:-2`, '-r', '30', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', clip]);
  return { lines, sheet, clip };
}
/** What a person or Claude reads. */
export const report = r => r.lines.length ? `picture check: ${r.lines.length} moment${r.lines.length > 1 ? 's' : ''} to look at (a title that pops in, closing eyes, hits and snow close to the lens are fine)\n${r.lines.join('\n')}\n${r.sheet}   row 1 = moment 1; the third picture is the moment\n${r.clip}   the same moments at half speed` : 'picture check: every picture fits';
