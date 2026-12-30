// The optional Blender finish: the very same animation, ray-traced with Cycles. Started by make.mjs:
// node make.mjs blender <story> 4-6 [--pct 75] [--samples 32] [--fps 60]   those shots with sound  -> out/<story>/blender.mp4
// node make.mjs blender <story> 4 --frames 30,90                           single pictures to test (--frames ends: first, middle and last)  -> out/<story>/cycles/<shot>/test/
// node make.mjs blender <story> all --approved                             the whole film           -> out/<story>/<story>-blender.mp4
// node make.mjs blender <story> file   (or: 4-6 file)                       one Blender file to change and render by hand -> out/<story>/blender-file/film.blend   (see onefile.py)
// quick after the shots: Blender's own fast renderer (EEVEE) instead of ray tracing: about twice as fast, light and shadows a little simpler. Shots under a roof are ray traced all the same
// Finished frames are kept, so it can be stopped and started again. A shot that changed is drawn anew.
import { spawn, spawnSync } from 'node:child_process'; import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import ff from '@ffmpeg-installer/ffmpeg';
import { findBlender } from './find.mjs';
const stop = (m, k = 1) => { console.log(m); process.exit(k); };
export async function blenderFilm({ ROOT, story, name, args, pct, samples, frames, fps, w, h, approved }) {
  const silent = globalThis.STUDIO.sound === 'off'; // the user's switch
  const asFile = args.includes('file'), bones = !args.includes('nobones'), quick = args.includes('quick'); args = args.filter(a => !['file', 'nobones', 'quick'].includes(a)); if (asFile && !args.length) args = ['all'];
  const all = args.includes('all'); if (!args.length) stop('Name the shots, for example: node make.mjs blender ' + name + ' 4-6   (or "all")');
  if (all && !frames && !approved && !asFile) stop('Stop: the whole film in Blender takes hours. Use --approved only after the user has seen a test and said yes.', 2);
  if (!(pct >= 1 && pct <= 100) || !(samples >= 1)) stop('--pct goes from 1 to 100, --samples from 1 up.'); if (frames && frames !== 'ends' && !/^\d+(,\d+)*$/.test(frames)) stop('--frames wants numbers, for example 30,90, or ends: the first, middle and last picture of each shot');
  const B = findBlender(); if (!B) stop('Blender was not found. Install Blender 4.5 LTS or set BLENDER to its program. The normal renderer works without it.'); if (!B.ok) stop(`Found Blender ${B.version}, but this needs 4.2 to 4.5 LTS (set BLENDER to one). The normal renderer works without it.`);
  const S = story.shots, nums = all ? S.map((_, i) => i + 1) : [...new Set(args.flatMap(r => r.split(',')).filter(Boolean).flatMap(r => { const [a, b = a] = r.split('-').map(Number); if (!(a >= 1 && b >= a && b <= S.length)) stop('bad shot range: ' + r); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }))];
  const OUT = path.join(ROOT, 'out', name), dir = s => path.join(OUT, 'cycles', s), info = s => JSON.parse(fs.readFileSync(path.join(dir(s), 'scene.json'), 'utf8')), ids = nums.map(n => String(S[n - 1].id));
  const node = (...a) => { const r = spawnSync(process.execPath, [path.join(ROOT, 'make.mjs'), ...a, '--eyes', globalThis.STUDIO.eyes || 'custom', '--expressions', globalThis.STUDIO.expressions || 'custom', '--shake', globalThis.STUDIO.shake || 'on'], { stdio: 'inherit' }); if (r.status) stop('stopped at: ' + a.slice(0, 2).join(' ')); };
  const ffm = a => { if (spawnSync(ff.path, ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' }).status) stop('ffmpeg failed'); };
  const black = files => { const txt = path.join(OUT, 'black.txt'); fs.writeFileSync(txt, files.map(f => `file '${f.replaceAll('\\', '/')}'`).join('\n')); const r = spawnSync(ff.path, ['-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', txt, '-vf', 'scale=16:16:flags=area,format=gray', '-vsync', '0', '-f', 'rawvideo', '-'], { maxBuffer: 1e8 }); fs.rmSync(txt); return files.map((_, i) => i).filter(i => { const q = r.stdout.subarray(i * 256, i * 256 + 256); return q.length === 256 && Math.max(...q) < 6; }); }; // numbers of the pictures that show nothing
  console.log(`Blender ${B.version}`); node('dump', name, ...ids, '--fps', String(fps), '--w', String(w), '--h', String(h));
  if (asFile) { // everything on one timeline in one file; nothing is ray-traced here
    if (bones) node('rig', name, ...ids.filter(s => !S.find(q => String(q.id) === s).plain), '--fps', String(fps)); else for (const s of ids) fs.rmSync(path.join(dir(s), 'rig.json'), { force: true });
    if (!silent) node('audio', name); const to = path.join(OUT, 'blender-file'), flats = S.filter(s => s.plain).map(s => String(s.id)), a = ['-b', '--factory-startup', '-P', path.join(ROOT, 'blender', 'onefile.py'), '--', OUT, to, '--pct', String(pct), '--samples', String(samples), ...(silent ? ['--nosound'] : []), ...(all ? [] : ['--shots', ids.join(',')]), ...(flats.length ? ['--plain', flats.join(',')] : []), ...(story.blender || '').split(' ').filter(Boolean)];
    const r = spawnSync(B.exe, a, { encoding: 'utf8', maxBuffer: 1e8 }), done = /^SAVED.*$/m.exec(r.stdout || ''); if (r.status || !done) stop((r.stdout + r.stderr).slice(-2500) + '\nThe Blender file was not made.'); console.log(done[0]); return;
  }
  const script = path.join(ROOT, 'blender', 'render.py');
  for (const s of ids) {
    const fast = quick && !info(s).roof; if (quick && !fast) console.log(`shot ${s} is under a roof: ray traced, because the fast renderer lets the sky shine through the walls`);
    const D = dir(s), N = info(s).frames - 1, jpg = path.join(D, frames ? 'test' : 'jpg'), mark = path.join(D, 'made-from.txt'), sum = crypto.createHash('sha1'); for (const f of [path.join(D, 'scene.json'), path.join(D, 'data.bin'), script]) sum.update(fs.readFileSync(f));
    const now = `${sum.digest('hex')} ${pct} ${samples}${fast ? ' quick' : ''}`; if (!frames && (!fs.existsSync(mark) || fs.readFileSync(mark, 'utf8') !== now)) { fs.rmSync(jpg, { recursive: true, force: true }); fs.writeFileSync(mark, now); }
    const pick = frames === 'ends' ? [...new Set([1, Math.ceil(N / 2), N])] : frames && frames.split(',').map(Number).filter(f => f >= 1 && f <= N); if (pick && !pick.length) stop(`shot ${s} has frames 1 to ${N}`);
    const t0 = Date.now(), p = spawn(B.exe, ['-b', '--factory-startup', '-P', script, '--', D, '--out', jpg, '--pct', String(pct), '--samples', String(samples), ...(fast ? ['--eevee'] : []), ...(pick ? ['--frames', pick.join(','), '--again'] : [])]); let n = 0, tail = '', rest = '';
    p.stdout.on('data', d => { const L = (rest + d).split(/\r?\n/); rest = L.pop(); for (const l of L) { if (l.startsWith('DEVICE')) console.log(l.endsWith('CPU') ? 'No usable graphics card: rendering on the processor, which is very slow.' : 'Graphics card: ' + l.slice(7)); if (l.startsWith('FRAME') && ++n % 25 === 0) console.log(`shot ${s}: ${n} frames, ${((Date.now() - t0) / 1000 / n).toFixed(1)} s each`); } tail = (tail + d).slice(-3000); }); p.stderr.on('data', d => tail = (tail + d).slice(-3000));
    const code = await new Promise(r => { p.on('close', r); p.on('error', () => r(1)); }), want = pick || Array.from({ length: N }, (_, i) => i + 1), miss = want.filter(f => !fs.existsSync(path.join(jpg, String(f).padStart(4, '0') + '.jpg')));
    if (code || miss.length) stop(tail + `\nBlender stopped in shot ${s}, ${miss.length} of ${want.length} frames missing.`); console.log(`shot ${s}: ${n} new, ${((Date.now() - t0) / 1000).toFixed(0)} s${pick ? '  ' + jpg : ''}`);
    if (!S.find(q => String(q.id) === s).plain) { const b = black(want.map(f => path.join(jpg, String(f).padStart(4, '0') + '.jpg'))).map(i => want[i]); if (b.length) console.log(`LOOK: shot ${s} has ${b.length} black pictures, ${b[0]} to ${b.at(-1)}. Right only if the film fades to black there; otherwise something covers the lens.`); }
  }
  if (frames) return;
  if (!silent) node('audio', name); const list = [], groups = [], V = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17'], tail = `scale=${w}:${h}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p`;
  for (const s of ids) { const D = dir(s), I = info(s), N = I.frames - 1, f = path.join(OUT, `b_${s}.mp4`), seq = ['-framerate', String(I.fps), '-i', path.join(D, 'jpg', '%04d.jpg')]; // titles and captions are laid over the finished picture
    if (I.words) ffm([...seq, '-framerate', String(I.fps), '-i', path.join(D, 'words_%04d.png'), '-filter_complex', `[0:v]scale=${w}:${h}:flags=lanczos[a];[a][1:v]overlay=format=gbrp,${tail}`, '-frames:v', String(N), ...V, f]); else ffm([...seq, '-vf', tail, ...V, f]);
    list.push(f); const g = groups.at(-1); if (g && g[1] === I.first) g[1] += N; else groups.push([I.first, I.first + N]); }
  const txt = path.join(OUT, 'b.txt'), file = path.join(OUT, all ? `${name}-blender.mp4` : 'blender.mp4'); fs.writeFileSync(txt, list.map(f => `file '${path.basename(f)}'`).join('\n'));
  const sound = groups.map(([a, b], k) => { const o = Math.min(.8, (b - a) / fps / 3), whole = all && groups.length === 1; return `[1:a]atrim=${a / fps}:${b / fps},asetpts=PTS-STARTPTS${whole ? '' : `,afade=t=in:d=0.3,afade=t=out:st=${((b - a) / fps - o).toFixed(3)}:d=${o.toFixed(3)}`}[a${k}]`; }).join(';') + ';' + groups.map((_, k) => `[a${k}]`).join('') + `concat=n=${groups.length}:v=0:a=1[a]`;
  ffm(['-f', 'concat', '-safe', '0', '-i', txt.replaceAll('\\', '/'), ...(silent ? [] : ['-i', path.join(OUT, 'audio.wav'), '-filter_complex', sound, '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '224k']), '-c:v', 'copy', '-movflags', '+faststart', file]); [txt, ...list].forEach(f => fs.rmSync(f)); console.log(file);
}
